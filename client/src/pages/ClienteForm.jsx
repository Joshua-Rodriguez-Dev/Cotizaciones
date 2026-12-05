import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { Link, useNavegar } from '../components/Enlace.jsx';
import { api } from '../api.js';
import Campo from '../components/Campo.jsx';
import { ErrorCarga } from '../components/Estados.jsx';
import { EsqueletoFormulario } from '../components/Esqueleto.jsx';
import { useEsperaVisible } from '../lib/espera.js';

const VACIO = { nombre: '', contacto: '', telefono: '', email: '', rfc: '', direccion: '', notas: '' };

export default function ClienteForm() {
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
    api(`/clientes/${id}`)
      .then((c) => {
        if (!vigente) return;
        // null → '' para los inputs controlados
        setValores(Object.fromEntries(Object.keys(VACIO).map((k) => [k, c[k] ?? ''])));
        setCargando(false);
      })
      .catch((err) => vigente && (setErrorCarga(err), setCargando(false)));
    return () => {
      vigente = false;
    };
  }, [id, esEdicion]);

  const cambiar = (campo) => (e) => {
    setValores((v) => ({ ...v, [campo]: e.target.value }));
    setErrores((previos) => (previos[campo] ? { ...previos, [campo]: undefined } : previos));
  };

  async function alGuardar(evento) {
    evento.preventDefault();
    if (!valores.nombre.trim()) {
      setErrores({ nombre: 'Es obligatorio.' });
      return;
    }
    setGuardando(true);
    setErrores({});
    setMensaje('');
    try {
      await api(esEdicion ? `/clientes/${id}` : '/clientes', {
        metodo: esEdicion ? 'PUT' : 'POST',
        cuerpo: valores,
      });
      navegar('/clientes', { viewTransition: true });
    } catch (err) {
      setErrores(err.campos || {});
      setMensaje(err.message);
      setGuardando(false);
    }
  }

  if (esqueleto) return <EsqueletoFormulario campos={7} />;
  if (cargando) return null; // cargas rápidas: sin parpadeo de skeleton
  if (errorCarga) return <ErrorCarga error={errorCarga} />;

  return (
    <section>
      <div className="titulo-pagina">
        <h1>{esEdicion ? 'Editar cliente' : 'Nuevo cliente'}</h1>
      </div>

      <form className="formulario" onSubmit={alGuardar} noValidate>
        <Campo etiqueta="Nombre o razón social" obligatorio error={errores.nombre}>
          {(p) => <input {...p} value={valores.nombre} onChange={cambiar('nombre')} maxLength={120} autoComplete="organization" />}
        </Campo>
        <Campo etiqueta="Persona de contacto" error={errores.contacto}>
          {(p) => <input {...p} value={valores.contacto} onChange={cambiar('contacto')} maxLength={120} autoComplete="name" />}
        </Campo>
        <Campo etiqueta="Teléfono" error={errores.telefono}>
          {(p) => <input {...p} type="tel" inputMode="tel" value={valores.telefono} onChange={cambiar('telefono')} maxLength={20} autoComplete="tel" />}
        </Campo>
        <Campo etiqueta="Correo" error={errores.email}>
          {(p) => <input {...p} type="email" inputMode="email" value={valores.email} onChange={cambiar('email')} maxLength={120} autoComplete="email" autoCapitalize="none" />}
        </Campo>
        <Campo etiqueta="RFC" error={errores.rfc}>
          {(p) => <input {...p} value={valores.rfc} onChange={cambiar('rfc')} maxLength={13} autoCapitalize="characters" />}
        </Campo>
        <Campo etiqueta="Dirección" error={errores.direccion}>
          {(p) => <input {...p} value={valores.direccion} onChange={cambiar('direccion')} maxLength={250} autoComplete="street-address" />}
        </Campo>
        <Campo etiqueta="Notas" error={errores.notas}>
          {(p) => <textarea {...p} rows={3} value={valores.notas} onChange={cambiar('notas')} maxLength={2000} />}
        </Campo>

        {mensaje && (
          <p className="aviso aviso-error" role="alert">
            {mensaje}
          </p>
        )}

        <div className="acciones-formulario">
          <Link viewTransition to="/clientes" className="boton boton-secundario">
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
