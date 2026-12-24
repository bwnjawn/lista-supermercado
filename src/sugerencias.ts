// Predicción y corrección de lo que se escribe, para no terminar con "yogut" y "yogurt"
// (o "tomate" y "tomates") como dos cosas distintas en la lista.
import type { EntradaHistorial, Item } from '../shared/tipos';
import { adivinarCategoria, normalizar, palabrasDiccionario, pasilloValido } from './categorias';
export interface Candidato {
  clave: string;
  nombre: string;
  categoria: string;
  veces: number;
  origen: 'lista' | 'historial' | 'diccionario';
  item?: Item; // si ya está pendiente en la lista
  /** Parece un error de algo más conocido ("Palaatanos" ≈ "Plátanos"): solo aparece si se escribe igual. */
  oculto?: boolean;
}

export type Resolucion =
  | { tipo: 'en-lista'; item: Item }
  | { tipo: 'usar'; candidato: Candidato } // mismo producto (o error seguro): se usa su nombre
  | { tipo: 'preguntar'; candidato: Candidato } // parecido, pero podría ser otra cosa
  | { tipo: 'nuevo' };

/** Clave para comparar: sin tildes, mayúsculas ni plurales ("Plátanos" → "platano"). */
export function clave(texto: string): string {
  return normalizar(texto).split(' ').map(singular).join(' ');
}

function singular(w: string): string {
  if (w.length <= 3 || !w.endsWith('s')) return w;
  if (w.endsWith('ces')) return w.slice(0, -3) + 'z'; // lápices → lápiz
  if (w.endsWith('es') && 'lnrdj'.includes(w.at(-3) ?? '')) return w.slice(0, -2); // papeles → papel
  return w.slice(0, -1); // tomates → tomate, huevos → huevo
}

/** Distancia de edición (con intercambio de letras vecinas: "yougrt" ≈ "yogurt"). */
export function distancia(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const costo = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + costo);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

/** Cuántas letras de diferencia se aceptan según el largo. Palabras cortas: ninguna. */
export function tolerancia(largo: number): number {
  if (largo <= 3) return 0;
  if (largo <= 5) return 1;
  return 2;
}

/** Corrección sin preguntar solo cuando es casi seguro (palabra larga, una letra distinta). */
function esSeguro(largo: number, dist: number): boolean {
  return dist === 0 || (largo >= 5 && dist === 1);
}

let diccionario: Candidato[] | null = null;

/** Todo lo que se puede sugerir: la lista, el historial de la familia y el diccionario. */
export function armarCandidatos(pendientes: Item[], historial: EntradaHistorial[]): Candidato[] {
  const mapa = new Map<string, Candidato>();
  for (const item of pendientes) {
    const k = clave(item.nombre);
    if (!mapa.has(k)) {
      mapa.set(k, { clave: k, nombre: item.nombre, categoria: item.categoria, veces: 0, origen: 'lista', item });
    }
  }
  for (const h of historial) {
    const k = clave(h.nombre);
    const previo = mapa.get(k);
    if (previo) {
      previo.veces += h.veces;
    } else {
      mapa.set(k, {
        clave: k, nombre: h.nombre, categoria: pasilloValido(h.categoria, h.nombre),
        veces: h.veces, origen: 'historial',
      });
    }
  }
  diccionario ??= palabrasDiccionario().map((p) => ({
    clave: clave(p.nombre), nombre: p.nombre, categoria: p.categoria, veces: 0, origen: 'diccionario' as const,
  }));
  for (const c of diccionario) if (!mapa.has(c.clave)) mapa.set(c.clave, c);
  return esconderErrores([...mapa.values()]);
}

/**
 * Lo del historial usado una sola vez que se parece mucho a algo conocido (una palabra
 * del diccionario o algo que se agrega seguido) se trata como error de tipeo: no se
 * sugiere y su uso se suma al nombre bien escrito.
 */
function esconderErrores(candidatos: Candidato[]): Candidato[] {
  const conocidos = candidatos.filter((c) => c.origen !== 'historial' || c.veces >= 2);
  const enDiccionario = new Set(diccionario?.map((c) => c.clave));
  const sumados = new Map<Candidato, number>();
  const marcados = candidatos.map((c) => {
    if (c.origen !== 'historial' || c.veces !== 1 || c.clave.length < 5 || enDiccionario.has(c.clave)) return c;
    // Más estricto que al escribir: "Zapato" no es un error de "Zapallo".
    const tol = c.clave.length >= 8 ? 2 : 1;
    const parecido = conocidos.find((o) =>
      o !== c && o.clave[0] === c.clave[0] && // los errores casi nunca están en la primera letra
      Math.abs(o.clave.length - c.clave.length) <= tol && distancia(c.clave, o.clave) <= tol);
    if (!parecido) return c;
    sumados.set(parecido, (sumados.get(parecido) ?? 0) + c.veces);
    return { ...c, oculto: true };
  });
  // Los del diccionario se reutilizan entre llamadas: se copian en vez de modificarlos.
  return marcados.map((c) => (sumados.has(c) ? { ...c, veces: c.veces + sumados.get(c)! } : c));
}


const PRIORIDAD = { lista: 0, historial: 1, diccionario: 2 };

/** Sugerencias mientras se escribe (máximo `max`). */
export function sugerir(texto: string, candidatos: Candidato[], max = 5): Candidato[] {
  const q = clave(texto);
  if (q.length < 2) return [];
  const puntuados: { c: Candidato; rango: number }[] = [];
  for (const c of candidatos) {
    if (c.oculto && c.clave !== q) continue;
    let rango: number;
    if (c.clave === q) rango = 0;
    else if (c.clave.startsWith(q)) rango = 1;
    else if (c.clave.split(' ').some((w) => w.startsWith(q))) rango = 2;
    else {
      const tol = tolerancia(q.length);
      if (tol === 0) continue;
      // Contra la palabra completa y contra su comienzo ("yogu" mientras se escribe "yogurt").
      const d = Math.min(distancia(q, c.clave), distancia(q, c.clave.slice(0, q.length)));
      if (d > tol) continue;
      rango = 3 + d;
    }
    puntuados.push({ c, rango });
  }
  return puntuados
    .sort((a, b) =>
      a.rango - b.rango ||
      PRIORIDAD[a.c.origen] - PRIORIDAD[b.c.origen] ||
      b.c.veces - a.c.veces ||
      a.c.nombre.length - b.c.nombre.length)
    .slice(0, max)
    .map((p) => p.c);
}

/** Qué hacer al dar Enter con `nombre` escrito (sin la cantidad). */
export function resolver(nombre: string, candidatos: Candidato[]): Resolucion {
  const q = clave(nombre);
  if (!q) return { tipo: 'nuevo' };

  let mejor: { c: Candidato; d: number } | null = null;
  const tol = tolerancia(q.length);
  for (const c of candidatos) {
    const d = c.clave === q ? 0 : tol === 0 || c.oculto ? Infinity : distancia(q, c.clave);
    if (d > tol) continue;
    if (
      !mejor || d < mejor.d ||
      (d === mejor.d && (PRIORIDAD[c.origen] < PRIORIDAD[mejor.c.origen] ||
        (c.origen === mejor.c.origen && c.veces > mejor.c.veces)))
    ) {
      mejor = { c, d };
    }
  }
  if (!mejor) return { tipo: 'nuevo' };
  if (!esSeguro(q.length, mejor.d)) return { tipo: 'preguntar', candidato: mejor.c };
  if (mejor.c.item) return { tipo: 'en-lista', item: mejor.c.item };
  // Del diccionario: si solo cambia el plural, se respeta lo escrito ("Tomates", no "Tomate").
  // Si solo faltaban tildes o había un error, se usa la palabra bien escrita.
  if (mejor.c.origen === 'diccionario' && mejor.d === 0 && normalizar(nombre) !== normalizar(mejor.c.nombre)) {
    const escrito = nombre.trim();
    return { tipo: 'usar', candidato: { ...mejor.c, nombre: escrito.charAt(0).toUpperCase() + escrito.slice(1) } };
  }
  return { tipo: 'usar', candidato: mejor.c };
}

export function categoriaPara(nombre: string, candidatos: Candidato[]): string {
  const c = candidatos.find((x) => x.clave === clave(nombre));
  return c?.categoria ?? adivinarCategoria(nombre);
}
