import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { Link, useNavegar } from '../components/Enlace.jsx';
import { api } from '../api.js';
import { centavosAPesos, pesosACentavos } from '../lib/formato.js';
import Campo from '../components/Campo.jsx';
import { ErrorCarga } from '../components/Estados.jsx';
import { EsqueletoFormulario } from '../components/Esqueleto.jsx';
import { useEsperaVisible } from '../lib/espera.js';

const UNIDADES = ['servicio', 'hora', 'pieza', 'metro', 'lote'];
const VACIO = { nombre: '', descripcion: '', unidad: 'servicio', precio: '', activo: true };

export default function ServicioForm() {
  const { id } = useParams();
  const esEdicion = Boolean(id);
  const navegar = useNavegar();

  const [valores, setValores] = useState(VACIO);
  const [cargando, setCargando] = useState(esEdicion);
  const [errorCarga, setErrorCarga] = useState(null);
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState('');
  const [guardando, setGuardando] = useState(false);
  const esqueleto = useEsperaVisible(cargando);

  useEffect(() => {
    if (!esEdicion) return;
    let vigente = true;
    api(`/servicios/${id}`)
      .then((s) => {
        if (!vigente) return;
        setValores({
          nombre: s.nombre,
          descripcion: s.descripcion ?? '',
          unidad: s.unidad,
          precio: centavosAPesos(s.precioUnitario),
          activo: s.activo,
        });
        setCargando(false);
      })
      .catch((err) => vigente && (setErrorCarga(err), setCargando(false)));
    return () => {
      vigente = false;
    };
  }, [id, esEdicion]);

  const cambiar = (campo) => (e) => {
    setValores((v) => ({ ...v, [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
    const clave = campo === 'precio' ? 'precioUnitario' : campo; // nombre del campo en la API
    setErrores((previos) => (previos[clave] ? { ...previos, [clave]: undefined } : previos));
  };

  async function alGuardar(evento) {
    evento.preventDefault();
    const precioUnitario = pesosACentavos(valores.precio);
    const locales = {};
    if (!valores.nombre.trim()) locales.nombre = 'Es obligatorio.';
    if (precioUnitario === null) locales.precioUnitario = 'Escribe un monto válido, por ejemplo 1850 o 1850.50.';
    if (Object.keys(locales).length) {
      setErrores(locales);
      return;
    }

    setGuardando(true);
    setErrores({});
    setMensaje('');
    try {
      await api(esEdicion ? `/servicios/${id}` : '/servicios', {
        metodo: esEdicion ? 'PUT' : 'POST',
        cuerpo: {
          nombre: valores.nombre,
          descripcion: valores.descripcion,
          unidad: valores.unidad,
          precioUnitario,
          activo: valores.activo,
        },
      });
      navegar('/servicios', { viewTransition: true });
    } catch (err) {
      setErrores(err.campos || {});
      setMensaje(err.message);
      setGuardando(false);
    }
  }

  if (esqueleto) return <EsqueletoFormulario campos={4} />;
  if (cargando) return null; // cargas rápidas: sin parpadeo de skeleton
  if (errorCarga) return <ErrorCarga error={errorCarga} />;

  return (
    <section>
      <div className="titulo-pagina">
        <h1>{esEdicion ? 'Editar servicio' : 'Nuevo servicio'}</h1>
      </div>

      <form className="formulario" onSubmit={alGuardar} noValidate>
        <Campo etiqueta="Nombre" obligatorio error={errores.nombre}>
          {(p) => <input {...p} value={valores.nombre} onChange={cambiar('nombre')} maxLength={120} />}
        </Campo>
        <Campo etiqueta="Descripción" error={errores.descripcion}>
          {(p) => <textarea {...p} rows={2} value={valores.descripcion} onChange={cambiar('descripcion')} maxLength={300} />}
        </Campo>
        <div className="campos-en-linea">
          <Campo etiqueta="Unidad" obligatorio error={errores.unidad}>
            {(p) => (
              <select {...p} value={valores.unidad} onChange={cambiar('unidad')}>
                {UNIDADES.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            )}
          </Campo>
          <Campo etiqueta="Precio unitario (MXN)" obligatorio error={errores.precioUnitario} ayuda="Sin IVA">
            {(p) => (
              <div className="entrada-moneda">
                <span aria-hidden="true">$</span>
                <input {...p} inputMode="decimal" value={valores.precio} onChange={cambiar('precio')} placeholder="0.00" />
              </div>
            )}
          </Campo>
        </div>
        <label className="interruptor">
          <input type="checkbox" checked={valores.activo} onChange={cambiar('activo')} />
          <span>Activo (aparece al cotizar)</span>
        </label>

        {mensaje && (
          <p className="aviso aviso-error" role="alert">
            {mensaje}
          </p>
        )}

        <div className="acciones-formulario">
          <Link viewTransition to="/servicios" className="boton boton-secundario">
            Cancelar
          </Link>
          <button type="submit" className="boton boton-primario" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </form>
    </section>
  );
}
