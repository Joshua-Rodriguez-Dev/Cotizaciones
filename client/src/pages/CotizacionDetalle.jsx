import { useState } from 'react';
import { useParams } from 'react-router';
import { Link } from '../components/Enlace.jsx';
import { api } from '../api.js';
import { useCarga } from '../lib/useCarga.js';
import { dinero, fecha, hoyMx } from '../lib/formato.js';
import EstadoBadge, { ETIQUETAS_ESTADO } from '../components/EstadoBadge.jsx';
import { ErrorCarga } from '../components/Estados.jsx';
import { EsqueletoDetalle } from '../components/Esqueleto.jsx';
import { useEsperaVisible } from '../lib/espera.js';

// Acciones según el estado (mismas transiciones que server/src/lib/estados.js).
const ACCIONES = {
  BORRADOR: [{ estado: 'ENVIADA', texto: 'Marcar como enviada', clase: 'boton-primario' }],
  ENVIADA: [
    { estado: 'ACEPTADA', texto: 'Aceptada', clase: 'boton-exito', confirmar: '¿Marcar como aceptada? Ya no se podrá editar.' },
    { estado: 'RECHAZADA', texto: 'Rechazada', clase: 'boton-peligro', confirmar: '¿Marcar como rechazada? Ya no se podrá editar.' },
    { estado: 'BORRADOR', texto: 'Regresar a borrador', clase: 'boton-secundario' },
  ],
  ACEPTADA: [],
  RECHAZADA: [],
};

const numero = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 });

export default function CotizacionDetalle() {
  const { id } = useParams();
  const { cargando, datos: c, error, recargar } = useCarga(() => api(`/cotizaciones/${id}`), [id]);
  const [ocupado, setOcupado] = useState('');
  const [mensaje, setMensaje] = useState('');
  const esqueleto = useEsperaVisible(cargando && !c);
  // Estado recién elegido con los botones: su badge se anima al aparecer (no al abrir la pantalla)
  const [recienCambiado, setRecienCambiado] = useState(null);

  async function cambiarEstado(accion) {
    if (accion.confirmar && !window.confirm(accion.confirmar)) return;
    setOcupado(accion.estado);
    setMensaje('');
    try {
      await api(`/cotizaciones/${id}/estado`, { metodo: 'PATCH', cuerpo: { estado: accion.estado } });
      setRecienCambiado(accion.estado);
      recargar();
    } catch (err) {
      setMensaje(err.message);
    } finally {
      setOcupado('');
    }
  }

  // fetch con token → blob → enlace de descarga (funciona en Safari de iOS sin ventanas emergentes).
  async function descargarPdf() {
    setOcupado('pdf');
    setMensaje('');
    try {
      const blob = await api(`/cotizaciones/${id}/pdf`, { comoBlob: true });
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement('a');
      enlace.href = url;
      enlace.download = `${c.folio}.pdf`;
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      setMensaje(err.message);
    } finally {
      setOcupado('');
    }
  }

  if (esqueleto) return <EsqueletoDetalle />;
  if (cargando && !c) return null; // cargas rápidas: sin parpadeo de skeleton
  if (error && !c) return <ErrorCarga error={error} reintentar={recargar} />;

  const vencida = c.estado === 'ENVIADA' && c.vigenteHasta < hoyMx();
  const acciones = ACCIONES[c.estado];

  return (
    <section className="pila">
      <Link viewTransition to="/cotizaciones" className="enlace-atras">
        ← Cotizaciones
      </Link>

      <div className="titulo-pagina titulo-detalle">
        <div>
          <h1 className="folio-grande" style={{ viewTransitionName: `folio-${c.id}` }}>
            {c.folio}
          </h1>
          <p className="texto-tenue">
            {fecha(c.fecha)} · vigente hasta {fecha(c.vigenteHasta)}
            {vencida && <span className="badge badge-rechazada badge-espacio">Vencida</span>}
          </p>
        </div>
        <EstadoBadge key={c.estado} estado={c.estado} animar={recienCambiado === c.estado} />
      </div>

      <div className="tarjeta">
        <p className="etiqueta-seccion">Cliente</p>
        <p className="tarjeta-titulo">{c.cliente.nombre}</p>
        {c.cliente.contacto && <p className="texto-tenue">{c.cliente.contacto}</p>}
        {c.cliente.telefono && (
          <a href={`tel:${c.cliente.telefono.replace(/\s/g, '')}`} className="texto-tenue">
            {c.cliente.telefono}
          </a>
        )}
        {c.cliente.email && <p className="texto-tenue texto-cortado">{c.cliente.email}</p>}
      </div>

      <div className="tarjeta">
        <p className="etiqueta-seccion">Partidas</p>
        <ol className="lista-partidas">
          {c.partidas.map((p) => (
            <li key={p.id}>
              <div>
                <p>{p.descripcion}</p>
                <p className="texto-tenue">
                  {numero.format(p.cantidad)} {p.unidad} × {dinero(p.precioUnitario)}
                </p>
              </div>
              <span className="monto">{dinero(p.importe)}</span>
            </li>
          ))}
        </ol>
        <dl className="totales">
          <div>
            <dt>Subtotal</dt>
            <dd>{dinero(c.subtotal)}</dd>
          </div>
          {c.descuento > 0 && (
            <div>
              <dt>Descuento ({c.descuentoPct} %)</dt>
              <dd>-{dinero(c.descuento)}</dd>
            </div>
          )}
          <div>
            <dt>IVA 16 %</dt>
            <dd>{dinero(c.iva)}</dd>
          </div>
          <div className="totales-total">
            <dt>Total</dt>
            <dd>{dinero(c.total)}</dd>
          </div>
        </dl>
      </div>

      {c.notas && (
        <div className="tarjeta">
          <p className="etiqueta-seccion">Notas</p>
          <p className="texto-con-saltos">{c.notas}</p>
        </div>
      )}

      {mensaje && (
        <p className="aviso aviso-error" role="alert">
          {mensaje}
        </p>
      )}

      <div className="acciones-detalle">
        <button type="button" className="boton boton-primario boton-bloque" onClick={descargarPdf} disabled={Boolean(ocupado)}>
          {ocupado === 'pdf' ? 'Generando PDF…' : 'Descargar PDF'}
        </button>
        {c.estado === 'BORRADOR' && (
          <Link viewTransition to={`/cotizaciones/${c.id}/editar`} className="boton boton-secundario boton-bloque">
            Editar
          </Link>
        )}
      </div>

      {acciones.length > 0 ? (
        <div className="tarjeta">
          <p className="etiqueta-seccion">Cambiar estado</p>
          <div className="acciones-estado">
            {acciones.map((a) => (
              <button key={a.estado} type="button" className={`boton ${a.clase}`} onClick={() => cambiarEstado(a)} disabled={Boolean(ocupado)}>
                {ocupado === a.estado ? 'Guardando…' : a.texto}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <p className="nota-pie">Cotización {ETIQUETAS_ESTADO[c.estado].toLowerCase()}: ya no se puede editar ni cambiar de estado.</p>
      )}
    </section>
  );
}
