// Formatos para México. El dinero viaja en centavos (enteros) y solo se convierte aquí.

const mxn = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
const fechaCorta = new Intl.DateTimeFormat('es-MX', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC', // las fechas ya son del día de la CDMX: no convertir zona
});

export function dinero(centavos) {
  return mxn.format((centavos ?? 0) / 100);
}

// "2026-12-04" → "4 dic 2026"
export function fecha(texto) {
  if (!texto) return '';
  return fechaCorta.format(new Date(`${texto}T00:00:00Z`)).replace('.', '');
}

// "Hoy" en la CDMX como "AAAA-MM-DD" (para saber si una cotización ya venció).
export function hoyMx() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Mexico_City',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

// Cantidad capturada → número (0.01–9,999.99, máximo 2 decimales) o null.
export function leerCantidad(texto) {
  const limpio = String(texto ?? '').trim();
  if (!/^\d+(\.\d{1,2})?$/.test(limpio)) return null;
  const n = Number(limpio);
  return n >= 0.01 && n <= 9999.99 ? n : null;
}

// Texto capturado ("1,850.50", "$ 1850") → centavos, o null si no es un monto válido.
export function pesosACentavos(texto) {
  const limpio = String(texto ?? '').replace(/[$,\s]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(limpio)) return null;
  return Math.round(Number(limpio) * 100);
}

// Centavos → texto para un input ("1850.00").
export function centavosAPesos(centavos) {
  return centavos == null ? '' : (centavos / 100).toFixed(2);
}
