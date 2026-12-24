import { useEffect, useRef, useState } from 'react';
import type { Item } from '../shared/tipos';
import { CATEGORIAS } from './categorias';

interface Props {
  item: Item;
  onCerrar: () => void;
  onGuardar: (c: Pick<Item, 'nombre' | 'cantidad' | 'categoria'>) => void;
  onEliminar: () => void;
}

export function EditarItem({ item, onCerrar, onGuardar, onEliminar }: Props) {
  const [nombre, setNombre] = useState(item.nombre);
  const [cantidad, setCantidad] = useState(item.cantidad);
  const [categoria, setCategoria] = useState(item.categoria);
  const dialogo = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialogo.current?.showModal();
  }, []);

  const categorias: string[] = [...CATEGORIAS];
  if (!categorias.includes(categoria)) categorias.push(categoria);

  return (
    <dialog ref={dialogo} className="hoja" onClose={onCerrar} onClick={(e) => e.target === dialogo.current && onCerrar()}>
      <form
        method="dialog"
        onSubmit={(e) => {
          e.preventDefault();
          onGuardar({ nombre, cantidad, categoria });
        }}
      >
        <h2>Editar</h2>
        <label>
          Nombre
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} required maxLength={80} />
        </label>
        <label>
          Cantidad o nota
          <input value={cantidad} onChange={(e) => setCantidad(e.target.value)} placeholder="ej. ×2, 1 kg, la descremada" maxLength={80} />
        </label>
        <label>
          Pasillo
          <select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
            {categorias.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <div className="hoja-acciones">
          <button type="button" className="boton-peligro" onClick={onEliminar}>Eliminar</button>
          <button type="button" className="boton-secundario" onClick={onCerrar}>Cancelar</button>
          <button type="submit" className="boton-primario">Guardar</button>
        </div>
      </form>
    </dialog>
  );
}
