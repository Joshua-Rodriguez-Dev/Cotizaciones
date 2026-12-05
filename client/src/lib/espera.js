import { useEffect, useRef, useState } from 'react';

// ¿Mostrar el skeleton? (docs/REDISENO.md §5.3)
// - Solo si la carga tarda más de `retraso` ms: en cargas rápidas no hay parpadeo.
// - Una vez visible, se mantiene al menos `minimo` ms para que no "destelle".
export function useEsperaVisible(cargando, { retraso = 150, minimo = 300 } = {}) {
  const [visible, setVisible] = useState(false);
  const desde = useRef(0);

  useEffect(() => {
    if (cargando) {
      if (visible) return undefined;
      const t = setTimeout(() => {
        desde.current = performance.now();
        setVisible(true);
      }, retraso);
      return () => clearTimeout(t);
    }
    if (!visible) return undefined;
    const resta = minimo - (performance.now() - desde.current);
    const t = setTimeout(() => setVisible(false), Math.max(resta, 0));
    return () => clearTimeout(t);
  }, [cargando, visible, retraso, minimo]);

  return visible;
}
