// Lee y valida las variables de entorno al arrancar. Nunca imprime sus valores.

const requeridas = ['DATABASE_URL', 'JWT_SECRET', 'DEMO_USUARIO', 'DEMO_CONTRASENA', 'CORS_ORIGIN'];
const faltantes = requeridas.filter((nombre) => !process.env[nombre]);

if (faltantes.length > 0) {
  console.error(`Faltan variables de entorno: ${faltantes.join(', ')}. Revisa server/.env.example.`);
  process.exit(1);
}

if (process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET debe tener al menos 32 caracteres.');
  process.exit(1);
}

export const config = {
  puerto: Number(process.env.PORT) || 3000,
  jwtSecreto: process.env.JWT_SECRET,
  sesionDuracion: '8h',
  demoUsuario: process.env.DEMO_USUARIO,
  demoContrasena: process.env.DEMO_CONTRASENA,
  origenesPermitidos: process.env.CORS_ORIGIN.split(',').map((o) => o.trim().replace(/\/$/, '')),
};
