import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { Link, useNavegar } from '../components/Enlace.jsx';
import { api } from '../api.js';
import { calcularTotales } from '../lib/totales.js';
import { centavosAPesos, dinero, leerCantidad, pesosACentavos } from '../lib/formato.js';
import Campo from '../components/Campo.jsx';
import EstadoBadge from '../components/EstadoBadge.jsx';
import { ErrorCarga, Vacio } from '../components/Estados.jsx';
import { EsqueletoFormulario } from '../components/Esqueleto.jsx';
import Monto from '../components/Monto.jsx';
import { useEsperaVisible } from '../lib/espera.js';
import { prefiereMenosMovimiento } from '../lib/movimiento.js';

// Clave local para que React identifique cada partida aunque se quiten de en medio.
let ultimaClave = 0;
const nuevaClave = () => ++ultimaClave;

function leerEntero(texto, min, max) {
  const limpio = String(texto ?? '').trim();
  if (!/^\d+$/.test(limpio)) return null;
  const n = Number(limpio);
  return n >= min && n <= max ? n : null;
}

export default function CotizacionEditor() {
  const { id } = useParams();
  const esEdicion = Boolean(id);
  const navegar = useNavegar();

  const [carga, setCarga] = useState({ cargando: true, error: null, bloqueada: null });
  const [clientes, setClientes] = useState([]);
  const [servicios, setServicios] = useState([]);
  const [folio, setFolio] = useState('');

  const [clienteId, setClienteId] = useState('');
  const [partidas, setPartidas] = useState([]);
  const [servicioElegido, setServicioElegido] = useState('');
  const [descuento, setDescuento] = useState('0');
  const [vigencia, setVigencia] = useState('15');
  const [notas, setNotas] = useState('');

  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState('');
  const esqueleto = useEsperaVisible(carga.cargando);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    let vigente = true;
    Promise.all([api('/clientes'), api('/servicios'), esEdicion ? api(`/cotizaciones/${id}`) : null])
      .then(([listaClientes, listaServicios, cotizacion]) => {
        if (!vigente) return;
        setClientes(listaClientes);
        setServicios(listaServicios);
        if (cotizacion) {
          if (cotizacion.estado !== 'BORRADOR') {
            setCarga({ cargando: false, error: null, bloqueada: cotizacion });
            return;
          }
          setFolio(cotizacion.folio);
          setClienteId(String(cotizacion.cliente.id));
          setPartidas(
            cotizacion.partidas.map((p) => ({
              clave: nuevaClave(),
              servicioId: p.servicioId,
              descripcion: p.descripcion,
              unidad: p.unidad,
              cantidad: String(p.cantidad),
              precio: centavosAPesos(p.precioUnitario),
            })),
          );
          setDescuento(String(cotizacion.descuentoPct));
          setVigencia(String(cotizacion.vigenciaDias));
          setNotas(cotizacion.notas ?? '');
        }
        setCarga({ cargando: false, error: null, bloqueada: null });
      })
      .catch((error) => vigente && setCarga({ cargando: false, error, bloqueada: null }));
    return () => {
      vigente = false;
    };
  }, [id, esEdicion]);

  // Vista previa en vivo; lo inválido cuenta como 0 hasta que se corrija.
  const totales = useMemo(
    () =>
      calcularTotales(
        partidas.map((p) => ({ cantidad: leerCantidad(p.cantidad) ?? 0, precioUnitario: pesosACentavos(p.precio) ?? 0 })),
        leerEntero(descuento, 0, 100) ?? 0,
      ),
    [partidas, descuento],
  );

  function agregarPartida() {
    const s = servicios.find((x) => String(x.id) === servicioElegido);
    if (!s) return;
    setPartidas((lista) => [
      ...lista,
      {
        clave: nuevaClave(),
        servicioId: s.id,
        descripcion: s.nombre,
        unidad: s.unidad,
        cantidad: '1',
        precio: centavosAPesos(s.precioUnitario),
      },
    ]);
    setServicioElegido('');
    setErrores((e) => ({ ...e, partidas: undefined }));
  }

  // Al corregir un campo, su error desaparece.
  const limpiarError = (clave) => setErrores((e) => (e[clave] ? { ...e, [clave]: undefined } : e));

  const campoApi = { precio: 'precioUnitario' };
  const cambiarPartida = (clave, indice, campo) => (evento) => {
    setPartidas((lista) => lista.map((p) => (p.clave === clave ? { ...p, [campo]: evento.target.value } : p)));
    limpiarError(`partidas.${indice}.${campoApi[campo] || campo}`);
  };

  // Al quitar una partida, los errores por índice ya no corresponden: se limpian.
  // La tarjeta se colapsa y desvanece (180 ms) y luego sale del estado.
  function quitarPartida(clave) {
    const quitar = () => {
      setPartidas((lista) => lista.filter((p) => p.clave !== clave));
      setErrores({});
    };
    const elemento = document.querySelector(`[data-clave="${clave}"]`);
    if (!elemento?.animate || prefiereMenosMovimiento()) {
      quitar();
      return;
    }
    const alto = elemento.offsetHeight;
    elemento.style.overflow = 'hidden'; // solo mientras se colapsa (no recortar el foco antes)
    elemento
      .animate(
        [
          { height: `${alto}px`, opacity: 1, transform: 'translateX(0)' },
          { height: '0px', opacity: 0, transform: 'translateX(24px)', paddingTop: '0px', paddingBottom: '0px', borderWidth: '0px' },
        ],
        { duration: 180, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' },
      )
      .finished.then(quitar, quitar);
  }

  function validar() {
    const e = {};
    if (!clienteId) e.clienteId = 'Elige un cliente.';
    if (partidas.length === 0) e.partidas = 'Agrega al menos una partida.';
    partidas.forEach((p, i) => {
      if (!p.descripcion.trim()) e[`partidas.${i}.descripcion`] = 'Es obligatoria.';
      if (leerCantidad(p.cantidad) === null) e[`partidas.${i}.cantidad`] = 'De 0.01 a 9999.99, con punto decimal.';
      if (pesosACentavos(p.precio) === null) e[`partidas.${i}.precioUnitario`] = 'Monto no válido.';
    });
    if (leerEntero(descuento, 0, 100) === null) e.descuentoPct = 'Entero de 0 a 100.';
    if (leerEntero(vigencia, 1, 90) === null) e.vigenciaDias = 'De 1 a 90 días.';
    return e;
  }

  async function alGuardar(evento) {
    evento.preventDefault();
    setMensaje('');
    const locales = validar();
    if (Object.keys(locales).length) {
      setErrores(locales);
      setMensaje('Revisa los datos marcados.');
      return;
    }

    setGuardando(true);
    setErrores({});
    try {
      const guardada = await api(esEdicion ? `/cotizaciones/${id}` : '/cotizaciones', {
        metodo: esEdicion ? 'PUT' : 'POST',
        cuerpo: {
          clienteId: Number(clienteId),
          descuentoPct: leerEntero(descuento, 0, 100),
          vigenciaDias: leerEntero(vigencia, 1, 90),
          notas,
          partidas: partidas.map((p) => ({
            servicioId: p.servicioId,
            descripcion: p.descripcion,
            unidad: p.unidad,
            cantidad: leerCantidad(p.cantidad),
            precioUnitario: pesosACentavos(p.precio),
          })),
        },
      });
      navegar(`/cotizaciones/${guardada.id}`, { replace: true, viewTransition: true });
    } catch (err) {
      setErrores(err.campos || {});
      setMensaje(err.message);
      setGuardando(false);
    }
  }

  if (esqueleto) return <EsqueletoFormulario campos={4} />;
  if (carga.cargando) return null; // cargas rápidas: sin parpadeo de skeleton
  if (carga.error) return <ErrorCarga error={carga.error} />;
  if (carga.bloqueada) {
    const c = carga.bloqueada;
    return (
      <section>
        <div className="titulo-pagina">
          <h1>{c.folio}</h1>
          <EstadoBadge estado={c.estado} />
        </div>
        <Vacio texto="Solo se pueden editar cotizaciones en borrador. Si está enviada, primero regrésala a borrador desde el detalle.">
          <Link viewTransition to={`/cotizaciones/${c.id}`} className="boton boton-secundario">
            Ver detalle
          </Link>
        </Vacio>
      </section>
    );
  }

  return (
    <section className="con-barra">
      <div className="titulo-pagina">
        <h1>{esEdicion ? `Editar ${folio}` : 'Nueva cotización'}</h1>
      </div>

      <form id="form-cotizacion" onSubmit={alGuardar} noValidate className="pila">
        {/* ── Cliente */}
        <fieldset className="formulario">
          <legend>Cliente</legend>
          {clientes.length === 0 ? (
            <Vacio texto="Primero registra un cliente.">
              <Link viewTransition to="/clientes/nuevo" className="boton boton-secundario">
                + Nuevo cliente
              </Link>
            </Vacio>
          ) : (
            <Campo etiqueta="Cliente" obligatorio error={errores.clienteId}>
              {(p) => (
                <select {...p} value={clienteId} onChange={(e) => { setClienteId(e.target.value); limpiarError('clienteId'); }}>
                  <option value="">Elige un cliente…</option>
                  {clientes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              )}
            </Campo>
          )}
        </fieldset>

        {/* ── Partidas */}
        <fieldset className="formulario">
          <legend>Partidas</legend>

          {partidas.length > 0 && (
            <ol className="partidas">
              {partidas.map((p, i) => (
                <li key={p.clave} className="partida" data-clave={p.clave}>
                  <div className="partida-encabezado">
                    <span className="partida-numero">Partida {i + 1}</span>
                    <button type="button" className="boton-quitar" onClick={() => quitarPartida(p.clave)} aria-label={`Quitar partida ${i + 1}`}>
                      Quitar
                    </button>
                  </div>
                  <Campo etiqueta="Descripción" error={errores[`partidas.${i}.descripcion`]}>
                    {(a) => <textarea {...a} rows={2} value={p.descripcion} onChange={cambiarPartida(p.clave, i, 'descripcion')} maxLength={300} />}
                  </Campo>
                  <div className="partida-numeros">
                    <Campo etiqueta={`Cantidad (${p.unidad})`} error={errores[`partidas.${i}.cantidad`]}>
                      {(a) => <input {...a} inputMode="decimal" value={p.cantidad} onChange={cambiarPartida(p.clave, i, 'cantidad')} />}
                    </Campo>
                    <Campo etiqueta="Precio unitario" error={errores[`partidas.${i}.precioUnitario`]}>
                      {(a) => (
                        <div className="entrada-moneda">
                          <span aria-hidden="true">$</span>
                          <input {...a} inputMode="decimal" value={p.precio} onChange={cambiarPartida(p.clave, i, 'precio')} />
                        </div>
                      )}
                    </Campo>
                  </div>
                  <p className="partida-importe">
                    Importe <strong><Monto centavos={totales.importes[i]} /></strong>
                  </p>
                </li>
              ))}
            </ol>
          )}

          <div className="agregar-partida">
            <Campo etiqueta="Agregar servicio del catálogo" error={errores.partidas}>
              {(p) => (
                <select {...p} value={servicioElegido} onChange={(e) => setServicioElegido(e.target.value)}>
                  <option value="">Elige un servicio…</option>
                  {servicios.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nombre} · {dinero(s.precioUnitario)}/{s.unidad}
                    </option>
                  ))}
                </select>
              )}
            </Campo>
            <button type="button" className="boton boton-secundario" onClick={agregarPartida} disabled={!servicioElegido}>
              + Agregar
            </button>
          </div>
        </fieldset>

        {/* ── Condiciones y totales */}
        <fieldset className="formulario">
          <legend>Condiciones</legend>
          <div className="campos-en-linea campos-fijos">
            <Campo etiqueta="Descuento (%)" error={errores.descuentoPct}>
              {(p) => <input {...p} inputMode="numeric" value={descuento} onChange={(e) => { setDescuento(e.target.value); limpiarError('descuentoPct'); }} />}
            </Campo>
            <Campo etiqueta="Vigencia (días)" error={errores.vigenciaDias}>
              {(p) => <input {...p} inputMode="numeric" value={vigencia} onChange={(e) => { setVigencia(e.target.value); limpiarError('vigenciaDias'); }} />}
            </Campo>
          </div>
          <Campo etiqueta="Notas y condiciones" error={errores.notas} ayuda="Aparecen en el PDF. Ej.: tiempo de entrega, forma de pago.">
            {(p) => <textarea {...p} rows={3} value={notas} onChange={(e) => setNotas(e.target.value)} maxLength={1000} />}
          </Campo>

          <dl className="totales">
            <div>
              <dt>Subtotal</dt>
              <dd><Monto centavos={totales.subtotal} /></dd>
            </div>
            {totales.descuento > 0 && (
              <div>
                <dt>Descuento ({leerEntero(descuento, 0, 100)} %)</dt>
                <dd>-<Monto centavos={totales.descuento} /></dd>
              </div>
            )}
            <div>
              <dt>IVA 16 %</dt>
              <dd><Monto centavos={totales.iva} /></dd>
            </div>
            <div className="totales-total">
              <dt>Total</dt>
              <dd><Monto centavos={totales.total} /></dd>
            </div>
          </dl>
        </fieldset>

        {mensaje && (
          <p className="aviso aviso-error" role="alert">
            {mensaje}
          </p>
        )}

        <Link viewTransition to={esEdicion ? `/cotizaciones/${id}` : '/cotizaciones'} className="boton boton-secundario">
          Cancelar
        </Link>
      </form>

      {/* Barra fija con el total, siempre a la mano del pulgar */}
      <div className="barra-total">
        <div>
          <span className="barra-total-etiqueta">Total con IVA</span>
          <strong className="barra-total-monto"><Monto centavos={totales.total} /></strong>
        </div>
        <button type="submit" form="form-cotizacion" className="boton boton-primario" disabled={guardando}>
          {guardando ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
    </section>
  );
}
