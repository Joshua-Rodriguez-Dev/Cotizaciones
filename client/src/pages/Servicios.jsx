import { useState } from 'react';
import { Link } from '../components/Enlace.jsx';
import { api } from '../api.js';
import { useCarga } from '../lib/useCarga.js';
import { dinero } from '../lib/formato.js';
import Buscador from '../components/Buscador.jsx';
import { ErrorCarga, Vacio } from '../components/Estados.jsx';
import { EsqueletoLista } from '../components/Esqueleto.jsx';
import { useEsperaVisible } from '../lib/espera.js';

export default function Servicios() {
  const [q, setQ] = useState('');
  const [verInactivos, setVerInactivos] = useState(false);

  const { cargando, datos, error, recargar } = useCarga(() => {
    const consulta = new URLSearchParams();
    if (q) consulta.set('q', q);
    if (verInactivos) consulta.set('incluirInactivos', '1');
    return api(`/servicios?${consulta}`);
  }, [q, verInactivos]);

  const esqueleto = useEsperaVisible(cargando && !datos);

  return (
    <section>
      <div className="titulo-pagina">
        <h1>Servicios</h1>
        <Link viewTransition to="/servicios/nuevo" className="boton boton-primario">
          + Nuevo
        </Link>
      </div>

      <Buscador valor={q} alCambiar={(texto) => setQ(texto.trim())} placeholder="Buscar servicio" />

      <label className="interruptor">
        <input type="checkbox" checked={verInactivos} onChange={(e) => setVerInactivos(e.target.checked)} />
        <span>Mostrar inactivos</span>
      </label>

      {esqueleto && <EsqueletoLista variante="servicio" />}
      {error && <ErrorCarga error={error} reintentar={recargar} />}
      {!esqueleto && datos && datos.length === 0 && (
        <Vacio texto={q ? 'Ningún servicio coincide con la búsqueda.' : 'Todavía no hay servicios.'} />
      )}

      {!esqueleto && datos && datos.length > 0 && (
        <ul className={`lista${cargando ? ' lista-actualizando' : ''}`}>
          {datos.map((s, i) => (
            <li key={s.id} style={{ '--i': i }}>
              <Link viewTransition to={`/servicios/${s.id}/editar`} className={`tarjeta tarjeta-enlace${s.activo ? '' : ' tarjeta-inactiva'}`}>
                <p className="tarjeta-titulo">{s.nombre}</p>
                <div className="tarjeta-fila">
                  <span className="texto-tenue">
                    por {s.unidad}
                    {!s.activo && <span className="badge badge-inactivo">Inactivo</span>}
                  </span>
                  <span className="monto">{dinero(s.precioUnitario)}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {datos && datos.length > 0 && <p className="nota-pie">Precios sin IVA.</p>}
    </section>
  );
}
