import { test } from 'node:test';
import assert from 'node:assert/strict';
import { puedeCambiar } from '../src/lib/estados.js';
import { decimal } from '../src/lib/validar.js';

test('transiciones permitidas', () => {
  assert.ok(puedeCambiar('BORRADOR', 'ENVIADA'));
  assert.ok(puedeCambiar('ENVIADA', 'ACEPTADA'));
  assert.ok(puedeCambiar('ENVIADA', 'RECHAZADA'));
  assert.ok(puedeCambiar('ENVIADA', 'BORRADOR'));
});

test('transiciones prohibidas', () => {
  assert.ok(!puedeCambiar('BORRADOR', 'ACEPTADA'));
  assert.ok(!puedeCambiar('ACEPTADA', 'BORRADOR'));
  assert.ok(!puedeCambiar('RECHAZADA', 'BORRADOR'));
  assert.ok(!puedeCambiar('ENVIADA', 'ENVIADA'));
  assert.ok(!puedeCambiar('INVENTADO', 'ENVIADA'));
});

test('validación de cantidades decimales', () => {
  const reglas = { requerido: true, min: 0.01, max: 9999.99 };
  const prueba = (valor) => {
    const errores = {};
    decimal(errores, { cantidad: valor }, 'cantidad', reglas);
    return errores.cantidad;
  };
  assert.equal(prueba(1.5), undefined);
  assert.equal(prueba('12.25'), undefined);
  assert.equal(prueba(0.3), undefined);
  assert.equal(prueba(1.555), 'Máximo 2 decimales.');
  assert.equal(prueba(0), 'Debe estar entre 0.01 y 9999.99.');
  assert.equal(prueba(10000), 'Debe estar entre 0.01 y 9999.99.');
  assert.equal(prueba('abc'), 'Debe ser un número.');
  assert.equal(prueba(undefined), 'Es obligatorio.');
});
