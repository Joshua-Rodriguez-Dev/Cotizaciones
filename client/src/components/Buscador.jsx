import { useEffect, useState } from 'react';

// Campo de búsqueda que avisa del cambio 300 ms después de dejar de escribir.
export default function Buscador({ valor, alCambiar, placeholder }) {
  const [texto, setTexto] = useState(valor);

  // Si el valor cambia desde fuera (p. ej. botón "atrás"), reflejarlo
  // sin borrar el espacio que el usuario acaba de teclear.
  useEffect(() => setTexto((actual) => (actual.trim() === valor ? actual : valor)), [valor]);

  useEffect(() => {
    if (texto.trim() === valor) return;
    const espera = setTimeout(() => alCambiar(texto.trim()), 300);
    return () => clearTimeout(espera);
  }, [texto, valor, alCambiar]);

  return (
    <div className="buscador">
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        type="search"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        enterKeyHint="search"
      />
    </div>
  );
}
