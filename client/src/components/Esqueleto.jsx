// Skeletons que copian el layout real de cada pantalla (docs/REDISENO.md §5.3):
// mismas tarjetas, rellenos y alturas de línea, para que nada salte al llegar los datos.

function Linea({ ancho = '100%', alto, className = '' }) {
  return <span className={`esq-linea ${className}`} style={{ width: ancho, height: alto }} />;
}

function Fila({ children }) {
  return <div className="tarjeta-fila">{children}</div>;
}

const TARJETAS = {
  cotizacion: () => (
    <>
      <Fila>
        <Linea ancho="38%" />
        <Linea ancho="76px" className="esq-pastilla" />
      </Fila>
      <Linea ancho="72%" />
      <Fila>
        <Linea ancho="28%" className="esq-chica" />
        <Linea ancho="26%" />
      </Fila>
    </>
  ),
  cliente: () => (
    <>
      <Linea ancho="68%" />
      <Linea ancho="44%" className="esq-chica" />
      <Linea ancho="62%" className="esq-chica" />
      <Linea ancho="128px" alto="40px" className="esq-pastilla esq-boton-tel" />
    </>
  ),
  servicio: () => (
    <>
      <Linea ancho="80%" />
      <Fila>
        <Linea ancho="30%" className="esq-chica" />
        <Linea ancho="24%" />
      </Fila>
    </>
  ),
};

// Lista de tarjetas: variante "cotizacion" | "cliente" | "servicio".
export function EsqueletoLista({ variante, filas = 5 }) {
  const Contenido = TARJETAS[variante];
  return (
    <ul className="lista esqueleto" aria-busy="true" aria-label="Cargando">
      {Array.from({ length: filas }, (_, i) => (
        <li key={i} className="tarjeta">
          <Contenido />
        </li>
      ))}
    </ul>
  );
}

export function EsqueletoDetalle() {
  return (
    <section className="pila esqueleto" aria-busy="true" aria-label="Cargando">
      <Linea ancho="120px" alto="44px" />
      <div className="titulo-pagina titulo-detalle">
        <div className="esq-bloque">
          <Linea ancho="190px" alto="1.7rem" />
          <Linea ancho="230px" className="esq-chica" />
        </div>
        <Linea ancho="76px" className="esq-pastilla" />
      </div>
      <div className="tarjeta">
        <Linea ancho="60px" className="esq-chica" />
        <Linea ancho="70%" />
        <Linea ancho="45%" className="esq-chica" />
        <Linea ancho="35%" className="esq-chica" />
      </div>
      <div className="tarjeta">
        <Linea ancho="70px" className="esq-chica" />
        {[0, 1].map((i) => (
          <div key={i} className="tarjeta-fila esq-partida">
            <div className="esq-bloque">
              <Linea ancho="180px" />
              <Linea ancho="120px" className="esq-chica" />
            </div>
            <Linea ancho="80px" />
          </div>
        ))}
        <Linea ancho="100%" alto="96px" />
      </div>
      <Linea ancho="100%" alto="44px" />
    </section>
  );
}

// Formularios (cliente, servicio y editor de cotización)
export function EsqueletoFormulario({ campos = 5 }) {
  return (
    <section className="esqueleto" aria-busy="true" aria-label="Cargando">
      <div className="titulo-pagina">
        <Linea ancho="200px" alto="1.7rem" />
      </div>
      <div className="formulario">
        {Array.from({ length: campos }, (_, i) => (
          <div key={i} className="campo">
            <Linea ancho="34%" className="esq-chica" />
            <Linea ancho="100%" alto="44px" />
          </div>
        ))}
      </div>
    </section>
  );
}
