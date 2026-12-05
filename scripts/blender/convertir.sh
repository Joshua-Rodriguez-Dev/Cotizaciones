#!/usr/bin/env bash
# Convierte los PNG de Blender a los WebP de la landing (tres tamaños: m, d, x).
# Uso (desde scripts/blender, con ffmpeg en PATH o en $FFMPEG): bash convertir.sh motor|tablilla|herramientas|fondo
set -e
FF="${FFMPEG:-ffmpeg}"
PUB=../../client/public

# convertir <carpeta-origen> <objeto> <ancho_m> <ancho_d> <ancho_x> [mascara]
convertir() {
  local origen=$1 objeto=$2
  mkdir -p "$PUB/$objeto/m" "$PUB/$objeto/d" "$PUB/$objeto/x"
  rm -f "$PUB/$objeto"/{m,d,x}/cuadro_*.webp
  for f in "$origen"/cuadro_*.png; do
    local n=$(basename "$f" .png) base="$f"
    if [ -n "$6" ]; then
      base=salida/tmp.png
      "$FF" -y -loglevel error -i "$f" -i "$6" -filter_complex \
        "[0]format=rgba,split[c][s];[s]alphaextract[a];[a][1]blend=all_mode=multiply[n];[c][n]alphamerge" -frames:v 1 "$base"
    fi
    # PARES_EN_M=1: el tamaño de celular lleva solo los cuadros pares
    if [ -z "$PARES_EN_M" ] || (( 10#${n#cuadro_} % 2 == 0 )); then
      "$FF" -y -loglevel error -i "$base" -vf "scale=$3:-2:flags=lanczos" -c:v libwebp -quality ${CALIDAD_M:-66} "$PUB/$objeto/m/$n.webp"
    fi
    "$FF" -y -loglevel error -i "$base" -vf "scale=$4:-2:flags=lanczos" -c:v libwebp -quality 80 "$PUB/$objeto/d/$n.webp"
    "$FF" -y -loglevel error -i "$base" -vf "scale=$5:-2:flags=lanczos" -c:v libwebp -quality 72 "$PUB/$objeto/x/$n.webp"
  done
  du -sh "$PUB/$objeto/m" "$PUB/$objeto/d" "$PUB/$objeto/x"
}

case "$1" in
  motor)
    # Las orillas se funden aquí (en la transparencia) para no gastar nada al reproducir
    "$FF" -y -loglevel error -f lavfi -i color=c=white:s=2400x1500 -vf \
      "format=gray,geq=lum='255*clip(X/(W*0.09),0,1)*clip((W-X)/(W*0.05),0,1)*clip(Y/(H*0.03),0,1)*clip((H-Y)/(H*0.16),0,1)'" \
      -frames:v 1 salida/mascara-motor.png
    PARES_EN_M=1 CALIDAD_M=60 convertir salida/secuencia motor 1000 1600 2400 salida/mascara-motor.png
    cp salida/secuencia/puntos.json ../../client/src/pages/landing/motor-puntos.json ;;
  tablilla)
    convertir salida/hoja-capas tablilla 800 1200 1600
    # El sello de goma: recortar su retrato a la caja que calculó Blender
    recorte=$(node -e 'const [x0,y0,x1,y1]=require("./salida/hoja-capas/sello.json").ref.caja;const n=1600;console.log([(x1-x0)*n,(y1-y0)*n,x0*n,y0*n].map(Math.round).join(":"))')
    "$FF" -y -loglevel error -i salida/hoja-capas/sello.png -vf "crop=$recorte" -c:v libwebp -quality 86 "$PUB/tablilla/sello.webp"
    cp salida/hoja-capas/sello.json ../../client/src/pages/landing/sello.json ;;
  herramientas) PARES_EN_M=1 convertir salida/herramientas herramientas 900 1600 2400 ;;
  fondo)
    # Volteado: la lámpara queda a la izquierda. Calidad alta: los degradados oscuros se bandean fácil
    mkdir -p "$PUB/taller"
    "$FF" -y -loglevel error -i salida/fondo/fondo.png -vf hflip -c:v libwebp -quality 93 "$PUB/taller/fondo-d.webp"
    "$FF" -y -loglevel error -i salida/fondo/fondo.png -vf "hflip,scale=1000:-2:flags=lanczos" -c:v libwebp -quality 90 "$PUB/taller/fondo-m.webp"
    du -sh "$PUB/taller" ;;
esac
