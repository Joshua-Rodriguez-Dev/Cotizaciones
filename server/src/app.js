import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { requiereSesion } from './middleware/auth.js';
import { manejarErrores, noEncontrado } from './middleware/errores.js';
import { rutasAuth } from './routes/auth.js';
import { rutasClientes } from './routes/clientes.js';
import { rutasServicios } from './routes/servicios.js';
import { rutasCotizaciones } from './routes/cotizaciones.js';

export const app = express();

// Render está detrás de un proxy: así req.ip es la IP real (para el límite de login).
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(cors({ origin: config.origenesPermitidos }));
app.use(express.json({ limit: '100kb' }));

// Pública. No toca la BD para no despertar a Neon en cada revisión.
app.get('/api/salud', (req, res) => res.json({ ok: true }));

app.use('/api/auth', rutasAuth);

// Todo lo que sigue requiere sesión.
app.use('/api', requiereSesion);
app.use('/api/clientes', rutasClientes);
app.use('/api/servicios', rutasServicios);
app.use('/api/cotizaciones', rutasCotizaciones);

app.use(noEncontrado);
app.use(manejarErrores);
