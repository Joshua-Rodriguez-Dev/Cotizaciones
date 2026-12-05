import { useEffect, useRef, useState } from 'react';
import { dinero } from '../lib/formato.js';
import { prefiereMenosMovimiento } from '../lib/movimiento.js';

// Cuenta desde el valor anterior hasta el nuevo cuando cambia (no al montar).
export function useConteo(valor, duracion = 400) {
  const [mostrado, setMostrado] = useState(valor);
  const previo = useRef(valor);

  useEffect(() => {
    const desde = previo.current;
    previo.current = valor;
    if (desde === valor) return undefined;
    if (prefiereMenosMovimiento()) {
      setMostrado(valor);
      return undefined;
    }
    let id = 0;
    const inicio = performance.now();
    const paso = (ahora) => {
      const p = Math.min((ahora - inicio) / duracion, 1);
      const suave = 1 - (1 - p) ** 3; // sale rápido y frena al llegar
      setMostrado(Math.round(desde + (valor - desde) * suave));
      if (p < 1) id = requestAnimationFrame(paso);
    };
    id = requestAnimationFrame(paso);
    return () => {
      cancelAnimationFrame(id);
      setMostrado(valor);
    };
  }, [valor, duracion]);

  return mostrado;
}

// Monto en MXN que cuenta al cambiar. Los lectores de pantalla leen el valor final, no cada paso.
export default function Monto({ centavos, className }) {
  const mostrado = useConteo(centavos);
  return (
    <span className={className}>
      <span className="sr-solo">{dinero(centavos)}</span>
      <span aria-hidden="true">{dinero(mostrado)}</span>
    </span>
  );
}
