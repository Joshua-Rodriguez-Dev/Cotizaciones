import { Router } from 'express';
import { prisma } from '../db.js';
import { texto, entero, booleano, unoDe, revisar, idDeRuta } from '../lib/validar.js';
import { ErrorHttp } from '../middleware/errores.js';

export const rutasServicios = Router();

export const UNIDADES = ['servicio', 'hora', 'pieza', 'metro', 'lote'];

const campos = {
  id: true,
  nombre: true,
  descripcion: true,
  unidad: true,
  precioUnitario: true,
  activo: true,
};

function leerServicio(cuerpo = {}) {
  const errores = {};
  const datos = {
    nombre: texto(errores, cuerpo, 'nombre', { requerido: true, max: 120 }),
    descripcion: texto(errores, cuerpo, 'descripcion', { max: 300 }),
    unidad: unoDe(errores, cuerpo, 'unidad', UNIDADES, { requerido: true }),
    // centavos, sin IVA
    precioUnitario: entero(errores, cuerpo, 'precioUnitario', { requerido: true, min: 0, max: 99_999_999 }),
    activo: booleano(errores, cuerpo, 'activo', true),
  };
  revisar(errores);
  return datos;
}

rutasServicios.get('/', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const incluirInactivos = req.query.incluirInactivos === '1';
  const servicios = await prisma.servicio.findMany({
    where: {
      ...(incluirInactivos ? {} : { activo: true }),
      ...(q ? { nombre: { contains: q, mode: 'insensitive' } } : {}),
    },
    select: campos,
    orderBy: { nombre: 'asc' },
  });
  res.json(servicios);
});

rutasServicios.get('/:id', async (req, res) => {
  const servicio = await prisma.servicio.findUnique({ where: { id: idDeRuta(req) }, select: campos });
  if (!servicio) throw new ErrorHttp(404, 'No se encontró el servicio.');
  res.json(servicio);
});

rutasServicios.post('/', async (req, res) => {
  const servicio = await prisma.servicio.create({ data: leerServicio(req.body), select: campos });
  res.status(201).json(servicio);
});

rutasServicios.put('/:id', async (req, res) => {
  const id = idDeRuta(req);
  const datos = leerServicio(req.body);
  const servicio = await prisma.servicio.update({ where: { id }, data: datos, select: campos });
  res.json(servicio);
});
