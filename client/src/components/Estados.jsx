// Estados comunes de una pantalla: cargando, vacío y error.

export function Cargando({ texto = 'Cargando…' }) {
  return (
    <div className="estado" role="status" aria-live="polite">
      <span className="girador" aria-hidden="true" />
      <p>{texto}</p>
    </div>
  );
}

export function Vacio({ texto, children }) {
  return (
    <div className="estado">
      <p>{texto}</p>
      {children}
    </div>
  );
}

export function ErrorCarga({ error, reintentar }) {
  return (
    <div className="estado estado-error" role="alert">
      <p>{error?.message || 'No se pudo cargar la información.'}</p>
      {reintentar && (
        <button type="button" className="boton boton-secundario" onClick={reintentar}>
          Reintentar
        </button>
      )}
    </div>
  );
}
