import { useSyncExternalStore } from 'react';

// ¿La persona pidió reducir el movimiento en su sistema? (docs/REDISENO.md §2.4, principio 5)
const CONSULTA = '(prefers-reduced-motion: reduce)';

function suscribir(avisar) {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const media = window.matchMedia(CONSULTA);
  media.addEventListener('change', avisar);
  return () => media.removeEventListener('change', avisar);
}

export function prefiereMenosMovimiento() {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.(CONSULTA).matches);
}

// Hook que se actualiza si la persona cambia la preferencia con la página abierta.
export function usePrefiereMenosMovimiento() {
  return useSyncExternalStore(suscribir, prefiereMenosMovimiento, () => false);
}
