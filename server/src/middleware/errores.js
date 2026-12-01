// Error con código HTTP y, opcionalmente, errores por campo: { error, campos? }.
export class ErrorHttp extends Error {
  constructor(estado, mensaje, campos) {
    super(mensaje);
    this.estado = estado;
    this.campos = campos;
  }
}

export function noEncontrado(req, res) {
  res.status(404).json({ error: 'Ruta no encontrada.' });
}

// eslint-disable-next-line no-unused-vars
export function manejarErrores(err, req, res, next) {
  if (err instanceof ErrorHttp) {
    const cuerpo = { error: err.message };
    if (err.campos) cuerpo.campos = err.campos;
    return res.status(err.estado).json(cuerpo);
  }
  // JSON mal formado en el cuerpo
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo de la petición no es JSON válido.' });
  }
  // Prisma: registro no encontrado al actualizar
  if (err.code === 'P2025') {
    return res.status(404).json({ error: 'No se encontró el registro.' });
  }
  console.error(err);
  res.status(500).json({ error: 'Ocurrió un error inesperado. Intenta de nuevo.' });
}
