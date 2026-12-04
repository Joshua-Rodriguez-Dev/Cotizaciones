export const ETIQUETAS_ESTADO = {
  BORRADOR: 'Borrador',
  ENVIADA: 'Enviada',
  ACEPTADA: 'Aceptada',
  RECHAZADA: 'Rechazada',
};

export default function EstadoBadge({ estado }) {
  return <span className={`badge badge-${estado.toLowerCase()}`}>{ETIQUETAS_ESTADO[estado]}</span>;
}
