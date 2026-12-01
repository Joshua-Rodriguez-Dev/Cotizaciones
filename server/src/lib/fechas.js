// Fechas de negocio como texto "AAAA-MM-DD", calculadas en la zona de la CDMX.
// Render corre en UTC: después de las 18:00 en la CDMX, en UTC ya es el día siguiente.

export const ZONA_HORARIA = 'America/Mexico_City';

// "Hoy" en la CDMX. `ahora` es opcional para poder probar.
export function hoyMx(ahora = new Date()) {
  // en-CA formatea como AAAA-MM-DD
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA_HORARIA,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(ahora);
}

// "AAAA-MM-DD" → Date a medianoche UTC (lo que Prisma espera para columnas @db.Date).
export function aFechaDb(texto) {
  return new Date(`${texto}T00:00:00.000Z`);
}

// Date de una columna @db.Date → "AAAA-MM-DD" (sin convertir de zona).
export function deFechaDb(fecha) {
  return fecha.toISOString().slice(0, 10);
}

export function sumarDias(texto, dias) {
  const d = aFechaDb(texto);
  d.setUTCDate(d.getUTCDate() + dias);
  return deFechaDb(d);
}

// Suma meses; si el día no existe en el mes destino, usa el último día (31 ene + 1 mes = 28/29 feb).
export function sumarMeses(texto, meses) {
  const d = aFechaDb(texto);
  const dia = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + meses);
  const ultimoDia = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(dia, ultimoDia));
  return deFechaDb(d);
}
