// Cálculo oficial de una cotización. Fuente de verdad (ver docs/DISENO.md §3.4).
// Todo en centavos (enteros). client/src/lib/totales.js es un espejo: mantenlos iguales.

export const IVA_TASA = 0.16;

// cantidad: número con hasta 2 decimales; precioUnitario: centavos.
// La cantidad se pasa a centésimas enteras para evitar errores de punto flotante.
export function calcularImporte(cantidad, precioUnitario) {
  const centesimas = Math.round(Number(cantidad) * 100);
  return Math.round((centesimas * precioUnitario) / 100);
}

// partidas: [{ cantidad, precioUnitario }], descuentoPct: entero 0–100.
export function calcularTotales(partidas, descuentoPct = 0) {
  const importes = partidas.map((p) => calcularImporte(p.cantidad, p.precioUnitario));
  const subtotal = importes.reduce((suma, i) => suma + i, 0);
  const descuento = Math.round((subtotal * descuentoPct) / 100);
  const base = subtotal - descuento;
  const iva = Math.round(base * IVA_TASA);
  const total = base + iva;
  return { importes, subtotal, descuento, iva, total };
}
