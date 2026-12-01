import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcularImporte, calcularTotales } from '../src/lib/totales.js';

test('ejemplo de DISENO.md §3.4: total $6,525.00', () => {
  const r = calcularTotales(
    [
      { cantidad: 2, precioUnitario: 185000 },
      { cantidad: 1, precioUnitario: 255000 },
    ],
    10,
  );
  assert.deepEqual(r, {
    importes: [370000, 255000],
    subtotal: 625000,
    descuento: 62500,
    iva: 90000,
    total: 652500,
  });
});

test('sin descuento', () => {
  const r = calcularTotales([{ cantidad: 1, precioUnitario: 100000 }]);
  assert.equal(r.descuento, 0);
  assert.equal(r.iva, 16000);
  assert.equal(r.total, 116000);
});

test('cantidades decimales', () => {
  assert.equal(calcularImporte(1.5, 65000), 97500);
  assert.equal(calcularImporte('12.5', 4590), 57375);
  // 0.1 * 3 en flotante es 0.30000000000000004; no debe afectar
  assert.equal(calcularImporte(0.3, 100), 30);
});

test('redondeo al centavo', () => {
  // 0.33 × $0.10 = 3.3 centavos → 3
  assert.equal(calcularImporte(0.33, 10), 3);
  // IVA de $0.03 base = 0.48 centavos → 0
  const r = calcularTotales([{ cantidad: 1, precioUnitario: 3 }]);
  assert.equal(r.iva, 0);
  assert.equal(r.total, 3);
  // descuento de 15% sobre 333 centavos = 49.95 → 50
  assert.equal(calcularTotales([{ cantidad: 1, precioUnitario: 333 }], 15).descuento, 50);
});

test('100 % de descuento deja total en cero', () => {
  const r = calcularTotales([{ cantidad: 3, precioUnitario: 185000 }], 100);
  assert.equal(r.total, 0);
});
