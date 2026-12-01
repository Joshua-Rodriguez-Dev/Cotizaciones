import { Router } from 'express';
import { prisma } from '../db.js';
import { texto, email, revisar, idDeRuta } from '../lib/validar.js';
import { ErrorHttp } from '../middleware/errores.js';

export const rutasClientes = Router();

const campos = {
  id: true,
  nombre: true,
  contacto: true,
  telefono: true,
  email: true,
  rfc: true,
  direccion: true,
  notas: true,
};

function leerCliente(cuerpo = {}) {
  const errores = {};
  const datos = {
    nombre: texto(errores, cuerpo, 'nombre', { requerido: true, max: 120 }),
    contacto: texto(errores, cuerpo, 'contacto', { max: 120 }),
    telefono: texto(errores, cuerpo, 'telefono', { max: 20 }),
    email: email(errores, cuerpo, 'email'),
    rfc: texto(errores, cuerpo, 'rfc', { max: 13 })?.toUpperCase() ?? null,
    direccion: texto(errores, cuerpo, 'direccion', { max: 250 }),
    notas: texto(errores, cuerpo, 'notas', { max: 2000 }),
  };
  revisar(errores);
  return datos;
}

rutasClientes.get('/', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const clientes = await prisma.cliente.findMany({
    where: q
      ? {
          OR: [
            { nombre: { contains: q, mode: 'insensitive' } },
            { contacto: { contains: q, mode: 'insensitive' } },
          ],
        }
      : undefined,
    select: campos,
    orderBy: { nombre: 'asc' },
  });
  res.json(clientes);
});

rutasClientes.get('/:id', async (req, res) => {
  const cliente = await prisma.cliente.findUnique({ where: { id: idDeRuta(req) }, select: campos });
  if (!cliente) throw new ErrorHttp(404, 'No se encontró el cliente.');
  res.json(cliente);
});

rutasClientes.post('/', async (req, res) => {
  const cliente = await prisma.cliente.create({ data: leerCliente(req.body), select: campos });
  res.status(201).json(cliente);
});

rutasClientes.put('/:id', async (req, res) => {
  const id = idDeRuta(req);
  const datos = leerCliente(req.body);
  const cliente = await prisma.cliente.update({ where: { id }, data: datos, select: campos });
  res.json(cliente);
});
