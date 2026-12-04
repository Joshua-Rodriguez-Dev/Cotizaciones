import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api.js';
import { useCarga } from '../lib/useCarga.js';
import Buscador from '../components/Buscador.jsx';
import { Cargando, ErrorCarga, Vacio } from '../components/Estados.jsx';

export default function Clientes() {
  const [q, setQ] = useState('');
  const { cargando, datos, error, recargar } = useCarga(
    () => api(`/clientes${q ? `?q=${encodeURIComponent(q)}` : ''}`),
    [q],
  );

  return (
    <section>
      <div className="titulo-pagina">
        <h1>Clientes</h1>
        <Link to="/clientes/nuevo" className="boton boton-primario">
          + Nuevo
        </Link>
      </div>

      <Buscador valor={q} alCambiar={(texto) => setQ(texto.trim())} placeholder="Buscar por nombre o contacto" />

      {cargando && !datos && <Cargando />}
      {error && <ErrorCarga error={error} reintentar={recargar} />}
      {datos && datos.length === 0 && (
        <Vacio texto={q ? 'Ningún cliente coincide con la búsqueda.' : 'Todavía no hay clientes.'} />
      )}

      {datos && datos.length > 0 && (
        <ul className={`lista${cargando ? ' lista-actualizando' : ''}`}>
          {datos.map((c) => (
            <li key={c.id} className="tarjeta">
              <Link to={`/clientes/${c.id}/editar`} className="tarjeta-principal">
                <p className="tarjeta-titulo">{c.nombre}</p>
                {c.contacto && <p className="texto-tenue">{c.contacto}</p>}
                {c.email && <p className="texto-tenue texto-cortado">{c.email}</p>}
              </Link>
              {c.telefono && (
                <a href={`tel:${c.telefono.replace(/\s/g, '')}`} className="boton-telefono" aria-label={`Llamar a ${c.nombre}`}>
                  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />
                  </svg>
                  {c.telefono}
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
