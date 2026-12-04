# Diseño: cotizador para negocios de servicios (MVP)

> Proyecto de portafolio. Demo pública con **datos 100 % ficticios**.
> Estado: **aprobado e implementado (Bloques 1–4).**
> Cambio posterior (4 dic 2026): el frontend se publica en **GitHub Pages** (Action `.github/workflows/pages.yml`, base `/Cotizaciones/`) en lugar de Vercel. Donde este documento dice "Vercel", aplica igual a Pages; `CORS_ORIGIN` debe incluir `https://joshua-rodriguez-dev.github.io`.
> Fecha: 1 de diciembre de 2026 · Presupuesto: 4 bloques de 3 h (12 h) + 3 h de holgura semanal.

## 0. Resumen

Una app web, pensada primero para celular, con la que un negocio de servicios (ejemplo: mantenimiento electromecánico) registra clientes, mantiene un catálogo de servicios con precios en MXN y emite cotizaciones con IVA, descuento, estados y un PDF de aspecto profesional.

Decisiones principales:

- **PDF con `pdfkit` en el servidor** (justificación en §5.2).
- **Dinero como enteros en centavos** en la BD, la API y los cálculos. El servidor calcula los totales.
- **Un solo usuario de demo** definido en variables de entorno. El login devuelve un token (JWT) que viaja en el header.
- **Tablas y columnas en snake_case** (`equipos.fecha_ultimo_servicio`) para que la automatización en Python de la próxima semana lea la BD sin complicaciones.
- **Desplegar pronto**: backend en Render al final del Bloque 2 y frontend en Vercel al final del Bloque 3, no todo al final.

Si apruebas sin comentarios, aplico las recomendaciones de §7.2.

---

## 1. Alcance del MVP

### 1.1 Sí entra

| Módulo | Incluye |
|---|---|
| Acceso | Login con un usuario de demo (credenciales en variables de entorno), sesión de 8 h, cerrar sesión, límite de intentos de login. |
| Clientes | Crear, listar (con búsqueda por nombre) y editar. |
| Servicios | Catálogo: crear, listar, editar y activar/desactivar (no se borran). Precio unitario en MXN **sin IVA** y unidad (servicio, hora, pieza…). |
| Cotizaciones | Elegir cliente; agregar partidas desde el catálogo (descripción, cantidad y precio editables); descuento opcional en %; IVA 16 %; subtotal y total; vigencia en días; notas; folio automático; estados con transiciones controladas; edición solo en borrador. |
| Lista de cotizaciones | Búsqueda por folio o nombre del cliente, filtro por estado y orden por fecha (más recientes primero). |
| PDF | Folio, fecha, datos del emisor ficticio, datos del cliente, partidas, subtotal, descuento, IVA, total, vigencia y notas. Marca de agua "BORRADOR" cuando aplica y pie "datos ficticios". |
| Datos | Tabla `equipos` lista (sin pantallas) y un seed con datos falsos para todas las tablas. |
| Despliegue | Vercel (frontend), Render (backend) y Neon (PostgreSQL), con variables de entorno. |

### 1.2 No entra en esta versión

**Excluido por ti (no se diseña ni se programa):** facturación CFDI, pagos, roles, multiusuario y envío de correos.

**Recortado para que quepa en 12 h** (candidatos para después):

- Pantallas de `equipos` (por ahora solo modelo y seed).
- Eliminar clientes, servicios o cotizaciones. Los servicios se desactivan y los datos de la demo se restauran con el seed.
- Duplicar cotizaciones, historial de cambios de estado y versiones.
- Datos del emisor o logo editables desde la app (van en un archivo de configuración).
- Total con letra ("SON: … 00/100 M.N."), firma y términos y condiciones largos.
- Paginación: la demo tiene menos de 100 cotizaciones y la API devuelve como máximo 100.
- Búsqueda que ignore acentos ("electromecanica" no encuentra "Electromecánica").
- PWA/offline, tema oscuro y pruebas end-to-end.
- Reinicio automático y programado de los datos de la demo.

---

## 2. Pantallas

### 2.1 Principios para celular

- Diseño a 360–390 px primero. En escritorio el contenido se centra con un ancho máximo de ~720 px.
- **Navegación inferior fija** con 3 pestañas: Cotizaciones · Clientes · Servicios. Encabezado con el título, la etiqueta "DEMO · datos ficticios" y un botón "Salir".
- Listas como **tarjetas**, no tablas. Botón "+ Nuevo/Nueva" siempre a la mano.
- Inputs de 16 px (evitan que iOS haga zoom), áreas táctiles de al menos 44 px, `inputMode="decimal"` para montos y cantidades, `type="tel"` y `type="email"` donde aplique.
- Montos con `Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })` → `$1,850.00`.
- Cada pantalla contempla los estados *cargando*, *vacío* y *error* (con botón "Reintentar").
- Paleta sobria: un color de acento, grises neutros y un color por estado (Borrador gris, Enviada azul, Aceptada verde, Rechazada rojo) con contraste AA.

### 2.2 Lista de pantallas

| # | Pantalla | Ruta | Propósito | Contenido y acciones |
|---|---|---|---|---|
| 1 | Iniciar sesión | `/login` | Proteger la demo. | Usuario, contraseña y "Entrar". Al abrir, consulta `/api/salud`; si tarda, muestra "Despertando el servidor, puede tardar hasta un minuto…". Aviso de datos ficticios. |
| 2 | Cotizaciones (inicio) | `/cotizaciones` | Encontrar cotizaciones rápido. | Buscador (folio o cliente), chips de estado desplazables (Todas, Borrador, Enviada, Aceptada, Rechazada) y tarjetas con folio, cliente, fecha, total y estado. Botón "+ Nueva". La búsqueda y el filtro viven en la URL (`?q=&estado=`) para que "atrás" los conserve. |
| 3 | Nueva / editar cotización | `/cotizaciones/nueva`, `/cotizaciones/:id/editar` | Armar la cotización. | **Cliente**: select nativo. **Partidas**: select de servicio + "Agregar", y una tarjeta por partida con descripción, cantidad y precio unitario (editables), importe y "Quitar". **Condiciones**: descuento %, vigencia (15 días por defecto) y notas. **Barra fija inferior** con el total en vivo y "Guardar". Solo se puede entrar si la cotización está en borrador. |
| 4 | Detalle de cotización | `/cotizaciones/:id` | Revisar, cambiar estado y descargar. | Folio y estado, cliente, partidas, subtotal/descuento/IVA/total, fecha y "vigente hasta". Botones según el estado (Editar, Marcar como enviada, Aceptada, Rechazada, Regresar a borrador) y "Descargar PDF". |
| 5 | Clientes | `/clientes` | Consultar clientes. | Buscador y tarjetas (nombre, contacto, teléfono como enlace `tel:`). Botón "+ Nuevo". |
| 6 | Cliente (formulario) | `/clientes/nuevo`, `/clientes/:id/editar` | Alta y edición. | Nombre*, contacto, teléfono, email, RFC, dirección y notas. |
| 7 | Servicios | `/servicios` | Mantener el catálogo. | Tarjetas con nombre, unidad y precio. Los inactivos aparecen atenuados con el interruptor "Mostrar inactivos". Botón "+ Nuevo". |
| 8 | Servicio (formulario) | `/servicios/nuevo`, `/servicios/:id/editar` | Alta y edición. | Nombre*, descripción, unidad* (servicio, hora, pieza, metro, lote), precio unitario en MXN sin IVA* y activo. |

`/` y cualquier ruta desconocida redirigen a `/cotizaciones`. Todas las rutas salvo `/login` requieren sesión.

**Recorrido de demo (1 minuto):** Login → Cotizaciones → "+ Nueva" → elegir cliente → agregar 2 servicios → descuento 10 % → Guardar → Detalle → "Marcar como enviada" → "Descargar PDF".

---

## 3. Modelo de datos

### 3.1 Convenciones

- Modelos de Prisma en español y singular (`Cliente`). Tablas en plural y snake_case con `@@map` (`clientes`); columnas en snake_case con `@map` (`fecha_ultimo_servicio`). En la API, camelCase.
- **Dinero en `integer` de centavos**: `$1,850.00` → `185000`. Nunca flotantes para montos.
- Fechas de negocio (`fecha`, `fecha_ultimo_servicio`) como `date`, sin hora. Las marcas de auditoría (`creado_en`, `actualizado_en`) como `timestamptz`.
- **No hay tabla de usuarios.** El único usuario vive en las variables de entorno.
- Límite práctico: `integer` de 32 bits → el total de una cotización no puede pasar de $20,000,000.00 MXN (la API lo valida). Para la demo sobra.

### 3.2 Diagrama

```mermaid
erDiagram
  clientes ||--o{ cotizaciones : "recibe"
  clientes ||--o{ equipos : "tiene"
  cotizaciones ||--|{ partidas : "contiene"
  servicios |o--o{ partidas : "origen (opcional)"
```

### 3.3 Tablas

**`clientes`**

| Columna | Tipo | Reglas |
|---|---|---|
| `id` | serial PK | |
| `nombre` | varchar(120) | Obligatorio. Razón social o nombre comercial. |
| `contacto` | varchar(120) | Opcional. Persona que recibe la cotización. |
| `telefono` | varchar(20) | Opcional. |
| `email` | varchar(120) | Opcional. Lo usará la automatización de recordatorios. |
| `rfc` | varchar(13) | Opcional. Solo informativo (no hay CFDI). |
| `direccion` | varchar(250) | Opcional. |
| `notas` | text | Opcional. |
| `creado_en`, `actualizado_en` | timestamptz | Automáticos. |

**`servicios`**

| Columna | Tipo | Reglas |
|---|---|---|
| `id` | serial PK | |
| `nombre` | varchar(120) | Obligatorio. |
| `descripcion` | varchar(300) | Opcional. |
| `unidad` | varchar(20) | Obligatorio: `servicio`, `hora`, `pieza`, `metro` o `lote`. |
| `precio_unitario` | integer | Centavos, **sin IVA**. De 0 a 99,999,999. |
| `activo` | boolean | `true` por defecto. Los inactivos no aparecen al cotizar. |
| `creado_en`, `actualizado_en` | timestamptz | Automáticos. |

**`cotizaciones`**

| Columna | Tipo | Reglas |
|---|---|---|
| `id` | serial PK | |
| `folio` | varchar(20), único | `COT-2026-0007`. Se asigna en la misma transacción que crea la fila. |
| `cliente_id` | FK → `clientes.id` | Obligatorio. `ON DELETE RESTRICT`. |
| `estado` | enum `estado_cotizacion` | `BORRADOR` (por defecto), `ENVIADA`, `ACEPTADA`, `RECHAZADA`. |
| `fecha` | date | Fecha de emisión. Por defecto, hoy en hora de la CDMX. |
| `vigencia_dias` | integer | 15 por defecto. De 1 a 90. |
| `descuento_pct` | integer | 0 por defecto. De 0 a 100. |
| `subtotal`, `descuento`, `iva`, `total` | integer | Centavos. Los calcula el servidor en cada guardado. |
| `notas` | text | Opcional (condiciones, tiempo de entrega…). |
| `creado_en`, `actualizado_en` | timestamptz | Automáticos. |

Índices: `estado`, `cliente_id`, `fecha`.

**`partidas`**

| Columna | Tipo | Reglas |
|---|---|---|
| `id` | serial PK | |
| `cotizacion_id` | FK → `cotizaciones.id` | Obligatorio. `ON DELETE CASCADE`. |
| `servicio_id` | FK → `servicios.id`, nullable | Referencia al catálogo. `ON DELETE SET NULL`. |
| `orden` | integer | Posición en la cotización (1, 2, 3…). |
| `descripcion` | varchar(300) | Se copia del servicio al agregarlo. Editable. |
| `unidad` | varchar(20) | Se copia del servicio. |
| `cantidad` | numeric(6,2) | De 0.01 a 9,999.99 (permite "1.5 horas"). |
| `precio_unitario` | integer | Centavos. Se copia del catálogo. Editable. |
| `importe` | integer | Centavos. Calculado. |

> **Por qué copiar descripción y precio:** si mañana sube el precio en el catálogo, las cotizaciones anteriores no cambian.

**`equipos`** (sin pantallas en el MVP)

| Columna | Tipo | Reglas |
|---|---|---|
| `id` | serial PK | |
| `cliente_id` | FK → `clientes.id` | Obligatorio. `ON DELETE RESTRICT`. |
| `nombre` | varchar(120) | Ej. "Compresor de tornillo 25 HP, planta baja". |
| `fecha_ultimo_servicio` | date | Obligatorio. |
| `intervalo_meses` | integer | Obligatorio. De 1 a 60. |
| `creado_en`, `actualizado_en` | timestamptz | Automáticos. |

Índice: `cliente_id`. El **próximo servicio** (`fecha_ultimo_servicio + intervalo_meses`) se calcula al consultar y no se guarda, para que nunca quede desincronizado.

### 3.4 Reglas de cálculo (el servidor es la fuente de verdad)

```
importe   = redondear(cantidad × precio_unitario)        por partida
subtotal  = suma de importes
descuento = redondear(subtotal × descuento_pct / 100)
base      = subtotal − descuento
iva       = redondear(base × 0.16)                       IVA sobre el monto ya descontado
total     = base + iva
```

- Los precios del catálogo se capturan sin IVA.
- El frontend usa el mismo cálculo para mostrar los totales en vivo. Al guardar, el servidor recalcula e ignora cualquier total que le envíen.
- Para evitar errores de punto flotante, la cantidad se convierte a centésimas enteras antes de multiplicar.
- **Ejemplo verificable:** 2 × $1,850.00 + 1 × $2,550.00 = $6,250.00 → descuento 10 % = $625.00 → base $5,625.00 → IVA $900.00 → **total $6,525.00**.

### 3.5 Folio, fechas y estados

- **Folio** `COT-AAAA-NNNN`, donde `NNNN` es el `id` con ceros a la izquierda (consecutivo global, sin reinicio anual). Es único y no tiene condiciones de carrera.
- **"Hoy" y el año del folio se calculan en `America/Mexico_City`.** Render corre en UTC: después de las 18:00 en la CDMX, en UTC ya es el día siguiente.
- La API envía y recibe fechas como `"AAAA-MM-DD"`, y el frontend las formatea **sin convertir de zona** (así el 1 de diciembre no aparece como 30 de noviembre).

Transiciones de estado permitidas:

| Desde | Puede pasar a |
|---|---|
| `BORRADOR` | `ENVIADA` |
| `ENVIADA` | `ACEPTADA`, `RECHAZADA`, `BORRADOR` (para corregir) |
| `ACEPTADA` | (estado final) |
| `RECHAZADA` | (estado final) |

Las partidas, el cliente y las condiciones **solo se editan en `BORRADOR`**.

### 3.6 Notas para la automatización de recordatorios (Python, próxima semana)

- Leerá la BD con su propia `DATABASE_URL`. Recomendación: un **rol de Neon de solo lectura** para el script.
- Prisma es el dueño del esquema. Si el script necesita registrar qué recordatorios ya envió, lo agregamos como migración de Prisma (columna o tabla nueva); el script no crea tablas por su cuenta.
- Consulta de ejemplo para los equipos que vencen en los próximos 15 días:

```sql
SELECT e.id, e.nombre AS equipo, c.nombre AS cliente, c.email,
       (e.fecha_ultimo_servicio + make_interval(months => e.intervalo_meses))::date AS proximo_servicio
FROM equipos e
JOIN clientes c ON c.id = e.cliente_id
WHERE e.fecha_ultimo_servicio + make_interval(months => e.intervalo_meses) <= current_date + 15
ORDER BY proximo_servicio;
```

### 3.7 Seed (`server/prisma/seed.js`)

**Es destructivo e idempotente:** borra todo y lo vuelve a crear. También sirve para "restaurar la demo".

- **Emisor** (en `server/src/empresa.js`, no en la BD): "Electromecánica Ficticia del Bajío S.A. de C.V. (DEMO)", RFC genérico `XAXX010101000`, tel. `55 0000 0000`, `contacto@electromecanica-ficticia.example.com`.
- **8 clientes** con nombres evidentemente inventados ("Hotel Ficticio Las Palmas", "Panificadora La Espiga Imaginaria", "Plaza Comercial Ejemplo Sur"…), contactos como "Juana Ejemplo Pérez", teléfonos `55 0000 01NN` y correos en **`*.example.com`** (dominio reservado que nunca entrega correo). Uno de ellos sin email.
- **12 servicios electromecánicos** con precios ilustrativos: mantenimiento preventivo a motor eléctrico, rebobinado de motor, revisión de tablero de distribución, mantenimiento a subestación, mantenimiento a compresor de aire, mantenimiento a bomba centrífuga, diagnóstico con cámara termográfica, cambio de rodamientos, hora de técnico especialista, visita de diagnóstico, etc. Uno inactivo.
- **8 cotizaciones** repartidas en los 4 estados, con 1–4 partidas y algunas con descuento. Sus totales se calculan con el mismo `lib/totales.js`.
- **12 equipos** con `fecha_ultimo_servicio` **relativa al día en que corre el seed**, para cubrir los casos de la automatización: vencidos, que vencen en ≤ 7 días, en ≤ 30 días y al corriente, además de un equipo de un cliente sin email.

---

## 4. API

Base: `/api`, en JSON. Todo requiere `Authorization: Bearer <token>` **excepto** `GET /api/salud` y `POST /api/auth/login`.

**Convenciones**

- JSON en camelCase. Montos en **centavos (enteros)**; cantidades como número con hasta 2 decimales; fechas `"AAAA-MM-DD"`.
- Errores: `{ "error": "Mensaje legible en español", "campos": { "nombre": "Es obligatorio" } }` (`campos` solo en 400).
- Códigos: `200`, `201` (creado), `400` (validación), `401` (sin sesión), `404`, `409` (estado no lo permite), `429` (demasiados intentos), `500`.

### 4.1 Salud y sesión

| Método | Ruta | Recibe | Devuelve |
|---|---|---|---|
| GET | `/api/salud` | — | `{ "ok": true }`. No toca la BD, para no despertar a Neon en cada revisión. |
| POST | `/api/auth/login` | `{ usuario, contrasena }` | `{ token, usuario, expiraEn }` · `401` si las credenciales no coinciden · `429` tras 5 intentos fallidos en 15 min por IP. |
| GET | `/api/auth/sesion` | token | `{ usuario }`. El frontend lo usa al abrir para saber si el token sigue vigente. |

### 4.2 Clientes

| Método | Ruta | Recibe | Devuelve |
|---|---|---|---|
| GET | `/api/clientes?q=` | `q` opcional (busca en nombre y contacto) | `Cliente[]` ordenados por nombre. |
| GET | `/api/clientes/:id` | — | `Cliente` · `404`. |
| POST | `/api/clientes` | `{ nombre, contacto?, telefono?, email?, rfc?, direccion?, notas? }` | `201` + `Cliente`. |
| PUT | `/api/clientes/:id` | mismo cuerpo | `Cliente` actualizado. |

### 4.3 Servicios

| Método | Ruta | Recibe | Devuelve |
|---|---|---|---|
| GET | `/api/servicios?q=&incluirInactivos=1` | ambos opcionales; por defecto solo activos | `Servicio[]` ordenados por nombre. |
| GET | `/api/servicios/:id` | — | `Servicio` · `404`. |
| POST | `/api/servicios` | `{ nombre, descripcion?, unidad, precioUnitario, activo? }` | `201` + `Servicio`. |
| PUT | `/api/servicios/:id` | mismo cuerpo (incluye `activo` para desactivar) | `Servicio` actualizado. |

### 4.4 Cotizaciones

| Método | Ruta | Recibe | Devuelve |
|---|---|---|---|
| GET | `/api/cotizaciones?q=&estado=` | `q`: folio o nombre del cliente · `estado`: `BORRADOR`/`ENVIADA`/`ACEPTADA`/`RECHAZADA` | Hasta 100 resúmenes, del más reciente al más antiguo: `{ id, folio, fecha, estado, total, cliente: { id, nombre } }`. |
| GET | `/api/cotizaciones/:id` | — | `Cotizacion` completa (con cliente y partidas) · `404`. |
| POST | `/api/cotizaciones` | `CotizacionEntrada` | `201` + `Cotizacion` con folio y totales. |
| PUT | `/api/cotizaciones/:id` | `CotizacionEntrada` | `Cotizacion` · `409` si no está en `BORRADOR`. Reemplaza todas las partidas en una transacción. |
| PATCH | `/api/cotizaciones/:id/estado` | `{ estado }` | `Cotizacion` · `409` si la transición no está permitida (§3.5). |
| GET | `/api/cotizaciones/:id/pdf` | — | `application/pdf` con `Content-Disposition: attachment; filename="COT-2026-0007.pdf"`. |

**`CotizacionEntrada`** (lo que envía el editor):

```json
{
  "clienteId": 2,
  "descuentoPct": 10,
  "vigenciaDias": 15,
  "notas": "Tiempo de entrega: 3 días hábiles.",
  "partidas": [
    { "servicioId": 1, "descripcion": "Mantenimiento preventivo a motor eléctrico", "unidad": "servicio", "cantidad": 2, "precioUnitario": 185000 },
    { "servicioId": 5, "descripcion": "Mantenimiento a compresor de aire", "unidad": "servicio", "cantidad": 1, "precioUnitario": 255000 }
  ]
}
```

Validación: `clienteId` debe existir; de 1 a 50 partidas; `descripcion` de 1 a 300 caracteres; `cantidad` de 0.01 a 9,999.99 con máximo 2 decimales; `precioUnitario` entero de 0 a 99,999,999; `descuentoPct` entero de 0 a 100; `vigenciaDias` de 1 a 90; `notas` hasta 1,000 caracteres; total resultante ≤ $20,000,000.00.

**`Cotizacion`** (respuesta):

```json
{
  "id": 9,
  "folio": "COT-2026-0009",
  "fecha": "2026-12-01",
  "vigenciaDias": 15,
  "vigenteHasta": "2026-12-16",
  "estado": "BORRADOR",
  "descuentoPct": 10,
  "subtotal": 625000,
  "descuento": 62500,
  "iva": 90000,
  "total": 652500,
  "notas": "Tiempo de entrega: 3 días hábiles.",
  "cliente": { "id": 2, "nombre": "Hotel Ficticio Las Palmas (DEMO)", "contacto": "Juana Ejemplo Pérez", "telefono": "55 0000 0102", "email": "compras@hotel-palmas.example.com", "rfc": "XAXX010101000", "direccion": "Av. Inventada 123, Col. Centro" },
  "partidas": [
    { "id": 31, "orden": 1, "servicioId": 1, "descripcion": "Mantenimiento preventivo a motor eléctrico", "unidad": "servicio", "cantidad": 2, "precioUnitario": 185000, "importe": 370000 },
    { "id": 32, "orden": 2, "servicioId": 5, "descripcion": "Mantenimiento a compresor de aire", "unidad": "servicio", "cantidad": 1, "precioUnitario": 255000, "importe": 255000 }
  ]
}
```

---

## 5. Estructura del proyecto

### 5.1 Carpetas

```
cotizaciones/
├── CLAUDE.md                    # contexto y reglas para Claude Code
├── README.md                    # presentación del proyecto (Bloque 4)
├── .gitignore                   # node_modules, .env, dist…
├── docs/
│   └── DISENO.md                # este documento
├── server/                      # API (Render)
│   ├── package.json
│   ├── .env.example             # solo valores falsos
│   ├── prisma/
│   │   ├── schema.prisma        # 5 modelos + enum
│   │   ├── migrations/          # generadas por Prisma; se versionan
│   │   └── seed.js              # datos ficticios (destructivo)
│   ├── src/
│   │   ├── index.js             # arranca el servidor en PORT
│   │   ├── app.js               # express, cors, rutas, errores
│   │   ├── config.js            # lee y valida variables de entorno
│   │   ├── db.js                # instancia única de PrismaClient
│   │   ├── empresa.js           # datos del emisor ficticio (para el PDF)
│   │   ├── middleware/
│   │   │   ├── auth.js          # verifica el token
│   │   │   └── errores.js       # 404 y errores → { error, campos }
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── clientes.js
│   │   │   ├── servicios.js
│   │   │   └── cotizaciones.js
│   │   ├── lib/
│   │   │   ├── totales.js       # cálculo oficial de importes, descuento e IVA
│   │   │   ├── fechas.js        # "hoy" en America/Mexico_City, formato AAAA-MM-DD
│   │   │   ├── validar.js       # validaciones pequeñas, sin librerías
│   │   │   └── limiteLogin.js   # intentos de login por IP, en memoria
│   │   └── pdf/
│   │       └── cotizacionPdf.js
│   └── test/
│       └── totales.test.js      # node:test (incluido en Node)
└── client/                      # SPA (Vercel)
    ├── package.json
    ├── .env.example             # VITE_API_URL
    ├── index.html
    ├── vite.config.js
    ├── vercel.json              # reescritura SPA → index.html
    └── src/
        ├── main.jsx
        ├── App.jsx              # rutas y ruta protegida
        ├── api.js               # fetch con token; un 401 manda a /login
        ├── sesion.jsx           # contexto de sesión
        ├── styles.css           # variables CSS, móvil primero
        ├── lib/
        │   ├── formato.js       # MXN, fechas, pesos ↔ centavos
        │   └── totales.js       # espejo del servidor para la vista previa
        ├── components/
        │   ├── Layout.jsx       # encabezado + navegación inferior
        │   ├── EstadoBadge.jsx
        │   ├── Buscador.jsx
        │   └── Estados.jsx      # Cargando / Vacío / Error
        └── pages/
            ├── Login.jsx
            ├── Cotizaciones.jsx
            ├── CotizacionEditor.jsx
            ├── CotizacionDetalle.jsx
            ├── Clientes.jsx
            ├── ClienteForm.jsx
            ├── Servicios.jsx
            └── ServicioForm.jsx
```

Monorepo **sin workspaces**: cada carpeta tiene su propio `package.json` y se despliega por separado (raíz `client/` en Vercel y `server/` en Render).

**Dependencias previstas** (todas con una razón):

| Paquete | Dónde | Para qué |
|---|---|---|
| `express` (v5) | server | HTTP. La v5 atrapa los errores de handlers `async` sin envoltorios extra. |
| `@prisma/client`, `prisma` (dev) | server | ORM y migraciones. |
| `jsonwebtoken` | server | Firmar y verificar el token de sesión. |
| `pdfkit` | server | Generar el PDF. |
| `cors` | server | Permitir que el dominio de Vercel llame a Render. |
| `react`, `react-dom` | client | UI. |
| `react-router` | client | Rutas. |
| `vite`, `@vitejs/plugin-react` (dev) | client | Desarrollo y compilación. |

Lo que **no** se usa: `dotenv` (Node trae `--env-file`), `nodemon` (Node trae `--watch`), librerías de validación, frameworks CSS ni librerías de fetching. Las pruebas usan `node:test`.

### 5.2 PDF: por qué `pdfkit`

| Opción | A favor | En contra |
|---|---|---|
| **`pdfkit` en el servidor** ✅ | JavaScript puro, una sola dependencia y sin navegador, así que cabe en el plan gratis de Render (512 MB). Los totales salen de la BD (una sola fuente de verdad), se prueba con `curl` y las fuentes estándar soportan acentos y ñ. | La tabla se dibuja a mano (posiciones y salto de página): ~150 líneas. |
| Puppeteer (HTML → PDF) | Se diseña con HTML/CSS. | Descarga Chromium (más de 100 MB), usa mucha RAM, el build es lento y es frágil en planes gratuitos. |
| `@react-pdf/renderer` (cliente) | Layout con JSX y flexbox. | Agrega cientos de KB al bundle, genera en el celular (lento en gama baja) y deja la lógica del documento en el navegador. |
| `window.print()` + CSS | Cero dependencias. | El resultado cambia según el navegador, en celular es confuso y no es realmente "descargar un PDF". |
| `jsPDF` + autotable | Tablas fáciles. | Dos dependencias y las mismas desventajas de generar en el navegador. |

**Diseño del PDF (tamaño carta):**

- **Encabezado:** emisor ficticio (nombre, RFC genérico, teléfono y email) a la izquierda; a la derecha "COTIZACIÓN", folio, fecha y "Vigente hasta".
- **Cliente:** nombre, contacto, teléfono, email y dirección.
- **Tabla:** # · Descripción · Cant. · Unidad · P. unitario · Importe. La altura de cada fila depende del texto; si hay salto de página, se repite el encabezado de la tabla.
- **Totales a la derecha:** Subtotal, Descuento (10 %), IVA 16 % y **Total MXN**.
- **Notas/condiciones** y la leyenda "Precios en pesos mexicanos (MXN)".
- **Pie en cada página:** "Documento de demostración: datos ficticios · Página 1 de 2".
- Marca de agua diagonal **"BORRADOR"** si la cotización está en ese estado.
- Tipografía Helvetica (incluida en pdfkit) y un solo color de acento.

---

## 6. Plan de trabajo: 4 bloques de 3 h

**Antes del Bloque 1 (te toca a ti, ~20 min, fuera del tiempo de los bloques):** crea el repo en GitHub y los proyectos en Neon, Render y Vercel (conectados a GitHub). Elige **regiones cercanas** (por ejemplo, Neon `us-east-2` + Render Ohio) para reducir la latencia. Ya tienes Node 26, npm 11 y Git instalados.

### Bloque 1: base de datos y API base

- Estructura del monorepo, `.gitignore` (con `.env`), `.env.example` en `server/` y `client/`, `git init` y primer commit.
- `server/`: Express 5, `config.js` (falla al arrancar si falta una variable, sin imprimir valores) y `/api/salud`.
- Esquema de Prisma completo (5 tablas + enum) y primera migración contra Neon.
- `lib/totales.js` y `lib/fechas.js` con sus pruebas en `node:test`.
- Seed completo (clientes, servicios, cotizaciones con totales y equipos).
- Login, middleware de token y límite de intentos.
- Rutas de clientes y servicios con validación.

**Entregable verificable:**
- [ ] `npm run db:migrate` y `npm run db:seed` terminan sin errores; `npm run db:studio` muestra las 5 tablas con datos, **incluida `equipos`**.
- [ ] `npm test` pasa (con y sin descuento, redondeo, cantidades decimales y el ejemplo de §3.4 = `652500`).
- [ ] `GET /api/clientes` sin token → `401`; login con las credenciales del `.env` → token; con token → los 8 clientes ficticios.
- [ ] `POST /api/clientes` sin nombre → `400` con `campos.nombre`.
- [ ] `git status` no muestra ningún `.env`.

*Si vas tarde:* deja la validación fina de servicios para el Bloque 2.

### Bloque 2: cotizaciones, PDF y backend en línea

- Rutas de cotizaciones: lista (`q`, `estado`), detalle, crear (folio en transacción), editar (solo borrador; reemplaza partidas) y cambio de estado con transiciones.
- PDF con pdfkit según §5.2.
- Desplegar el backend en Render: build `npm ci && npx prisma generate && npx prisma migrate deploy`, start `npm start`, variables de entorno y health check en `/api/salud`.

**Entregable verificable:**
- [ ] Crear una cotización con `curl` devuelve un folio `COT-2026-00NN` y el total correcto.
- [ ] `PUT` sobre una cotización `ACEPTADA` → `409`; transición `ACEPTADA → BORRADOR` → `409`.
- [ ] El PDF abre bien, con acentos correctos, y una cotización de 30 partidas ocupa 2 páginas con el encabezado de la tabla repetido.
- [ ] `https://<tu-servicio>.onrender.com/api/salud` → `200`, y el login y `GET /api/cotizaciones` funcionan desde Render contra Neon.

*Si vas tarde:* limita el PDF a una página (máx. ~20 partidas, validado en la API) y anota el salto de página como pendiente.

### Bloque 3: frontend, navegación y listas (frontend en línea)

- Vite + React + react-router; `api.js` (URL base, token, manejo de 401), contexto de sesión y rutas protegidas.
- Layout móvil (encabezado, navegación inferior, `styles.css` con variables).
- Login con el aviso de "despertando el servidor".
- Clientes: lista con búsqueda y formulario. Servicios: lista y formulario (con activar/desactivar).
- Lista de cotizaciones con búsqueda (retardo de 300 ms) y chips de estado en la URL.
- Desplegar en Vercel (raíz `client/`, `VITE_API_URL`, `vercel.json`) y poner la URL de Vercel en `CORS_ORIGIN` de Render.

**Entregable verificable:**
- [ ] En la URL de Vercel, **desde tu celular**: login, crear y editar un cliente, desactivar un servicio, filtrar cotizaciones "Enviada" y buscar por folio.
- [ ] Recargar estando en `/clientes` no da 404 (la reescritura SPA funciona).
- [ ] Con una contraseña incorrecta aparece un mensaje en español; si borras el token, la app regresa a `/login`.

*Si vas tarde:* el filtro puede quedarse en estado local (sin URL) y los dos formularios pueden ser más simples.

### Bloque 4: editor, detalle, PDF y cierre

- Editor de cotización: cliente, agregar partidas del catálogo, editar cantidad y precio, quitar, descuento, vigencia, notas, totales en vivo (`lib/totales.js` espejo), barra fija con el total y errores del servidor junto a cada campo.
- Detalle: totales, botones de estado según las transiciones y "Descargar PDF" (fetch con token → blob → enlace de descarga).
- Pulido móvil: estados vacíos, de carga y de error; formatos MXN y de fecha.
- README: qué es, capturas, enlace a la demo, stack, cómo correrlo localmente y aviso de datos ficticios. Correr el seed en producción para dejar la demo limpia.

**Entregable verificable (prueba de humo en un celular real, sobre producción):**
- [ ] Login → nueva cotización con 2 partidas y 10 % de descuento → el total coincide con el cálculo a mano → Guardar → "Marcar como enviada" → descargar y abrir el PDF → "Aceptada" → el botón "Editar" ya no aparece.
- [ ] `npm run build` del cliente sin errores; consola del navegador sin errores.
- [ ] README publicado con el enlace a la demo.

*Si vas tarde:* las capturas del README pueden esperar; usa tus 3 h de holgura para corregir errores, **no para agregar funciones**.

---

## 7. Riesgos y decisiones

### 7.1 Riesgos

| # | Riesgo | Prob. / impacto | Mitigación |
|---|---|---|---|
| R1 | Render gratis "duerme" tras ~15 min sin tráfico y la primera petición tarda hasta ~1 min. Quien evalúe puede pensar que está roto. | Alta / Alta | El login hace ping a `/api/salud` al abrir y muestra un mensaje; el README lo explica. Ver D6. |
| R2 | Fechas corridas un día por la zona horaria (Render en UTC, campos `date`). | Media / Media | Fechas como `AAAA-MM-DD` en la API; "hoy" en `America/Mexico_City`; pruebas en `lib/fechas.js`. |
| R3 | CORS o variables mal configuradas entre Vercel y Render. | Alta / Media | Desplegar el backend en B2 y el frontend en B3, no al final. `CORS_ORIGIN` exacto (sin `/` al final). `VITE_API_URL` se fija al compilar: si cambia, hay que volver a desplegar. |
| R4 | La descarga del PDF falla en Safari de iOS (bloqueo de ventanas con blobs). | Media / Media | Crear un enlace `<a download>` tras el fetch, en la misma pestaña; probar en un iPhone real en B4. |
| R5 | Errores de redondeo en montos. | Baja | Centavos enteros, cálculo en el servidor y pruebas con `node:test`. |
| R6 | Visitantes con las credenciales modifican o ensucian los datos (incluso con texto ofensivo). | Media / Media | El seed restaura la demo en segundos; revisarla antes de compartir el enlace. El reinicio automático queda para después. |
| R7 | Fuerza bruta contra el login público. | Media / Baja | 5 intentos por 15 min por IP (con `trust proxy` en Render), comparación en tiempo constante y una contraseña larga. |
| R8 | Subir secretos a GitHub. | Baja / Alta | `.gitignore` antes del primer commit, revisar `git status` y solo `.env.example` con valores falsos. |
| R9 | El Bloque 4 se desborda (el editor es la pantalla más compleja). | Media / Media | Backend y despliegues listos antes; recortes definidos por bloque; 3 h de holgura. |
| R10 | Prisma 7 cambió bastante la configuración respecto a la 6 (archivo `prisma.config.ts`, adaptador de BD obligatorio) y mezclar guías confunde. | Media / Media | Fijar una versión (D1) y seguir solo la guía de esa versión. |
| R11 | La automatización de Python manda correos a personas reales. | Baja / Alta | Todos los correos del seed en `*.example.com` (dominio reservado); la automatización tendrá un modo de prueba. |
| R12 | Neon gratis suspende el cómputo tras ~5 min sin uso; la primera consulta tarda más. | Alta / Baja | `connect_timeout=15` en la URL; `/api/salud` no toca la BD. Como Render es un servidor de larga vida, basta la conexión directa (sin pooler). |

### 7.2 Decisiones que te tocan (con mi recomendación)

Si no comentas nada, aplico la recomendación de cada una.

| # | Decisión | Opciones | Recomendación | Por qué |
|---|---|---|---|---|
| D1 | Versión de Prisma | 6.x · 7.x | **6.x fijada** | Configuración clásica: URL en `schema.prisma`, lee `.env` solo, sin adaptador ni `prisma.config.ts`. Menos piezas para 12 h; migrar a 7 después es posible. Si prefieres lo más nuevo para el portafolio, 7.x cuesta ~30 min extra en el Bloque 1. |
| D2 | Tipo de descuento | % entero · monto fijo · ambos | **% entero (0–100)** | Validación trivial y es lo habitual en servicios. "Ambos" duplica la interfaz y la lógica. |
| D3 | Cantidades | Solo enteras · hasta 2 decimales | **Hasta 2 decimales** | "1.5 horas" o "12.5 m de cable" son comunes; el costo es un `numeric(6,2)`. |
| D4 | Edición por estado | Solo en borrador · siempre | **Solo en borrador** | Una cotización enviada no debe cambiar a escondidas. Para corregirla se regresa a borrador, y eso queda visible. |
| D5 | Manejo de sesión | Token en header + `localStorage` · cookie httpOnly con proxy de Vercel | **Token en header** | Vercel y Render son dominios distintos: una cookie sería de terceros y Safari la bloquea. El proxy lo resolvería, pero agrega configuración. El riesgo de XSS es acotado: React escapa el HTML y no hay datos reales. |
| D6 | Arranque en frío de Render | Mensaje de espera · ping externo cada 10 min · plan de pago | **Mensaje de espera** | Cero costo y honesto. Activa un ping externo solo durante las semanas en que mandes el enlace a reclutadores (las 750 h gratis al mes alcanzan para un servicio). |
| D7 | Dónde publicar las credenciales de la demo | Página del portafolio junto al enlace · solo a petición · README | **En la página del portafolio, no en el repo** | Poca fricción para quien evalúa, y los bots que rastrean GitHub no las ven. |
| D8 | Estilos | CSS propio con variables · Tailwind v4 | **CSS propio** | Una sola hoja (~300 líneas), cero dependencias y suficiente para 8 pantallas. |
| D9 | Datos del cliente en cotizaciones anteriores | Referencia viva al cliente · copia dentro de la cotización | **Referencia viva (MVP)** | Más simple. Desventaja: si editas un cliente, cambian sus PDF anteriores. Las partidas sí se copian (precio histórico). |
| D10 | Nombre del emisor ficticio | "Electromecánica Ficticia del Bajío (DEMO)" · otro | **El propuesto, o dime cuál** | Aparece en el PDF y en las capturas del portafolio. |
