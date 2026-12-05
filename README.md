# Cotizador para negocios de servicios

Sistema web, pensado primero para celular, con el que un negocio de servicios (ej. mantenimiento electromecánico) registra clientes, mantiene un catálogo con precios en MXN y emite cotizaciones con IVA, descuento, estados y PDF profesional.

> **Demo de portafolio con datos 100 % ficticios.** Negocios, personas, teléfonos (`55 0000 ….`), correos (`*.example.com`) y precios son inventados.

**Demo en línea:** https://joshua-rodriguez-dev.github.io/Cotizaciones/ · las credenciales de acceso se comparten en la página del portafolio. La API corre en el plan gratuito de Render: si nadie la usó en los últimos 15 minutos, la primera carga puede tardar hasta un minuto.

![Landing: motor eléctrico renderizado en Blender y el titular "Cotiza en segundos"](docs/capturas/landing-escritorio.png)

| | | | |
|---|---|---|---|
| ![Landing en celular](docs/capturas/landing-celular.png) | ![Lista de cotizaciones](docs/capturas/cotizaciones.png) | ![Editor de cotización con total en vivo](docs/capturas/editor.png) | ![Detalle de cotización](docs/capturas/detalle.png) |

![Motor despiezado al hacer scroll: cada pieza señala un servicio del catálogo con su precio](docs/capturas/landing-vista-explotada.png)

![Tarjetas en 3D con las pantallas reales de la app](docs/capturas/landing-pila.png)

![Tablilla con la cotización impresa y los sellos Borrador, Enviada y Aceptada](docs/capturas/landing-tablilla.png)

![Placa de datos del proyecto rodeada de herramientas en 3D](docs/capturas/landing-placa.png)

## Qué hace

- **Landing "Taller de noche":** todo el 3D está modelado por código en Blender (sin modelos ni texturas descargados) y se reproduce como secuencias de cuadros que avanzan con el scroll: un motor eléctrico que se despieza y señala un servicio con su precio por pieza, una tablilla donde un sello de goma marca la cotización como Borrador, Enviada y Aceptada, herramientas que giran alrededor de la placa de datos del proyecto y el motor que vuelve a armarse al final. Entre secciones hay una banda del catálogo en perspectiva, y tarjetas en 3D con pantallas reales (en celular se deslizan de lado). Ninguna sección retiene el scroll (ideas tomadas de reactbits.dev y reescritas sin dependencias). En celular se descargan cuadros más chicos y solo se decodifican los cercanos. Con "reducir movimiento" la página es estática y completa.
- **Animaciones en la app sin librerías:** transiciones entre pantallas (View Transitions API), skeletons sin saltos de diseño, tarjetas en cascada y totales que cuentan.
- **Cotizaciones:** elegir cliente, agregar partidas del catálogo (descripción, cantidad y precio editables), descuento %, IVA 16 %, totales en vivo, vigencia y notas. Folio automático (`COT-2026-0009`).
- **Estados:** Borrador → Enviada → Aceptada / Rechazada (o regresar a borrador para corregir). Solo los borradores se editan.
- **PDF** tamaño carta con folio, fecha, vigencia, datos del cliente, partidas, totales, marca de agua "BORRADOR" y salto de página automático.
- **Lista** con búsqueda por folio o cliente y filtro por estado (se conservan en la URL).
- **Clientes** y **servicios** (alta, edición, desactivar servicios).
- **Acceso** con un único usuario de demo definido en variables de entorno.

## Stack

| Parte | Tecnología | Despliegue |
|---|---|---|
| Frontend (`client/`) | React 19 + Vite, react-router, CSS propio | GitHub Pages (Action) |
| Landing | Blender (Cycles) + ffmpeg para los cuadros WebP; `<canvas>`, GSAP + ScrollTrigger en un chunk aparte (la app no los carga) | |
| Backend (`server/`) | Node.js + Express 5, Prisma 6 | Render |
| Base de datos | PostgreSQL | Neon |
| PDF | pdfkit (en el servidor, sin navegador) | |

Decisiones de diseño, modelo de datos y API: [docs/DISENO.md](docs/DISENO.md).

Algunas decisiones destacadas:

- **Dinero en centavos (enteros)** en BD, API y cálculos; el servidor recalcula siempre los totales.
- **Fechas en hora de la CDMX** (el servidor corre en UTC).
- Tablas en `snake_case` para que otras herramientas (p. ej. una automatización en Python de recordatorios de mantenimiento) lean la BD sin fricción.
- Sin dependencias innecesarias: nada de `dotenv`, `nodemon` ni librerías de validación o CSS.

## Correrlo localmente

Requisitos: Node.js 22 o superior y PostgreSQL (local o Neon).

```bash
# 1. Servidor
cd server
npm install
npx prisma generate
cp .env.example .env        # PowerShell: Copy-Item .env.example .env — y llena los valores
npm run db:migrate
npm run db:seed             # BORRA y recrea los datos de ejemplo
npm run dev                 # http://localhost:3000

# 2. Cliente (otra terminal)
cd client
npm install
cp .env.example .env        # en local VITE_API_URL va vacía
npm run dev                 # http://localhost:5173
```

Pruebas del servidor (cálculo de totales, fechas y estados): `cd server && npm test`.

## Estructura

```
client/   SPA en React (pantallas, estilos, cliente de la API)
server/   API en Express, esquema Prisma, seed y generación de PDF
docs/     Diseño del MVP e ideas para la siguiente versión
```

## Fuera de esta versión

Facturación CFDI, pagos, roles, multiusuario y envío de correos. Ideas para la v2 en [docs/IDEAS-V2.md](docs/IDEAS-V2.md).
