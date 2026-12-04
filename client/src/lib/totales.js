// ESPEJO de server/src/lib/totales.js (solo para la vista previa en vivo).
// La fuente de verdad es el servidor: si cambias uno, cambia el otro y corre `npm test` en server/.

export const IVA_TASA = 0.16;

// cantidad: número con hasta 2 decimales; precioUnitario: centavos.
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
