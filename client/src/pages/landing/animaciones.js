// Animaciones de la landing "Taller de noche" (chunk aparte: GSAP + ScrollTrigger + Lenis).
// Solo se importa si NO se pidió reducir movimiento; sin este módulo la landing es estática y completa.
//
// El motor es una secuencia de cuadros renderizados en Blender (secuencia.js). El scroll del
// escenario elige el cuadro: el motor se despieza y las cotas siguen a cada pieza real.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { crearSecuencia, rutasCuadros } from './secuencia.js';
import datos from './motor-puntos.json';

gsap.registerPlugin(ScrollTrigger);

const mxn = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
const DURACION_MAX_INTRO = 2; // segundos (requisito: ≤ 2 s)

// Avance del escenario (0..1) en el que aparece cada cota. La caja va al final: a mitad del recorrido\n// la cámara se acerca y la caja queda pegada al borde de arriba.
// Avance de la tablilla (0..1) en el que cae cada sello (igual que en taller_blender.py)
const SELLO = { borrador: 0.32, enviada: 0.56, aceptada: 0.8 };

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
  // Cuadros de 900 px en pantallas chicas y de 1600 px en las grandes
  const rutas = rutasCuadros(window.innerWidth * (window.devicePixelRatio || 1) > 1300 ? 'd' : 'm', datos.cuadros);
  const q = (sel) => raiz.querySelector(sel);
  const qa = (sel) => [...raiz.querySelectorAll(sel)];
  const ancho = () => window.innerWidth >= 860;
  const destructores = [];

  // ── Secuencia del motor
  let alCargarIntro = null;
  const secuencia = crearSecuencia({
    canvas: q('.l-motor-lienzo'),
    rutas,
    ancho: datos.ancho,
    alto: datos.alto,
    alCargar: (n, total) => alCargarIntro?.(n, total),
  });
  let disparador = null;
  // Al llegar el primer cuadro: ocultar la imagen fija y colocar todo según el scroll actual
  // (puede no ser 0 si la página se recargó a la mitad).
  secuencia.listo.then(() => {
    raiz.classList.add('l-lienzo-listo');
    alAvanzar(disparador?.progress ?? 0);
  });

  const cotas = qa('.l-cota').map((li) => ({
    pieza: li.dataset.pieza,
    punto: li.querySelector('.l-cota-punto'),
    texto: li.querySelector('.l-cota-texto'),
    linea: li.querySelector('line'),
  }));
  for (const { pieza, texto } of cotas) texto.classList.add(`l-cota-${DISPOSICION[pieza].h}`);
  const marcas = qa('[data-pieza]');
  let ultimoCuadro = 0;
  // Tamaños de las etiquetas y límites (encabezado arriba, titular de cierre abajo): se miden
  // solo al iniciar y al redimensionar, nunca en cada cuadro.
  let medidas = null;
  function medir() {
    const fijo = q('.l-escenario-fijo');
    const cierre = q('.l-escenario-cierre');
    medidas = {
      ancho: fijo.clientWidth,
      arriba: (document.querySelector('.l-encabezado')?.offsetHeight ?? 64) + 12,
      abajo: (cierre && cierre.offsetHeight ? cierre.offsetTop : fijo.clientHeight) - 16,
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
      // Caja de la etiqueta, recorrida para no salirse ni tapar el encabezado o el titular de cierre
      let izq = h === 'der' ? ax - w : ax;
      let arriba = v === 'abajo' ? ay - alto : v === 'centro' ? ay - alto / 2 : ay;
      izq = Math.min(Math.max(izq, 16), medidas.ancho - 16 - w);
      arriba = Math.min(Math.max(arriba, medidas.arriba), medidas.abajo - alto);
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
  function alAvanzar(p) {
    const indice = Math.round(p * (rutas.length - 1));
    secuencia.mostrar(indice);
    ultimoCuadro = indice;
    colocarCotas(indice);
    // La última pieza que apareció se resalta (en celular es la única etiqueta visible)
    const reciente = Object.keys(APARICION).filter((pieza) => p >= APARICION[pieza]).at(-1);
    for (const el of marcas) {
      el.classList.toggle('l-activa', p >= APARICION[el.dataset.pieza]);
      el.classList.toggle('l-reciente', el.dataset.pieza === reciente);
    }
    q('.l-escenario-cierre')?.classList.toggle('l-activa', p >= 0.88);
  }
  const alRedimensionar = () => {
    medir();
    colocarCotas(ultimoCuadro);
  };
  document.fonts?.ready.then(alRedimensionar);
  window.addEventListener('resize', alRedimensionar);

  // ── Scroll suave solo con mouse/trackpad (en táctil el scroll nativo es mejor)
  let lenis = null;
  const alTick = (t) => lenis?.raf(t * 1000);
  if (window.matchMedia('(pointer: fine)').matches) {
    lenis = new Lenis({ lerp: 0.12, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(alTick);
    gsap.ticker.lagSmoothing(0);
  }

  const ctx = gsap.context(() => {
    // Estado inicial del hero (el titular ya está pintado en gris: cuenta para el LCP)
    gsap.set('.l-palabra', { filter: 'blur(8px)', color: '#5d564d', y: 18 });
    gsap.set(['.l-bajada', '.l-hero .l-cta'], { opacity: 0, y: 16 });

    // ── Escenario: el scroll recorre la secuencia completa
    disparador = ScrollTrigger.create({
      trigger: '.l-escenario',
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: ({ progress }) => alAvanzar(progress),
    });

    // El texto del hero se va al empezar el despiece
    gsap.to('.l-hero-texto', {
      opacity: 0,
      y: -70,
      ease: 'none',
      scrollTrigger: { trigger: '.l-escenario', start: 'top top', end: '14% top', scrub: true },
    });

    // En escritorio el motor arranca a la derecha (junto al titular) y se centra al abrirse
    if (ancho()) {
      gsap.fromTo(
        '.l-motor-lienzo',
        { xPercent: 16 },
        {
          xPercent: 0,
          ease: 'none',
          scrollTrigger: { trigger: '.l-escenario', start: 'top top', end: '32% top', scrub: true },
        },
      );
    }

    // La pared del taller se aleja y se oscurece mientras el motor se despieza (las cotas se leen mejor)
    gsap.to('.l-fondo', {
      scale: 1.1,
      opacity: 0.35,
      ease: 'none',
      scrollTrigger: { trigger: '.l-escenario', start: 'top top', end: '60% top', scrub: true },
    });

    // ── Secciones siguientes
    qa('.l-seccion-texto').forEach((bloque) => entrar(bloque, { y: 40 }));
    entrar('[data-seccion="cotizacion"] .l-telefono', { y: 80 });
    escalonar('[data-seccion="cotizacion"] .l-lista li');

    const total = q('[data-total]');
    if (total) {
      const valor = { v: 0 };
      gsap.to(valor, {
        v: Number(total.dataset.total),
        ease: 'none',
        onUpdate: () => {
          total.textContent = mxn.format(Math.round(valor.v) / 100);
        },
        scrollTrigger: { trigger: total, start: 'top 85%', end: 'top 45%', scrub: true },
      });
    }

    // ── Tablilla: la secuencia avanza con el scroll; el texto pasa del PDF a los estados
    const tablilla = reproductor({ seccion: '.l-tablilla', objeto: 'tablilla', total: 72, ancho: 1200, alto: 1200, fundir: false });
    const sellos = qa('.l-sello');
    if (tablilla) {
      ScrollTrigger.create({
        trigger: '.l-tablilla',
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: ({ progress: p }) => {
          tablilla.mostrar(p * 71);
          tablilla.el.classList.toggle('l-fase-2', p >= 0.2);
          for (const li of sellos) li.classList.toggle('l-activa', p >= SELLO[li.dataset.estado]);
        },
      });
    }

    // ── Herramientas: giran despacio mientras la sección cruza la pantalla
    const herramientas = reproductor({ seccion: '.l-taller', objeto: 'herramientas', total: 48, ancho: 1600, alto: 1000, ajuste: 'cubrir', fundir: false });
    if (herramientas) {
      ScrollTrigger.create({
        trigger: '.l-taller',
        start: 'top bottom',
        end: 'bottom top',
        scrub: true,
        onUpdate: ({ progress }) => herramientas.mostrar(progress * 47),
      });
    }
    gsap.fromTo(
      '.l-placa',
      { rotateX: 16, y: 60, transformPerspective: 1100 },
      { rotateX: 0, y: 0, ease: 'none', scrollTrigger: { trigger: '.l-taller', start: 'top 85%', end: 'center 55%', scrub: true } },
    );

    // ── Cierre: el motor se vuelve a armar (mismos cuadros del escenario, al revés)
    const cierre = reproductor({ seccion: '.l-cierre', objeto: 'motor', total: datos.cuadros, ancho: datos.ancho, alto: datos.alto, rutasPropias: rutas });
    if (cierre) {
      cierre.mostrar(datos.cuadros - 1);
      ScrollTrigger.create({
        trigger: '.l-cierre',
        start: 'top 90%',
        end: 'center 55%',
        scrub: true,
        onUpdate: ({ progress }) => cierre.mostrar((1 - progress) * (datos.cuadros - 1)),
      });
    }
    entrar('.l-cierre-texto', { y: 50 });  }, raiz);

  // Reproductor que descarga sus cuadros solo cuando su sección está a ~2 pantallas de distancia
  function reproductor({ seccion, objeto, total, ancho: an, alto: al, ajuste, fundir, rutasPropias }) {
    const el = q(seccion);
    const canvas = el?.querySelector('canvas');
    if (!canvas) return null;
    const variante = window.innerWidth * (window.devicePixelRatio || 1) > 1100 ? 'd' : 'm';
    let sec = null;
    let pendiente = 0;
    const crear = () => {
      if (sec) return;
      sec = crearSecuencia({ canvas, rutas: rutasPropias ?? rutasCuadros(variante, total, objeto), ancho: an, alto: al, ajuste, fundir });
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

  function entrar(objetivo, desde) {
    gsap.from(objetivo, { ...desde, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: objetivo, start: 'top 88%', once: true } });
  }
  function escalonar(selector) {
    const elementos = qa(selector);
    if (!elementos.length) return;
    gsap.from(elementos, { opacity: 0, y: 24, duration: 0.6, ease: 'power3.out', stagger: 0.08, scrollTrigger: { trigger: elementos[0], start: 'top 90%', once: true } });
  }

  function revelarHero() {
    ctx.add(() => {
      gsap
        .timeline()
        .to('.l-palabra', { filter: 'blur(0px)', color: '#ece5d9', y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08 })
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
      if (lenis) {
        gsap.ticker.remove(alTick);
        lenis.destroy();
      }
    },
  };
}
