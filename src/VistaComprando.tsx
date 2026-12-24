import { useEffect, useState } from 'react';
import type { Item } from '../shared/tipos';
import { infoPasillo } from './categorias';
import { anotarEnRecorrido, aprenderRecorrido, posicionPasillo } from './ordenPasillos';
import type { Estado, Lista } from './store';
import type { MostrarAviso } from './App';
import { EstadoSync } from './EstadoSync';
import { IconoCheck, IconoPasillo } from './Iconos';
import { SelectorVista } from './SelectorVista';

interface Props {
  lista: Lista;
  estado: Estado;
  mostrarAviso: MostrarAviso;
  onCambiarVista: (enSuper: boolean) => void;
}

interface Seccion {
  categoria: string;
  items: Item[];
  faltan: number;
}

export function VistaComprando({ lista, estado, mostrarAviso, onCambiarVista }: Props) {
  const [abiertas, setAbiertas] = useState<Set<string>>(new Set());
  usePantallaEncendida();

  useEffect(() => lista.cerrarCarroOlvidado(), [lista]);

  const todos = Object.values(estado.items);
  const enCarro = todos.filter((i) => i.compradoEn !== null);
  const total = todos.length;
  const porcentaje = total === 0 ? 0 : Math.round((enCarro.length / total) * 100);

  const secciones = agrupar(todos);
  const pendientes = secciones.filter((s) => s.faltan > 0);
  const listas = secciones.filter((s) => s.faltan === 0);

  function marcar(item: Item) {
    const meter = item.compradoEn === null;
    if (meter) anotarEnRecorrido(item.categoria);
    lista.marcar(item.id, meter);
  }

  function terminar() {
    const ids = enCarro.map((i) => i.id);
    if (ids.length) {
      lista.quitar(ids);
      aprenderRecorrido();
      mostrarAviso({
        texto: ids.length === 1 ? 'Compra terminada: 1 producto' : `Compra terminada: ${ids.length} productos`,
        deshacer: () => lista.restaurar(ids),
      });
    }
    onCambiarVista(false);
  }

  function alternar(categoria: string) {
    const nuevas = new Set(abiertas);
    if (nuevas.has(categoria)) nuevas.delete(categoria);
    else nuevas.add(categoria);
    setAbiertas(nuevas);
  }

  return (
    <main className="pantalla pantalla-comprando">
      <SelectorVista enSuper enCarro={enCarro.length} onCambiar={onCambiarVista} />
      <header className="cabecera">
        <div>
          <h1>En el super</h1>
          <p className="subtitulo">
            {enCarro.length} de {total} en el carro
            <EstadoSync estado={estado} />
          </p>
        </div>
      </header>

      <div className="progreso" role="progressbar" aria-valuenow={porcentaje} aria-valuemin={0} aria-valuemax={100} aria-label="Avance de la compra">
        <div style={{ width: `${porcentaje}%` }} />
      </div>

      {total === 0 && <p className="lista-vacia">No hay nada en la lista.</p>}
      {total > 0 && pendientes.length === 0 && <p className="listo">¡Listo! Está todo en el carro.</p>}

      {pendientes.map((s) => (
        <SeccionPasillo key={s.categoria} seccion={s} onMarcar={marcar} />
      ))}

      {listas.map((s) =>
        abiertas.has(s.categoria) ? (
          <SeccionPasillo key={s.categoria} seccion={s} onMarcar={marcar} onCerrar={() => alternar(s.categoria)} />
        ) : (
          <button key={s.categoria} className="pasillo-listo" onClick={() => alternar(s.categoria)} aria-expanded="false">
            <IconoCheck tamano={16} />
            <span className="pasillo-listo-nombre">{s.categoria}</span>
            <span className="pasillo-listo-estado">Listo</span>
          </button>
        ),
      )}

      <footer className="pie-compra">
        <button className="boton-primario boton-terminar" onClick={terminar}>
          Terminar compra
        </button>
      </footer>
    </main>
  );
}

function SeccionPasillo({ seccion, onMarcar, onCerrar }: { seccion: Seccion; onMarcar: (i: Item) => void; onCerrar?: () => void }) {
  const p = infoPasillo(seccion.categoria);
  const titulo = (
    <>
      <IconoPasillo categoria={seccion.categoria} />
      <h2 style={{ color: p.texto }}>{seccion.categoria}</h2>
      <span className="pasillo-faltan" style={{ color: p.texto }}>
        {seccion.faltan === 0 ? 'Listo' : seccion.faltan === 1 ? '1 falta' : `${seccion.faltan} faltan`}
      </span>
    </>
  );
  return (
    <section className="pasillo" aria-label={seccion.categoria}>
      {onCerrar ? (
        <button className="pasillo-titulo" onClick={onCerrar} aria-expanded="true">{titulo}</button>
      ) : (
        <div className="pasillo-titulo">{titulo}</div>
      )}
      <ul className="tarjeta">
        {seccion.items.map((it) => {
          const enCarro = it.compradoEn !== null;
          return (
            <li key={it.id}>
              <button
                className={enCarro ? 'item-compra en-carro' : 'item-compra'}
                role="checkbox"
                aria-checked={enCarro}
                onClick={() => onMarcar(it)}
              >
                <span className={enCarro ? 'circulo-compra marcado' : 'circulo-compra'} aria-hidden="true">
                  {enCarro && <IconoCheck />}
                </span>
                <span className="item-compra-nombre">
                  {it.nombre} {it.cantidad && <span className="cantidad">{it.cantidad}</span>}
                </span>
                <IconoPasillo categoria={it.categoria} tamano={26} suave />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function agrupar(items: Item[]): Seccion[] {
  const mapa = new Map<string, Item[]>();
  for (const it of [...items].sort((a, b) => a.creadoEn - b.creadoEn)) {
    mapa.set(it.categoria, [...(mapa.get(it.categoria) ?? []), it]);
  }
  return [...mapa.entries()]
    .sort((a, b) => posicionPasillo(a[0]) - posicionPasillo(b[0]))
    .map(([categoria, lista]) => ({
      categoria,
      items: lista,
      faltan: lista.filter((i) => i.compradoEn === null).length,
    }));
}

/** Mantiene la pantalla encendida mientras se compra (si el teléfono lo permite). */
function usePantallaEncendida() {
  useEffect(() => {
    let bloqueo: WakeLockSentinel | null = null;
    let activo = true;
    const pedir = async () => {
      try {
        if (activo && 'wakeLock' in navigator && document.visibilityState === 'visible') {
          bloqueo = await navigator.wakeLock.request('screen');
        }
      } catch {
        // Sin permiso o no soportado: no pasa nada.
      }
    };
    void pedir();
    document.addEventListener('visibilitychange', pedir);
    return () => {
      activo = false;
      document.removeEventListener('visibilitychange', pedir);
      void bloqueo?.release();
    };
  }, []);
}
