// Reproductor de las secuencias renderizadas en Blender: dibuja en un <canvas> el cuadro
// que corresponde al avance del scroll (técnica de "image sequence", sin WebGL).
//
// Para que no se trabe en celular:
//  · se descargan los WebP comprimidos y solo se decodifica una VENTANA de cuadros alrededor
//    del actual (createImageBitmap, fuera del hilo principal); los demás se liberan;
//  · lejos de la pantalla se libera toda la ventana;
//  · si el scroll salta (rueda del mouse, deslizada rápida) el cuadro alcanza al pedido en
//    pasos cortos en vez de brincar;
//  · el tamaño descargado (m, d, x) depende de los píxeles que de verdad dibuja el canvas.
//
// crearSecuencia({ canvas, rutas, ancho, alto, alCargar, alDibujar, ajuste }) devuelve:
//   mostrar(indice)          avanza hasta ese cuadro (dibuja el más cercano ya decodificado)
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
  return px <= t.d * 1.1 ? 'd' : 'x';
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

function ordenDeCarga(total) {
  const orden = [0, total - 1];
  for (const paso of [16, 8, 4, 2, 1]) {
    for (let i = 0; i < total; i += paso) if (!orden.includes(i)) orden.push(i);
  }
  return orden;
}

const MEMORIA_MAX = 110 * 1024 * 1024; // cuadros decodificados por secuencia
const SUAVIZADO_MS = 90; // constante de tiempo con la que el cuadro alcanza al pedido

export function crearSecuencia({ canvas, rutas, ancho, alto, alCargar, alDibujar, ajuste = 'contener' }) {
  const ctx = canvas.getContext('2d');
  const blobs = new Array(rutas.length);
  const cuadros = new Map(); // índice → ImageBitmap
  const decodificando = new Set();
  let cargados = 0;
  let pedido = 0;
  let objetivo = 0;
  let posicion = null; // null: aún no se pidió nada
  let animando = 0;
  let sentido = 1;
  let dibujado = -1;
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
    const w = anchoDecodificado < ancho * 0.6 ? anchoDecodificado : ancho;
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
    if (!conservar) dibujado = -1;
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
      const opciones = anchoPedido < ancho * 0.6 ? { resizeWidth: anchoPedido, resizeQuality: 'medium' } : undefined;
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

  function dibujar() {
    let mejor = -1;
    for (const i of cuadros.keys()) if (mejor < 0 || Math.abs(i - pedido) < Math.abs(mejor - pedido)) mejor = i;
    if (mejor < 0 || mejor === dibujado) return;
    const g = geometria();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(cuadros.get(mejor), g.x, g.y, g.w, g.h);
    dibujado = mejor;
    alDibujar?.(mejor);
    avisarListo(); // la primera vez resuelve `listo`; las siguientes no hacen nada
  }

  function ir(indice) {
    if (indice !== pedido) sentido = indice > pedido ? 1 : -1;
    pedido = indice;
    dibujar();
    decodificar();
  }

  // Alcanza al objetivo poco a poco (independiente de la tasa de refresco)
  function animar(antes) {
    animando = requestAnimationFrame((ahora) => {
      const paso = 1 - Math.exp(-Math.min(ahora - antes, 64) / SUAVIZADO_MS);
      posicion += (objetivo - posicion) * paso;
      if (Math.abs(objetivo - posicion) < 0.5) posicion = objetivo;
      ir(Math.round(posicion));
      if (posicion === objetivo) animando = 0;
      else animar(ahora);
    });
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
    dibujado = -1; // cambiar el tamaño borra el canvas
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
    const orden = ordenDeCarga(rutas.length);
    let k = 0;
    const cargar = async (i) => {
      const blob = await pedirArchivo(rutas[i]);
      if (cancelado || !blob) return;
      blobs[i] = blob;
      cargados += 1;
      alCargar?.(cargados, rutas.length);
      decodificar();
    };
    await cargar(orden[k++]);
    // 4 descargas a la vez: rápido sin saturar la red del celular
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        while (k < orden.length && !cancelado) await cargar(orden[k++]);
      }),
    );
  })();

  return {
    listo,
    mostrar(indice) {
      objetivo = Math.max(0, Math.min(rutas.length - 1, Math.round(indice)));
      // La primera vez, o lejos de la pantalla, no hay nada que suavizar
      if (posicion === null || !cerca) {
        posicion = objetivo;
        ir(objetivo);
      } else if (!animando && posicion !== objetivo) animar(performance.now());
    },
    aPantalla([nx, ny]) {
      const g = geometria();
      const dpr = canvas.width / (canvas.clientWidth || 1);
      return [(g.x + nx * g.w) / dpr, (g.y + ny * g.h) / dpr];
    },
    destruir() {
      cancelado = true;
      cancelAnimationFrame(animando);
      observadorTamano.disconnect();
      observadorCerca.disconnect();
      liberar();
    },
  };
}
