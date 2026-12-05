import { useCallback } from 'react';
import { useSearchParams } from 'react-router';
import { Link } from '../components/Enlace.jsx';
import { api } from '../api.js';
import { useCarga } from '../lib/useCarga.js';
import { dinero, fecha } from '../lib/formato.js';
import Buscador from '../components/Buscador.jsx';
import EstadoBadge, { ETIQUETAS_ESTADO } from '../components/EstadoBadge.jsx';
import { ErrorCarga, Vacio } from '../components/Estados.jsx';
import { EsqueletoLista } from '../components/Esqueleto.jsx';
import Chips from '../components/Chips.jsx';
import { useEsperaVisible } from '../lib/espera.js';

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
  const esqueleto = useEsperaVisible(cargando && !datos);

  return (
    <section>
      <div className="titulo-pagina">
        <h1>Cotizaciones</h1>
        <Link viewTransition to="/cotizaciones/nueva" className="boton boton-primario">
          + Nueva
        </Link>
      </div>

      <Buscador valor={q} alCambiar={alBuscar} placeholder="Buscar por folio o cliente" />

      <Chips opciones={FILTROS} valor={estado} alCambiar={(v) => cambiar('estado', v)} etiqueta="Filtrar por estado" />

      {esqueleto && <EsqueletoLista variante="cotizacion" />}
      {error && <ErrorCarga error={error} reintentar={recargar} />}
      {!esqueleto && datos && datos.length === 0 && (
        <Vacio texto={hayFiltros ? 'No hay cotizaciones con esos filtros.' : 'Todavía no hay cotizaciones.'}>
          {hayFiltros ? (
            <button type="button" className="boton boton-secundario" onClick={() => setParametros({}, { replace: true })}>
              Quitar filtros
            </button>
          ) : (
            <Link viewTransition to="/cotizaciones/nueva" className="boton boton-primario">
              Crear la primera
            </Link>
          )}
        </Vacio>
      )}

      {!esqueleto && datos && datos.length > 0 && (
        <ul className={`lista${cargando ? ' lista-actualizando' : ''}`}>
          {datos.map((c, i) => (
            <li key={c.id} style={{ '--i': i }}>
              <Link viewTransition to={`/cotizaciones/${c.id}`} className="tarjeta tarjeta-enlace">
                <div className="tarjeta-fila">
                  {/* Mismo nombre que el título del detalle: el folio "viaja" entre pantallas */}
                  <span className="folio" style={{ viewTransitionName: `folio-${c.id}` }}>
                    {c.folio}
                  </span>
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
