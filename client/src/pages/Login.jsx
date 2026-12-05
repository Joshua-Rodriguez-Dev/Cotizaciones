import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router';
import { Link } from '../components/Enlace.jsx';
import { api } from '../api.js';
import { useSesion } from '../sesion.jsx';

// El servidor gratuito "duerme" tras ~15 min: al abrir el login lo despertamos
// y, si tarda, explicamos por qué.
function useServidorDespierto() {
  const [estado, setEstado] = useState('consultando'); // consultando | lento | listo | sin-conexion
  useEffect(() => {
    let vigente = true;
    const aviso = setTimeout(() => vigente && setEstado((e) => (e === 'consultando' ? 'lento' : e)), 2500);
    api('/salud')
      .then(() => vigente && setEstado('listo'))
      .catch(() => vigente && setEstado('sin-conexion'));
    return () => {
      vigente = false;
      clearTimeout(aviso);
    };
  }, []);
  return estado;
}

export default function Login() {
  const { estado: sesion, entrar } = useSesion();
  const ubicacion = useLocation();
  const servidor = useServidorDespierto();
  const [usuario, setUsuario] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (sesion === 'activa') {
    const destino = ubicacion.state?.desde?.pathname || '/cotizaciones';
    return <Navigate to={destino} replace />;
  }

  async function alEnviar(evento) {
    evento.preventDefault();
    setError('');
    setEnviando(true);
    try {
      await entrar(usuario.trim(), contrasena);
    } catch (err) {
      setError(err.message);
      setEnviando(false);
    }
  }

  return (
    <main className="login">
      <div className="login-tarjeta">
        <div className="login-marca">
          <span className="logo logo-grande" aria-hidden="true">C</span>
          <h1>Cotizador</h1>
          <p>Cotizaciones para negocios de servicios</p>
        </div>

        {servidor === 'lento' && (
          <p className="aviso" role="status">
            <span className="girador girador-chico" aria-hidden="true" /> Despertando el servidor, puede tardar hasta un
            minuto la primera vez…
          </p>
        )}
        {servidor === 'sin-conexion' && (
          <p className="aviso aviso-error" role="alert">
            No se pudo conectar con el servidor. Revisa tu conexión y recarga la página.
          </p>
        )}

        <form onSubmit={alEnviar} noValidate>
          <div className="campo">
            <label htmlFor="usuario">Usuario</label>
            <input
              id="usuario"
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              required
            />
          </div>
          <div className="campo">
            <label htmlFor="contrasena">Contraseña</label>
            <input
              id="contrasena"
              type="password"
              value={contrasena}
              onChange={(e) => setContrasena(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>
          {error && (
            <p className="campo-error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="boton boton-primario boton-bloque" disabled={enviando || !usuario || !contrasena}>
            {enviando ? 'Entrando…' : 'Entrar'}
          </button>
        </form>

        <p className="login-nota">
          Demo de portafolio. Todos los negocios, personas, teléfonos y precios son <strong>ficticios</strong>.
        </p>
      </div>
      <Link viewTransition to="/" className="login-volver">
        ← Volver al inicio
      </Link>
    </main>
  );
}
