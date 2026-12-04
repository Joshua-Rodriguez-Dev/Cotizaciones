// Cliente de la API: agrega el token, convierte errores a ErrorApi y avisa si la sesión expira.
const BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const CLAVE_TOKEN = 'cotizador.token';

export class ErrorApi extends Error {
  constructor(estado, mensaje, campos = {}) {
    super(mensaje);
    this.estado = estado;
    this.campos = campos;
  }
}

// localStorage puede fallar (modo privado, almacenamiento bloqueado): nunca romper la app por eso.
export function leerToken() {
  try {
    return localStorage.getItem(CLAVE_TOKEN);
  } catch {
    return null;
  }
}

export function guardarToken(token) {
  try {
    if (token) localStorage.setItem(CLAVE_TOKEN, token);
    else localStorage.removeItem(CLAVE_TOKEN);
  } catch {
    // sin almacenamiento: la sesión dura lo que dure la pestaña
  }
}

let alExpirarSesion = () => {};
export function cuandoExpireSesion(fn) {
  alExpirarSesion = fn;
}

export async function api(ruta, { metodo = 'GET', cuerpo, comoBlob = false } = {}) {
  const token = leerToken();
  let respuesta;
  try {
    respuesta = await fetch(`${BASE}/api${ruta}`, {
      method: metodo,
      headers: {
        ...(cuerpo !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
    });
  } catch {
    throw new ErrorApi(0, 'No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo.');
  }

  if (respuesta.status === 401 && ruta !== '/auth/login') {
    guardarToken(null);
    alExpirarSesion();
  }

  if (!respuesta.ok) {
    let datos = {};
    try {
      datos = await respuesta.json();
    } catch {
      // respuesta sin JSON (p. ej. error del proxy)
    }
    throw new ErrorApi(respuesta.status, datos.error || 'Ocurrió un error inesperado. Intenta de nuevo.', datos.campos);
  }

  return comoBlob ? respuesta.blob() : respuesta.json();
}
