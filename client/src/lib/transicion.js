// Transiciones entre pantallas con la View Transitions API, sin el "data router" de react-router
// (que cuesta +17 KB gzip; medido en docs/REDISENO.md §6).
//
// Flujo: el navegador toma una foto de la pantalla actual → navegamos → esperamos a que React
// pinte la ruta nueva (avisarRutaPintada, desde un useLayoutEffect) → el navegador anima de una a otra.
import { prefiereMenosMovimiento } from './movimiento.js';

let terminarPendiente = null;

// La llama <ObservadorDeRuta> cuando React ya aplicó la ruta nueva al DOM.
export function avisarRutaPintada() {
  terminarPendiente?.();
  terminarPendiente = null;
}

export function navegarConTransicion(navegar) {
  if (typeof document === 'undefined' || !document.startViewTransition || prefiereMenosMovimiento()) {
    navegar();
    return;
  }
  const transicion = document.startViewTransition(
    () =>
      new Promise((resolver) => {
        terminarPendiente = resolver;
        navegar();
        // Red de seguridad: si la ruta no cambia (mismo destino), no congelar la pantalla.
        setTimeout(resolver, 300);
      }),
  );
  // El navegador puede abortar la animación (p. ej. si cambia el tamaño de la ventana).
  // La navegación ya ocurrió igual; solo evitamos el "Uncaught (in promise)" en consola.
  transicion.ready.catch(() => {});
  transicion.finished.catch(() => {});
}
