import { useState } from 'react';

export function PedirNombre({ onListo }: { onListo: (nombre: string) => void }) {
  const [nombre, setNombre] = useState('');
  return (
    <main className="vacio">
      <h1>¿Quién eres?</h1>
      <p>Tu nombre aparece junto a lo que agregues. Se pregunta solo una vez en este teléfono.</p>
      <form
        className="fila-agregar"
        onSubmit={(e) => {
          e.preventDefault();
          if (nombre.trim()) onListo(nombre.trim().slice(0, 40));
        }}
      >
        <label htmlFor="nombre" className="oculto">Tu nombre</label>
        <input id="nombre" autoFocus value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Tu nombre" />
        <button type="submit" className="boton-primario">Listo</button>
      </form>
    </main>
  );
}
