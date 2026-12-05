// Animaciones de la landing "Taller de noche" (chunk aparte: GSAP + ScrollTrigger).
// Solo se importa si NO se pidió reducir movimiento; sin este módulo la landing es estática y completa.
//
// El scroll es el nativo y ninguna sección se queda fija: cada secuencia renderizada en Blender
// (secuencia.js) avanza mientras su sección sube por la pantalla.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { crearSecuencia, rutasCuadros, elegirVariante, TAMANOS } from './secuencia.js';
import datos from './motor-puntos.json';
import { iniciarTransiciones } from './transiciones.js';

gsap.registerPlugin(ScrollTrigger);
// En celular la barra de direcciones cambia el alto al desplazarse: no recalcular todo por eso
ScrollTrigger.config({ ignoreMobileResize: true });

const DURACION_MAX_INTRO = 2; // segundos (requisito: ≤ 2 s)

// Avance de la tablilla (0..1) en el que cae cada sello (igual que en taller_blender.py)
const SELLO = { borrador: 0.32, enviada: 0.56, aceptada: 0.8 };

// Avance del despiece (0..1) en el que aparece cada cota. La caja va al final: a mitad del recorrido
// la cámara se acerca y la caja queda pegada al borde de arriba.
const APARICION = { rodamiento: 0.42, estator: 0.5, rotor: 0.58, ventilador: 0.66, caja: 0.74 };

// Dónde va la etiqueta de cada pieza respecto a su punto (px a 1440 de ancho), elegido para caer en
// espacio libre con el motor despiezado. h: qué borde de la etiqueta toca la línea (izq/der);
// v: en qué altura de la etiqueta (arriba/centro/abajo).
const DISPOSICION = {
  caja: { dx: 72, dy: 0, h: 'izq', v: 'centro' },
  estator: { dx: -150, dy: -150, h: 'der', v: 'abajo' },
  rodamiento: { dx: 90, dy: -150, h: 'izq', v: 'abajo' },
  rotor: { dx: 70, dy: 120, h: 'izq', v: 'arriba' },
  ventilador: { dx: -50, dy: 130, h: 'der', v: 'arriba' },
};

export function iniciarAnimaciones({ raiz, conIntro, inicioIntro = performance.now(), alTerminarIntro }) {
  const q = (sel) => raiz.querySelector(sel);
  const qa = (sel) => [...raiz.querySelectorAll(sel)];
  const ancho = () => window.innerWidth >= 860;
  const destructores = [];

  // ── Secuencia del motor (tamaño de los cuadros según lo que dibuja el canvas)
  const lienzoMotor = q('.l-motor-lienzo');
  const varianteMotor = elegirVariante('motor', Math.min(lienzoMotor.clientWidth, lienzoMotor.clientHeight * 1.6));
  const rutas = rutasCuadros(varianteMotor, datos.cuadros);
  const anchoMotor = TAMANOS.motor[varianteMotor];
  const altoMotor = (anchoMotor * datos.alto) / datos.ancho;
  let alCargarIntro = null;
  const secuencia = crearSecuencia({
    canvas: lienzoMotor,
    rutas,
    ancho: anchoMotor,
    alto: altoMotor,
    alCargar: (n, total) => alCargarIntro?.(n, total),
    alDibujar: (i) => alMostrar(i), // las cotas siguen al cuadro que de verdad se ve
  });
  secuencia.listo.then(() => q('.l-despiece').classList.add('l-cargada'));

  const cotas = qa('.l-cota').map((li) => ({
    pieza: li.dataset.pieza,
    punto: li.querySelector('.l-cota-punto'),
    texto: li.querySelector('.l-cota-texto'),
    linea: li.querySelector('line'),
  }));
  for (const { pieza, texto } of cotas) texto.classList.add(`l-cota-${DISPOSICION[pieza].h}`);
  const marcas = qa('[data-pieza]');
  let ultimoCuadro = 0;
  // Tamaños de las etiquetas y de la escena: se miden solo al iniciar y al redimensionar
  let medidas = null;
  function medir() {
    const escena = q('.l-despiece-escena');
    medidas = {
      ancho: escena.clientWidth,
      alto: escena.clientHeight,
      textos: cotas.map(({ texto }) => [texto.offsetWidth, texto.offsetHeight]),
    };
  }
  function colocarCotas(indice) {
    if (!medidas) medir();
    const puntos = datos.puntos[indice];
    const escala = Math.min(Math.max(window.innerWidth / 1440, 0.7), 1.2);
    cotas.forEach(({ pieza, punto, texto, linea }, n) => {
      const [x, y] = secuencia.aPantalla(puntos[pieza]);
      const { dx, dy, h, v } = DISPOSICION[pieza];
      const [w, alto] = medidas.textos[n];
      const ax = x + dx * escala;
      const ay = y + dy * escala;
      // Caja de la etiqueta, recorrida para no salirse de la escena
      let izq = h === 'der' ? ax - w : ax;
      let arriba = v === 'abajo' ? ay - alto : v === 'centro' ? ay - alto / 2 : ay;
      izq = Math.min(Math.max(izq, 16), medidas.ancho - 16 - w);
      arriba = Math.min(Math.max(arriba, 8), medidas.alto - 8 - alto);
      const lx = h === 'der' ? izq + w : izq;
      const ly = Math.min(Math.max(ay, arriba), arriba + alto);
      punto.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      texto.style.transform = `translate(${izq.toFixed(1)}px, ${arriba.toFixed(1)}px)`;
      linea.setAttribute('x1', x.toFixed(1));
      linea.setAttribute('y1', y.toFixed(1));
      linea.setAttribute('x2', lx.toFixed(1));
      linea.setAttribute('y2', ly.toFixed(1));
    });
  }
  function alMostrar(indice) {
    ultimoCuadro = indice;
    colocarCotas(indice);
    const p = indice / (rutas.length - 1);
    // La última pieza que apareció se resalta
    const reciente = Object.keys(APARICION).filter((pieza) => p >= APARICION[pieza]).at(-1);
    for (const el of marcas) {
      el.classList.toggle('l-activa', p >= APARICION[el.dataset.pieza]);
      el.classList.toggle('l-reciente', el.dataset.pieza === reciente);
    }
  }
  const alRedimensionar = () => {
    medir();
    colocarCotas(ultimoCuadro);
  };
  document.fonts?.ready.then(alRedimensionar);
  window.addEventListener('resize', alRedimensionar);

  const ctx = gsap.context(() => {
    // Estado inicial del hero (el titular ya está pintado en gris: cuenta para el LCP)
    // El desenfoque solo en pantallas grandes: en celular cuesta cuadros
    gsap.set('.l-palabra', { filter: ancho() ? 'blur(8px)' : 'none', color: '#5d564d', y: 18 });
    gsap.set(['.l-bajada', '.l-hero .l-cta'], { opacity: 0, y: 16 });

    // La pared del taller se acerca y se oscurece mientras la portada se va
    gsap.to('.l-fondo', {
      scale: 1.12,
      opacity: 0.4,
      ease: 'none',
      scrollTrigger: { trigger: '.l-escenario', start: 'top top', end: 'bottom top', scrub: true },
    });

    // ── Despiece: el motor se abre mientras su escena sube hasta el centro de la pantalla
    ScrollTrigger.create({
      trigger: '.l-despiece-escena',
      start: 'top 80%',
      end: 'center 42%',
      scrub: true,
      onUpdate: ({ progress }) => secuencia.mostrar(progress * (rutas.length - 1)),
      onRefresh: ({ progress }) => secuencia.mostrar(progress * (rutas.length - 1)),
    });

    // ── Tablilla: la hoja recibe los sellos mientras sube por la pantalla
    const tablilla = reproductor({
      seccion: '.l-tablilla',
      objeto: 'tablilla',
      total: 72,
      aspecto: 1,
      alDibujar: (i) => {
        for (const li of qa('.l-sello')) li.classList.toggle('l-activa', i / 71 >= SELLO[li.dataset.estado]);
      },
    });
    if (tablilla) {
      const avanzar = ({ progress }) => tablilla.mostrar(progress * 71);
      ScrollTrigger.create({
        trigger: '.l-tablilla-imagen',
        start: 'top 75%',
        end: 'center 40%',
        scrub: true,
        onUpdate: avanzar,
        onRefresh: avanzar,
      });
    }

    // ── Herramientas: giran despacio mientras la sección cruza la pantalla
    const herramientas = reproductor({ seccion: '.l-taller', objeto: 'herramientas', total: 48, aspecto: 1.6, ajuste: 'cubrir' });
    if (herramientas) {
      ScrollTrigger.create({
        trigger: '.l-taller',
        start: 'top bottom',
        end: 'bottom top',
        scrub: true,
        onUpdate: ({ progress }) => herramientas.mostrar(progress * 47),
      });
    }

    // ── Cierre: el motor se vuelve a armar (mismos cuadros del escenario, al revés)
    // Recorre mucho en poco scroll: con la mitad de los cuadros se ve igual y decodifica la mitad
    const cierre = reproductor({ seccion: '.l-cierre', objeto: 'motor', total: datos.cuadros, aspecto: 1.6, variante: varianteMotor, cada: 2 });
    const ultimoCierre = Math.ceil((datos.cuadros - 1) / 2);
    if (cierre) {
      cierre.mostrar(ultimoCierre);
      ScrollTrigger.create({
        trigger: '.l-cierre',
        start: 'top 90%',
        end: 'center 55%',
        scrub: true,
        onUpdate: ({ progress }) => cierre.mostrar((1 - progress) * ultimoCierre),
      });
    }
    destructores.push(iniciarTransiciones(raiz));
  }, raiz);

  // Reproductor que descarga sus cuadros solo cuando su sección está a ~2 pantallas de distancia
  function reproductor({ seccion, objeto, total, aspecto, ajuste, variante: fija, alDibujar, cada = 1 }) {
    const el = q(seccion);
    const canvas = el?.querySelector('canvas');
    if (!canvas) return null;
    const { clientWidth: w, clientHeight: h } = canvas;
    const variante = fija ?? elegirVariante(objeto, ajuste === 'cubrir' ? Math.max(w, h * aspecto) : Math.min(w, h * aspecto));
    const an = TAMANOS[objeto][variante];
    let sec = null;
    let pendiente = 0;
    const crear = () => {
      if (sec) return;
      sec = crearSecuencia({ canvas, rutas: rutasCuadros(variante, total, objeto).filter((_, i) => i % cada === 0 || i === total - 1), ancho: an, alto: an / aspecto, ajuste, alDibujar });
      sec.listo.then(() => el.classList.add('l-cargada'));
      sec.mostrar(pendiente);
      destructores.push(() => sec.destruir());
    };
    ScrollTrigger.create({ trigger: el, start: 'top 300%', once: true, onEnter: crear });
    return {
      el,
      mostrar(i) {
        pendiente = i;
        sec?.mostrar(i);
      },
    };
  }

  function revelarHero() {
    ctx.add(() => {
      gsap
        .timeline()
        .to('.l-palabra', { filter: ancho() ? 'blur(0px)' : 'none', color: '#ece5d9', y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08 })
        .to(['.l-bajada', '.l-hero .l-cta'], { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out', stagger: 0.08 }, '-=0.5');
    });
  }

  // ── Preloader: barra = descarga real de los primeros cuadros; ≤ 2 s y saltable
  let introTerminada = !conIntro;
  const restanteMs = () => DURACION_MAX_INTRO * 1000 - (performance.now() - inicioIntro);
  const tope = conIntro ? setTimeout(() => terminarIntro(), Math.max(restanteMs(), 0) + 150) : null;

  function terminarIntro({ rapido = false } = {}) {
    if (introTerminada) return;
    introTerminada = true;
    clearTimeout(tope);
    alCargarIntro = null;
    const duracion = rapido ? 0.2 : 0.45;
    let cerrado = false;
    const cerrar = () => {
      if (cerrado) return;
      cerrado = true;
      alTerminarIntro();
      revelarHero();
      const libre = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
      libre(() => ScrollTrigger.refresh(), { timeout: 1000 });
    };
    gsap.to(q('.l-preloader'), { opacity: 0, duration: duracion, ease: 'power2.in', onComplete: cerrar });
    setTimeout(cerrar, duracion * 1000 + 250); // nunca dejar el preloader tapando la página
  }

  if (conIntro) {
    const barra = q('.l-preloader-barra span');
    const meta = Math.min(12, rutas.length); // con 12 cuadros el scroll ya se ve fluido
    alCargarIntro = (n) => {
      gsap.to(barra, { scaleX: Math.min(n / meta, 1), duration: 0.3, ease: 'power1.out', overwrite: true });
      if (n >= meta) setTimeout(() => terminarIntro(), Math.max(0, 900 - (DURACION_MAX_INTRO * 1000 - restanteMs())));
    };
  } else {
    revelarHero();
  }

  return {
    saltarIntro() {
      terminarIntro({ rapido: true });
    },
    destruir() {
      clearTimeout(tope);
      window.removeEventListener('resize', alRedimensionar);
      secuencia.destruir();
      destructores.forEach((fn) => fn());
      ctx.revert();
    },
  };
}
