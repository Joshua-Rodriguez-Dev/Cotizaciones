# CLAUDE.md: cotizador (demo de portafolio)

Sistema web de cotizaciones para negocios de servicios (ej. mantenimiento electromecánico). **Demo pública con datos ficticios.**

- El diseño completo está en [docs/DISENO.md](docs/DISENO.md): alcance, pantallas, modelo de datos, API, carpetas, plan por bloques, riesgos y decisiones. Léelo antes de implementar y actualízalo si algo cambia.
- **Estado actual:** diseño aprobado con las recomendaciones por defecto (D1–D10). Bloques 1–4 terminados y verificados en local (API, PDF y las 8 pantallas). Repo: https://github.com/Joshua-Rodriguez-Dev/Cotizaciones. En producción: frontend en GitHub Pages, API en Render (https://cotizaciones-ym8q.onrender.com, región Virginia) y BD en Neon (us-east-1); `VITE_API_URL` ya configurada. Pendiente: la prueba de humo en un celular real y la prueba de humo en un celular real sobre producción. Ideas post-MVP en [docs/IDEAS-V2.md](docs/IDEAS-V2.md) (no implementar sin aprobación).
- **Rediseño visual** ([docs/REDISENO.md](docs/REDISENO.md)): landing "Taller de noche". El 3D se renderiza en Blender ([scripts/blender](scripts/blender/LEEME.md): `motor_blender.py`, y `taller_blender.py` + `comun.py`) como secuencias WebP que un `<canvas>` reproduce con el scroll: `client/public/motor/` (127 cuadros; el tamaño `m` solo los pares), `tablilla/` (72 de la hoja más `sello.webp`, que `capaSello.js` mueve aparte), `herramientas/` (95; `m` solo pares), que el reproductor mezcla según la fracción del scroll, y el fondo `taller/fondo-*.webp`. GSAP + ScrollTrigger + Lenis, solo en el chunk de la landing. Cada secuencia tiene tres tamaños (`m` celular, `d`, `x`; se generan con `scripts/blender/convertir.sh`) y `secuencia.js` solo decodifica una ventana de cuadros: no agregar efectos de `filter`/`backdrop-filter`/`mask` sobre lo que se redibuja en celular. Sin three.js. La app anima sin librerías (View Transitions, CSS, Web Animations). Respetar `prefers-reduced-motion` en todo y mantener el JS inicial de la app ≲ 121 KB gzip.

## Stack

- `client/`: React 19 + Vite 8, `react-router` 7.18 (fijado; no usar guías de la v8) y CSS propio (sin framework CSS). Se publica en **GitHub Pages** (https://joshua-rodriguez-dev.github.io/Cotizaciones/) con `.github/workflows/pages.yml`; Vercel queda como alternativa (`vercel.json`).
- `server/`: Node.js (22 o superior; local 26) + Express 5, Prisma 6.19.3 fijado (D1; no mezclar con guías de Prisma 7) + PostgreSQL en **Neon**. PDF con `pdfkit`. Se despliega en **Render** con la raíz en `server/`.
- Monorepo sin workspaces: cada carpeta tiene su propio `package.json`.
- **No usar SQLite** (Render pierde el disco al reiniciar).

## Reglas del proyecto

- Interfaz 100 % en español de México. Montos en formato MXN con `Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })`.
- Solo datos de ejemplo **claramente falsos** (negocios, personas, teléfonos `55 0000 ….`, correos `@*.example.com`). Viven en `server/prisma/seed.js`.
- **Ninguna llave ni secreto en el código.** `.env` va en `.gitignore`; cada carpeta tiene un `.env.example` con valores falsos. Nunca leer, imprimir ni commitear un `.env`.
- Código claro y sencillo. **No agregar dependencias sin preguntar**; preferir lo que ya traen Node y el navegador (`--env-file`, `--watch`, `node:test`, `fetch`, `Intl`).
- Alcance: solo el MVP de DISENO.md §1. **Fuera:** facturación CFDI, pagos, roles, multiusuario, envío de correos y pantallas de `equipos`. Si algo parece necesario y no está en el diseño, pregunta.

## Convenciones

- **Dinero en centavos (enteros)** en la BD, la API y los cálculos. Se convierte solo al mostrar o capturar.
- Totales: `server/src/lib/totales.js` es la fuente de verdad (IVA 16 % sobre subtotal − descuento). `client/src/lib/totales.js` es un espejo para la vista previa: si cambias uno, cambia el otro y corre `npm test` en `server/`.
- Fechas de negocio como `"AAAA-MM-DD"`; "hoy" se calcula en `America/Mexico_City`.
- BD: modelos Prisma en español y singular; tablas y columnas en snake_case con `@@map`/`@map`. Una automatización en Python leerá estas tablas (sobre todo `equipos` y `clientes`).
- API: JSON en camelCase; errores como `{ error, campos? }`.
- Identificadores en español sin acentos ni ñ (`contrasena`, `anio`).

## Comandos

> Los scripts se crean en el Bloque 1. El servidor usa `node --env-file=.env` (sin `dotenv`).

Servidor (`server/`):

```powershell
npm install
npx prisma generate            # npm 11 bloquea el postinstall de Prisma; genera el cliente a mano
Copy-Item .env.example .env    # luego llena los valores reales
npm run db:migrate             # prisma migrate dev
npm run db:seed                # BORRA y recrea los datos de ejemplo
npm run dev                    # http://localhost:3000 con recarga automática
npm test                       # node --test
npm run db:studio              # explorar la BD en el navegador
```

Cliente (`client/`):

```powershell
npm install
Copy-Item .env.example .env    # en local VITE_API_URL va vacía: Vite reenvía /api a :3000
npm run dev                    # http://localhost:5173 (con el servidor corriendo)
npm run dev:red                # igual, pero visible en tu red para probar desde el celular
npm run build
```

Producción:

- Render: build `npm ci && npx prisma generate && npx prisma migrate deploy`, start `npm start`, health check `/api/salud`.
- GitHub Pages: cada push a `main` que toque `client/` publica solo (Action `pages.yml`). Compila con `VITE_BASE=/Cotizaciones/` (base de Vite y `basename` del router) y copia `index.html` a `404.html` para que las rutas de la SPA recarguen bien. La URL de la API sale de la variable del repo `VITE_API_URL` (Settings → Secrets and variables → Actions → Variables); al cambiarla hay que volver a correr la Action.
- `CORS_ORIGIN` en Render debe incluir `https://joshua-rodriguez-dev.github.io` (solo el origen, sin `/Cotizaciones`).
- Vercel (alternativa): preset Vite, raíz `client/`; `vercel.json` reescribe todas las rutas a `index.html`.

## Variables de entorno (solo nombres; los valores van en `.env`)

- `server/`: `DATABASE_URL` (conexión directa de Neon con `sslmode=require&connect_timeout=15`), `JWT_SECRET`, `DEMO_USUARIO`, `DEMO_CONTRASENA`, `CORS_ORIGIN` (orígenes separados por coma) y `PORT` (opcional; Render lo asigna).
- `client/`: `VITE_API_URL` (vacía en local; URL de Render en Vercel). Se incrusta al compilar: si cambia, hay que volver a desplegar en Vercel.

## Al trabajar aquí

- Avanza por los bloques de DISENO.md §6 y verifica el entregable de cada uno antes de seguir.
- El seed es destructivo: solo debe correr contra la BD de la demo.
- Revisa las pantallas a ancho de celular (~375 px) antes que en escritorio.
