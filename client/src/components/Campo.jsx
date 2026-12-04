import { useId } from 'react';

// Etiqueta + control + mensaje de error. `children` recibe el id para el control.
export default function Campo({ etiqueta, error, ayuda, obligatorio, children }) {
  const id = useId();
  const idMensaje = `${id}-mensaje`;
  return (
    <div className={`campo${error ? ' campo-con-error' : ''}`}>
      <label htmlFor={id}>
        {etiqueta}
        {obligatorio && <span className="obligatorio" aria-hidden="true"> *</span>}
      </label>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': error || ayuda ? idMensaje : undefined })}
      {(error || ayuda) && (
        <p id={idMensaje} className={error ? 'campo-error' : 'campo-ayuda'}>
          {error || ayuda}
        </p>
      )}
    </div>
  );
}
