import { useMemo, useRef, useState } from 'react';
import type { Item } from '../shared/tipos';
import { infoPasillo } from './categorias';
import { posicionPasillo } from './ordenPasillos';
import { separarCantidad, type Estado, type Lista } from './store';
import { armarCandidatos, categoriaPara, clave, resolver, sugerir, type Candidato } from './sugerencias';
import type { MostrarAviso } from './App';
import { EditarItem } from './EditarItem';
import { EstadoSync } from './EstadoSync';
import { IconoBasurero, IconoCerrar, IconoCheck, IconoMas } from './Iconos';
import { SelectorVista } from './SelectorVista';

const DIA_MS = 24 * 60 * 60 * 1000;

interface Props {
  lista: Lista;
  estado: Estado;
  autor: string;
  mostrarAviso: MostrarAviso;
  onCambiarVista: (enSuper: boolean) => void;
}

interface Pregunta {
  candidato: Candidato;
  nombre: string;
  cantidad: string;
}

export function VistaAgregar({ lista, estado, autor, mostrarAviso, onCambiarVista }: Props) {
  const [texto, setTexto] = useState('');
  const [enfocado, setEnfocado] = useState(false);
  const [pregunta, setPregunta] = useState<Pregunta | null>(null);
  const [resaltado, setResaltado] = useState<string | null>(null);
  const [editando, setEditando] = useState<Item | null>(null);
  const [seleccion, setSeleccion] = useState<Set<string>>(new Set());
  const entrada = useRef<HTMLInputElement>(null);

  const todos = Object.values(estado.items);
  const pendientes = todos.filter((i) => i.compradoEn === null);
  const enCarro = todos.length - pendientes.length;
  const ahora = lista.ahora();

  const candidatos = useMemo(
    () => armarCandidatos(Object.values(estado.items).filter((i) => i.compradoEn === null), estado.historial),
    [estado.items, estado.historial],
  );
  const { nombre: nombreEscrito, cantidad: cantidadEscrita } = separarCantidad(texto);
  const sugerencias = enfocado && texto.trim() ? sugerir(nombreEscrito, candidatos) : [];
  const frecuentes = useMemo(() => masFrecuentes(estado.historial, pendientes), [estado.historial, estado.items]); // eslint-disable-line react-hooks/exhaustive-deps

  // La selección es solo de este teléfono; si otro quitó algo, deja de estar seleccionado.
  const seleccionados = pendientes.filter((i) => seleccion.has(i.id)).map((i) => i.id);
  const seleccionando = seleccionados.length > 0;

  function limpiarEntrada() {
    setTexto('');
    setPregunta(null);
    entrada.current?.focus();
  }

  function avisarDuplicado(item: Item) {
    mostrarAviso({ texto: `${item.nombre} ya está en la lista` });
    setResaltado(item.id);
    setTimeout(() => setResaltado(null), 1800);
    document.getElementById(`item-${item.id}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  function agregar(nombre: string, cantidad: string, categoria?: string) {
    lista.agregar(nombre, cantidad, categoria ?? categoriaPara(nombre, candidatos), autor);
    limpiarEntrada();
  }

  function enviar() {
    if (!nombreEscrito) return;
    const r = resolver(nombreEscrito, candidatos);
    if (r.tipo === 'en-lista') {
      avisarDuplicado(r.item);
      limpiarEntrada();
    } else if (r.tipo === 'usar') {
      if (clave(r.candidato.nombre) !== clave(nombreEscrito)) {
        mostrarAviso({ texto: `Se agregó como «${r.candidato.nombre}»` });
      }
      agregar(r.candidato.nombre, cantidadEscrita, r.candidato.categoria);
    } else if (r.tipo === 'preguntar') {
      setPregunta({ candidato: r.candidato, nombre: nombreEscrito, cantidad: cantidadEscrita });
    } else {
      agregar(nombreEscrito, cantidadEscrita);
    }
  }

  function elegir(c: Candidato) {
    if (c.item) {
      avisarDuplicado(c.item);
      limpiarEntrada();
    } else {
      agregar(c.nombre, cantidadEscrita, c.categoria);
    }
  }

  function alternarSeleccion(id: string) {
    const nueva = new Set(seleccionados);
    if (nueva.has(id)) nueva.delete(id);
    else nueva.add(id);
    setSeleccion(nueva);
  }

  function eliminarSeleccionados() {
    const ids = seleccionados;
    lista.quitar(ids);
    setSeleccion(new Set());
    mostrarAviso({
      texto: ids.length === 1 ? 'Se quitó 1 producto' : `Se quitaron ${ids.length} productos`,
      deshacer: () => lista.restaurar(ids),
    });
  }

  const grupos = agrupar(pendientes);

  return (
    <main className="pantalla pantalla-agregar">
      {seleccionando ? (
        <header className="barra-seleccion">
          <button className="boton-icono" aria-label="Cancelar selección" onClick={() => setSeleccion(new Set())}>
            <IconoCerrar />
          </button>
          <span className="barra-seleccion-texto">
            {seleccionados.length} {seleccionados.length === 1 ? 'seleccionado' : 'seleccionados'}
          </span>
          <button className="boton-eliminar" onClick={eliminarSeleccionados}>
            <IconoBasurero />
            Eliminar
          </button>
        </header>
      ) : (
        <SelectorVista enSuper={false} enCarro={enCarro} onCambiar={onCambiarVista} />
      )}
      {!seleccionando && (
        <header className="cabecera">
          <div>
            <h1>Lista {estado.familia && `de ${estado.familia}`}</h1>
            <p className="subtitulo">
              {pendientes.length === 0
                ? 'No falta nada'
                : `${pendientes.length} ${pendientes.length === 1 ? 'cosa' : 'cosas'} por comprar`}
              <EstadoSync estado={estado} />
            </p>
          </div>
        </header>
      )}

      {!seleccionando && (
        <div className="zona-entrada">
          <form
            className="fila-agregar"
            onSubmit={(e) => {
              e.preventDefault();
              enviar();
            }}
          >
            <label htmlFor="nuevo" className="oculto">¿Qué falta?</label>
            <input
              id="nuevo"
              ref={entrada}
              autoFocus
              autoComplete="off"
              autoCorrect="off"
              enterKeyHint="done"
              role="combobox"
              aria-expanded={sugerencias.length > 0}
              aria-controls="sugerencias"
              value={texto}
              onChange={(e) => {
                setTexto(e.target.value);
                setPregunta(null);
              }}
              onFocus={() => setEnfocado(true)}
              // Si se va el foco de toda la ventana (cambiar de app), las sugerencias se mantienen.
              onBlur={() => document.hasFocus() && setEnfocado(false)}
              placeholder="¿Qué falta?"
            />
            <button type="submit" className="boton-cuadrado" aria-label="Agregar">
              <IconoMas />
            </button>
          </form>

          {sugerencias.length > 0 && !pregunta && (
            <ul id="sugerencias" className="sugerencias" role="listbox" aria-label="Sugerencias">
              {sugerencias.map((c) => (
                <li key={c.clave} role="option" aria-selected="false" className="fila-sugerencia">
                  <button
                    className={c.item ? 'sugerencia en-lista' : 'sugerencia'}
                    // mousedown en vez de click: así el campo no pierde el foco antes de elegir.
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => elegir(c)}
                  >
                    <span className="sugerencia-texto">
                      <span className="sugerencia-nombre">{c.nombre}</span>
                      <span className="sugerencia-meta">{metaSugerencia(c, ahora)}</span>
                    </span>
                    {c.item ? <span className="etiqueta-en-lista">En la lista</span> : <IconoMas />}
                  </button>
                  {c.origen === 'historial' && (
                    <button
                      className="olvidar-sugerencia"
                      aria-label={`No sugerir más «${c.nombre}»`}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        lista.olvidar(c.nombre);
                        mostrarAviso({ texto: `Ya no se sugerirá «${c.nombre}»` });
                      }}
                    >
                      <IconoCerrar />
                    </button>
                  )}
                </li>
              ))}
              {clave(sugerencias[0].nombre) !== clave(nombreEscrito) && (
                <li role="option" aria-selected="false">
                  <button
                    className="sugerencia tal-cual"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => agregar(nombreEscrito, cantidadEscrita)}
                  >
                    Agregar «{nombreEscrito}» tal cual
                  </button>
                </li>
              )}
            </ul>
          )}

          {pregunta && (
            <div className="pregunta" role="alertdialog" aria-label="¿Quisiste decir otra cosa?">
              <p>
                ¿Quisiste decir <strong>{pregunta.candidato.nombre}</strong>?
                {pregunta.candidato.item && ' Ya está en la lista.'}
              </p>
              <div className="pregunta-botones">
                <button
                  className="boton-primario"
                  onClick={() => {
                    if (pregunta.candidato.item) {
                      avisarDuplicado(pregunta.candidato.item);
                      limpiarEntrada();
                    } else {
                      agregar(pregunta.candidato.nombre, pregunta.cantidad, pregunta.candidato.categoria);
                    }
                  }}
                >
                  Sí, {pregunta.candidato.nombre}
                </button>
                <button className="boton-secundario" onClick={() => agregar(pregunta.nombre, pregunta.cantidad)}>
                  No, agregar «{pregunta.nombre}»
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {!seleccionando && frecuentes.length > 0 && (
        <div className="chips" aria-label="Lo de siempre">
          {frecuentes.map((f) => (
            <button key={f.nombre} className="chip" onClick={() => agregar(f.nombre, '', f.categoria)}>
              + {f.nombre}
            </button>
          ))}
        </div>
      )}

      {grupos.length === 0 && (
        <p className="lista-vacia">
          {enCarro > 0
            ? 'Todo lo de la lista está en el carro.'
            : 'Escribe arriba lo que falta. Todos en la casa lo verán al instante.'}
        </p>
      )}

      {grupos.map(([categoria, items]) => (
        <section key={categoria} className="grupo">
          <h2>{categoria}</h2>
          <ul className="tarjeta">
            {items.map((it) => {
              const marcado = seleccion.has(it.id);
              const clases = ['fila', marcado && 'seleccionada', it.id === resaltado && 'resaltada'].filter(Boolean).join(' ');
              return (
                <li key={it.id} id={`item-${it.id}`} className={clases}>
                  <button
                    className={marcado ? 'circulo marcado' : 'circulo'}
                    role="checkbox"
                    aria-checked={marcado}
                    aria-label={`Seleccionar ${it.nombre}`}
                    onClick={() => alternarSeleccion(it.id)}
                  >
                    {marcado && <IconoCheck />}
                  </button>
                  <button
                    className="fila-texto"
                    onClick={() => (seleccionando ? alternarSeleccion(it.id) : setEditando(it))}
                  >
                    <span className="nombre">
                      {it.nombre} {it.cantidad && <span className="cantidad">{it.cantidad}</span>}
                    </span>
                    <span className="meta">{it.agregadoPor} · {cuando(it.creadoEn, ahora)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {editando && (
        <EditarItem
          item={editando}
          onCerrar={() => setEditando(null)}
          onGuardar={(c) => { lista.editar(editando.id, c); setEditando(null); }}
          onEliminar={() => {
            const item = editando;
            lista.eliminar(item.id);
            setEditando(null);
            mostrarAviso({ texto: `Se eliminó ${item.nombre}` });
          }}
        />
      )}
    </main>
  );
}

function agrupar(items: Item[]): [string, Item[]][] {
  const mapa = new Map<string, Item[]>();
  for (const it of [...items].sort((a, b) => a.creadoEn - b.creadoEn)) {
    mapa.set(it.categoria, [...(mapa.get(it.categoria) ?? []), it]);
  }
  return [...mapa.entries()].sort((a, b) => posicionPasillo(a[0]) - posicionPasillo(b[0]));
}

/** Lo que más se ha agregado (y no está pendiente), para los botones de un toque. */
function masFrecuentes(historial: Estado['historial'], pendientes: Item[]) {
  const enLista = new Set(pendientes.map((i) => clave(i.nombre)));
  const vistos = new Set<string>();
  return historial
    .filter((h) => h.veces >= 2)
    .sort((a, b) => b.veces - a.veces || b.ultima - a.ultima)
    .filter((h) => {
      const k = clave(h.nombre);
      if (enLista.has(k) || vistos.has(k)) return false;
      vistos.add(k);
      return true;
    })
    .slice(0, 6);
}

function metaSugerencia(c: Candidato, ahora: number): string {
  if (c.item) return `Lo agregó ${c.item.agregadoPor} ${cuando(c.item.creadoEn, ahora)}`;
  const pasillo = infoPasillo(c.categoria).nombre;
  if (c.veces > 1) return `${pasillo} · agregado ${c.veces} veces`;
  return pasillo;
}

function cuando(ts: number, ahora: number): string {
  const inicioHoy = new Date(ahora);
  inicioHoy.setHours(0, 0, 0, 0);
  if (ts >= inicioHoy.getTime()) return 'hoy';
  if (ts >= inicioHoy.getTime() - DIA_MS) return 'ayer';
  const dias = Math.floor((inicioHoy.getTime() - ts) / DIA_MS) + 1;
  if (dias < 7) return new Date(ts).toLocaleDateString('es', { weekday: 'long' });
  return new Date(ts).toLocaleDateString('es', { day: 'numeric', month: 'short' });
}
