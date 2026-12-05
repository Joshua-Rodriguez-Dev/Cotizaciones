// El sello de goma va aparte de los cuadros de la tablilla: es una sola imagen que se mueve
// sobre la hoja con las posiciones calculadas en Blender (sello.json). Así su movimiento es
// continuo, aunque viaje mucho entre un cuadro de la hoja y el siguiente.
import datos from './sello.json';

// puntos: [baseX, baseY, escala, sombraX, sombraY, altura, ángulo] por muestra, en fracciones del render
function muestra(posicion) {
  const u = (posicion / (datos.cuadros - 1)) * (datos.puntos.length - 1);
  const a = Math.min(Math.floor(u), datos.puntos.length - 1);
  const b = Math.min(a + 1, datos.puntos.length - 1);
  return datos.puntos[a].map((v, i) => v + (datos.puntos[b][i] - v) * (u - a));
}

export function crearCapaSello() {
  const imagen = new Image();
  imagen.src = `${import.meta.env.BASE_URL}tablilla/sello.webp`;
  const { x: refX, y: refY, escala: refEscala, angulo: refAngulo, caja } = datos.ref;

  return {
    alCargar(fn) {
      imagen.onload = fn;
    },
    // g: dónde quedó dibujado el cuadro de la hoja dentro del canvas
    dibujar(ctx, g, posicion) {
      if (!imagen.complete || !imagen.naturalWidth) return;
      const [x, y, escala, sombraX, sombraY, altura, angulo] = muestra(posicion);
      // Sombra suave sobre la hoja: más marcada cuanto más cerca está el sello
      const fuerza = 0.38 * Math.max(0, 1 - altura / 2.2);
      if (fuerza > 0.01) {
        const radio = escala * g.w * (0.95 + altura * 0.25);
        ctx.save();
        ctx.translate(g.x + sombraX * g.w, g.y + sombraY * g.h);
        ctx.scale(1, 0.46);
        const degradado = ctx.createRadialGradient(0, 0, radio * 0.35, 0, 0, radio);
        degradado.addColorStop(0, `rgba(30, 14, 4, ${fuerza})`);
        degradado.addColorStop(1, 'rgba(30, 14, 4, 0)');
        ctx.fillStyle = degradado;
        ctx.fillRect(-radio, -radio, radio * 2, radio * 2);
        ctx.restore();
      }
      const k = escala / refEscala;
      ctx.save();
      ctx.translate(g.x + x * g.w, g.y + y * g.h);
      ctx.rotate(angulo - refAngulo);
      ctx.drawImage(
        imagen,
        (caja[0] - refX) * k * g.w,
        (caja[1] - refY) * k * g.h,
        (caja[2] - caja[0]) * k * g.w,
        (caja[3] - caja[1]) * k * g.h,
      );
      ctx.restore();
    },
  };
}
