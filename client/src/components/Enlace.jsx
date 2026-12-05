import { useLayoutEffect } from 'react';
import { Link as LinkRR, NavLink as NavLinkRR, useLocation, useNavigate } from 'react-router';
import { avisarRutaPintada, navegarConTransicion } from '../lib/transicion.js';

// Link, NavLink y useNavegar con la misma interfaz `viewTransition` que el data router de react-router,
// pero funcionando con <BrowserRouter>. Ver lib/transicion.js.

// Ctrl/Cmd/Shift + clic, clic central o target="_blank" se comportan como siempre.
function esClicNormal(evento, target) {
  return (
    evento.button === 0 &&
    !evento.defaultPrevented &&
    (!target || target === '_self') &&
    !evento.metaKey &&
    !evento.altKey &&
    !evento.ctrlKey &&
    !evento.shiftKey
  );
}

function useClicConTransicion({ to, replace, state, viewTransition, onClick, target }) {
  const navigate = useNavigate();
  return (evento) => {
    onClick?.(evento);
    if (!viewTransition || !esClicNormal(evento, target)) return;
    evento.preventDefault();
    navegarConTransicion(() => navigate(to, { replace, state }));
  };
}

export function Link({ viewTransition, ...props }) {
  const onClick = useClicConTransicion({ ...props, viewTransition });
  return <LinkRR {...props} onClick={onClick} />;
}

export function NavLink({ viewTransition, ...props }) {
  const onClick = useClicConTransicion({ ...props, viewTransition });
  return <NavLinkRR {...props} onClick={onClick} />;
}

// Igual que useNavigate, aceptando { viewTransition: true }.
export function useNavegar() {
  const navigate = useNavigate();
  return (to, { viewTransition, ...opciones } = {}) => {
    if (viewTransition) navegarConTransicion(() => navigate(to, opciones));
    else navigate(to, opciones);
  };
}

// Va una sola vez dentro del router: avisa cuando la ruta nueva ya está en el DOM.
export function ObservadorDeRuta() {
  const ubicacion = useLocation();
  useLayoutEffect(() => {
    avisarRutaPintada();
  }, [ubicacion.key]);
  return null;
}
