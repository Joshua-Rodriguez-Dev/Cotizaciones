// Datos de ejemplo 100 % FICTICIOS para la demo.
// ⚠ DESTRUCTIVO: borra todas las tablas y las vuelve a llenar. Úsalo solo con la BD de la demo.
// Correos en *.example.com (dominio reservado: nunca entrega correo).
// Uso: npm run db:seed
import { PrismaClient } from '@prisma/client';
import { calcularTotales } from '../src/lib/totales.js';
import { hoyMx, sumarDias, sumarMeses, aFechaDb } from '../src/lib/fechas.js';

const prisma = new PrismaClient();
const hoy = hoyMx();

const clientes = [
  { nombre: 'Hotel Ficticio Las Palmas (DEMO)', contacto: 'Juana Ejemplo Pérez', telefono: '55 0000 0101', email: 'compras@hotel-palmas.example.com', rfc: 'XAXX010101000', direccion: 'Av. Inventada 123, Col. Centro, Querétaro, Qro.' },
  { nombre: 'Panificadora La Espiga Imaginaria', contacto: 'Pedro Prueba Ramírez', telefono: '55 0000 0102', email: 'mantenimiento@espiga-imaginaria.example.com', direccion: 'Calle Harina Falsa 45, León, Gto.' },
  { nombre: 'Plaza Comercial Ejemplo Sur', contacto: 'Laura Muestra Gómez', telefono: '55 0000 0103', email: 'administracion@plaza-ejemplo.example.com', rfc: 'XAXX010101000', direccion: 'Blvd. Ficticio 900, Celaya, Gto.' },
  { nombre: 'Clínica Demo San Ficticio', contacto: 'Dr. Carlos Simulado Ruiz', telefono: '55 0000 0104', email: 'servicios@clinica-ficticia.example.com', direccion: 'Privada Ejemplo 12, Querétaro, Qro.' },
  { nombre: 'Lavandería Burbuja de Prueba', contacto: 'Rosa Inventada Díaz', telefono: '55 0000 0105', email: 'rosa@burbuja-prueba.example.com', direccion: 'Calle Espuma 8, Irapuato, Gto.' },
  { nombre: 'Taller Mecánico Hermanos Ejemplo', contacto: 'Luis Ejemplo Torres', telefono: '55 0000 0106', email: null, direccion: 'Carretera Ficticia km 3, Silao, Gto.', notas: 'Sin correo registrado: prefiere llamada.' },
  { nombre: 'Embotelladora Agua Imaginaria (DEMO)', contacto: 'Sofía Prueba Herrera', telefono: '55 0000 0107', email: 'planta@agua-imaginaria.example.com', rfc: 'XAXX010101000', direccion: 'Parque Industrial Inventado, Nave 4, San Juan del Río, Qro.' },
  { nombre: 'Colegio Ficticio del Valle', contacto: 'Mtro. Andrés Muestra León', telefono: '55 0000 0108', email: 'direccion@colegio-ficticio.example.com', direccion: 'Av. de los Ejemplos 300, Querétaro, Qro.' },
];

// precioUnitario en centavos, sin IVA (precios ilustrativos)
const servicios = [
  { nombre: 'Mantenimiento preventivo a motor eléctrico (hasta 10 HP)', unidad: 'servicio', precioUnitario: 185000 },
  { nombre: 'Rebobinado de motor eléctrico 5 HP', unidad: 'servicio', precioUnitario: 420000 },
  { nombre: 'Revisión de tablero de distribución', unidad: 'servicio', precioUnitario: 230000 },
  { nombre: 'Mantenimiento a subestación eléctrica', unidad: 'servicio', precioUnitario: 1250000 },
  { nombre: 'Mantenimiento a compresor de aire', unidad: 'servicio', precioUnitario: 255000 },
  { nombre: 'Mantenimiento a bomba centrífuga', unidad: 'servicio', precioUnitario: 210000 },
  { nombre: 'Diagnóstico con cámara termográfica', unidad: 'servicio', precioUnitario: 320000 },
  { nombre: 'Cambio de rodamientos', unidad: 'pieza', precioUnitario: 150000 },
  { nombre: 'Hora de técnico especialista', unidad: 'hora', precioUnitario: 65000 },
  { nombre: 'Visita de diagnóstico', unidad: 'servicio', precioUnitario: 80000 },
  { nombre: 'Cableado eléctrico calibre 10 instalado', unidad: 'metro', precioUnitario: 4590 },
  { nombre: 'Mantenimiento a minisplit 1–2 TR (descontinuado)', unidad: 'servicio', precioUnitario: 110000, activo: false },
];

// [índice de cliente, estado, días atrás, descuento %, notas, [[índice de servicio, cantidad], ...]]
const cotizaciones = [
  [0, 'ACEPTADA', 40, 10, 'Tiempo de entrega: 3 días hábiles.', [[0, 2], [4, 1]]],
  [1, 'ENVIADA', 12, 0, 'Incluye materiales menores.', [[5, 1], [7, 4], [8, 3]]],
  [2, 'RECHAZADA', 30, 5, null, [[3, 1], [6, 1]]],
  [3, 'BORRADOR', 2, 0, null, [[2, 1], [9, 1]]],
  [4, 'ENVIADA', 6, 0, 'Trabajo en horario nocturno.', [[0, 3], [8, 1.5]]],
  [6, 'ACEPTADA', 20, 8, 'Pago 50 % anticipo, 50 % contra entrega.', [[3, 1], [2, 2], [10, 35], [8, 6]]],
  [7, 'BORRADOR', 0, 0, null, [[1, 1]]],
  [5, 'ENVIADA', 9, 0, null, [[9, 1], [7, 2]]],
];

// [índice de cliente, nombre, fecha del último servicio, intervalo en meses]
// Fechas relativas a hoy para cubrir los casos de la automatización de recordatorios.
const equipos = [
  [0, 'Compresor de tornillo 25 HP, cuarto de máquinas', sumarMeses(hoy, -7), 6], // vencido
  [0, 'Bomba centrífuga de alberca 3 HP', sumarDias(sumarMeses(hoy, -3), 5), 3], // vence en ≤ 7 días
  [1, 'Motor de amasadora 7.5 HP', sumarDias(sumarMeses(hoy, -6), 20), 6], // vence en ≤ 30 días
  [1, 'Horno industrial: tablero de control', sumarMeses(hoy, -2), 12], // al corriente
  [2, 'Subestación eléctrica 500 kVA', sumarDias(sumarMeses(hoy, -12), -10), 12], // vencido
  [2, 'Bombas de cisterna (sistema dúplex)', sumarDias(sumarMeses(hoy, -6), 3), 6], // vence en ≤ 7 días
  [3, 'Planta de emergencia 80 kW', sumarDias(sumarMeses(hoy, -4), 25), 4], // vence en ≤ 30 días
  [4, 'Motor de lavadora industrial 10 HP', sumarMeses(hoy, -1), 6], // al corriente
  [5, 'Compresor de pistón 5 HP', sumarMeses(hoy, -8), 6], // vencido, cliente SIN correo
  [6, 'Motor de banda transportadora 15 HP', sumarDias(sumarMeses(hoy, -3), 12), 3], // vence en ≤ 30 días
  [6, 'Tablero de distribución principal', sumarMeses(hoy, -5), 12], // al corriente
  [7, 'Bomba hidroneumática 1.5 HP', sumarDias(sumarMeses(hoy, -6), 1), 6], // vence en ≤ 7 días
];

async function main() {
  console.log('Borrando datos anteriores…');
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE partidas, cotizaciones, equipos, servicios, clientes RESTART IDENTITY CASCADE',
  );

  const clientesDb = [];
  for (const c of clientes) clientesDb.push(await prisma.cliente.create({ data: c }));

  const serviciosDb = [];
  for (const s of servicios) serviciosDb.push(await prisma.servicio.create({ data: s }));

  // En orden cronológico para que los folios sigan el orden de las fechas.
  const ordenadas = [...cotizaciones].sort((a, b) => b[2] - a[2]);
  for (const [iCliente, estado, diasAtras, descuentoPct, notas, renglones] of ordenadas) {
    const fecha = sumarDias(hoy, -diasAtras);
    const partidas = renglones.map(([iServicio, cantidad], i) => {
      const s = serviciosDb[iServicio];
      return {
        servicioId: s.id,
        orden: i + 1,
        descripcion: s.nombre,
        unidad: s.unidad,
        cantidad,
        precioUnitario: s.precioUnitario,
      };
    });
    const t = calcularTotales(partidas, descuentoPct);

    const creada = await prisma.cotizacion.create({
      data: {
        clienteId: clientesDb[iCliente].id,
        estado,
        fecha: aFechaDb(fecha),
        descuentoPct,
        subtotal: t.subtotal,
        descuento: t.descuento,
        iva: t.iva,
        total: t.total,
        notas,
        partidas: { create: partidas.map((p, i) => ({ ...p, importe: t.importes[i] })) },
      },
    });
    const folio = `COT-${fecha.slice(0, 4)}-${String(creada.id).padStart(4, '0')}`;
    await prisma.cotizacion.update({ where: { id: creada.id }, data: { folio } });
  }

  for (const [iCliente, nombre, fecha, intervaloMeses] of equipos) {
    await prisma.equipo.create({
      data: {
        clienteId: clientesDb[iCliente].id,
        nombre,
        fechaUltimoServicio: aFechaDb(fecha),
        intervaloMeses,
      },
    });
  }

  console.log(
    `Listo: ${clientes.length} clientes, ${servicios.length} servicios, ` +
      `${cotizaciones.length} cotizaciones y ${equipos.length} equipos (datos ficticios).`,
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
