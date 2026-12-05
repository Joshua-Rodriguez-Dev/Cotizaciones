// PDF de una cotización con pdfkit (docs/DISENO.md §5.2). Tamaño carta.
// Recibe la cotización ya en formato de la API (aRespuesta) y devuelve un Buffer.
// Nota: las fuentes estándar (Helvetica) usan WinAnsi: acentos y ñ sí; caracteres
// como "−" (menos tipográfico) no. Usar "-" normal.
import PDFDocument from 'pdfkit';
import { empresa } from '../empresa.js';
import { ETIQUETAS } from '../lib/estados.js';

// Paleta "Acero nocturno" (docs/REDISENO.md §2.2): acero de marca + acento cobre.
const ACENTO = '#1F4E79';
const COBRE = '#9A5A2B';
const TEXTO = '#1A1A1A';
const GRIS = '#555555';
const LINEA = '#D0D7DE';
const FONDO_FILA = '#F4F6F8';
const ALTO_PIE = 30;

const mxn = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
const numero = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 });
const fechaLarga = new Intl.DateTimeFormat('es-MX', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC', // las fechas ya vienen como día de la CDMX; no convertir zona
});

const dinero = (centavos) => mxn.format(centavos / 100);
const fecha = (texto) => fechaLarga.format(new Date(`${texto}T00:00:00Z`));

// Anchos que suman 512 pt (carta 612 pt − márgenes de 50).
const COLUMNAS = [
  { titulo: '#', ancho: 24, alinear: 'left' },
  { titulo: 'Descripción', ancho: 218, alinear: 'left' },
  { titulo: 'Cant.', ancho: 50, alinear: 'right' },
  { titulo: 'Unidad', ancho: 60, alinear: 'left' },
  { titulo: 'P. unitario', ancho: 80, alinear: 'right' },
  { titulo: 'Importe', ancho: 80, alinear: 'right' },
];
const RELLENO = 4;

export function generarPdfCotizacion(cotizacion) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'LETTER',
      margin: 50,
      bufferPages: true, // para escribir "Página X de Y" al final
      info: { Title: `Cotización ${cotizacion.folio}`, Author: empresa.nombre },
    });
    const partes = [];
    doc.on('data', (parte) => partes.push(parte));
    doc.on('end', () => resolve(Buffer.concat(partes)));
    doc.on('error', reject);

    try {
      dibujar(doc, cotizacion);
      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

function dibujar(doc, c) {
  const izq = doc.page.margins.left;
  const ancho = doc.page.width - izq - doc.page.margins.right;
  const limite = () => doc.page.height - doc.page.margins.bottom - ALTO_PIE;
  const nuevaPagina = () => {
    doc.addPage();
    return doc.page.margins.top;
  };

  // ── Encabezado: emisor a la izquierda, datos de la cotización a la derecha
  const top = doc.page.margins.top;
  doc.fillColor(ACENTO).font('Helvetica-Bold').fontSize(13).text(empresa.nombre, izq, top, { width: 300 });
  doc.moveDown(0.2).fillColor(GRIS).font('Helvetica').fontSize(9);
  doc.text(`RFC: ${empresa.rfc}`, { width: 300 });
  doc.text(empresa.direccion, { width: 300 });
  doc.text(`Tel. ${empresa.telefono} · ${empresa.email}`, { width: 300 });
  const finIzq = doc.y;

  const xDer = izq + ancho - 200;
  const der = { width: 200, align: 'right' };
  doc.fillColor(ACENTO).font('Helvetica-Bold').fontSize(20).text('COTIZACIÓN', xDer, top, der);
  doc.fillColor(TEXTO).fontSize(11).text(c.folio, der);
  doc.moveDown(0.3).font('Helvetica').fontSize(9).fillColor(GRIS);
  doc.text(`Fecha: ${fecha(c.fecha)}`, der);
  doc.text(`Vigente hasta: ${fecha(c.vigenteHasta)} (${c.vigenciaDias} días)`, der);
  doc.text(`Estado: ${ETIQUETAS[c.estado]}`, der);

  let y = Math.max(finIzq, doc.y) + 12;
  doc.moveTo(izq, y).lineTo(izq + ancho, y).lineWidth(1.5).strokeColor(ACENTO).stroke();
  doc.moveTo(izq, y + 3).lineTo(izq + 72, y + 3).lineWidth(1.5).strokeColor(COBRE).stroke(); // acento cobre
  y += 14;

  // ── Cliente
  doc.fillColor(COBRE).font('Helvetica-Bold').fontSize(9).text('CLIENTE', izq, y);
  doc.fillColor(TEXTO).fontSize(11).text(c.cliente.nombre, { width: ancho });
  doc.font('Helvetica').fontSize(9).fillColor(GRIS);
  const lineasCliente = [
    c.cliente.contacto && `Atención: ${c.cliente.contacto}`,
    c.cliente.rfc && `RFC: ${c.cliente.rfc}`,
    c.cliente.direccion,
    [c.cliente.telefono && `Tel. ${c.cliente.telefono}`, c.cliente.email].filter(Boolean).join(' · '),
  ].filter(Boolean);
  for (const linea of lineasCliente) doc.text(linea, { width: ancho });
  y = doc.y + 16;

  // ── Tabla de partidas
  const encabezadoTabla = (yInicio) => {
    doc.rect(izq, yInicio, ancho, 20).fill(ACENTO);
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(9);
    let x = izq;
    for (const col of COLUMNAS) {
      doc.text(col.titulo, x + RELLENO, yInicio + 6, { width: col.ancho - RELLENO * 2, align: col.alinear });
      x += col.ancho;
    }
    return yInicio + 20;
  };

  y = encabezadoTabla(y);
  c.partidas.forEach((p, i) => {
    const valores = [
      String(i + 1),
      p.descripcion,
      numero.format(p.cantidad),
      p.unidad,
      dinero(p.precioUnitario),
      dinero(p.importe),
    ];
    doc.font('Helvetica').fontSize(9);
    const alto =
      Math.max(...valores.map((v, j) => doc.heightOfString(v, { width: COLUMNAS[j].ancho - RELLENO * 2 }))) +
      RELLENO * 2;

    if (y + alto > limite()) y = encabezadoTabla(nuevaPagina());
    if (i % 2 === 1) doc.rect(izq, y, ancho, alto).fill(FONDO_FILA);

    doc.fillColor(TEXTO).font('Helvetica').fontSize(9);
    let x = izq;
    valores.forEach((v, j) => {
      doc.text(v, x + RELLENO, y + RELLENO, { width: COLUMNAS[j].ancho - RELLENO * 2, align: COLUMNAS[j].alinear });
      x += COLUMNAS[j].ancho;
    });
    y += alto;
  });
  doc.moveTo(izq, y).lineTo(izq + ancho, y).lineWidth(0.5).strokeColor(LINEA).stroke();

  // ── Totales
  const filas = [['Subtotal', dinero(c.subtotal)]];
  if (c.descuento > 0) filas.push([`Descuento (${c.descuentoPct} %)`, `-${dinero(c.descuento)}`]);
  filas.push(['IVA 16 %', dinero(c.iva)]);

  const altoTotales = filas.length * 16 + 30;
  if (y + 10 + altoTotales > limite()) y = nuevaPagina();
  y += 10;
  const xTot = izq + ancho - 220;
  for (const [etiqueta, valor] of filas) {
    doc.font('Helvetica').fontSize(9).fillColor(GRIS).text(etiqueta, xTot, y, { width: 126, align: 'right' });
    doc.fillColor(TEXTO).text(valor, xTot + 130, y, { width: 86, align: 'right' });
    y += 16;
  }
  doc.rect(xTot, y, 220, 24).fill(ACENTO);
  doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(11);
  doc.text('Total MXN', xTot, y + 7, { width: 126, align: 'right' });
  doc.text(dinero(c.total), xTot + 130, y + 7, { width: 86, align: 'right' });
  y += 40;

  // ── Notas y condiciones
  const condiciones = [
    c.notas,
    'Precios en pesos mexicanos (MXN). Los precios unitarios no incluyen IVA.',
    `Esta cotización es válida hasta el ${fecha(c.vigenteHasta)}.`,
  ].filter(Boolean);
  doc.font('Helvetica').fontSize(9);
  const altoNotas = 16 + condiciones.reduce((suma, t) => suma + doc.heightOfString(t, { width: ancho }) + 2, 0);
  if (y + altoNotas > limite()) y = nuevaPagina();
  doc.fillColor(COBRE).font('Helvetica-Bold').fontSize(9).text('NOTAS Y CONDICIONES', izq, y);
  doc.moveDown(0.3).fillColor(GRIS).font('Helvetica');
  for (const t of condiciones) doc.text(t, { width: ancho, paragraphGap: 2 });

  // ── Marca de agua y pie en cada página
  const paginas = doc.bufferedPageRange();
  for (let i = 0; i < paginas.count; i++) {
    doc.switchToPage(paginas.start + i);
    const margenInferior = doc.page.margins.bottom;
    doc.page.margins.bottom = 0; // permite escribir en el margen sin crear otra página

    if (c.estado === 'BORRADOR') {
      doc.save();
      doc.rotate(-35, { origin: [doc.page.width / 2, doc.page.height / 2] });
      doc.font('Helvetica-Bold').fontSize(100).fillColor('#C00000').fillOpacity(0.07);
      // Caja más ancha que la página para que la palabra nunca se parta en dos renglones.
      doc.text('BORRADOR', -150, doc.page.height / 2 - 50, { width: doc.page.width + 300, align: 'center', lineBreak: false });
      doc.restore();
    }

    doc.font('Helvetica').fontSize(8).fillColor(GRIS).fillOpacity(1);
    doc.text(
      `Documento de demostración: datos ficticios · Página ${i + 1} de ${paginas.count}`,
      izq,
      doc.page.height - 35,
      { width: ancho, align: 'center', lineBreak: false },
    );
    doc.page.margins.bottom = margenInferior;
  }
}
