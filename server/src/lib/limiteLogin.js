// Límite de intentos fallidos de login por IP, en memoria (suficiente para una sola instancia).
const MAX_INTENTOS = 5;
const VENTANA_MS = 15 * 60 * 1000;

const intentos = new Map(); // ip → { fallidos, desde }

function vigente(ip, ahora) {
  const registro = intentos.get(ip);
  if (!registro) return null;
  if (ahora - registro.desde > VENTANA_MS) {
    intentos.delete(ip);
    return null;
  }
  return registro;
}

export function estaBloqueado(ip, ahora = Date.now()) {
  const registro = vigente(ip, ahora);
  return Boolean(registro && registro.fallidos >= MAX_INTENTOS);
}

export function registrarFallo(ip, ahora = Date.now()) {
  const registro = vigente(ip, ahora) || { fallidos: 0, desde: ahora };
  registro.fallidos += 1;
  intentos.set(ip, registro);
}

export function limpiar(ip) {
  intentos.delete(ip);
}
