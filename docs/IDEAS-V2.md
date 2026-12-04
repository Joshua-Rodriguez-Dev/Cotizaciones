# Ideas para la v2: cotizador rápido por configuración

> Estado: **ideas, no aprobadas para implementar.** El MVP (docs/DISENO.md) va primero: desplegar y probar en celular real.
> Fecha: 4 de diciembre de 2026.

## 1. La idea

Hoy el sistema resuelve **la segunda mitad** de una venta: armar la cotización, calcular totales y generar el PDF.
La v2 agrega **la primera mitad**: llegar al precio correcto en segundos eligiendo unos pocos datos, como en AutoZone (año → marca → modelo → pieza).

```
Filtros en cascada  →  Opciones compatibles con precio  →  "Agregar a cotización"  →  Editor / PDF (ya existe)
```

Es un **cotizador por configuración** (o por compatibilidad, cuando hay un vehículo o equipo de por medio).

## 2. Qué hace buen candidato a un negocio

- Catálogo **finito y repetible** (50–500 productos o servicios).
- El precio depende de **2 a 4 datos**: modelo, medida, capacidad, metros, cantidad.
- Recibe **muchas veces al día** la pregunta "¿cuánto cuesta X para mi Y?", normalmente por WhatsApp.
- Hoy responde **a mano**, con un Excel o con una lista de precios en PDF.

## 3. Giros candidatos (México)

### Por compatibilidad (estilo AutoZone)

| Negocio | Filtros | Qué cotiza |
|---|---|---|
| Llanteras | Medida (205/55 R16) o año/marca/modelo → medida | Llanta × 4 + montaje, balanceo, alineación, válvulas |
| Reparación de celulares | Marca → modelo → falla | Pantalla, batería, puerto de carga (original / genérica) |
| Talleres y refaccionarias | Año → marca → modelo → motor | Afinación, frenos, clutch; precio por tipo de vehículo |
| Cristales automotrices | Año/marca/modelo → posición | Parabrisas, medallón, puerta + instalación |

### Por medidas o capacidad (configurador)

| Negocio | Entradas | Qué cotiza |
|---|---|---|
| **Instalación de minisplits** ⭐ | Toneladas, inverter, voltaje, metros de tubería, altura | Equipo + instalación base + metros extra + soporte + material |
| Paneles solares | Consumo bimestral CFE (kWh), tarifa, tipo de techo | Número de paneles, inversor, estructura, ahorro estimado |
| Aluminio y vidrio | Ancho × alto, línea, tipo de vidrio | Precio por m² + herrajes + instalación |
| Impermeabilización y pintura | m², superficie, años de garantía | Material/m² + mano de obra + preparación |
| Imprentas y rotulación | Medida, material, cantidad, acabado | Precio con descuento por volumen |
| Bombas, tinacos, cisternas | Litros, altura/distancia de bombeo | Equipo adecuado + instalación + plomería |
| Fumigación y limpieza | m², tipo de inmueble, plaga/servicio | Servicio + visitas de seguimiento |

**Recomendación:** empezar con **minisplits**.

- Es la extensión natural de la demo electromecánica actual.
- Se explica en una frase: "cotiza una instalación en 30 segundos".
- No depende de bases de datos con licencia.

Si se busca el parecido visual con AutoZone, la segunda opción es **llanteras** o **reparación de celulares**.

## 4. Ejemplo: configurador de minisplits

Entradas que captura el vendedor o el cliente:

1. Capacidad: 1 / 1.5 / 2 / 3 TR.
2. Tipo: convencional / inverter.
3. Voltaje: 110 V / 220 V.
4. Metros de tubería entre evaporador y condensador (incluye 3 m).
5. Instalación: planta baja / primer piso / azotea (con andamio).
6. Extras: soporte de piso o de pared, centro de carga dedicado, base para condensador.

Resultado: 2 o 3 opciones de equipo compatibles, cada una con su precio total, y botón para pasarla al editor de cotización.
Cada concepto se convierte en una partida normal (equipo, instalación base, metros extra, extras). Así reutiliza los totales, el IVA y el PDF que ya existen.

## 5. Cambios al modelo de datos (borrador)

Todo se agrega encima de lo actual; `cotizaciones` y `partidas` no cambian.

| Tabla nueva | Para qué | Campos principales |
|---|---|---|
| `atributos` | Las dimensiones del configurador | `id`, `clave` (`capacidad_tr`, `voltaje`), `etiqueta`, `tipo` (lista / número), `unidad` |
| `atributo_opciones` | Valores posibles de un atributo de lista | `id`, `atributo_id`, `valor`, `etiqueta`, `orden` |
| `variantes` | Cada producto o equipo vendible con sus valores | `id`, `servicio_id` (o producto), `sku`, `precio_base` (centavos), `activo` |
| `variante_valores` | Valor de cada atributo para una variante | `variante_id`, `atributo_id`, `opcion_id` o `valor_numerico` |
| `reglas_precio` | Extras y ajustes | `id`, `tipo` (por_unidad_extra, fijo, por_m2, por_volumen), `condicion` (JSON simple), `monto` (centavos), `descripcion` |
| `compatibilidades` | Solo para giros por compatibilidad | `variante_id`, `marca`, `modelo`, `anio_desde`, `anio_hasta`, `notas` |

**Notas de diseño:**

- Dinero en centavos y cálculo en el servidor, igual que hoy. Las reglas de precio viven en un `lib/configurador.js` con pruebas, junto a `lib/totales.js`.
- Para que las reglas sean fáciles de entender y de probar, las condiciones se limitan a "igual a", "entre" y "mayor que". Nada de un lenguaje de fórmulas.
- **Importar precios desde CSV** es la pieza clave: casi todos estos negocios ya tienen su lista en Excel. Pantalla de importación con vista previa y errores por fila.
- **Compatibilidad de autopartes:** las bases completas (ACES/PIES, las que usan las grandes cadenas) son de pago. Para una demo o un negocio pequeño, empezar con un catálogo propio y corto.

## 6. Pantallas nuevas (borrador)

1. **Cotizar rápido** (`/rapido`): filtros en cascada → tarjetas de opciones con precio → "Agregar a cotización" (abre el editor con las partidas ya cargadas).
2. **Atributos y reglas** (`/configuracion`): administrar atributos, opciones y reglas de precio.
3. **Importar precios** (`/importar`): subir CSV, vista previa, confirmar.
4. *(Opcional)* **Enlace público de cotización rápida** para que el cliente final se autocotice. Requiere pensar en abuso y en datos personales.

## 7. Cómo "centralizar"

| Opción | Descripción | Opinión |
|---|---|---|
| **Una instancia por negocio** | Cada negocio con su catálogo, logo y precios (marca blanca). Se cobra con una mensualidad más un cargo inicial por cargar el catálogo. | **Recomendada:** fácil de vender y de mantener. |
| Plataforma multi-negocio | Varios negocios en el mismo sistema, cada uno con sus datos aislados. | Requiere **multiusuario y roles** (fuera del MVP). Paso natural después de 2–3 clientes reales. |
| Marketplace comparador | Comparar precios entre negocios. | Atractivo, pero mantener los precios al día y lograr que competidores participen es difícil. No para empezar. |

## 8. Riesgos

- **Precios desactualizados:** si la lista no se actualiza, el cotizador rápido promete precios falsos. Mitigación: fecha de "precios vigentes al…" visible e importación de CSV sencilla.
- **Reglas de precio que crecen sin control:** limitar los tipos de regla y cubrirlos con pruebas.
- **Alcance:** cada giro tiene sus particularidades. Hacer un solo giro bien antes de generalizar.

## 9. Siguiente paso sugerido (cuando el MVP esté en línea)

1. Elegir el giro (recomendado: minisplits).
2. Escribir un `docs/DISENO-V2.md` con el mismo formato que el del MVP: alcance, pantallas, modelo, API, plan por bloques.
3. Conseguir una lista de precios ficticia pero realista y armar el seed del configurador.
