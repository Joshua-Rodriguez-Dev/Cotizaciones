import { Router } from 'express';
import { prisma } from '../db.js';
import { texto, entero, decimal, unoDe, revisar, idDeRuta } from '../lib/validar.js';
import { calcularTotales } from '../lib/totales.js';
import { hoyMx, aFechaDb, deFechaDb, sumarDias } from '../lib/fechas.js';
import { ESTADOS, puedeCambiar, ETIQUETAS } from '../lib/estados.js';
import { ErrorHttp } from '../middleware/errores.js';
import { generarPdfCotizacion } from '../pdf/cotizacionPdf.js';

export const rutasCotizaciones = Router();

const MAX_PARTIDAS = 50;
const MAX_TOTAL = 2_000_000_000; // centavos = $20,000,000.00 (límite de Int de 32 bits)
const MAX_ID = 2_147_483_647;

const incluirCompleta = {
  cliente: {
    select: { id: true, nombre: true, contacto: true, telefono: true, email: true, rfc: true, direccion: true },
  },
  partidas: { orderBy: { orden: 'asc' } },
};

// Fila de Prisma → JSON de la API (fechas como texto, cantidades como número).
function aRespuesta(c) {
  const fecha = deFechaDb(c.fecha);
  return {
    id: c.id,
    folio: c.folio,
    fecha,
    vigenciaDias: c.vigenciaDias,
    vigenteHasta: sumarDias(fecha, c.vigenciaDias),
    estado: c.estado,
    descuentoPct: c.descuentoPct,
    subtotal: c.subtotal,
    descuento: c.descuento,
    iva: c.iva,
    total: c.total,
    notas: c.notas,
    cliente: c.cliente,
    partidas: c.partidas.map((p) => ({
      id: p.id,
      orden: p.orden,
      servicioId: p.servicioId,
      descripcion: p.descripcion,
      unidad: p.unidad,
      cantidad: Number(p.cantidad),
      precioUnitario: p.precioUnitario,
      importe: p.importe,
    })),
  };
}

async function obtener(id) {
  const c = await prisma.cotizacion.findUnique({ where: { id }, include: incluirCompleta });
  if (!c) throw new ErrorHttp(404, 'No se encontró la cotización.');
  return c;
}

// Valida el cuerpo y calcula totales. Los totales que mande el cliente se ignoran.
async function leerCotizacion(cuerpo = {}) {
  const errores = {};
  const clienteId = entero(errores, cuerpo, 'clienteId', { requerido: true, min: 1, max: MAX_ID });
  const descuentoPct = entero(errores, cuerpo, 'descuentoPct', { min: 0, max: 100, porDefecto: 0 });
  const vigenciaDias = entero(errores, cuerpo, 'vigenciaDias', { min: 1, max: 90, porDefecto: 15 });
  const notas = texto(errores, cuerpo, 'notas', { max: 1000 });

  const partidas = [];
  if (!Array.isArray(cuerpo.partidas) || cuerpo.partidas.length === 0) {
    errores.partidas = 'Agrega al menos una partida.';
  } else if (cuerpo.partidas.length > MAX_PARTIDAS) {
    errores.partidas = `Máximo ${MAX_PARTIDAS} partidas.`;
  } else {
    cuerpo.partidas.forEach((original, i) => {
      const p = original && typeof original === 'object' ? original : {};
      const e = {};
      partidas.push({
        orden: i + 1,
        servicioId: entero(e, p, 'servicioId', { min: 1, max: MAX_ID }),
        descripcion: texto(e, p, 'descripcion', { requerido: true, max: 300 }),
        unidad: texto(e, p, 'unidad', { requerido: true, max: 20 }),
        cantidad: decimal(e, p, 'cantidad', { requerido: true, min: 0.01, max: 9999.99 }),
        precioUnitario: entero(e, p, 'precioUnitario', { requerido: true, min: 0, max: 99_999_999 }),
      });
      for (const [campo, mensaje] of Object.entries(e)) errores[`partidas.${i}.${campo}`] = mensaje;
    });
  }
  revisar(errores);

  // Que el cliente y los servicios existan.
  const cliente = await prisma.cliente.findUnique({ where: { id: clienteId }, select: { id: true } });
  if (!cliente) errores.clienteId = 'El cliente no existe.';
  const idsServicios = [...new Set(partidas.map((p) => p.servicioId).filter(Boolean))];
  if (idsServicios.length > 0) {
    const existentes = await prisma.servicio.findMany({ where: { id: { in: idsServicios } }, select: { id: true } });
    const validos = new Set(existentes.map((s) => s.id));
    partidas.forEach((p, i) => {
      if (p.servicioId && !validos.has(p.servicioId)) errores[`partidas.${i}.servicioId`] = 'El servicio no existe.';
    });
  }

  const t = calcularTotales(partidas, descuentoPct);
  if (t.total > MAX_TOTAL) errores.partidas = 'El total no puede pasar de $20,000,000.00.';
  revisar(errores);

  return {
    datos: {
      clienteId,
      descuentoPct,
      vigenciaDias,
      notas,
      subtotal: t.subtotal,
      descuento: t.descuento,
      iva: t.iva,
      total: t.total,
    },
    partidas: partidas.map((p, i) => ({ ...p, importe: t.importes[i] })),
  };
}

// GET /api/cotizaciones?q=&estado=
rutasCotizaciones.get('/', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const errores = {};
  const estado = unoDe(errores, req.query, 'estado', ESTADOS);
  revisar(errores);

  const lista = await prisma.cotizacion.findMany({
    where: {
      ...(estado ? { estado } : {}),
      ...(q
        ? {
            OR: [
              { folio: { contains: q, mode: 'insensitive' } },
              { cliente: { nombre: { contains: q, mode: 'insensitive' } } },
            ],
          }
        : {}),
    },
    select: {
      id: true,
      folio: true,
      fecha: true,
      estado: true,
      total: true,
      cliente: { select: { id: true, nombre: true } },
    },
    orderBy: [{ fecha: 'desc' }, { id: 'desc' }],
    take: 100,
  });
  res.json(lista.map((c) => ({ ...c, fecha: deFechaDb(c.fecha) })));
});

rutasCotizaciones.get('/:id', async (req, res) => {
  res.json(aRespuesta(await obtener(idDeRuta(req))));
});

rutasCotizaciones.post('/', async (req, res) => {
  const { datos, partidas } = await leerCotizacion(req.body);
  const hoy = hoyMx();

  const id = await prisma.$transaction(async (tx) => {
    const creada = await tx.cotizacion.create({
      data: { ...datos, fecha: aFechaDb(hoy), partidas: { create: partidas } },
    });
    const folio = `COT-${hoy.slice(0, 4)}-${String(creada.id).padStart(4, '0')}`;
    await tx.cotizacion.update({ where: { id: creada.id }, data: { folio } });
    return creada.id;
  });

  res.status(201).json(aRespuesta(await obtener(id)));
});

// Reemplaza datos y partidas. Solo en BORRADOR.
rutasCotizaciones.put('/:id', async (req, res) => {
  const id = idDeRuta(req);
  const actual = await obtener(id);
  if (actual.estado !== 'BORRADOR') {
    throw new ErrorHttp(409, `Solo se pueden editar cotizaciones en borrador (esta está ${ETIQUETAS[actual.estado].toLowerCase()}).`);
  }
  const { datos, partidas } = await leerCotizacion(req.body);

  await prisma.$transaction([
    prisma.partida.deleteMany({ where: { cotizacionId: id } }),
    prisma.cotizacion.update({ where: { id }, data: { ...datos, partidas: { create: partidas } } }),
  ]);

  res.json(aRespuesta(await obtener(id)));
});

rutasCotizaciones.patch('/:id/estado', async (req, res) => {
  const id = idDeRuta(req);
  const errores = {};
  const estado = unoDe(errores, req.body || {}, 'estado', ESTADOS, { requerido: true });
  revisar(errores);

  const actual = await obtener(id);
  if (!puedeCambiar(actual.estado, estado)) {
    throw new ErrorHttp(
      409,
      `No se puede pasar de "${ETIQUETAS[actual.estado]}" a "${ETIQUETAS[estado]}".`,
    );
  }
  await prisma.cotizacion.update({ where: { id }, data: { estado } });
  res.json(aRespuesta(await obtener(id)));
});

rutasCotizaciones.get('/:id/pdf', async (req, res) => {
  const cotizacion = aRespuesta(await obtener(idDeRuta(req)));
  const pdf = await generarPdfCotizacion(cotizacion);
  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="${cotizacion.folio}.pdf"`,
    'Content-Length': pdf.length,
  });
  res.send(pdf);
});
