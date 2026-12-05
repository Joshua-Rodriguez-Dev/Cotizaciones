import { useLayoutEffect, useRef, useState } from 'react';

// Filtros en forma de chips con un indicador que se desliza al chip elegido.
// opciones: [[valor, texto], ...]
export default function Chips({ opciones, valor, alCambiar, etiqueta }) {
  const contenedor = useRef(null);
  const [indicador, setIndicador] = useState(null);

  useLayoutEffect(() => {
    const activo = contenedor.current?.querySelector('[aria-pressed="true"]');
    if (!activo) return;
    setIndicador({ x: activo.offsetLeft, ancho: activo.offsetWidth });
  }, [valor]);

  return (
    <div className="chips" role="group" aria-label={etiqueta} ref={contenedor}>
      {indicador && (
        <span
          className="chips-indicador"
          aria-hidden="true"
          style={{ transform: `translateX(${indicador.x}px)`, width: indicador.ancho }}
        />
      )}
      {opciones.map(([v, texto]) => (
        <button
          key={v || 'todas'}
          type="button"
          className={`chip${valor === v ? ' chip-activo' : ''}`}
          aria-pressed={valor === v}
          onClick={() => alCambiar(v)}
        >
          {texto}
        </button>
      ))}
    </div>
  );
}
