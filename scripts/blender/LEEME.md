# Motor en Blender

`motor_blender.py` modela por código un motor de inducción trifásico (carcasa con aletas, tapas, flecha, caja de conexiones, estator con bobinas de cobre y rotor) y lo renderiza con Cycles. No usa modelos ni texturas descargadas.

## Regenerar la secuencia de la landing

Requisitos: Blender 4.2 o superior (probado con 5.3) y ffmpeg. Con GPU NVIDIA usa OptiX; 64 cuadros tardan unos minutos.

```powershell
cd scripts/blender
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --factory-startup --python motor_blender.py -- secuencia.json
```

Esto deja `salida/secuencia/cuadro_000.png … cuadro_063.png` y `puntos.json` (posición en pantalla de cada pieza por cuadro).

Después:

1. Convertir a WebP en dos tamaños dentro de `client/public/motor/`:
   ```powershell
   Get-ChildItem salida/secuencia -Filter 'cuadro_*.png' | ForEach-Object {
     ffmpeg -y -i $_.FullName -c:v libwebp -quality 80 "../../client/public/motor/d/$($_.BaseName).webp"
     ffmpeg -y -i $_.FullName -vf "scale=900:-1:flags=lanczos" -c:v libwebp -quality 76 "../../client/public/motor/m/$($_.BaseName).webp"
   }
   ```
2. Copiar `salida/secuencia/puntos.json` a `client/src/pages/landing/motor-puntos.json`.

## Objetos del taller (`taller_blender.py`)

Comparte utilidades con `comun.py`. Tres modos:

| Modo | Config | Salida | Va a |
|---|---|---|---|
| `hoja` | `hoja.json` (72 cuadros, 1200×1200) | tablilla con la cotización; un sello de goma la marca Borrador → Enviada → Aceptada | `client/public/tablilla/{d,m}/` |
| `herramientas` | `herramientas.json` (48 cuadros, 1600×1000) | llave, desarmador, multímetro, cinta, tuerca y tornillo girando alrededor de un hueco central | `client/public/herramientas/{d,m}/` |
| `fondo` | `fondo.json` (una imagen, 1920×1080) | pared de tablero perforado, banco y lámpara, desenfocados | `client/public/taller/fondo-{d,m}.webp` (volteado: `-vf hflip`, para que la lámpara quede a la izquierda) |

```powershell
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --factory-startup --python taller_blender.py -- hoja.json
```

Agrega `"prueba": 0.8` a la config para renderizar solo ese instante y revisar el encuadre.

Las texturas de la hoja y de los sellos están en `texturas/`. Se generan con Chrome sin interfaz a partir de los HTML de esa carpeta (réplica del PDF real con datos ficticios):

```powershell
$chrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
& $chrome --headless=new --hide-scrollbars --force-device-scale-factor=2.5 --window-size=816,1056 --screenshot="$PWD\texturas\hoja.png" "file:///$PWD/texturas/hoja.html"
& $chrome --headless=new --hide-scrollbars --default-background-color=00000000 --window-size=800,300 --screenshot="$PWD\texturas\sello-enviada.png" "file:///$PWD/texturas/sello-enviada.html"
```

Los PNG con transparencia se convierten a WebP igual que los del motor (`-c:v libwebp -quality 80`, y `scale=700:-1` o `scale=900:-1` para la variante `m`).

## Convertir a WebP

Después de renderizar, desde `scripts/blender` y en Git Bash: `bash convertir.sh motor` (o `tablilla`, `herramientas`, `fondo`). Genera los tamaños `m`, `d` y `x`; usa `ffmpeg` del PATH o el de `$FFMPEG`. Sustituye a las conversiones manuales descritas arriba. Resoluciones de render: motor y herramientas 2400×1500, tablilla 1600×1600.

## Fluidez

- Motor (127) y herramientas (95) se renderizan al doble; con `"saltar_existentes": true` solo se calculan los cuadros que faltan (borra la carpeta de salida si cambias el modelo, las luces o la cámara).
- La tablilla usa `"capas": true`: los cuadros de la hoja salen sin sello de goma, y aparte se generan `sello.png` y `sello.json` (posición continua). `convertir.sh tablilla` recorta el sello y copia el JSON a la landing.

## Render fijo

Con un JSON sin `secuencia` (por ejemplo `{ "salida": "motor.png", "pintura": "#2A2D31", "camara": "bajo" }`) genera una sola imagen. Opciones: `pintura`, `explosion` (0–1), `camara` (`hero`, `despiece`, `bajo`), `borde`, `clave`, `relleno`, `muestras`, `ancho`, `alto`.
