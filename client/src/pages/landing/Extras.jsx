// Piezas de la landing entre las secuencias 3D: la banda del catálogo (transición) y la pila de
// tarjetas con pantallas reales de la app. Las ideas vienen de Logo Loop, Scroll Stack y Tilted
// Card de reactbits.dev, reescritas aquí con CSS y GSAP (sin copiar código ni sumar dependencias).
import { Fragment } from 'react';

const pantalla = (nombre) => `${import.meta.env.BASE_URL}pantallas/${nombre}.webp`;

// Una palabra por <span> para animarlas una a una (el espacio va fuera del span)
export function Palabras({ texto, clase = 'l-palabra' }) {
  return texto.split(' ').map((palabra, i, todas) => (
    <Fragment key={i}>
      <span className={clase}>{palabra}</span>
      {i < todas.length - 1 ? ' ' : null}
    </Fragment>
  ));
}

const CINTAS = [
  ['Rebobinado 5 HP $4,200', 'Termografía $3,200', 'Cambio de rodamientos $1,500', 'Preventivo a motor $1,850', 'Hora de técnico $650'],
  ['Clientes', 'Catálogo de servicios', 'Descuento', 'IVA 16 %', 'PDF con folio', 'Estados'],
];

// Dos cintas cruzadas en perspectiva: cortan entre el motor y el resto de la página
export function Banda() {
  return (
    <div className="l-banda" aria-hidden="true">
      {CINTAS.map((textos, i) => (
        <div key={i} className={`l-cinta l-cinta-${i + 1}`}>
          <div className="l-cinta-pista">
            {[0, 1].map((copia) => (
              <ul key={copia}>
                {textos.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

const FICHAS = [
  {
    imagen: 'servicios',
    titulo: 'Tu catálogo, con precios',
    texto: 'Cada servicio con su unidad y su precio en pesos. Se captura una vez y se usa en todas las cotizaciones.',
    alt: 'Pantalla del catálogo de servicios con precios en pesos mexicanos',
  },
  {
    imagen: 'editor',
    titulo: 'Armas la cotización en el celular',
    texto: 'Eliges cliente, agregas partidas y ajustas cantidades. El descuento y el IVA de 16 % se calculan mientras escribes.',
    alt: 'Pantalla del editor de cotización con el total calculado en vivo',
  },
  {
    imagen: 'detalle',
    titulo: 'Sale el PDF con folio',
    texto: 'Tamaño carta, con vigencia, datos del cliente y totales. Los borradores llevan marca de agua.',
    alt: 'Pantalla del detalle de una cotización con el botón para descargar el PDF',
  },
  {
    imagen: 'cotizaciones',
    titulo: 'Encuentras cualquier folio',
    texto: 'Lista con buscador y filtro por estado: qué está en borrador, qué ya se envió y qué se aceptó.',
    alt: 'Pantalla de la lista de cotizaciones con buscador y filtros por estado',
  },
];

export function Pila() {
  return (
    <section className="l-pila" aria-labelledby="l-s-cot">
      <div className="l-pila-intro">
        <h2 id="l-s-cot" className="l-titular">
          <Palabras texto="De la llamada a la cotización." clase="l-voltea" />
        </h2>
      </div>
      <ol className="l-pila-lista" tabIndex={0} aria-label="Pantallas de la app">
        {FICHAS.map((f) => (
          <li key={f.imagen} className="l-ficha-hueco">
            <article className={`l-ficha l-ficha-${f.imagen}`}>
              <div className="l-ficha-texto">
                <h3>{f.titulo}</h3>
                <p>{f.texto}</p>
              </div>
              <div className="l-ficha-escena">
                <div className="l-ficha-equipo">
                  <img src={pantalla(f.imagen)} width="600" height="1298" alt={f.alt} loading="lazy" decoding="async" />
                </div>
              </div>
            </article>
          </li>
        ))}
      </ol>
    </section>
  );
}
