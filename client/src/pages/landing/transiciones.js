// Transiciones entre secciones y piezas 3D de la interfaz. Se llama dentro del gsap.context de
// animaciones.js. Todo es transform/opacity y va ligado al scroll (en celular no depende del mouse).
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const limitar = (x) => Math.min(Math.max(x, 0), 1);

export function iniciarTransiciones(raiz) {
  const q = (sel) => raiz.querySelector(sel);
  const qa = (sel) => [...raiz.querySelectorAll(sel)];

  // El motor se aleja en profundidad mientras la banda del catálogo le pasa por encima
  gsap.to('.l-escenario-fijo', {
    scale: 0.86,
    opacity: 0.25,
    transformOrigin: '50% 100%',
    ease: 'none',
    scrollTrigger: { trigger: '.l-escenario', start: 'bottom bottom', end: 'bottom 25%', scrub: true },
  });

  // Las cotas se van antes que el motor: a medio desvanecer solo estorban
  gsap.to(['.l-cotas', '.l-cotas-movil'], {
    autoAlpha: 0,
    ease: 'none',
    scrollTrigger: { trigger: '.l-escenario', start: 'bottom bottom', end: 'bottom 85%', scrub: true },
  });

  // Las cintas entran desde lados opuestos
  qa('.l-cinta').forEach((cinta, i) => {
    gsap.fromTo(
      cinta,
      { xPercent: i ? 14 : -14 },
      { xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.l-banda', start: 'top bottom', end: 'center 55%', scrub: true } },
    );
  });

  // Titulares: cada palabra se levanta girando desde el piso
  qa('.l-titular').forEach((titular) => {
    gsap.fromTo(
      titular.querySelectorAll('.l-voltea'),
      { rotateX: -88, yPercent: 35, opacity: 0 },
      {
        rotateX: 0,
        yPercent: 0,
        opacity: 1,
        ease: 'power2.out',
        stagger: 0.12,
        scrollTrigger: { trigger: titular, start: 'top 96%', end: 'top 62%', scrub: true },
      },
    );
  });

  // Pila: cada tarjeta tapada se hunde hacia atrás; los teléfonos giran al llegar
  const huecos = qa('.l-ficha-hueco');
  const fichas = huecos.map((h) => h.firstElementChild);
  const equipos = qa('.l-ficha-equipo');
  const acomodar = () => {
    const alto = window.innerHeight;
    const arribas = huecos.map((h) => h.getBoundingClientRect().top);
    fichas.forEach((ficha, i) => {
      // cuánto la cubren las que vienen detrás (0..n)
      let tapada = 0;
      for (let j = i + 1; j < huecos.length; j++) tapada += limitar((alto - arribas[j]) / (alto - 130));
      ficha.style.transform = `perspective(1200px) translateY(${(-tapada * 6).toFixed(1)}px) rotateX(${(-tapada * 3).toFixed(2)}deg) scale(${(1 - tapada * 0.045).toFixed(3)})`;
      ficha.style.opacity = (1 - Math.max(tapada - 1, 0) * 0.25).toFixed(2);
      const llegada = limitar((alto - arribas[i]) / (alto - 100));
      equipos[i].style.setProperty('--giro', `${(-46 + 32 * llegada + tapada * 8).toFixed(1)}deg`);
    });
  };
  ScrollTrigger.create({ trigger: '.l-pila', start: 'top bottom', end: 'bottom top', onUpdate: acomodar, onRefresh: acomodar });

  // La tablilla se hunde mientras el panel de la placa le sube encima
  gsap.to('.l-tablilla-fijo', {
    scale: 0.88,
    opacity: 0.3,
    transformOrigin: '50% 30%',
    ease: 'none',
    scrollTrigger: { trigger: '.l-tablilla', start: 'bottom 200%', end: 'bottom 100%', scrub: true },
  });

  // Placa de datos: llega girando como una tarjeta
  gsap.fromTo(
    '.l-placa-giro',
    { rotateY: -65, rotateX: 22, y: 90, transformPerspective: 1100 },
    { rotateY: 0, rotateX: 0, y: 0, ease: 'power1.out', scrollTrigger: { trigger: '.l-taller', start: 'top 85%', end: 'center 52%', scrub: true } },
  );

  // Cierre: el piso avanza hacia el motor
  gsap.fromTo(
    '.l-piso span',
    { backgroundPosition: '0px 0px, 0px 0px' },
    { backgroundPosition: '0px 0px, 0px 288px', ease: 'none', scrollTrigger: { trigger: '.l-cierre-zona', start: 'top bottom', end: 'bottom bottom', scrub: true } },
  );

  // Con mouse: las piezas marcadas se inclinan hacia el puntero
  const quitar = [];
  if (window.matchMedia('(pointer: fine)').matches) {
    for (const el of qa('.l-inclina')) {
      const mover = (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--ry', `${(((e.clientX - r.left) / r.width - 0.5) * 14).toFixed(2)}deg`);
        el.style.setProperty('--rx', `${((0.5 - (e.clientY - r.top) / r.height) * 12).toFixed(2)}deg`);
      };
      const salir = () => {
        el.style.removeProperty('--rx');
        el.style.removeProperty('--ry');
      };
      el.addEventListener('pointermove', mover);
      el.addEventListener('pointerleave', salir);
      quitar.push(() => {
        el.removeEventListener('pointermove', mover);
        el.removeEventListener('pointerleave', salir);
      });
    }
  }

  return () => {
    quitar.forEach((fn) => fn());
    fichas.forEach((f) => f.removeAttribute('style'));
    if (!q('.l-pila')) return;
    equipos.forEach((e) => e.style.removeProperty('--giro'));
  };
}
