import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Lista, useEstado } from './store';
import { VistaAgregar } from './VistaAgregar';
import { VistaComprando } from './VistaComprando';
import { PedirNombre } from './PedirNombre';

const CLAVE_TOKEN = 'lista:ultimo-token';
const CLAVE_AUTOR = 'lista:autor';
const CLAVE_VISTA = 'lista:vista';

export interface Aviso {
  texto: string;
  deshacer?: () => void;
}
export type MostrarAviso = (aviso: Aviso) => void;

export function App() {
  const token = location.pathname.match(/^\/f\/([A-Za-z0-9_-]+)/)?.[1];

  if (!token) {
    const guardado = localStorage.getItem(CLAVE_TOKEN);
    if (guardado) {
      location.replace(`/f/${guardado}`);
      return null;
    }
    return (
      <main className="vacio">
        <h1>Lista del super</h1>
        <p>Abre esta app desde el enlace de tu familia (o acerca el teléfono al sticker del refri).</p>
      </main>
    );
  }
  return <ListaFamilia token={token} />;
}

function ListaFamilia({ token }: { token: string }) {
  const lista = useMemo(() => new Lista(token), [token]);
  const estado = useEstado(lista);
  const [autor, setAutor] = useState(() => localStorage.getItem(CLAVE_AUTOR) ?? '');
  const [comprando, setComprando] = useState(() => localStorage.getItem(CLAVE_VISTA) === 'comprando');
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const temporizador = useRef<number | undefined>(undefined);

  useEffect(() => lista.iniciar(), [lista]);

  useEffect(() => {
    localStorage.setItem(CLAVE_TOKEN, token);
    // Manifest propio de la familia: al instalarla en el inicio abre directo en esta lista.
    let link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'manifest';
      document.head.appendChild(link);
    }
    link.href = `/api/f/${token}/manifest.webmanifest`;
  }, [token]);

  useEffect(() => {
    if (estado.familia) document.title = `Lista ${estado.familia}`;
  }, [estado.familia]);

  const mostrarAviso = useCallback<MostrarAviso>((a) => {
    window.clearTimeout(temporizador.current);
    setAviso(a);
    temporizador.current = window.setTimeout(() => setAviso(null), 6000);
  }, []);

  function cambiarVista(enSuper: boolean) {
    localStorage.setItem(CLAVE_VISTA, enSuper ? 'comprando' : 'casa');
    setComprando(enSuper);
    window.scrollTo(0, 0);
  }

  if (estado.conexion === 'enlace-invalido') {
    return (
      <main className="vacio">
        <h1>Enlace no válido</h1>
        <p>Este enlace no corresponde a ninguna lista. Revisa que esté completo.</p>
      </main>
    );
  }

  if (!autor) {
    return (
      <PedirNombre
        onListo={(nombre) => {
          localStorage.setItem(CLAVE_AUTOR, nombre);
          setAutor(nombre);
        }}
      />
    );
  }

  return (
    <>
      {comprando ? (
        <VistaComprando lista={lista} estado={estado} mostrarAviso={mostrarAviso} onCambiarVista={cambiarVista} />
      ) : (
        <VistaAgregar lista={lista} estado={estado} autor={autor} mostrarAviso={mostrarAviso} onCambiarVista={cambiarVista} />
      )}
      {aviso && (
        <div className="aviso-flotante" role="status">
          <span>{aviso.texto}</span>
          {aviso.deshacer && (
            <button
              onClick={() => {
                aviso.deshacer?.();
                setAviso(null);
              }}
            >
              Deshacer
            </button>
          )}
        </div>
      )}
    </>
  );
}
