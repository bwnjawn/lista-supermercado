// Aprende el orden de los pasillos de tu super a partir del orden en que marcas
// las cosas en el modo comprando. Se guarda en cada teléfono (cada uno puede ir a otro super).
import { CATEGORIAS } from './categorias';

const CLAVE_ORDEN = 'lista:orden-pasillos';
const CLAVE_RECORRIDO = 'lista:recorrido';
const PESO_NUEVO = 0.4; // cuánto pesa la última compra frente a las anteriores

type Puntajes = Record<string, number>; // 0 = al entrar, 1 = al final del recorrido

function leer<T>(clave: string, porDefecto: T): T {
  try {
    const v = localStorage.getItem(clave);
    return v ? (JSON.parse(v) as T) : porDefecto;
  } catch {
    return porDefecto;
  }
}

function puntajeBase(cat: string): number {
  const i = CATEGORIAS.indexOf(cat);
  return (i === -1 ? CATEGORIAS.length : i) / CATEGORIAS.length;
}

/** Posición de un pasillo en el recorrido: aprendida, o la típica si aún no hay datos. */
export function posicionPasillo(cat: string): number {
  return leer<Puntajes>(CLAVE_ORDEN, {})[cat] ?? puntajeBase(cat);
}

/** Se llama al marcar algo en el carro: anota el pasillo la primera vez que aparece. */
export function anotarEnRecorrido(cat: string) {
  const recorrido = leer<string[]>(CLAVE_RECORRIDO, []);
  if (!recorrido.includes(cat)) {
    recorrido.push(cat);
    localStorage.setItem(CLAVE_RECORRIDO, JSON.stringify(recorrido));
  }
}

/** Al terminar la compra: mezcla el recorrido de hoy con lo aprendido antes. */
export function aprenderRecorrido() {
  const recorrido = leer<string[]>(CLAVE_RECORRIDO, []);
  localStorage.removeItem(CLAVE_RECORRIDO);
  if (recorrido.length < 2) return;

  const puntajes = leer<Puntajes>(CLAVE_ORDEN, {});
  // Los pasillos de hoy se reparten en el rango que ya ocupaban, en el orden en que se recorrieron.
  const previos = recorrido.map((c) => puntajes[c] ?? puntajeBase(c)).sort((a, b) => a - b);
  recorrido.forEach((cat, i) => {
    const anterior = puntajes[cat] ?? puntajeBase(cat);
    puntajes[cat] = anterior * (1 - PESO_NUEVO) + previos[i] * PESO_NUEVO;
  });
  localStorage.setItem(CLAVE_ORDEN, JSON.stringify(puntajes));
}
