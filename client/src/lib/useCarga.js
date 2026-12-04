import { useCallback, useEffect, useState } from 'react';

// Carga datos con una función async. Ignora respuestas viejas si cambian las dependencias
// (p. ej. al escribir rápido en el buscador).
export function useCarga(cargar, dependencias) {
  const [estado, setEstado] = useState({ cargando: true, datos: null, error: null });
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vigente = true;
    setEstado((previo) => ({ ...previo, cargando: true, error: null }));
    cargar()
      .then((datos) => vigente && setEstado({ cargando: false, datos, error: null }))
      .catch((error) => vigente && setEstado({ cargando: false, datos: null, error }));
    return () => {
      vigente = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...dependencias, intento]);

  const recargar = useCallback(() => setIntento((n) => n + 1), []);
  return { ...estado, recargar };
}
