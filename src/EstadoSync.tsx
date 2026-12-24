import type { Estado } from './store';

/** Indicador pequeño: sin señal / cambios por enviar. */
export function EstadoSync({ estado }: { estado: Estado }) {
  const pendientes = Object.keys(estado.cola).length;
  if (estado.conexion === 'sin-senal') {
    return (
      <span className="estado-sync sin-senal">
        {' · '}Sin señal{pendientes > 0 && `, ${pendientes} ${pendientes === 1 ? 'cambio' : 'cambios'} por enviar`}
      </span>
    );
  }
  if (pendientes > 0) return <span className="estado-sync">{' · '}Guardando…</span>;
  return null;
}
