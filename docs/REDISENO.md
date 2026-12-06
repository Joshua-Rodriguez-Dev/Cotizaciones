# Rediseño visual: landing 3D y animaciones

> **Cambio de dirección (dic 2026): "Taller de noche".** El motor de three.js se veía de juguete. Ahora el motor se **modela por código en Blender** (`scripts/blender/motor_blender.py`: carcasa con aletas, tapas atornilladas, flecha con cuña, caja de conexiones con placa, argolla, estator con bobinas de cobre y rotor de jaula de ardilla) y se renderiza con Cycles en GPU (OptiX). La landing reproduce una **secuencia de 64 cuadros** (WebP en `client/public/motor/{d,m}/`, 1600 y 900 px) en un `<canvas>` según el scroll: el motor se despieza y unas cotas con servicio y precio siguen a cada pieza (posiciones exportadas por cuadro desde Blender en `motor-puntos.json`). Se eliminó three.js. Paleta carbón/hueso con luz cobre del render, Big Shoulders Display + IBM Plex Sans (OFL, autoalojadas en la landing) y grano de película. Las secciones del resto de este documento que hablan del motor en three.js quedan como historial.
>
> **Tercera vuelta (dic 2026): fluidez, nitidez y transiciones.** En celular simulado (CPU 4x) la tablilla pasó de 48 cuadros de más de 50 ms a menos de 10 y el escenario, la banda, la pila, el panel y el cierre en 0–1: el teléfono descargaba el tamaño de escritorio, los WebP se decodificaban al dibujar y nada se liberaba. Ahora `secuencia.js` elige tamaño según lo que dibuja el canvas, decodifica con `createImageBitmap` una ventana de cuadros y la suelta lejos de la pantalla; en celular no hay grano, desenfoques ni máscaras (los bordes del motor van horneados en la transparencia). Renders nuevos hasta 2400 px. Secciones nuevas: banda cruzada del catálogo, pila de tarjetas 3D con capturas reales (sustituye el teléfono dibujado), titulares que voltean, panel de la placa que cubre la tablilla y piso en perspectiva en el cierre. Referencias: Logo Loop, Scroll Stack y Tilted Card de reactbits.dev, reescritos (sin copiar código ni agregar dependencias). Lighthouse: móvil 98/100/100, escritorio 100/100/100; peso inicial 3.4 MB en celular y 7 MB en escritorio (una pantalla de alta densidad usa el tamaño `x`: unos 18 MB entre las tres secuencias si se recorre todo).
>
> **Segunda vuelta (dic 2026):** a pedido del usuario se agregaron más piezas 3D y se quitaron los elementos planos: pared de taller desenfocada detrás del motor; sección de tablilla con la cotización impresa que un sello de goma marca Borrador → Enviada → Aceptada (sustituye la hoja falsa y las tarjetas de estado); placa de datos tipo motor con herramientas flotando (sustituye los chips de tecnologías); cierre donde el motor se vuelve a armar; y pie de página. Las secuencias nuevas se descargan solo cuando su sección está cerca. Las etiquetas del despiece se mantienen dentro de límites para no tapar el encabezado ni el titular de cierre. Lighthouse (build de producción): móvil 95 / 100 / 100 (LCP 2.3 s, CLS 0), escritorio 100 / 100 / 100. Peso inicial: ~3 MB en celular y ~6 MB en escritorio, casi todo los cuadros del motor.
>
> **Medición (dic 2026, build de producción):** Lighthouse móvil 98 / 100 / 100 (LCP 2.2 s, CLS 0, TBT 80 ms) y escritorio 100 / 100 / 100. Las etiquetas de las piezas se colocan con desfases por pieza (`DISPOSICION` en `animaciones.js`) para caer en espacio libre, con placa y línea guía; en celular solo se ve la etiqueta de la pieza más reciente. `main.jsx` precarga las dos fuentes del hero solo en la ruta de la landing (sin eso, el cambio de fuente movía el titular: CLS 0.14).
>
> **Resultado del Bloque 5 (Lighthouse, build de producción):** móvil → Rendimiento 93, Accesibilidad 100, Buenas prácticas 100 (LCP 2.3 s, TBT 280 ms, CLS 0.003). Escritorio → Accesibilidad 100, Buenas prácticas 100, LCP 0.4 s, Rendimiento 76: Lighthouse renderiza WebGL por software y crear la escena es una tarea de ~650 ms que con GPU real tarda decenas de ms. Cambios: en táctil el 3D carga con la primera interacción (póster antes), entorno PMREM de 64 px, `compileAsync`, recálculo de ScrollTrigger en idle, encabezado translúcido con desenfoque, PDF con acento cobre. Capturas en `docs/capturas/`.
> Estado: **aprobado con las recomendaciones D1–D8.** Bloques 1–4 terminados (paleta, fuentes, transiciones, motor 3D, preloader, narrativa con scroll, y animaciones y skeletons de la app). La app pesa 93.7 KB gzip (+2.7 KB sobre el MVP). Siguiente: Bloque 5 (pulido, rendimiento de la landing, PDF con la paleta y fusión a `main`).
> **Pendiente para el Bloque 5 (medido con Lighthouse móvil, build de producción):** LCP 0.8 s, CLS 0, Accesibilidad 100 y Buenas prácticas 100, pero **Rendimiento 72 por TBT de 2.15 s**: interpretar three.js (137 KB gzip) y crear la escena (PMREM + compilación de shaders) bloquea el hilo principal con CPU 4× más lenta. Ideas: crear la escena en `requestIdleCallback`, `renderer.compileAsync`, entorno PMREM más pequeño y, en celular, empezar con el póster y cargar el 3D después de la primera interacción o del idle.
> **Cambios respecto al plan:** sin "pin" de secciones (scrub sobre el scroll natural, sin secuestrar el scroll); en escritorio, la sección Catálogo apila texto y teléfono a la izquierda para dejar ver la vista explotada.
> Rama: `rework-visual` (no tocar `main`: cada push a `main` publica Pages en producción).
> Fecha: 4 de diciembre de 2026.
>
> **Fluidez del scroll (5 de diciembre de 2026):** los tirones venían de que cada animación solo cambiaba entre 7 y 11 veces por segundo al bajar con calma. Ahora el reproductor mezcla cuadros vecinos, el motor y las herramientas tienen el doble de cuadros (los celulares conservan la mitad) y el sello de goma es una capa aparte que se mueve de forma continua. La barra se esconde al bajar. Pesos medidos (sustituyen a los de la tercera vuelta): celular 3.4 MB al entrar y 6.3 MB si se recorre todo; PC a escala 100 % unos 19 MB al recorrer todo (motor `d` 14 MB, casi todo al entrar) y unos 28 MB en pantallas de alta densidad.

## 0. Resumen

- **Concepto "Acero nocturno":** un **motor eléctrico** que se arma en la pantalla de inicio y se **despiece con el scroll** mientras se cuenta la historia del producto. El fondo pasa de noche (hero, al estilo 8bit) a niebla (narrativa, al estilo Montfort) y termina en la app clara.
- **3D sin modelos descargados:** geometría generada con código (rotor, estator, bobinas de cobre, ventilador). No hay archivos `.glb` que bajar ni licencias de modelos.
- **La landing es la única que paga el peso:** three.js, GSAP y Lenis se cargan solo ahí (~195 KB gzip, en un chunk aparte). La app agrega **0 dependencias**: sus animaciones usan View Transitions, CSS y Web Animations.
- **Plan de 5 bloques de 3 h (15 h)**, una más que el MVP. Si hay que recortar, en §7 indico qué quitar para hacerlo en 4.

## 1. Lo que tomé de las referencias (y lo que no)

| | mont-fort.com | 8bit.ai |
|---|---|---|
| Qué observé | Azul acero (`#2D628C`) y azules niebla (`#A9BFD2`, `#81A0BB`) sobre blanco y niebla. Tipografía geométrica en mayúsculas con mucho espaciado (Century Gothic / Josefin Sans). Scroll suave (Lenis), fondos fotográficos que cambian por sección y botones circulares con flecha. | Fondo negro, haces de luz diagonales que se mueven, emblema cromado al centro que gira con el scroll. Titular grande que se revela de gris a blanco y una sola escena "fija" donde el texto cambia encima. También usa Lenis. |
| Qué tomo | El **ritmo**: secciones que respiran, transiciones de fondo entre ellas y la sensación de lujo técnico. La familia de **azules acero**. | La **escala del hero**: objeto central protagonista, contraste extremo, líneas de luz y texto que se revela al hacer scroll. |
| Qué NO tomo | Fotos, logo, textos y la montaña. | Emblema, textos y su código. Las líneas de luz se vuelven **líneas de campo magnético**, que encajan con un motor. |

## 2. Concepto visual

### 2.1 Moodboard (descrito)

Un motor eléctrico de acero cepillado y bobinas de cobre, flotando en la oscuridad y atravesado por líneas de campo azul eléctrico. Al bajar, la escena se aclara como niebla de taller en la mañana. Las piezas se separan en una vista explotada de catálogo técnico, con cotas finas y etiquetas en mayúsculas espaciadas. Al final, el motor se vuelve a armar y la luz se enciende: "listo para cotizar".

### 2.2 Paleta (tokens)

Todos los pares de texto se verificaron con la fórmula WCAG 2.1 (script en el scratchpad de la sesión).

**Landing (noche → niebla)**

| Token | Hex | Uso | Contraste |
|---|---|---|---|
| `--noche-950` | `#06090D` | Fondo del hero | — |
| `--noche-900` | `#0D1621` | Superficies, tarjetas | — |
| `--noche-800` | `#16222F` | Bordes, divisores | — |
| `--texto-claro` | `#F4F7FA` | Titulares y texto sobre noche | 18.6:1 ✔ |
| `--texto-tenue-noche` | `#9DB3C7` | Texto secundario sobre noche | 9.2:1 ✔ |
| `--acero-300` | `#7FA3C2` | Etiquetas, cotas | 7.5:1 ✔ |
| `--chispa` | `#5CC8FF` | Líneas de campo, enlaces, brillo | 10.6:1 ✔ |
| `--cobre` | `#D08A52` | Bobinas, detalles cálidos | 7.1:1 ✔ (no texto largo) |
| `--niebla-200` | `#B4C7D8` | Gradiente de transición a niebla | — |

**App (clara, con la misma familia)**

| Token | Hex | Uso | Contraste |
|---|---|---|---|
| `--acero-700` | `#1F4E79` | Marca actual: botones, encabezado | 8.7:1 con blanco ✔ |
| `--acero-500` | `#2D628C` | Hover, enlaces sobre blanco | 6.5:1 ✔ |
| `--fondo-app` | `#EEF3F7` | Fondo general | — |
| `--texto-app` | `#0E1620` | Texto principal | 16.3:1 ✔ |
| `--texto-tenue-app` | `#4A5A6A` | Texto secundario | 6.4:1 ✔ |
| `--cobre-700` | `#9A5A2B` | Acento cálido (totales destacados, foco secundario) | 5.4:1 ✔ |
| Estados | (los actuales) | Borrador, Enviada, Aceptada, Rechazada | ya cumplen AA |

El **PDF** cambia su acento a `--acero-700` (ya lo usa) y agrega una línea fina `--cobre-700` bajo el encabezado. Seguirá saliendo impreso en claro.

### 2.3 Tipografía

| Rol | Fuente | Por qué |
|---|---|---|
| Display (hero, títulos de sección) | **Jost** (variable, geométrica estilo Futura), en mayúsculas con tracking de 0.12–0.2em | El aire "lujo técnico" de Montfort, con identidad propia |
| Texto e interfaz | **Inter** (variable, cifras tabulares) | Legible a 16 px en celular; los montos alinean |

Ambas tienen licencia **OFL**. Se **autoalojan** como `.woff2` con subconjunto latino en `client/public/fuentes/` (~35 KB cada una), **sin dependencia npm ni petición a Google Fonts**. Se usa `font-display: swap` y se precarga solo la del hero.

### 2.4 Principios de movimiento

1. **El movimiento explica algo.** Cada animación muestra de dónde viene o a dónde va un elemento.
2. **Rápido en la app, cinematográfico en la landing.** App: 120–300 ms. Landing: ligada al scroll.
3. **Una curva para todo.** Entradas con `cubic-bezier(.2,.8,.2,1)` ("salida firme") y salidas con `cubic-bezier(.4,0,1,1)`, más cortas que las entradas.
4. **Nada bloquea.** Ninguna animación impide hacer clic ni escribir; el preloader se puede saltar.
5. **`prefers-reduced-motion` gana siempre.** Con esa preferencia: sin preloader, sin parallax, sin 3D en movimiento (cuadro fijo) y transiciones solo de opacidad, de 100 ms o menos.

## 3. Rutas

| Ruta | Antes | Después |
|---|---|---|
| `/` | Redirige a `/cotizaciones` | **Landing pública** (chunk lazy) |
| `/login` | Login | Login rediseñado (fondo noche, tarjeta clara) |
| `/cotizaciones`, `/clientes`… | App | Igual, con las animaciones nuevas |
| Rutas desconocidas | `/cotizaciones` | `/` |

En Pages todo sigue bajo `/Cotizaciones/` y el `404.html` actual sigue funcionando.
Si alguien con sesión activa abre `/`, ve la landing con "Ir a la app" en lugar de "Ver demo".

## 4. Landing: mapa por secciones

| # | Sección | Qué se ve | Qué anima y cómo |
|---|---|---|---|
| 0 | **Preloader** (≤ 2 s) | Fondo noche, el motor en alambre (wireframe) y una barra fina de progreso real (carga del chunk 3D). Botón "Saltar". | Las piezas vuelan a su lugar y el alambre se vuelve sólido. Al terminar, el motor "enciende" (brillo `--chispa`) y la cámara retrocede hacia el hero. Solo la primera visita de la sesión (`sessionStorage`). |
| 1 | **Hero** (100 vh, fijo) | Motor al centro, líneas de campo diagonales. Titular "COTIZA EN SEGUNDOS." en Jost. Subtítulo: "Catálogo, IVA y PDF profesional para negocios de servicios electromecánicos." CTA "Ver demo" (→ `/login`) y "Ver código" (→ GitHub). Indicador de scroll. | El rotor gira despacio y responde al puntero (inclinación de ±6°). El titular se revela palabra por palabra de gris a blanco. En celular, la inclinación usa el giroscopio solo si el navegador no pide permiso; si lo pide, no se usa. |
| 2 | **Del catálogo…** | Texto a la izquierda; a la derecha, un mockup de celular con la lista de servicios. | Scroll "scrub": el motor se despieza (vista explotada) y cada pieza muestra una cota con un servicio y su precio en MXN. El fondo pasa de noche a niebla. |
| 3 | **…a la cotización en segundos** | Mockup del editor. | Las partidas entran en cascada y el total cuenta de $0 a $6,525.00 (el ejemplo real del diseño). |
| 4 | **PDF profesional** | Hoja carta en perspectiva con el PDF real. | La hoja se inclina, se endereza y "sale" hacia la cámara; los totales se resaltan en cobre. |
| 5 | **Seguimiento por estados** | Línea de tiempo horizontal. | Un badge cambia de Borrador → Enviada → Aceptada con el scroll; cada estado ilumina su tramo. |
| 6 | **Hecho con** | Stack en chips: React, Vite, Node, Express, Prisma, PostgreSQL, three.js. Datos: "8 pantallas · 12 pruebas · 0 llaves en el código". | Entrada escalonada, contadores. |
| 7 | **Cierre** | El motor se rearma y se enciende. CTA "Probar la demo", enlace al repo y aviso "Demo con datos 100 % ficticios". | La cámara vuelve al encuadre del hero; las líneas de campo se aceleran. |

**Mockups (D4):** se construyen en **HTML/CSS con los mismos estilos de la app**, no como capturas. Son nítidos en cualquier pantalla, se animan pieza por pieza y pesan casi nada. El PDF de la sección 4 sí es una imagen (`.webp`, ~40 KB) de la primera página real.

**Sin 3D (no hay WebGL o falla al cargar):** se muestra un `poster.webp` del motor renderizado con la misma escena (~40 KB). El texto y los CTA están en el HTML desde el principio, así que la landing se puede leer y usar aunque el 3D no llegue.

### 4.1 La escena 3D

- **three.js "a mano"** (sin React Three Fiber): una sola escena en un `<canvas>`, montada y desmontada por un componente React.
- **Piezas generadas con código:**
  - Carcasa con aletas: `ExtrudeGeometry`.
  - Estator: anillo.
  - 24 bobinas de cobre: `InstancedMesh`.
  - Rotor y flecha: `CylinderGeometry`.
  - Ventilador: aspas extruidas.
  - Líneas de campo: `LineSegments` animadas en el shader con un uniform de tiempo.
- **Materiales:** `MeshPhysicalMaterial` (acero cepillado: metalness alto, rugosidad media; cobre: tinte cálido), 3 luces y un "rim light" azul `--chispa`. Sin postprocesado (bloom) en celular.
- **Niveles de calidad** (automáticos):

| Nivel | Cuándo | Ajustes |
|---|---|---|
| Alto | Escritorio, GPU decente | DPR hasta 2, 24 bobinas, 400 líneas de campo, sombras suaves falsas |
| Medio | Celular normal | DPR 1.5, 24 bobinas, 160 líneas |
| Bajo | `hardwareConcurrency ≤ 4`, `deviceMemory ≤ 4` o FPS < 40 durante 2 s | DPR 1, 12 bobinas, 60 líneas, sin animación del ventilador |
| Póster | Sin WebGL, error o `prefers-reduced-motion` | Imagen estática |

- **Ahorro:** la animación se pausa cuando el canvas sale de pantalla (IntersectionObserver) o la pestaña se oculta. Al salir de la landing se liberan geometrías, materiales y el renderer.

## 5. Catálogo de animaciones

Duraciones en ms. "E" = entrada y "S" = salida; curvas como en §2.4.

### 5.1 Landing

| Elemento | Animación | Duración | Técnica |
|---|---|---|---|
| Preloader | Ensamble de piezas + barra de progreso | ≤ 2000 (saltable) | three.js + GSAP timeline |
| Titular del hero | Palabras de gris a blanco con desenfoque de 8 a 0 px | 900, escalonado 80 | GSAP |
| Secciones 2–5 | Scrub ligado al scroll (pin) | Según el scroll | GSAP ScrollTrigger |
| Transición noche → niebla | Gradiente de fondo interpolado | Según el scroll | CSS variables + ScrollTrigger |
| Scroll suave | Inercia ligera en escritorio | — | Lenis (desactivado en táctil: scroll nativo) |
| CTA | Brillo que recorre el botón al pasar el puntero; flecha que avanza 4 px | 600 / 150 | CSS |

### 5.2 App

| Elemento | Animación | Duración | Técnica |
|---|---|---|---|
| Cambio de ruta | E: aparecer + subir 12 px; S: desvanecer + bajar 6 px | E 220 / S 140 | **View Transitions API** (`viewTransition` de react-router) |
| Detalle ↔ tarjeta de la lista | El folio "viaja" de la tarjeta al título del detalle | 260 | `view-transition-name` por folio |
| Tarjetas de listas | Cascada: aparecer + subir 8 px | 240, escalonado 35 (máx. 10) | CSS `@keyframes` + `--i` por tarjeta |
| Totales (editor, detalle, barra) | Cuentan hasta el nuevo valor | 400 | Hook `useConteo` con `requestAnimationFrame` |
| Agregar partida | Se expande en altura + aparece | E 220 | Web Animations API |
| Quitar partida | Se colapsa en altura + desaparece, y luego sale del estado | S 180 | Web Animations API (`.finished` antes de `setState`) |
| Botones | Al presionar: `scale(.97)`; brillo en primarios | 100 | CSS |
| Chips de estado | El fondo activo "se desliza" al chip elegido | 220 | CSS (indicador con `translateX`) |
| Badge que cambia de estado | Destello del color nuevo + leve rebote | 300 | CSS `@keyframes` |
| Errores de formulario | Sacudida horizontal de 4 px | 300 | CSS |
| Login | La tarjeta sube 16 px y aparece; el logo dibuja su trazo | 400 | CSS |
| Barra del total | Se eleva al aparecer el editor | 240 | CSS |

### 5.3 Skeletons

- Un componente `Esqueleto` con variantes que copian el layout real: `tarjeta-cotizacion`, `tarjeta-cliente`, `tarjeta-servicio`, `detalle` y `editor`. Usan las mismas alturas, rellenos y radios que el contenido real.
- Brillo que recorre el skeleton cada 1.4 s. Con reduced-motion queda estático.
- Aparecen solo si la carga tarda más de 150 ms, para no parpadear en cargas rápidas. Una vez visibles, se mantienen al menos 300 ms.
- **Criterio:** CLS ≈ 0 al pasar del skeleton al contenido.

## 6. Dependencias propuestas (medidas, no estimadas)

Medidas compiladas con esbuild, minificadas y comprimidas con gzip, con las versiones actuales de npm. Se usaron solo las partes que el proyecto importaría.

| Paquete | Versión | Peso gzip | Dónde se carga | Para qué | Licencia |
|---|---|---|---|---|---|
| `three` | 0.187.0 | **144.4 KB** (solo las clases que usa la escena) | Solo landing (lazy) | Escena 3D del motor | MIT |
| `gsap` (+ ScrollTrigger) | 3.15.1 | **44.5 KB** | Solo landing (lazy) | Preloader, scrub y pin de secciones | Licencia "Standard" de GSAP, gratuita incluso con plugins (revisar el texto antes de instalar) |
| `lenis` | 1.3.30 | **6.1 KB** | Solo landing (lazy) | Scroll suave en escritorio | MIT |
| **Total landing** | | **~195 KB** | Chunk aparte | | |
| **App** | | **+0 KB de dependencias** | | View Transitions, CSS y Web Animations | |

**Descartados, con su medida:**

| Alternativa | Peso gzip | Por qué no |
|---|---|---|
| `@react-three/fiber` | +58.1 KB (sobre three) | Para una sola escena no compensa; three "a mano" son ~250 líneas claras |
| `motion` completo | 56.2 KB | Rompe el presupuesto de +30 KB de la app |
| `motion` ligero (LazyMotion) | 37.8 KB | También rompe el presupuesto; View Transitions y Web Animations cubren lo necesario |

**Otros cambios sin dependencia nueva:**
- ~~Migrar a `createBrowserRouter`~~ → **cambio aplicado en el Bloque 1:** se midió que el data router cuesta **+17 KB gzip** frente a `<BrowserRouter>` (32.3 contra 15.4 KB). Se mantiene `<BrowserRouter>` y las transiciones se activan con `components/Enlace.jsx` + `lib/transicion.js`, que llaman a `document.startViewTransition` y esperan a que React pinte la ruta nueva. La interfaz es la misma (`<Link viewTransition>`, `navegar(to, { viewTransition: true })`), así que migrar después solo cambia los imports. Costo: < 1 KB.
- Fuentes autoalojadas (§2.3).

**Presupuesto de la app:** el JS inicial hoy pesa 91 KB gzip. Meta: ≤ 121 KB (+30). Estimado: +6–10 KB (skeletons, hooks, transiciones) y unos 3 KB más de CSS.

## 7. Plan de trabajo (bloques de 3 h)

Cada bloque termina con: prueba a 375 px y en escritorio, prueba con reduced-motion activado, peso del bundle y **capturas para ti antes de seguir**. Para ver el avance en tu celular sin tocar producción se usa `npm run dev:red` en tu Wi-Fi.

### Bloque 1: cimientos (sin 3D)
- Tokens de color y fuentes autoalojadas; la app clara adopta la paleta.
- Migración a `createBrowserRouter` + transiciones de vista entre rutas.
- Ruta `/` con la landing **estática** (todas las secciones con su texto, sin animación) en un chunk lazy.
- Infraestructura: hook `usePrefiereMenosMovimiento`, detector de nivel de calidad.

**Entregable verificable:** la app funciona igual que hoy (login, editor, PDF; misma prueba de humo del MVP) con la nueva paleta y transiciones entre rutas. `/` muestra la landing legible sin JS de 3D. El JS inicial de la app crece ≤ 10 KB gzip, medido con `npm run build`.

### Bloque 2: escena 3D del motor
- Geometría generada con código, materiales, luces y líneas de campo.
- Respuesta al puntero, niveles de calidad, pausa fuera de pantalla y liberación de memoria.
- Póster de respaldo generado desde la misma escena.

**Entregable verificable:**
- 60 fps en escritorio y ≥ 50 fps con la CPU limitada 4× (DevTools) en tamaño celular.
- Con WebGL desactivado se ve el póster.
- Al salir y entrar 10 veces a la landing, la memoria no crece (DevTools → Memory).

### Bloque 3: preloader y narrativa con scroll
- Preloader saltable (solo la primera visita de la sesión).
- Hero con el titular revelado.
- Secciones 2–7 con scrub, transición noche → niebla y mockups HTML/CSS.
- Lenis solo en escritorio.

**Entregable verificable:**
- Lighthouse móvil de la landing con LCP < 2.5 s y CLS < 0.1. Se mide con `npx lighthouse`, sin agregarlo al proyecto.
- Todo el contenido se puede recorrer con el teclado.
- Con reduced-motion no hay preloader y las secciones son estáticas.

### Bloque 4: animaciones y skeletons de la app
- Cascada de tarjetas, conteo de totales, agregar y quitar partidas, chips, badges, botones, sacudida de errores y animación del login.
- Skeletons en listas, detalle y editor.
- Transición del folio de la tarjeta al detalle.

**Entregable verificable:**
- Con la red en "Slow 4G" se ven los skeletons sin saltos (CLS ≈ 0).
- La prueba de humo del MVP pasa completa.
- El JS inicial de la app queda dentro de +30 KB respecto a hoy.

### Bloque 5: pulido y salida
- PDF con la paleta nueva.
- Revisión de accesibilidad: foco visible, orden de tabulación, `alt` y contraste. Revisión de rendimiento.
- Capturas y GIF para el README.
- Fusión a `main`.

**Entregable verificable:**
- Prueba de humo en tu celular sobre producción después de fusionar.
- Lighthouse de la landing ≥ 90 en Performance y Accessibility.

**Si hay que hacerlo en 4 bloques:** quitar la sección 5 de la landing, la transición del folio y el giroscopio, y juntar los Bloques 4 y 5.

## 8. Riesgos

| # | Riesgo | Mitigación |
|---|---|---|
| R1 | El 3D se siente lento en celulares de gama media o baja | Niveles de calidad automáticos que bajan si el FPS cae; póster de respaldo; sin bloom en celular |
| R2 | El preloader molesta o retrasa el LCP | ≤ 2 s, saltable, solo una vez por sesión. El HTML del hero existe desde el primer pintado, así que el LCP lo marca el texto y no el canvas |
| R3 | Mareo o fatiga por el movimiento | `prefers-reduced-motion` respetado en todo; inclinación de ±6° como máximo; sin scroll-jacking en táctil |
| R4 | Lenis o los "pin" rompen el scroll con teclado o anclas | Lenis solo en escritorio y con las anclas integradas; probar Tab, Espacio, Re Pág y Av Pág |
| R5 | La migración al data router rompe redirecciones o la sesión | Se hace en el Bloque 1, con la prueba de humo del MVP completa antes de seguir |
| R6 | View Transitions no existe en algún navegador | Sin soporte, la navegación es instantánea (degradación natural) y la app sigue funcionando |
| R7 | Las 15 h no alcanzan | Recortes definidos en §7; usar la holgura semanal |
| R8 | Licencia de GSAP | Leer la licencia "Standard" vigente antes de instalar. Si no conviene, ScrollTrigger se puede reemplazar por IntersectionObserver + `requestAnimationFrame` (más código, 0 KB) |
| R9 | Fusionar a `main` publica de inmediato | Fusionar solo después del Bloque 5 y con tu aprobación. Probar antes en local y en el celular por Wi-Fi |

## 9. Decisiones que te tocan (con mi recomendación)

Si apruebas sin comentarios, aplico la recomendación de cada una.

| # | Decisión | Opciones | Recomendación | Por qué |
|---|---|---|---|---|
| D1 | Dependencias | three + GSAP + Lenis solo en la landing y app sin dependencias · añadir React Three Fiber · añadir Motion en la app | **three + GSAP + Lenis, solo landing** | Medido: la app no crece y la landing queda en ~195 KB lazy. R3F y Motion suman 58 y 38–56 KB sin una ganancia proporcional |
| D2 | Objeto del hero | **Motor eléctrico que se despieza** · engranes · turbina | **Motor** | Es el corazón de un taller electromecánico, tiene piezas que "cuentan" el catálogo y el cobre da un acento cálido único |
| D3 | Tema de la app | Clara con encabezado acero · oscura completa | **Clara** | Formularios y montos se leen mejor; el contraste con la landing nocturna marca el paso de "vitrina" a "herramienta" |
| D4 | Mockups de la landing | **HTML/CSS** · capturas `.webp` | **HTML/CSS** | Nítidos, animables pieza por pieza y ligeros; si cambia la app, se actualizan con el CSS |
| D5 | Tipografía | **Jost + Inter autoalojadas** · otra pareja · Google Fonts por enlace | **Jost + Inter autoalojadas** | Sin dependencia ni petición a terceros, con el aire geométrico de la referencia |
| D6 | Alcance | **5 bloques (15 h)** · 4 bloques con recortes | **5 bloques** | El 3D y el scroll merecen su propio bloque cada uno; los recortes de §7 quedan como plan B |
| D7 | Titular del hero | "COTIZA EN SEGUNDOS." · otro que propongas | El propuesto, o dime el tuyo | Corto e imponente, y dice exactamente qué hace la app |
| D8 | Revisión de avances | Local + celular por Wi-Fi y fusión al final · previsualización pública por rama (Vercel) | **Local + Wi-Fi** | Pages solo publica una rama; Vercel agregaría otra cuenta y configuración |

## Tirones pequeños (medidos en Chrome con ventana, 165 Hz, gráfica integrada)

- Cada muesca de la rueda llegaba como un golpe: el motor avanzaba hasta 10 veces más rápido al principio de cada una que al final. Ahora `secuencia.js` persigue la posición pedida con un resorte sin rebote (`RIGIDEZ`), y al asentarse en un cuadro entero nunca retrocede.
- La pared de fondo del motor se escalaba y se desvanecía en cada cuadro del scroll y hacía perder cuadros. Ahora es un solo fundido (`.l-fondo.l-tenue`) al empezar el despiece, sin acercamiento.
- Sigue habiendo algún cuadro perdido en la tablilla y en la entrada al taller; las mediciones ahí varían demasiado entre corridas para señalar una causa.
