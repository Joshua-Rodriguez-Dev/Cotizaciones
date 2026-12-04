import { useCallback } from 'react';
import { Link, useSearchParams } from 'react-router';
import { api } from '../api.js';
import { useCarga } from '../lib/useCarga.js';
import { dinero, fecha } from '../lib/formato.js';
import Buscador from '../components/Buscador.jsx';
import EstadoBadge, { ETIQUETAS_ESTADO } from '../components/EstadoBadge.jsx';
import { Cargando, ErrorCarga, Vacio } from '../components/Estados.jsx';

const FILTROS = [['', 'Todas'], ...Object.entries(ETIQUETAS_ESTADO)];

export default function Cotizaciones() {
  // Búsqueda y filtro viven en la URL para que "atrás" los conserve.
  const [parametros, setParametros] = useSearchParams();
  const q = parametros.get('q') || '';
  const estado = parametros.get('estado') || '';

  const cambiar = useCallback(
    (clave, valor) => {
      setParametros(
        (previos) => {
          const nuevos = new URLSearchParams(previos);
          if (valor) nuevos.set(clave, valor);
          else nuevos.delete(clave);
          return nuevos;
        },
        { replace: true },
      );
    },
    [setParametros],
  );
  const alBuscar = useCallback((texto) => cambiar('q', texto.trim()), [cambiar]);

  const { cargando, datos, error, recargar } = useCarga(() => {
    const consulta = new URLSearchParams();
    if (q) consulta.set('q', q);
    if (estado) consulta.set('estado', estado);
    return api(`/cotizaciones?${consulta}`);
  }, [q, estado]);

  const hayFiltros = Boolean(q || estado);

  return (
    <section>
      <div className="titulo-pagina">
        <h1>Cotizaciones</h1>
        <Link to="/cotizaciones/nueva" className="boton boton-primario">
          + Nueva
        </Link>
      </div>

      <Buscador valor={q} alCambiar={alBuscar} placeholder="Buscar por folio o cliente" />

      <div className="chips" role="group" aria-label="Filtrar por estado">
        {FILTROS.map(([valor, texto]) => (
          <button
            key={valor || 'todas'}
            type="button"
            className={`chip${estado === valor ? ' chip-activo' : ''}`}
            aria-pressed={estado === valor}
            onClick={() => cambiar('estado', valor)}
          >
            {texto}
          </button>
        ))}
      </div>

      {cargando && !datos && <Cargando />}
      {error && <ErrorCarga error={error} reintentar={recargar} />}
      {datos && datos.length === 0 && (
        <Vacio texto={hayFiltros ? 'No hay cotizaciones con esos filtros.' : 'Todavía no hay cotizaciones.'}>
          {hayFiltros ? (
            <button type="button" className="boton boton-secundario" onClick={() => setParametros({}, { replace: true })}>
              Quitar filtros
            </button>
          ) : (
            <Link to="/cotizaciones/nueva" className="boton boton-primario">
              Crear la primera
            </Link>
          )}
        </Vacio>
      )}

      {datos && datos.length > 0 && (
        <ul className={`lista${cargando ? ' lista-actualizando' : ''}`}>
          {datos.map((c) => (
            <li key={c.id}>
              <Link to={`/cotizaciones/${c.id}`} className="tarjeta tarjeta-enlace">
                <div className="tarjeta-fila">
                  <span className="folio">{c.folio}</span>
                  <EstadoBadge estado={c.estado} />
                </div>
                <p className="tarjeta-titulo">{c.cliente.nombre}</p>
                <div className="tarjeta-fila">
                  <span className="texto-tenue">{fecha(c.fecha)}</span>
                  <span className="monto">{dinero(c.total)}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
