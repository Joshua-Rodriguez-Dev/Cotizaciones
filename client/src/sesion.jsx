import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, cuandoExpireSesion, guardarToken, leerToken } from './api.js';

const ContextoSesion = createContext(null);

// estado: 'verificando' | 'activa' | 'inactiva'
export function ProveedorSesion({ children }) {
  const [estado, setEstado] = useState(() => (leerToken() ? 'verificando' : 'inactiva'));
  const [usuario, setUsuario] = useState(null);

  // Al abrir la app, confirmar que el token guardado siga vigente.
  useEffect(() => {
    if (estado !== 'verificando') return;
    let cancelado = false;
    api('/auth/sesion')
      .then((datos) => {
        if (cancelado) return;
        setUsuario(datos.usuario);
        setEstado('activa');
      })
      .catch(() => {
        if (!cancelado) setEstado('inactiva');
      });
    return () => {
      cancelado = true;
    };
  }, [estado]);

  // Cualquier 401 de la API cierra la sesión.
  useEffect(() => {
    cuandoExpireSesion(() => {
      setUsuario(null);
      setEstado('inactiva');
    });
  }, []);

  const entrar = useCallback(async (nombre, contrasena) => {
    const datos = await api('/auth/login', { metodo: 'POST', cuerpo: { usuario: nombre, contrasena } });
    guardarToken(datos.token);
    setUsuario(datos.usuario);
    setEstado('activa');
  }, []);

  const salir = useCallback(() => {
    guardarToken(null);
    setUsuario(null);
    setEstado('inactiva');
  }, []);

  return <ContextoSesion.Provider value={{ estado, usuario, entrar, salir }}>{children}</ContextoSesion.Provider>;
}

export function useSesion() {
  return useContext(ContextoSesion);
}
