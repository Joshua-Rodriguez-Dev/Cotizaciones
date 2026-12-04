// Estados de una cotización y transiciones permitidas (docs/DISENO.md §3.5).
export const ESTADOS = ['BORRADOR', 'ENVIADA', 'ACEPTADA', 'RECHAZADA'];

export const ETIQUETAS = {
  BORRADOR: 'Borrador',
  ENVIADA: 'Enviada',
  ACEPTADA: 'Aceptada',
  RECHAZADA: 'Rechazada',
};

const TRANSICIONES = {
  BORRADOR: ['ENVIADA'],
  ENVIADA: ['ACEPTADA', 'RECHAZADA', 'BORRADOR'], // regresar a borrador para corregir
  ACEPTADA: [], // final
  RECHAZADA: [], // final
};

export function puedeCambiar(desde, hacia) {
  return (TRANSICIONES[desde] || []).includes(hacia);
}

export function siguientesEstados(desde) {
  return TRANSICIONES[desde] || [];
}
