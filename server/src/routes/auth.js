import { Router } from 'express';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { requiereSesion } from '../middleware/auth.js';
import { estaBloqueado, registrarFallo, limpiar } from '../lib/limiteLogin.js';

export const rutasAuth = Router();

// Comparación en tiempo constante (se comparan hashes para igualar longitudes).
function iguales(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

rutasAuth.post('/login', (req, res) => {
  const ip = req.ip;
  if (estaBloqueado(ip)) {
    return res.status(429).json({ error: 'Demasiados intentos. Espera 15 minutos e intenta de nuevo.' });
  }

  const { usuario = '', contrasena = '' } = req.body || {};
  const usuarioOk = iguales(usuario, config.demoUsuario);
  const contrasenaOk = iguales(contrasena, config.demoContrasena);

  if (!usuarioOk || !contrasenaOk) {
    registrarFallo(ip);
    return res.status(401).json({ error: 'Usuario o contraseña incorrectos.' });
  }

  limpiar(ip);
  const token = jwt.sign({ sub: config.demoUsuario }, config.jwtSecreto, {
    expiresIn: config.sesionDuracion,
  });
  const { exp } = jwt.decode(token);
  res.json({ token, usuario: config.demoUsuario, expiraEn: new Date(exp * 1000).toISOString() });
});

rutasAuth.get('/sesion', requiereSesion, (req, res) => {
  res.json({ usuario: req.usuario });
});
