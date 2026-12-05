import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from '../../components/Enlace.jsx';
import { useSesion } from '../../sesion.jsx';
import { prefiereMenosMovimiento } from '../../lib/movimiento.js';
import { rutaCuadro } from './secuencia.js';
import './landing.css';

// Landing "Taller de noche" (docs/REDISENO.md). El HTML es completo y legible por sí solo:
// las animaciones (animaciones.js: secuencia del motor + scroll) se cargan aparte y lo enriquecen.
// Con "reducir movimiento" no se cargan: imágenes fijas del motor armado y despiezado.

const REPO = 'https://github.com/Joshua-Rodriguez-Dev/Cotizaciones';
const ULTIMO_CUADRO = 63;
const ULTIMO_TABLILLA = 71;
const CUADRO_HERRAMIENTAS = 24; // imagen fija de las herramientas (mitad del giro)
const CLAVE_INTRO = 'cotizador.intro-vista';

// Cada pieza del motor despiezado es un servicio del catálogo de ejemplo (mismos nombres y precios del seed)
const PIEZAS = [
  { pieza: 'caja', servicio: 'Diagnóstico con cámara termográfica', precio: '$3,200.00 por servicio' },
  { pieza: 'rodamiento', servicio: 'Cambio de rodamientos', precio: '$1,500.00 por pieza' },
  { pieza: 'estator', servicio: 'Rebobinado de motor eléctrico 5 HP', precio: '$4,200.00 por servicio' },
  { pieza: 'rotor', servicio: 'Mantenimiento preventivo a motor eléctrico', precio: '$1,850.00 por servicio' },
  { pieza: 'ventilador', servicio: 'Hora de técnico especialista', precio: '$650.00 por hora' },
];

const ESTADOS = [
  ['borrador', 'Borrador', 'Se arma y se ajusta con calma. Lleva marca de agua para que nadie lo confunda.'],
  ['enviada', 'Enviada', 'El cliente ya tiene el PDF con folio y vigencia.'],
  ['aceptada', 'Aceptada', 'Queda cerrada: ya no cambian precios ni partidas.'],
];

// Placa de datos: cómo está hecho el proyecto
const PLACA = [
  ['Interfaz', 'React 19 · Vite 8'],
  ['API', 'Node.js 22 · Express 5'],
  ['Datos', 'PostgreSQL · Prisma 6'],
  ['PDF', 'pdfkit, tamaño carta'],
  ['3D', 'Blender 5.3 · Cycles'],
  ['Animación', 'GSAP · Lenis'],
  ['Pruebas', '12 con node:test'],
  ['Llaves en el código', '0'],
];

function introYaVista() {
  try {
    return sessionStorage.getItem(CLAVE_INTRO) === '1';
  } catch {
    return false;
  }
}

function marcarIntroVista() {
  try {
    sessionStorage.setItem(CLAVE_INTRO, '1');
  } catch {
    // sin almacenamiento: el preloader podría volver a verse; no pasa nada
  }
}

// Preloader (≤ 2 s, solo la primera visita de la sesión) + animaciones de scroll
function useAnimacionesLanding(raiz) {
  const [reducido] = useState(prefiereMenosMovimiento);
  const [intro, setIntro] = useState(() => !reducido && !introYaVista());
  const [animado, setAnimado] = useState(!reducido);
  const animaciones = useRef(null);
  const inicioIntro = useRef(performance.now());

  useEffect(() => {
    if (reducido) return undefined;
    let cancelado = false;
    let modulo = null;
    // Red de seguridad: si el chunk de animaciones no llega, mostrar la página estática
    const respaldo = setTimeout(() => {
      if (modulo) return;
      setIntro(false);
      setAnimado(false);
    }, 2500);

    import('./animaciones.js')
      .then(({ iniciarAnimaciones }) => {
        if (cancelado || !raiz.current) return;
        modulo = iniciarAnimaciones({
          raiz: raiz.current,
          conIntro: intro,
          inicioIntro: inicioIntro.current,
          alTerminarIntro: () => {
            marcarIntroVista();
            setIntro(false);
          },
        });
        animaciones.current = modulo;
      })
      .catch(() => {
        if (cancelado) return;
        setIntro(false);
        setAnimado(false);
      });

    return () => {
      cancelado = true;
      clearTimeout(respaldo);
      modulo?.destruir();
      animaciones.current = null;
    };
    // `intro` solo importa al montar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducido, raiz]);

  // Mientras está el preloader la página no se desplaza. Tope absoluto de 3.5 s pase lo que pase.
  useEffect(() => {
    if (!intro) return undefined;
    document.documentElement.classList.add('l-sin-scroll');
    const tope = setTimeout(() => {
      marcarIntroVista();
      setIntro(false);
    }, 3500);
    return () => {
      clearTimeout(tope);
      document.documentElement.classList.remove('l-sin-scroll');
    };
  }, [intro]);

  const saltar = useCallback(() => animaciones.current?.saltarIntro(), []);
  return { intro, animado, saltar };
}

function Preloader({ alSaltar }) {
  return (
    <div className="l-preloader" role="status" aria-label="Cargando la presentación">
      <span className="l-preloader-marca">Cotizador</span>
      <div className="l-preloader-barra" aria-hidden="true">
        <span />
      </div>
      <button type="button" className="l-preloader-saltar" onClick={alSaltar}>
        Saltar
      </button>
    </div>
  );
}

// Una palabra por <span> para revelarlas una a una (el espacio va fuera del span)
function Palabras({ texto }) {
  return texto.split(' ').map((palabra, i, todas) => (
    <Fragment key={i}>
      <span className="l-palabra">{palabra}</span>
      {i < todas.length - 1 ? ' ' : null}
    </Fragment>
  ));
}

function Cta({ cierre = false }) {
  const { estado } = useSesion();
  const activa = estado === 'activa';
  return (
    <div className={`l-cta${cierre ? ' l-cta-cierre' : ''}`}>
      <Link viewTransition to={activa ? '/cotizaciones' : '/login'} className="l-boton l-boton-primario">
        {activa ? 'Ir a la app' : 'Probar la demo'}
      </Link>
      <a href={REPO} className="l-boton l-boton-secundario" target="_blank" rel="noreferrer">
        Ver el código
      </a>
    </div>
  );
}

function Telefono({ titulo, children }) {
  return (
    <div className="l-telefono" aria-hidden="true">
      <div className="l-telefono-barra">{titulo}</div>
      <div className="l-telefono-pantalla">{children}</div>
    </div>
  );
}

function ImagenMotor({ cuadro, className, alt, prioridad = false }) {
  return (
    <img
      className={className}
      src={rutaCuadro('d', cuadro)}
      srcSet={`${rutaCuadro('m', cuadro)} 900w, ${rutaCuadro('d', cuadro)} 1600w`}
      sizes="100vw"
      width="1600"
      height="1000"
      alt={alt}
      decoding="async"
      fetchPriority={prioridad ? 'high' : undefined}
      loading={prioridad ? undefined : 'lazy'}
    />
  );
}

export default function Landing() {
  const raiz = useRef(null);
  const { intro, animado, saltar } = useAnimacionesLanding(raiz);

  return (
    <div ref={raiz} className={`landing${animado ? ' l-anim' : ''}`}>
      {intro && <Preloader alSaltar={saltar} />}

      <header className="l-encabezado">
        <span className="l-marca">Cotizador</span>
        <nav className="l-nav" aria-label="Principal">
          <a href={REPO} target="_blank" rel="noreferrer">
            Código
          </a>
          <Link viewTransition to="/login" className="l-boton l-boton-primario l-boton-chico">
            Probar la demo
          </Link>
        </nav>
      </header>

      <main>
        {/* Escenario: el scroll despieza el motor; cada pieza muestra un servicio con su precio */}
        <section className="l-escenario" aria-labelledby="l-titulo">
          <div className="l-escenario-fijo">
            {/* Pared del taller (render desenfocado): da profundidad detrás del motor */}
            <img
              className="l-fondo"
              src={`${import.meta.env.BASE_URL}taller/fondo-d.webp`}
              srcSet={`${import.meta.env.BASE_URL}taller/fondo-m.webp 1000w, ${import.meta.env.BASE_URL}taller/fondo-d.webp 1920w`}
              sizes="100vw"
              width="1920"
              height="1080"
              alt=""
              decoding="async"
            />
            <ImagenMotor
              cuadro={0}
              className="l-motor-fijo"
              alt="Motor de inducción trifásico en penumbra, iluminado desde atrás con luz cobre"
              prioridad
            />
            <canvas className="l-motor-lienzo" aria-hidden="true" />

            <div className="l-hero l-hero-texto">
              <h1 id="l-titulo" className="l-titulo">
                <span className="l-titulo-linea">
                  <Palabras texto="Cotiza en" />
                </span>
                <span className="l-titulo-linea">
                  <Palabras texto="segundos." />
                </span>
              </h1>
              <div className="l-hero-pie">
                <p className="l-bajada">
                  Cada servicio de tu taller con su precio. Arma la cotización con IVA y envía un PDF con folio, desde el
                  celular.
                </p>
                <Cta />
              </div>
            </div>

            {/* Cotas sobre las piezas (escritorio); en celular, puntos + lista inferior */}
            <ul className="l-cotas" aria-hidden="true">
              {PIEZAS.map((p) => (
                <li key={p.pieza} className="l-cota" data-pieza={p.pieza}>
                  <svg className="l-cota-linea">
                    <line />
                  </svg>
                  <span className="l-cota-punto" />
                  <span className="l-cota-texto">
                    <b>{p.servicio}</b>
                    <span>{p.precio}</span>
                  </span>
                </li>
              ))}
            </ul>
            <ul className="l-cotas-movil" aria-hidden="true">
              {PIEZAS.map((p) => (
                <li key={p.pieza} data-pieza={p.pieza}>
                  <b>{p.servicio}</b>
                  <span>{p.precio}</span>
                </li>
              ))}
            </ul>
            <p className="l-escenario-cierre">Cada pieza es un servicio de tu catálogo.</p>
          </div>
        </section>

        {/* Lista accesible de los servicios por pieza; en modo estático, junto al motor despiezado */}
        <section className="l-despiece" aria-labelledby="l-despiece-titulo">
          <ImagenMotor cuadro={ULTIMO_CUADRO} className="l-despiece-imagen" alt="El mismo motor despiezado: caja de conexiones, tapas, rotor, estator y ventilador" />
          <div className="l-seccion-texto">
            <h2 id="l-despiece-titulo">Cada pieza es un servicio de tu catálogo.</h2>
          </div>
          <ul className="l-despiece-lista">
            {PIEZAS.map((p) => (
              <li key={p.pieza} data-pieza={p.pieza}>
                <b>{p.servicio}</b>
                <span>{p.precio}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="l-seccion" data-seccion="cotizacion" aria-labelledby="l-s-cot">
          <div className="l-seccion-texto">
            <h2 id="l-s-cot">De la llamada a la cotización.</h2>
            <p>Eliges al cliente, agregas partidas del catálogo y ajustas cantidad o precio. El descuento y el IVA de 16 % se calculan mientras escribes.</p>
          </div>
          <Telefono titulo="Nueva cotización">
            <ul className="l-lista">
              <li>
                <span>
                  Mantenimiento preventivo a motor<small>2 × $1,850.00</small>
                </span>
                <strong>$3,700.00</strong>
              </li>
              <li>
                <span>
                  Mantenimiento a compresor de aire<small>1 × $2,550.00</small>
                </span>
                <strong>$2,550.00</strong>
              </li>
            </ul>
            <dl className="l-totales">
              <div>
                <dt>Descuento 10 %</dt>
                <dd>-$625.00</dd>
              </div>
              <div>
                <dt>IVA 16 %</dt>
                <dd>$900.00</dd>
              </div>
              <div className="l-totales-total">
                <dt>Total</dt>
                <dd data-total="652500">$6,525.00</dd>
              </div>
            </dl>
          </Telefono>
        </section>

        {/* Tablilla: la hoja impresa recibe los sellos Borrador → Enviada → Aceptada con el scroll */}
        <section className="l-tablilla" aria-labelledby="l-s-pdf">
          <div className="l-tablilla-fijo">
            <div className="l-tablilla-imagen">
              <img
                className="l-tablilla-fija"
                src={rutaCuadro('d', animado ? 0 : ULTIMO_TABLILLA, 'tablilla')}
                srcSet={`${rutaCuadro('m', animado ? 0 : ULTIMO_TABLILLA, 'tablilla')} 700w, ${rutaCuadro('d', animado ? 0 : ULTIMO_TABLILLA, 'tablilla')} 1200w`}
                sizes="(min-width: 860px) 55vw, 100vw"
                width="1200"
                height="1200"
                alt="Tablilla con la cotización COT-2026-0009 impresa y los sellos Borrador, Enviada y Aceptada"
                loading="lazy"
                decoding="async"
              />
              <canvas className="l-tablilla-lienzo" aria-hidden="true" />
            </div>
            <div className="l-tablilla-texto">
              <div className="l-fase l-fase-pdf">
                <h2 id="l-s-pdf">Un PDF que se ve profesional.</h2>
                <p>Folio, vigencia, datos del cliente, partidas y totales en tamaño carta, listo para imprimir o enviar al cliente.</p>
              </div>
              <div className="l-fase l-fase-estados">
                <h2>Cada cotización sabe en qué va.</h2>
                <ol className="l-sellos">
                  {ESTADOS.map(([clase, nombre, texto]) => (
                    <li key={clase} className={`l-sello l-sello-${clase}`} data-estado={clase}>
                      <b>{nombre}</b>
                      <span>{texto}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </section>

        {/* Placa de datos (como la de un motor) con las herramientas del taller flotando alrededor */}
        <section className="l-taller" aria-labelledby="l-s-stack">
          <img
            className="l-taller-fijo"
            src={rutaCuadro('d', CUADRO_HERRAMIENTAS, 'herramientas')}
            srcSet={`${rutaCuadro('m', CUADRO_HERRAMIENTAS, 'herramientas')} 900w, ${rutaCuadro('d', CUADRO_HERRAMIENTAS, 'herramientas')} 1600w`}
            sizes="100vw"
            width="1600"
            height="1000"
            alt=""
            loading="lazy"
            decoding="async"
          />
          <canvas className="l-taller-lienzo" aria-hidden="true" />
          <div className="l-placa">
            <div className="l-placa-cabeza">
              <h2 id="l-s-stack">Hecho con</h2>
              <span>N.º de serie COT-2026</span>
            </div>
            <dl className="l-placa-datos">
              {PLACA.map(([dato, valor]) => (
                <div key={dato}>
                  <dt>{dato}</dt>
                  <dd>{valor}</dd>
                </div>
              ))}
            </dl>
            <p className="l-placa-pie">Modelado y renderizado en Blender. Sin fotos de archivo.</p>
          </div>
        </section>

        <section className="l-cierre" aria-labelledby="l-s-cierre">
          <div className="l-cierre-texto">
            <h2 id="l-s-cierre">Listo para cotizar.</h2>
            <p>El motor vuelve a armarse. Tu cotización, también en un minuto.</p>
            <Cta cierre />
          </div>
          <div className="l-cierre-motor">
            <ImagenMotor cuadro={0} className="l-cierre-fijo" alt="" />
            <canvas className="l-cierre-lienzo" aria-hidden="true" />
          </div>
        </section>      </main>

      <footer className="l-pie">
        <div className="l-pie-marca">
          <span className="l-marca">Cotizador</span>
          <p>Cotizaciones con IVA y PDF para talleres de servicio.</p>
        </div>
        <nav className="l-pie-nav" aria-label="Pie de página">
          <Link viewTransition to="/login">
            Probar la demo
          </Link>
          <a href={REPO} target="_blank" rel="noreferrer">
            Código en GitHub
          </a>
          <a href={`${REPO}/blob/main/docs/DISENO.md`} target="_blank" rel="noreferrer">
            Cómo está diseñado
          </a>
        </nav>
        <p className="l-pie-aviso">
          Demo de portafolio con datos 100 % ficticios: negocios, personas, teléfonos y precios son inventados. Fuentes Big
          Shoulders Display e IBM Plex Sans (licencia OFL).
        </p>
        <p className="l-pie-firma">© 2026 Joshua Rodríguez</p>
      </footer>
    </div>
  );
}
