// Estado de la lista, guardado en el teléfono y sincronizado con el servidor.
//
// Funciona sin señal: cada cambio se aplica al instante en pantalla, se guarda
// en localStorage y queda en una "cola". Cuando hay conexión, la cola se envía
// a /sync y el servidor responde con la lista completa.
import { useSyncExternalStore } from 'react';
import type { EntradaHistorial, Item, RespuestaSync } from '../shared/tipos';
import { adivinarCategoria, normalizar, pasilloValido } from './categorias';
import { clave, distancia, tolerancia } from './sugerencias';

export type EstadoConexion = 'ok' | 'sin-senal' | 'enlace-invalido';

export interface Estado {
  familia: string;
  items: Record<string, Item>; // solo lo que sigue en la lista (pendiente o en el carro)
  cola: Record<string, Item>;
  olvidar: string[]; // nombres por olvidar del historial, aún sin enviar
  historial: EntradaHistorial[];
  conexion: EstadoConexion;
  desfaseReloj: number; // diferencia entre el reloj del servidor y el del teléfono
}

const INTERVALO_MS = 5000;
const HISTORIAL_CADA_MS = 2 * 60 * 1000;

export class Lista {
  private estado: Estado;
  private oyentes = new Set<() => void>();
  private enCurso = false;
  private repetir = false;
  private historialEn = 0; // cuándo se pidió el historial por última vez
  private quitadosRecientes = new Map<string, Item>();
  private readonly clave: string;

  constructor(private readonly token: string) {
    this.clave = `lista:${token}`;
    const guardado = localStorage.getItem(this.clave);
    const previo = guardado ? (JSON.parse(guardado) as Partial<Estado>) : {};
    this.estado = {
      familia: previo.familia ?? '',
      items: normalizarItems(previo.items ?? {}),
      cola: normalizarItems(previo.cola ?? {}),
      olvidar: previo.olvidar ?? [],
      historial: previo.historial ?? [],
      conexion: 'ok',
      desfaseReloj: previo.desfaseReloj ?? 0,
    };
  }

  // --- Suscripción para React ---
  suscribir = (fn: () => void) => {
    this.oyentes.add(fn);
    return () => this.oyentes.delete(fn);
  };
  leer = () => this.estado;

  private actualizar(cambio: Partial<Estado>) {
    this.estado = { ...this.estado, ...cambio };
    const { familia, items, cola, olvidar, historial, desfaseReloj } = this.estado;
    localStorage.setItem(this.clave, JSON.stringify({ familia, items, cola, olvidar, historial, desfaseReloj }));
    this.oyentes.forEach((fn) => fn());
  }

  ahora() {
    return Date.now() + this.estado.desfaseReloj;
  }

  // --- Cambios ---
  private guardar(cambiados: Item[]) {
    if (!cambiados.length) return;
    const ahora = this.ahora();
    const items = { ...this.estado.items };
    const cola = { ...this.estado.cola };
    for (const item of cambiados) {
      const conFecha = { ...item, actualizadoEn: Math.max(ahora, item.actualizadoEn + 1) };
      cola[item.id] = conFecha;
      if (conFecha.quitadoEn !== null || conFecha.eliminado) delete items[item.id];
      else items[item.id] = conFecha;
    }
    this.actualizar({ items, cola });
    void this.sincronizar();
  }

  private conIds(ids: string[], cambio: (i: Item) => Item): Item[] {
    return ids
      .map((id) => this.estado.items[id] ?? this.estado.cola[id] ?? this.quitadosRecientes.get(id))
      .filter((i): i is Item => !!i)
      .map(cambio);
  }

  agregar(nombre: string, cantidad: string, categoria: string | undefined, autor: string): Item {
    const ahora = this.ahora();
    const limpio = nombre.trim();
    const nuevo: Item = {
      id: nuevoId(),
      nombre: limpio.charAt(0).toUpperCase() + limpio.slice(1),
      cantidad,
      categoria: categoria ?? adivinarCategoria(limpio),
      agregadoPor: autor,
      creadoEn: ahora,
      actualizadoEn: ahora,
      compradoEn: null,
      quitadoEn: null,
      eliminado: false,
    };
    this.guardar([nuevo]);
    return nuevo;
  }

  /** En el modo comprando: poner o sacar del carro. */
  marcar(id: string, enCarro: boolean) {
    this.guardar(this.conIds([id], (i) => ({ ...i, compradoEn: enCarro ? this.ahora() : null })));
  }

  /** Sacar de la lista (basurero en casa o "Terminar compra"). Queda en el historial. */
  quitar(ids: string[]) {
    const ahora = this.ahora();
    const quitados = this.conIds(ids, (i) => ({ ...i, quitadoEn: ahora }));
    // Se recuerdan un rato para poder deshacer aunque ya se hayan enviado al servidor.
    this.quitadosRecientes.clear();
    for (const i of quitados) this.quitadosRecientes.set(i.id, i);
    this.guardar(quitados);
    this.sumarAlHistorial(ids);
  }

  /** Deshacer un "quitar". */
  restaurar(ids: string[]) {
    this.guardar(this.conIds(ids, (i) => ({ ...i, quitadoEn: null })));
  }

  editar(id: string, cambios: Pick<Item, 'nombre' | 'cantidad' | 'categoria'>) {
    const nombre = cambios.nombre.trim();
    if (!nombre) return;
    const antes = this.estado.items[id]?.nombre;
    this.guardar(this.conIds([id], (i) => ({ ...i, ...cambios, nombre })));
    // Si se corrigió un error de tipeo ("Palaatanos" → "Plátanos"), el nombre malo se olvida.
    if (antes && esCorreccion(antes, nombre)) this.olvidar(antes);
  }

  /** Dejar de sugerir un nombre del historial, en todos los teléfonos. */
  olvidar(nombre: string) {
    const olvidar = this.estado.olvidar.includes(nombre) ? this.estado.olvidar : [...this.estado.olvidar, nombre];
    const historial = this.estado.historial.filter((h) => h.nombre !== nombre);
    this.actualizar({ olvidar, historial });
    void this.sincronizar();
  }

  /** Borrar un error ("Zapa"): no cuenta para el historial. */
  eliminar(id: string) {
    this.guardar(this.conIds([id], (i) => ({ ...i, eliminado: true })));
  }

  /** Lo que lleva más de 12 horas en el carro es de una compra que no se cerró. */
  cerrarCarroOlvidado() {
    const limite = this.ahora() - 12 * 60 * 60 * 1000;
    const viejos = Object.values(this.estado.items).filter((i) => i.compradoEn !== null && i.compradoEn < limite);
    if (viejos.length) this.quitar(viejos.map((i) => i.id));
  }

  // Mientras llega el historial del servidor, lo quitado se suma al local para sugerirlo ya.
  private sumarAlHistorial(ids: string[]) {
    const historial = [...this.estado.historial];
    for (const id of ids) {
      const item = this.quitadosRecientes.get(id);
      if (!item) continue;
      const n = normalizar(item.nombre);
      const h = historial.find((x) => normalizar(x.nombre) === n);
      // El servidor ya cuenta lo que estaba en la lista; solo falta lo que nunca llegó a él.
      if (h) {
        h.categoria = item.categoria;
      } else {
        historial.push({ nombre: item.nombre, categoria: item.categoria, veces: 1, ultima: item.creadoEn });
      }
    }
    this.historialEn = 0; // pedir el del servidor en la próxima sincronización
    this.actualizar({ historial });
  }

  // --- Sincronización ---
  async sincronizar(): Promise<void> {
    if (this.enCurso) {
      this.repetir = true;
      return;
    }
    this.enCurso = true;
    const enviados = { ...this.estado.cola };
    const olvidarEnviados = this.estado.olvidar;
    const conHistorial = Date.now() - this.historialEn > HISTORIAL_CADA_MS;
    try {
      const res = await fetch(`/api/f/${encodeURIComponent(this.token)}/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cambios: Object.values(enviados), conHistorial, olvidar: olvidarEnviados }),
      });
      if (res.status === 404) {
        this.actualizar({ conexion: 'enlace-invalido' });
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const datos = (await res.json()) as RespuestaSync;
      if (conHistorial) this.historialEn = Date.now();

      // Se quita de la cola solo lo que no cambió mientras viajaba la petición.
      const cola = { ...this.estado.cola };
      for (const [id, item] of Object.entries(enviados)) {
        if (cola[id]?.actualizadoEn === item.actualizadoEn) delete cola[id];
      }
      const items: Record<string, Item> = {};
      for (const item of datos.items) items[item.id] = normalizarItem(item);
      for (const item of Object.values(cola)) items[item.id] = item; // lo pendiente local manda
      for (const [id, item] of Object.entries(items)) {
        if (item.eliminado || item.quitadoEn !== null) delete items[id];
      }

      const olvidar = this.estado.olvidar.filter((n) => !olvidarEnviados.includes(n));
      this.actualizar({
        familia: datos.familia,
        items,
        cola,
        olvidar,
        historial: (datos.historial ?? this.estado.historial).filter((h) => !olvidar.includes(h.nombre)),
        conexion: 'ok',
        desfaseReloj: datos.ahora - Date.now(),
      });
    } catch {
      this.actualizar({ conexion: 'sin-senal' });
    } finally {
      this.enCurso = false;
      if (this.repetir) {
        this.repetir = false;
        void this.sincronizar();
      }
    }
  }

  /** Sincroniza cada pocos segundos mientras la app está a la vista. */
  iniciar() {
    const tick = () => {
      if (document.visibilityState === 'visible') void this.sincronizar();
    };
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('online', tick);
    window.addEventListener('focus', tick);
    const temporizador = window.setInterval(tick, INTERVALO_MS);
    tick();
    return () => {
      document.removeEventListener('visibilitychange', tick);
      window.removeEventListener('online', tick);
      window.removeEventListener('focus', tick);
      window.clearInterval(temporizador);
    };
  }
}

/** "Palaatanos" → "Plátanos" es una corrección; "Leche" → "Leche descremada" no. */
function esCorreccion(antes: string, despues: string): boolean {
  const a = clave(antes);
  const b = clave(despues);
  return a !== b && distancia(a, b) <= Math.max(1, tolerancia(Math.max(a.length, b.length)));
}

// Datos guardados por versiones anteriores: sin quitadoEn, y con categorías viejas.
function normalizarItem(item: Item): Item {
  return {
    ...item,
    compradoEn: item.compradoEn ?? null,
    quitadoEn: item.quitadoEn ?? null,
    categoria: pasilloValido(item.categoria, item.nombre),
  };
}

function normalizarItems(items: Record<string, Item>): Record<string, Item> {
  return Object.fromEntries(Object.entries(items).map(([id, i]) => [id, normalizarItem(i)]));
}

// crypto.randomUUID solo existe con HTTPS; al probar por la red local (http) se usa el respaldo.
function nuevoId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** "leche x2", "2 leches", "Tomates 1 kg" → nombre + cantidad. */
export function separarCantidad(texto: string): { nombre: string; cantidad: string } {
  const t = texto.trim().replace(/\s+/g, ' ');
  let m = t.match(/^(.+?)\s*[x×]\s*(\d+)$/i);
  if (m) return { nombre: m[1], cantidad: `×${m[2]}` };
  m = t.match(/^(.+?)\s+(\d+(?:[.,]\d+)?\s*(?:kg|g|gr|l|lt|ml|un|unidades?|paquetes?|cajas?|bolsas?|latas?))$/i);
  if (m) return { nombre: m[1], cantidad: m[2] };
  m = t.match(/^(\d+)\s+(.+)$/);
  if (m) return { nombre: m[2], cantidad: `×${m[1]}` };
  return { nombre: t, cantidad: '' };
}

export function useEstado(lista: Lista): Estado {
  return useSyncExternalStore(lista.suscribir, lista.leer);
}
