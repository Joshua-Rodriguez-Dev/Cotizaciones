// Transiciones entre secciones y piezas 3D de la interfaz. Se llama dentro del gsap.context de
// animaciones.js. Todo es transform/opacity y va ligado al scroll (en celular no depende del mouse).
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const limitar = (x) => Math.min(Math.max(x, 0), 1);

export function iniciarTransiciones(raiz) {
  const qa = (sel) => [...raiz.querySelectorAll(sel)];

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

  // Tarjetas: cada una se endereza al llegar y su teléfono gira
  qa('.l-ficha').forEach((ficha) => {
    gsap.fromTo(
      ficha,
      { rotateX: 16, y: 56, transformPerspective: 1200, transformOrigin: '50% 100%' },
      { rotateX: 0, y: 0, ease: 'power1.out', scrollTrigger: { trigger: ficha.parentElement, start: 'top 98%', end: 'top 55%', scrub: true } },
    );
    gsap.fromTo(
      ficha.querySelector('.l-ficha-equipo'),
      { '--giro': '-46deg' },
      { '--giro': '-12deg', ease: 'none', scrollTrigger: { trigger: ficha.parentElement, start: 'top bottom', end: 'bottom 55%', scrub: true } },
    );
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

  return () => quitar.forEach((fn) => fn());
}
