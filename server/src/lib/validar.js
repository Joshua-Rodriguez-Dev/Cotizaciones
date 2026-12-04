// Validaciones pequeñas sin librerías. Cada función devuelve el valor limpio
// o agrega un mensaje en `errores[campo]`. Al final se llama a `revisar(errores)`.
import { ErrorHttp } from '../middleware/errores.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function texto(errores, cuerpo, campo, { requerido = false, max = 255 } = {}) {
  const valor = cuerpo[campo];
  if (valor === undefined || valor === null || String(valor).trim() === '') {
    if (requerido) errores[campo] = 'Es obligatorio.';
    return null;
  }
  if (typeof valor !== 'string') {
    errores[campo] = 'Debe ser texto.';
    return null;
  }
  const limpio = valor.trim();
  if (limpio.length > max) errores[campo] = `Máximo ${max} caracteres.`;
  return limpio;
}

export function email(errores, cuerpo, campo) {
  const valor = texto(errores, cuerpo, campo, { max: 120 });
  if (valor && !EMAIL.test(valor)) errores[campo] = 'Correo no válido.';
  return valor ? valor.toLowerCase() : null;
}

export function entero(errores, cuerpo, campo, { requerido = false, min, max, porDefecto } = {}) {
  const valor = cuerpo[campo];
  if (valor === undefined || valor === null || valor === '') {
    if (requerido) errores[campo] = 'Es obligatorio.';
    return porDefecto ?? null;
  }
  const n = Number(valor);
  if (!Number.isInteger(n)) {
    errores[campo] = 'Debe ser un número entero.';
    return null;
  }
  if ((min !== undefined && n < min) || (max !== undefined && n > max)) {
    errores[campo] = `Debe estar entre ${min} y ${max}.`;
  }
  return n;
}

// Número con hasta `decimales` decimales (ej. cantidades: 1.5 horas).
export function decimal(errores, cuerpo, campo, { requerido = false, min, max, decimales = 2 } = {}) {
  const valor = cuerpo[campo];
  if (valor === undefined || valor === null || valor === '') {
    if (requerido) errores[campo] = 'Es obligatorio.';
    return null;
  }
  const n = Number(valor);
  if (typeof valor === 'boolean' || !Number.isFinite(n)) {
    errores[campo] = 'Debe ser un número.';
    return null;
  }
  const factor = 10 ** decimales;
  if (Math.abs(Math.round(n * factor) - n * factor) > 1e-6) {
    errores[campo] = `Máximo ${decimales} decimales.`;
  } else if (n < min || n > max) {
    errores[campo] = `Debe estar entre ${min} y ${max}.`;
  }
  return n;
}

export function booleano(errores, cuerpo, campo, porDefecto) {
  const valor = cuerpo[campo];
  if (valor === undefined) return porDefecto;
  if (typeof valor !== 'boolean') {
    errores[campo] = 'Debe ser verdadero o falso.';
    return porDefecto;
  }
  return valor;
}

export function unoDe(errores, cuerpo, campo, opciones, { requerido = false } = {}) {
  const valor = cuerpo[campo];
  if (valor === undefined || valor === null || valor === '') {
    if (requerido) errores[campo] = 'Es obligatorio.';
    return null;
  }
  if (!opciones.includes(valor)) errores[campo] = `Debe ser uno de: ${opciones.join(', ')}.`;
  return valor;
}

export function revisar(errores) {
  if (Object.keys(errores).length > 0) {
    throw new ErrorHttp(400, 'Revisa los datos marcados.', errores);
  }
}

// :id de la URL → entero positivo o 404
export function idDeRuta(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new ErrorHttp(404, 'No se encontró el registro.');
  return id;
}
