// Reproductor de las secuencias renderizadas en Blender: dibuja en un <canvas> el cuadro
// que corresponde al avance del scroll (técnica de "image sequence", sin WebGL).
//
// Para que no se trabe en celular:
//  · se descargan los WebP comprimidos y solo se decodifica una VENTANA de cuadros alrededor
//    del actual (createImageBitmap, fuera del hilo principal); los demás se liberan;
//  · lejos de la pantalla se libera toda la ventana;
//  · entre dos cuadros se dibuja la mezcla de ambos según la fracción del scroll, así el
//    movimiento no avanza a saltos; al detenerse se asienta en un cuadro entero (nítido);
//  · la posición persigue al scroll con un resorte sin rebote: cada muesca de la rueda llega
//    de golpe, y sin esto la animación acelera y casi se detiene en cada una;
//  · el tamaño descargado (m, d, x) depende de los píxeles que de verdad dibuja el canvas.
//
// crearSecuencia({ canvas, rutas, ancho, alto, alCargar, ajuste }) devuelve:
//   mostrar(posicion)        posición pedida (con decimales); el canvas la alcanza suavemente
//   alDibujar(posicion)      avisa qué posición quedó dibujada
//   aPantalla([nx, ny])      punto normalizado del render → px CSS dentro del canvas
//   listo                    promesa: el primer cuadro ya se dibujó
//   destruir()

// Anchos en px de cada tamaño. Viven en client/public/<objeto>/{m,d,x}/
export const TAMANOS = {
  motor: { m: 1000, d: 1600, x: 2400 },
  tablilla: { m: 800, d: 1200, x: 1600 },
  herramientas: { m: 900, d: 1600, x: 2400 },
};

export function rutaCuadro(variante, i, objeto = 'motor') {
  return `${import.meta.env.BASE_URL}${objeto}/${variante}/cuadro_${String(i).padStart(3, '0')}.webp`;
}

export function rutasCuadros(variante, total, objeto = 'motor') {
  return Array.from({ length: total }, (_, i) => rutaCuadro(variante, i, objeto));
}

const densidad = () => Math.min(window.devicePixelRatio || 1, 2);

// El tamaño más chico que cubre lo que se dibuja. En celular nunca más que "m".
export function elegirVariante(objeto, anchoDibujadoCss) {
  if (window.matchMedia('(max-width: 859px)').matches) return 'm';
  const px = anchoDibujadoCss * densidad();
  const t = TAMANOS[objeto];
  if (px <= t.m * 1.1) return 'm';
  // "x" solo cuando hace mucha falta: decodificarlo cuesta el doble y frena el scroll
  return px <= t.d * 1.35 ? 'd' : 'x';
}

// Archivos comprimidos compartidos entre reproductores (el cierre reutiliza los del motor)
const archivos = new Map();
function pedirArchivo(ruta) {
  if (!archivos.has(ruta)) {
    archivos.set(
      ruta,
      fetch(ruta)
        .then((r) => (r.ok ? r.blob() : null))
        .catch(() => null),
    );
  }
  return archivos.get(ruta);
}

// Primero un esqueleto (extremos y uno de cada 8); lo demás, según dónde vaya el scroll
function esqueleto(total) {
  const orden = [0, total - 1];
  for (const paso of [16, 8]) {
    for (let i = 0; i < total; i += paso) if (!orden.includes(i)) orden.push(i);
  }
  return orden;
}

const MEMORIA_MAX = 110 * 1024 * 1024; // cuadros decodificados por secuencia
const RIGIDEZ = 14; // del resorte (1/s): más alto sigue más pegado al scroll, más bajo suaviza más

// capa: dibujo encima de cada cuadro que depende de la posición exacta (el sello de la tablilla)
export function crearSecuencia({ canvas, rutas, ancho, alto, alCargar, alDibujar, capa, ajuste = 'contener' }) {
  const ctx = canvas.getContext('2d');
  const blobs = new Array(rutas.length);
  const cuadros = new Map(); // índice → ImageBitmap
  const decodificando = new Set();
  let cargados = 0;
  let pedido = 0; // cuadro entero más cercano: centro de la ventana
  let posicion = 0; // con decimales
  let entrada = 0; // última posición pedida por el scroll
  let objetivo = 0; // hacia dónde va el resorte
  let velocidad = 0; // cuadros por segundo
  let rumbo = 1; // hacia dónde se movió el scroll la última vez
  let reloj = 0;
  let animando = 0;
  let reposo = 0;
  let sentido = 1;
  let dibujado = ''; // cuadro y mezcla que hay en el canvas
  let anchoDecodificado = 0;
  let cerca = false;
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
    const w = Math.round(ancho * escala);
    const h = Math.round(alto * escala);
    return { x: Math.round((W - w) / 2), y: Math.round(vertical ? H * 0.42 - h / 2 : (H - h) / 2), w, h };
  }

  function cuantos() {
    const w = anchoDecodificado < ancho * 0.75 ? anchoDecodificado : ancho;
    const bytes = w * ((w * alto) / ancho) * 4;
    return Math.max(8, Math.min(36, Math.floor(MEMORIA_MAX / (bytes || 1))));
  }

  // Índices que conviene tener decodificados, del más urgente al menos
  function ventana() {
    const n = cuantos();
    const lista = [pedido];
    for (let d = 1; lista.length < n && d < rutas.length; d++) {
      for (const i of [pedido + d * sentido, d <= n / 3 ? pedido - d * sentido : -1]) {
        if (i >= 0 && i < rutas.length && lista.length < n) lista.push(i);
      }
    }
    return lista;
  }

  function liberar(conservar) {
    for (const [i, cuadro] of cuadros) {
      if (conservar?.has(i)) continue;
      cuadro.close();
      cuadros.delete(i);
    }
    if (!conservar) dibujado = '';
  }

  function decodificar() {
    if (cancelado || !cerca || !anchoDecodificado) return;
    const lista = ventana();
    for (const i of lista) {
      if (decodificando.size >= 2) break;
      if (cuadros.has(i) || decodificando.has(i) || !blobs[i]) continue;
      decodificando.add(i);
      const anchoPedido = anchoDecodificado;
      // Reescalar al decodificar cuesta CPU: solo vale la pena si ahorra bastante memoria
      const opciones = anchoPedido < ancho * 0.75 ? { resizeWidth: anchoPedido, resizeQuality: 'medium' } : undefined;
      createImageBitmap(blobs[i], opciones)
        .then((cuadro) => {
          decodificando.delete(i);
          if (cancelado || !cerca || anchoPedido !== anchoDecodificado) return cuadro.close();
          cuadros.set(i, cuadro);
          liberar(new Set(ventana()));
          dibujar();
          decodificar();
        })
        .catch(() => decodificando.delete(i));
    }
  }

  // El cuadro decodificado más cercano hacia un lado (-1 o 1) de la posición
  function vecino(lado) {
    let mejor = -1;
    for (const i of cuadros.keys()) {
      if ((i - posicion) * lado >= 0 && (mejor < 0 || Math.abs(i - posicion) < Math.abs(mejor - posicion))) mejor = i;
    }
    return mejor;
  }

  // Qué dos cuadros mezclar y en qué proporción (32 niveles bastan)
  function mezcla() {
    let a = Math.floor(posicion);
    let b = a + 1;
    if (!cuadros.has(a) || (posicion > a && !cuadros.has(b))) {
      const antes = vecino(-1);
      const despues = vecino(1);
      // Faltan cuadros: si los que rodean están cerca se mezclan; si no, el más cercano
      if (antes >= 0 && despues >= 0 && despues - antes <= 3) [a, b] = [antes, despues];
      else {
        a = antes < 0 || (despues >= 0 && despues - posicion < posicion - antes) ? despues : antes;
        return { a, b: a, paso: 0 };
      }
    }
    let paso = b > a ? Math.round(((posicion - a) / (b - a)) * 32) : 0;
    if (paso === 32) [a, paso] = [b, 0];
    return { a, b, paso };
  }

  function dibujar() {
    const { a, b, paso } = mezcla();
    const clave = `${a}:${b}:${paso}:${capa ? Math.round(posicion * 256) : 0}`;
    if (a < 0 || clave === dibujado) return;
    const g = geometria();
    const f = paso / 32;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.globalAlpha = 1 - f;
    ctx.drawImage(cuadros.get(a), g.x, g.y, g.w, g.h);
    if (f) {
      // 'lighter' suma los dos cuadros ya atenuados: mezcla exacta también donde hay transparencia
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = f;
      ctx.drawImage(cuadros.get(b), g.x, g.y, g.w, g.h);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = 1;
    capa?.dibujar(ctx, g, posicion);
    dibujado = clave;
    alDibujar?.(a + (b - a) * f);
    avisarListo(); // la primera vez resuelve `listo`; las siguientes no hacen nada
  }

  function ir(nueva) {
    posicion = nueva;
    const entero = Math.round(nueva);
    if (entero !== pedido) sentido = entero > pedido ? 1 : -1;
    pedido = entero;
    dibujar();
    decodificar();
  }

  // Resorte amortiguado sin rebote: la velocidad cambia de forma continua
  function avanzar(ahora) {
    const dt = Math.min(Math.max((ahora - reloj) / 1000, 0), 0.05);
    reloj = ahora;
    const x = posicion - objetivo;
    const freno = Math.exp(-RIGIDEZ * dt);
    const empuje = (velocidad + RIGIDEZ * x) * dt;
    velocidad = (velocidad - RIGIDEZ * empuje) * freno;
    const resto = (x + empuje) * freno;
    if (Math.abs(resto) < 0.01 && Math.abs(velocidad) < 0.2) {
      animando = 0;
      velocidad = 0;
      ir(objetivo);
      return;
    }
    ir(objetivo + resto);
    animando = requestAnimationFrame(avanzar);
  }

  function animar() {
    if (animando) return;
    reloj = performance.now();
    animando = requestAnimationFrame(avanzar);
  }

  // Sin scroll por un momento: terminar en un cuadro entero para que no se vea doble.
  // Siempre hacia adelante en el sentido que se llevaba, para que nunca dé un tironcito atrás.
  function asentar() {
    const entero = rumbo > 0 ? Math.ceil(entrada - 0.05) : Math.floor(entrada + 0.05);
    objetivo = Math.max(0, Math.min(rutas.length - 1, entero));
    animar();
  }

  function detener() {
    clearTimeout(reposo);
    cancelAnimationFrame(animando);
    animando = 0;
  }

  function ajustar() {
    const w = Math.round(canvas.clientWidth * densidad());
    const h = Math.round(canvas.clientHeight * densidad());
    if (!w || !h || (w === canvas.width && h === canvas.height && anchoDecodificado)) return;
    canvas.width = w;
    canvas.height = h;
    // Decodificar al tamaño que se dibuja (nunca más grande que el archivo)
    const nuevo = Math.min(geometria().w, ancho);
    if (Math.abs(nuevo - anchoDecodificado) > anchoDecodificado * 0.08) {
      liberar();
      anchoDecodificado = nuevo;
    }
    dibujado = ''; // cambiar el tamaño borra el canvas
    dibujar();
    decodificar();
  }
  const observadorTamano = new ResizeObserver(ajustar);
  observadorTamano.observe(canvas);

  // A más de una pantalla y media: soltar los cuadros decodificados (quedan los comprimidos)
  const observadorCerca = new IntersectionObserver(
    ([entrada]) => {
      cerca = entrada.isIntersecting;
      if (cerca) decodificar();
      else liberar();
    },
    { rootMargin: '150% 0px' },
  );
  observadorCerca.observe(canvas);

  (async () => {
    const primeros = esqueleto(rutas.length);
    const faltan = new Set(rutas.keys());
    for (const i of primeros) faltan.delete(i);
    // Lo que sigue: lo más cercano al cuadro pedido, con ventaja para lo que viene
    const siguiente = () => {
      if (primeros.length) return primeros.shift();
      let mejor;
      let menor = Infinity;
      for (const i of faltan) {
        const costo = Math.abs(i - pedido) * ((i - pedido) * sentido >= 0 ? 1 : 2);
        if (costo < menor) [mejor, menor] = [i, costo];
      }
      faltan.delete(mejor);
      return mejor;
    };
    const cargar = async (i) => {
      const blob = await pedirArchivo(rutas[i]);
      if (cancelado || !blob) return;
      blobs[i] = blob;
      cargados += 1;
      alCargar?.(cargados, rutas.length);
      decodificar();
    };
    await cargar(siguiente());
    // 4 descargas a la vez: rápido sin saturar la red del celular
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        while ((primeros.length || faltan.size) && !cancelado) await cargar(siguiente());
      }),
    );
  })();

  capa?.alCargar(() => {
    dibujado = '';
    dibujar();
  });

  return {
    listo,
    mostrar(indice) {
      const nueva = Math.max(0, Math.min(rutas.length - 1, indice));
      if (nueva === entrada) return decodificar();
      rumbo = nueva > entrada ? 1 : -1;
      entrada = nueva;
      clearTimeout(reposo);
      if (!cerca || !dibujado) {
        // Fuera de pantalla o antes del primer dibujo no hay nada que suavizar
        cancelAnimationFrame(animando);
        animando = 0;
        velocidad = 0;
        objetivo = nueva;
        ir(nueva);
      } else {
        // Si al asentar quedó un poco adelante, esperar a que el scroll lo alcance (sin retroceder)
        const adelante = (posicion - nueva) * rumbo;
        objetivo = !animando && adelante > 0 && adelante <= 1.05 ? posicion : nueva;
        animar();
      }
      // con capa no se asienta: sus cuadros casi no cambian entre sí
      if (!capa) reposo = setTimeout(asentar, 160);
    },
    aPantalla([nx, ny]) {
      const g = geometria();
      const dpr = canvas.width / (canvas.clientWidth || 1);
      return [(g.x + nx * g.w) / dpr, (g.y + ny * g.h) / dpr];
    },
    destruir() {
      cancelado = true;
      detener();
      observadorTamano.disconnect();
      observadorCerca.disconnect();
      liberar();
    },
  };
}
