import jwt from 'jsonwebtoken';
import { config } from '../config.js';

// Exige "Authorization: Bearer <token>" válido.
export function requiereSesion(req, res, next) {
  const [tipo, token] = (req.headers.authorization || '').split(' ');
  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Inicia sesión para continuar.' });
  }
  try {
    const datos = jwt.verify(token, config.jwtSecreto);
    req.usuario = datos.sub;
    next();
  } catch {
    res.status(401).json({ error: 'Tu sesión expiró. Inicia sesión de nuevo.' });
  }
}
