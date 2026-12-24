// Tipos compartidos entre la app (src) y la API (worker).

/**
 * Estados de un ítem:
 * - pendiente:  compradoEn = null, quitadoEn = null
 * - en el carro: compradoEn con fecha, quitadoEn = null (modo comprando)
 * - historial:  quitadoEn con fecha (ya no se muestra; alimenta las sugerencias)
 * - eliminado:  borrado por error desde "Editar" (no cuenta para nada)
 */
export interface Item {
  id: string;
  nombre: string;
  cantidad: string;
  categoria: string;
  agregadoPor: string;
  creadoEn: number;
  actualizadoEn: number;
  compradoEn: number | null;
  quitadoEn: number | null;
  eliminado: boolean;
}

/** Resumen de lo que se ha agregado alguna vez, para predecir lo que se escribe. */
export interface EntradaHistorial {
  nombre: string;
  categoria: string;
  veces: number;
  ultima: number;
}

export interface PeticionSync {
  cambios: Item[];
  conHistorial?: boolean;
  /** Nombres que ya no se deben sugerir (lo comprado con ese nombre sale del historial). */
  olvidar?: string[];
}

export interface RespuestaSync {
  familia: string;
  items: Item[];
  historial?: EntradaHistorial[];
  ahora: number;
}
