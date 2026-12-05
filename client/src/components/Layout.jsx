import { Outlet } from 'react-router';
import { NavLink } from './Enlace.jsx';
import { useSesion } from '../sesion.jsx';

const icono = {
  cotizaciones: 'M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5',
  clientes: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  servicios: 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-.5-.5-2.5z',
};

function Icono({ d }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

const pestanas = [
  { a: '/cotizaciones', texto: 'Cotizaciones', d: icono.cotizaciones },
  { a: '/clientes', texto: 'Clientes', d: icono.clientes },
  { a: '/servicios', texto: 'Servicios', d: icono.servicios },
];

export default function Layout() {
  const { salir } = useSesion();
  return (
    <div className="app">
      <header className="encabezado">
        <div className="encabezado-marca">
          <span className="logo" aria-hidden="true">C</span>
          <span className="encabezado-titulo">Cotizador</span>
          <span className="etiqueta-demo">DEMO · datos ficticios</span>
        </div>
        <button type="button" className="boton-texto" onClick={salir}>
          Salir
        </button>
      </header>

      <main className="contenido">
        <Outlet />
      </main>

      <nav className="navegacion" aria-label="Secciones">
        {pestanas.map((p) => (
          <NavLink viewTransition key={p.a} to={p.a} className="navegacion-enlace">
            <Icono d={p.d} />
            <span>{p.texto}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
