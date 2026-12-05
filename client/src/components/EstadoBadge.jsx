export const ETIQUETAS_ESTADO = {
  BORRADOR: 'Borrador',
  ENVIADA: 'Enviada',
  ACEPTADA: 'Aceptada',
  RECHAZADA: 'Rechazada',
};

// `animar`: destello y leve rebote cuando el estado acaba de cambiar.
export default function EstadoBadge({ estado, animar = false }) {
  return (
    <span className={`badge badge-${estado.toLowerCase()}${animar ? ' badge-cambio' : ''}`}>{ETIQUETAS_ESTADO[estado]}</span>
  );
}
