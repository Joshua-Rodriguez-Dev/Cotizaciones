import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hoyMx, sumarDias, sumarMeses, aFechaDb, deFechaDb } from '../src/lib/fechas.js';

test('hoy en CDMX aunque en UTC ya sea mañana', () => {
  // 2 dic 02:00 UTC = 1 dic 20:00 en la CDMX (UTC-6)
  assert.equal(hoyMx(new Date('2026-12-02T02:00:00Z')), '2026-12-01');
  assert.equal(hoyMx(new Date('2026-12-02T07:00:00Z')), '2026-12-02');
});

test('ida y vuelta con columnas @db.Date sin correr el día', () => {
  assert.equal(deFechaDb(aFechaDb('2026-12-01')), '2026-12-01');
});

test('sumar días (vigencia)', () => {
  assert.equal(sumarDias('2026-12-01', 15), '2026-12-16');
  assert.equal(sumarDias('2026-12-25', 15), '2027-01-09');
});

test('sumar meses respeta fin de mes', () => {
  assert.equal(sumarMeses('2026-06-15', 6), '2026-12-15');
  assert.equal(sumarMeses('2027-01-31', 1), '2027-02-28');
  assert.equal(sumarMeses('2026-12-01', -3), '2026-09-01');
});
