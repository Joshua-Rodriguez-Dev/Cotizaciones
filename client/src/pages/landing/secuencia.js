// Reproductor de la secuencia renderizada en Blender: dibuja en un <canvas> el cuadro
// que corresponde al avance del scroll (técnica de "image sequence", sin WebGL).
//
// crearSecuencia({ canvas, rutas, ancho, alto, alCargar }) devuelve:
//   mostrar(indice)          dibuja ese cuadro (o el más cercano ya descargado)
//   aPantalla([nx, ny])      punto normalizado del render → px CSS dentro del canvas
//   listo                    promesa: el primer cuadro ya se dibujó
//   destruir()
//
// Orden de descarga: primero el cuadro 0 y el último; luego en saltos (16, 8, 4, 2, 1)
// para que cualquier punto del scroll tenga pronto un cuadro aproximado.

// Los cuadros viven en client/public/<objeto>/{d,m}/ (d = grande, m = para celular).
// Objetos: motor (64 cuadros), tablilla (72) y herramientas (48).
export function rutaCuadro(variante, i, objeto = 'motor') {
  return `${import.meta.env.BASE_URL}${objeto}/${variante}/cuadro_${String(i).padStart(3, '0')}.webp`;
}

export function rutasCuadros(variante, total, objeto = 'motor') {
  return Array.from({ length: total }, (_, i) => rutaCuadro(variante, i, objeto));
}

// Imágenes compartidas entre reproductores (el cierre reutiliza los cuadros del motor)
const cache = new Map();
function pedirImagen(ruta) {
  if (!cache.has(ruta)) {
    cache.set(
      ruta,
      new Promise((resolver) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => resolver(img);
        img.onerror = () => resolver(null);
        img.src = ruta;
      }),
    );
  }
  return cache.get(ruta);
}

function ordenDeCarga(total) {
  const orden = [0, total - 1];
  for (const paso of [16, 8, 4, 2, 1]) {
    for (let i = 0; i < total; i += paso) if (!orden.includes(i)) orden.push(i);
  }
  return orden;
}

export function crearSecuencia({ canvas, rutas, ancho, alto, alCargar, ajuste = 'contener', fundir = true }) {
  const ctx = canvas.getContext('2d');
  const imagenes = new Array(rutas.length);
  let cargados = 0;
  let pedido = 0;
  let dibujado = -1;
  let cancelado = false;
  let avisarListo;
  const listo = new Promise((r) => (avisarListo = r));

  // Cómo cabe el render (ancho × alto) en el canvas. "contener": completo (en vertical se agranda
  // para no verse diminuto si el render es apaisado); "cubrir": llena el canvas y recorta orillas.
  function geometria() {
    const W = canvas.width;
    const H = canvas.height;
    const vertical = H > W && ancho > alto;
    const escala =
      ajuste === 'cubrir' ? Math.max(W / ancho, H / alto) : vertical ? (W * 1.25) / ancho : Math.min(W / ancho, H / alto);
    const w = ancho * escala;
    const h = alto * escala;
    return { x: (W - w) / 2, y: vertical ? H * 0.42 - h / 2 : (H - h) / 2, w, h };
  }

  function cercano(i) {
    for (let d = 0; d < rutas.length; d++) {
      if (imagenes[i - d]) return { img: imagenes[i - d], i: i - d };
      if (imagenes[i + d]) return { img: imagenes[i + d], i: i + d };
    }
    return null;
  }

  function dibujar() {
    const c = cercano(pedido);
    if (!c || c.i === dibujado) return;
    const g = geometria();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(c.img, g.x, g.y, g.w, g.h);
    if (fundir) desvanecerBordes(g);
    avisarListo(); // la primera vez resuelve `listo`; las siguientes no hacen nada
    dibujado = c.i;
  }

  // Si el render no llena el canvas, sus orillas se funden con el fondo en vez de cortarse en seco
  function desvanecerBordes(g) {
    const borde = 0.16;
    const lados = [];
    if (g.y > 1) lados.push(ctx.createLinearGradient(0, g.y, 0, g.y + g.h));
    if (g.x > 1) lados.push(ctx.createLinearGradient(g.x, 0, g.x + g.w, 0));
    if (!lados.length) return;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-in';
    for (const degradado of lados) {
      degradado.addColorStop(0, 'rgb(0 0 0 / 0)');
      degradado.addColorStop(borde, '#000');
      degradado.addColorStop(1 - borde, '#000');
      degradado.addColorStop(1, 'rgb(0 0 0 / 0)');
      ctx.fillStyle = degradado;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.restore();
  }

  function ajustar() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    dibujado = -2; // forzar redibujo con el nuevo tamaño
    dibujar();
  }
  const observador = new ResizeObserver(ajustar);
  observador.observe(canvas);

  async function cargar(i) {
    const img = await pedirImagen(rutas[i]);
    if (cancelado || !img) return;
    imagenes[i] = img;
    cargados += 1;
    alCargar?.(cargados, rutas.length);
    dibujar();
  }

  (async () => {
    const orden = ordenDeCarga(rutas.length);
    await cargar(orden[0]);
    const resto = orden.slice(1);
    let k = 0;
    // 4 descargas a la vez: rápido sin saturar la red del celular
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        while (k < resto.length && !cancelado) await cargar(resto[k++]);
      }),
    );
  })();

  return {
    listo,
    mostrar(indice) {
      pedido = Math.max(0, Math.min(rutas.length - 1, Math.round(indice)));
      dibujar();
    },
    aPantalla([nx, ny]) {
      const g = geometria();
      const dpr = canvas.width / (canvas.clientWidth || 1);
      return [(g.x + nx * g.w) / dpr, (g.y + ny * g.h) / dpr];
    },
    destruir() {
      cancelado = true;
      observador.disconnect();
    },
  };
}
