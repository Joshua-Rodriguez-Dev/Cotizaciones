# Objetos del taller para la landing, modelados por código y renderizados con Cycles.
# Uso:
#   blender --background --factory-startup --python taller_blender.py -- <config.json>
# config: { "modo": "hoja" | "herramientas" | "fondo", "carpeta": "salida/hoja", "secuencia": 72,
#           "ancho": 1200, "alto": 1200, "muestras": 96, "prueba": 0.8 }
#   hoja          tablilla con la cotización impresa; un sello de goma la marca Borrador → Enviada → Aceptada
#   herramientas  llave, desarmador, multímetro, cinta, tuerca y tornillo flotando alrededor de un hueco central
#   fondo         pared de tablero perforado con herramientas colgadas, piso y lámpara (desenfocado; una imagen)
# "prueba": renderiza solo ese instante (0–1) para revisar el encuadre sin hacer toda la secuencia.
import json
from bpy_extras.object_utils import world_to_camera_view
import math
import os
import sys

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

from comun import (  # noqa: E402
    camara,
    cilindro,
    configurar_render,
    cubo,
    escena_limpia,
    esfera,
    hex_a_rgb,
    luz,
    material,
    material_imagen,
    mundo,
    piso_sombra,
    restar,
    suave,
    toro,
    vacio,
)

cfg = json.loads(open(sys.argv[sys.argv.index("--") + 1], encoding="utf-8-sig").read())
MODO = cfg["modo"]
AQUI = os.path.dirname(os.path.abspath(__file__))
TEXTURAS = os.path.join(AQUI, "texturas")
cfg["carpeta"] = os.path.join(AQUI, cfg["carpeta"])  # relativo a esta carpeta, no al directorio de Blender
escena = escena_limpia()

MAT = {
    "acero": material("acero", "#B8BEC4", metal=1.0, rugosidad=0.22, aniso=0.6, variacion=0.05),
    "acero_oscuro": material("acero_oscuro", "#3A4046", metal=1.0, rugosidad=0.42, variacion=0.06),
    "cromo": material("cromo", "#D7DCE0", metal=1.0, rugosidad=0.12),
    "cobre": material("cobre", "#E08A5A", metal=1.0, rugosidad=0.24, variacion=0.06),
    "hule": material("hule", "#161718", rugosidad=0.75),
    "cinta": material("cinta", "#151617", rugosidad=0.28, capa=0.4),
    "carton": material("carton", "#8A6A48", rugosidad=0.85),
    "mango": material("mango", "#C2581F", rugosidad=0.25, capa=0.6, capa_rug=0.08),
    "funda": material("funda", "#D2652B", rugosidad=0.7, variacion=0.1),
    "plastico": material("plastico", "#202224", rugosidad=0.45),
    "lcd": material("lcd", "#8F9C86", rugosidad=0.3, emision=0.15),
    "digitos": material("digitos", "#1B2118", rugosidad=0.5),
    "hueso": material("hueso", "#ECE5D9", rugosidad=0.5),
    "rojo": material("rojo", "#B3261E", rugosidad=0.4, capa=0.4),
    "masonita": material("masonita", "#3A281C", rugosidad=0.5, variacion=0.15),
    "madera": material("madera", "#5C3A22", rugosidad=0.35, capa=0.35, variacion=0.1),
    "perilla": material("perilla", "#121212", rugosidad=0.2, capa=0.6),
    "papel": material("papel", "#E9E6DF", rugosidad=0.7),
}


# ── Herramientas (cada una cuelga de un vacío para moverla completa) ────────
def llave(raiz):
    cubo((2.2, 0.34, 0.09), (0, 0, 0), MAT["acero"], bisel=0.035, padre=raiz)
    boca = cilindro(0.42, 0.1, (1.35, 0, 0), MAT["acero"], bisel=0.025, padre=raiz)
    restar(boca, cubo((0.7, 0.38, 0.5), (1.72, 0, 0), None, rot=(0, 0, math.radians(15)), bisel=0))
    estrella = cilindro(0.36, 0.11, (-1.3, 0, 0), MAT["acero"], bisel=0.025, padre=raiz)
    restar(estrella, cilindro(0.2, 0.5, (-1.3, 0, 0), None, vert=12, bisel=0))
    return raiz


def desarmador(raiz):
    cilindro(0.22, 1.1, (-0.55, 0, 0), MAT["mango"], eje="X", vert=12, bisel=0.06, padre=raiz)
    esfera(0.22, (-1.1, 0, 0), MAT["mango"], padre=raiz, escala=(0.45, 1, 1))
    cilindro(0.13, 0.16, (0.08, 0, 0), MAT["cromo"], eje="X", bisel=0.02, padre=raiz)
    cilindro(0.06, 1.6, (0.95, 0, 0), MAT["cromo"], eje="X", bisel=0.01, padre=raiz)
    cubo((0.22, 0.13, 0.035), (1.82, 0, 0), MAT["cromo"], bisel=0.01, padre=raiz)
    return raiz


def multimetro(raiz):
    cubo((1.56, 2.46, 0.28), (0, 0, -0.04), MAT["funda"], bisel=0.18, padre=raiz)
    cubo((1.4, 2.3, 0.32), (0, 0, 0), MAT["plastico"], bisel=0.1, padre=raiz)
    cubo((1.05, 0.6, 0.02), (0, 0.68, 0.165), MAT["lcd"], bisel=0.01, padre=raiz)
    curva = bpy.data.curves.new("digitos", "FONT")
    curva.body = "230.4"
    curva.size = 0.36
    curva.align_x = "CENTER"
    curva.align_y = "CENTER"
    curva.extrude = 0.004
    texto = bpy.data.objects.new("digitos", curva)
    escena.collection.objects.link(texto)
    texto.location = (0, 0.66, 0.178)
    texto.data.materials.append(MAT["digitos"])
    texto.parent = raiz
    cilindro(0.38, 0.08, (0, -0.25, 0.19), MAT["plastico"], bisel=0.02, padre=raiz)
    cilindro(0.3, 0.12, (0, -0.25, 0.22), MAT["hule"], vert=24, bisel=0.02, padre=raiz)
    cubo((0.07, 0.34, 0.04), (0, -0.12, 0.29), MAT["hueso"], bisel=0.01, padre=raiz)
    for x, mat in ((-0.42, "hule"), (0, "hule"), (0.42, "rojo")):
        cilindro(0.09, 0.06, (x, -0.88, 0.17), MAT[mat], vert=32, bisel=0.01, padre=raiz)
        cilindro(0.045, 0.08, (x, -0.88, 0.18), MAT["acero_oscuro"], vert=24, bisel=0, padre=raiz)
    return raiz


def cinta(raiz):
    rollo = cilindro(0.56, 0.36, (0, 0, 0), MAT["cinta"], bisel=0.03, padre=raiz)
    restar(rollo, cilindro(0.37, 0.6, (0, 0, 0), None, bisel=0))
    nucleo = cilindro(0.37, 0.38, (0, 0, 0), MAT["carton"], bisel=0.01, padre=raiz)
    restar(nucleo, cilindro(0.31, 0.6, (0, 0, 0), None, bisel=0))
    return raiz


def tuerca(raiz):
    t = cilindro(0.32, 0.24, (0, 0, 0), MAT["acero"], vert=6, bisel=0.03, padre=raiz)
    restar(t, cilindro(0.16, 0.6, (0, 0, 0), None, bisel=0))
    return raiz


def tornillo(raiz):
    cilindro(0.3, 0.22, (0, 0, 0.6), MAT["acero"], vert=6, bisel=0.03, padre=raiz)
    cilindro(0.14, 1.1, (0, 0, 0), MAT["acero"], bisel=0.01, padre=raiz)
    for i in range(16):
        toro(0.14, 0.022, (0, 0, -0.48 + i * 0.06), MAT["acero"], padre=raiz, seg=32)
    return raiz


def martillo(raiz):
    cilindro(0.11, 2.4, (0, 0, 0), MAT["madera"], eje="X", vert=24, bisel=0.02, padre=raiz)
    cubo((0.34, 0.3, 0.9), (1.25, 0, 0), MAT["acero_oscuro"], bisel=0.04, padre=raiz)
    return raiz


def luces_taller(clave=1.0):
    luz("clave", (3.5, -5.0, 6.0), 1400 * clave, 5.0)
    luz("borde", (-5.5, 4.5, 3.0), 3300, 3.0, "#FF9152")
    luz("relleno", (7.0, 1.5, 0.5), 120, 4.0)
    mundo("#0E0D0C", 0.15)


def renderizar(nombre_archivo):
    escena.render.filepath = os.path.join(cfg["carpeta"], nombre_archivo)
    if cfg.get("saltar_existentes") and os.path.exists(escena.render.filepath):
        return
    bpy.ops.render.render(write_still=True)


os.makedirs(cfg["carpeta"], exist_ok=True)
N = cfg.get("secuencia", 1)
instantes = [cfg["prueba"]] if "prueba" in cfg else [i / max(N - 1, 1) for i in range(N)]


# ═══ Tablilla con la cotización y sello de goma ═══════════════════════════
if MODO == "hoja":
    tablilla = vacio("tablilla")
    cubo((2.5, 3.4, 0.06), (0, 0, 0.03), MAT["masonita"], bisel=0.025, padre=tablilla)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0.03, -0.14, 0.062), rotation=(0, 0, math.radians(1.6)))
    debajo = bpy.context.active_object
    debajo.scale = (2.2, 2.847, 1)
    debajo.data.materials.append(MAT["papel"])
    debajo.parent = tablilla
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -0.12, 0.066))
    hoja = bpy.context.active_object
    hoja.scale = (2.2, 2.847, 1)
    hoja.data.materials.append(material_imagen("hoja", os.path.join(TEXTURAS, "hoja.png"), rugosidad=0.62))
    hoja.parent = tablilla
    # Clip metálico
    cubo((1.0, 0.34, 0.06), (0, 1.46, 0.09), MAT["acero"], bisel=0.02, padre=tablilla)
    cubo((0.92, 0.46, 0.025), (0, 1.3, 0.15), MAT["acero"], rot=(math.radians(-7), 0, 0), bisel=0.01, padre=tablilla)
    cilindro(0.055, 0.96, (0, 1.52, 0.16), MAT["acero"], eje="X", bisel=0.01, padre=tablilla)
    for x in (-0.36, 0.36):
        cilindro(0.04, 0.03, (x, 1.46, 0.13), MAT["acero_oscuro"], vert=24, bisel=0.005, padre=tablilla)

    # Sellos (ya entintados) sobre la hoja: aparecen cuando el sello de goma los toca
    SELLOS = [
        ("borrador", (-0.42, -0.5), -7, 0.32),
        ("enviada", (0.38, -0.9), 5, 0.56),
        ("aceptada", (-0.16, -1.26), -3, 0.8),
    ]
    marcas = []
    for nombre, (x, y), giro, _t in SELLOS:
        bpy.ops.mesh.primitive_plane_add(size=1, location=(x, y, 0.0675), rotation=(0, 0, math.radians(giro)))
        m = bpy.context.active_object
        m.scale = (1.4, 0.525, 1)
        m.data.materials.append(material_imagen(f"sello_{nombre}", os.path.join(TEXTURAS, f"sello-{nombre}.png"), rugosidad=0.5, alfa=0.88))
        m.visible_shadow = False
        m.parent = tablilla
        marcas.append(m)

    # Sello de goma: cojín, bloque de madera, cuello y perilla
    sello = vacio("sello")
    cubo((1.45, 0.56, 0.05), (0, 0, 0.025), MAT["hule"], bisel=0.01, padre=sello)
    cubo((1.52, 0.62, 0.26), (0, 0, 0.18), MAT["madera"], bisel=0.04, padre=sello)
    cilindro(0.12, 0.36, (0, 0, 0.48), MAT["madera"], bisel=0.02, padre=sello)
    esfera(0.27, (0, 0, 0.76), MAT["perilla"], padre=sello, escala=(1, 1, 0.82))

    piso_sombra(0)
    luz("clave", (-3.0, -4.0, 5.5), 650, 3.0, "#FFF4E8")
    luz("borde", (4.5, 4.5, 2.2), 1700, 2.5, "#FF9152")
    luz("borde2", (-5.0, 3.0, 1.5), 600, 2.5, "#FF9152")
    luz("techo", (0, 0, 7.0), 70, 6.0)
    mundo("#0E0D0C", 0.1)
    cam = camara((0.6, -6.0, 7.0), (0, -0.15, 0), 58)
    configurar_render(cfg.get("ancho", 1200), cfg.get("alto", 1200), cfg.get("muestras", 96))

    FUERA = Vector((4.6, 0.6, 3.2))
    ALTO_ESPERA = 1.3

    def pos_sello(t):
        """Posición y giro del sello de goma en el instante t."""
        objetivos = [(Vector((x, y, 0)), math.radians(g), tk) for _n, (x, y), g, tk in SELLOS]
        # entra, sella tres veces y sale
        if t < objetivos[0][2] - 0.2:
            return FUERA, objetivos[0][1]
        claves = [(objetivos[0][2] - 0.2, FUERA, objetivos[0][1])]
        for p, g, tk in objetivos:
            arriba = p + Vector((0, 0, ALTO_ESPERA))
            claves += [(tk - 0.09, arriba, g), (tk, p + Vector((0, 0, 0.0675)), g), (tk + 0.07, arriba, g)]
        claves.append((objetivos[-1][2] + 0.17, FUERA, objetivos[-1][1]))
        for (t0, p0, g0), (t1, p1, g1) in zip(claves, claves[1:]):
            if t0 <= t <= t1:
                k = suave((t - t0) / (t1 - t0))
                return p0.lerp(p1, k), g0 + (g1 - g0) * k
        return FUERA, objetivos[-1][1]

    def colocar(t):
        tablilla.rotation_euler.z = math.radians(-16 + 12 * suave(t / 0.3) + 2 * t)
        tablilla.location.y = -0.25 * (1 - suave(t / 0.3))
        p, g = pos_sello(t)
        sello.location = p
        sello.rotation_euler.z = g
        for marca, (_n, _p, _g, tk) in zip(marcas, SELLOS):
            marca.hide_render = t < tk
        cam.location = Vector((1.4, -7.6, 5.0)).lerp(Vector((0.5, -6.4, 5.6)), suave(t))
        cam.rotation_euler = (Vector((0, -0.2, 0)) - cam.location).to_track_quat("-Z", "Y").to_euler()

    # Con "capas" el sello de goma no va en los cuadros: se renderiza solo, una vez, y la página
    # lo mueve sobre la hoja con las posiciones de sello.json (continuo, sin saltos entre cuadros)
    piezas_sello = [o for o in sello.children_recursive if o.type == "MESH"]
    if cfg.get("capas"):
        for o in piezas_sello:
            o.hide_render = True

    for i, t in enumerate(instantes):
        colocar(t)
        renderizar("prueba.png" if "prueba" in cfg else f"cuadro_{i:03d}.png")
        print(f"CUADRO {i + 1}/{len(instantes)}", flush=True)

    if cfg.get("capas"):
        def proyectar(punto):
            p = world_to_camera_view(escena, cam, punto)
            return Vector((p.x, 1 - p.y))  # 0..1 desde arriba a la izquierda

        def medir():
            """Base del sello en pantalla y cuánto mide en pantalla una unidad a esa distancia."""
            bpy.context.view_layer.update()
            base = sello.location.copy()
            derecha = cam.matrix_world.to_3x3() @ Vector((1, 0, 0))
            a = proyectar(base)
            eje = proyectar(base + sello.matrix_world.to_3x3() @ Vector((0.7, 0, 0))) - a
            return a, (proyectar(base + derecha) - a).length, math.atan2(eje.y, eje.x)

        MUESTRAS = 4 * (N - 1) + 1
        puntos = []
        for j in range(MUESTRAS):
            colocar(j / (MUESTRAS - 1))
            a, esc, ang = medir()
            suelo = proyectar(Vector((sello.location.x, sello.location.y, 0.0675)))
            puntos.append([round(v, 5) for v in (a.x, a.y, esc, suelo.x, suelo.y, sello.location.z - 0.0675, ang)])

        # Retrato del sello solo, en el aire sobre el segundo sello
        colocar(0.47)
        for o in escena.objects:
            if o.type == "MESH":
                o.hide_render = o not in piezas_sello
        a, esc, ang = medir()
        esquinas = [proyectar(o.matrix_world @ Vector(c)) for o in piezas_sello for c in o.bound_box]
        caja = [
            max(min(e.x for e in esquinas) - 0.01, 0), max(min(e.y for e in esquinas) - 0.01, 0),
            min(max(e.x for e in esquinas) + 0.01, 1), min(max(e.y for e in esquinas) + 0.01, 1),
        ]
        escena.render.filepath = os.path.join(cfg["carpeta"], "sello.png")
        bpy.ops.render.render(write_still=True)
        with open(os.path.join(cfg["carpeta"], "sello.json"), "w", encoding="utf-8") as f:
            ref = {"x": round(a.x, 5), "y": round(a.y, 5), "escala": round(esc, 5), "angulo": round(ang, 5), "caja": [round(v, 5) for v in caja]}
            json.dump({"cuadros": N, "ref": ref, "puntos": puntos}, f, separators=(",", ":"))
        print("SELLO_OK", flush=True)


# ═══ Herramientas flotando alrededor de un hueco central ═════════════════
elif MODO == "herramientas":
    # (constructor, posición, giro inicial en grados, giro total en grados, escala)
    PIEZAS = [
        (llave, (-3.7, 0, 1.75), (60, 20, 25), (0, 160, 40), 0.85),
        (desarmador, (3.6, 0.6, 2.05), (10, 30, -20), (180, 0, 50), 0.9),
        (multimetro, (-3.75, 0.4, -1.45), (70, -15, 18), (0, 35, -25), 0.72),
        (cinta, (3.85, -0.3, -1.35), (65, 0, 20), (60, 90, 0), 0.9),
        (tuerca, (-1.4, 1.0, 2.55), (40, 10, 0), (200, 0, 90), 0.8),
        (tornillo, (1.7, 0.6, -2.5), (20, 70, 10), (0, 0, 150), 0.7),
    ]
    raices = []
    for fabricar, pos, giro, _total, esc in PIEZAS:
        raiz = vacio(fabricar.__name__, pos)
        fabricar(raiz)
        raiz.scale = (esc, esc, esc)
        raices.append(raiz)
    luz("clave", (3.5, -6.0, 5.0), 1500, 5.0)
    luz("borde", (-4.5, 5.5, 3.0), 3600, 3.0, "#FF9152")
    luz("borde2", (5.5, 5.0, -2.0), 1400, 3.0, "#FF9152")
    luz("relleno", (0, -8, -3), 160, 6.0)
    mundo("#0E0D0C", 0.12)
    camara((0, -14, 0), (0, 0, 0), 50)
    configurar_render(cfg.get("ancho", 1600), cfg.get("alto", 1000), cfg.get("muestras", 80))
    for i, t in enumerate(instantes):
        k = suave(t) * 0.6 + t * 0.4
        for raiz, (_f, pos, giro, total, _e) in zip(raices, PIEZAS):
            raiz.rotation_euler = [math.radians(a + b * k) for a, b in zip(giro, total)]
            raiz.location = Vector(pos) + Vector((0, 0, 0.6 - 1.2 * k))  # suben despacio contra el scroll
        renderizar("prueba.png" if "prueba" in cfg else f"cuadro_{i:03d}.png")
        print(f"CUADRO {i + 1}/{len(instantes)}", flush=True)


# ═══ Fondo: pared de tablero perforado, piso y lámpara (una imagen) ══════
elif MODO == "fondo":
    # Tablero perforado: el patrón de agujeros sale del sombreador, no de geometría
    tablero = material("tablero", "#2B2621", rugosidad=0.7)
    nodos = tablero.node_tree.nodes
    enlaces = tablero.node_tree.links
    coord = nodos.new("ShaderNodeTexCoord")
    escala = nodos.new("ShaderNodeVectorMath")
    escala.operation = "SCALE"
    escala.inputs["Scale"].default_value = 3.2
    enlaces.new(coord.outputs["Object"], escala.inputs[0])
    frac = nodos.new("ShaderNodeVectorMath")
    frac.operation = "FRACTION"
    enlaces.new(escala.outputs[0], frac.inputs[0])
    centro = nodos.new("ShaderNodeVectorMath")
    centro.operation = "SUBTRACT"
    centro.inputs[1].default_value = (0.5, 0.5, 0.5)
    enlaces.new(frac.outputs[0], centro.inputs[0])
    plano = nodos.new("ShaderNodeVectorMath")
    plano.operation = "MULTIPLY"
    plano.inputs[1].default_value = (1, 0, 1)  # la pared está en el plano XZ
    enlaces.new(centro.outputs[0], plano.inputs[0])
    largo = nodos.new("ShaderNodeVectorMath")
    largo.operation = "LENGTH"
    enlaces.new(plano.outputs[0], largo.inputs[0])
    corte = nodos.new("ShaderNodeMath")
    corte.operation = "LESS_THAN"
    corte.inputs[1].default_value = 0.14
    enlaces.new(largo.outputs["Value"], corte.inputs[0])
    mezcla = nodos.new("ShaderNodeMix")
    mezcla.data_type = "RGBA"
    mezcla.inputs["A"].default_value = hex_a_rgb("#2B2621")
    mezcla.inputs["B"].default_value = hex_a_rgb("#050404")
    enlaces.new(corte.outputs[0], mezcla.inputs["Factor"])
    enlaces.new(mezcla.outputs["Result"], nodos["Principled BSDF"].inputs["Base Color"])

    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 8, 3), rotation=(math.pi / 2, 0, 0))
    pared = bpy.context.active_object
    pared.scale = (40, 16, 1)
    bpy.ops.object.transform_apply(scale=True)
    pared.data.materials.append(tablero)

    concreto = material("concreto", "#2A2724", rugosidad=0.82, variacion=0.12)
    bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, -1.3))
    bpy.context.active_object.data.materials.append(concreto)

    # Herramientas colgadas en la pared
    colgadas = [
        (llave, (-6.5, 7.7, 3.4), (math.pi / 2, 0, math.radians(90)), 1.0),
        (llave, (-5.4, 7.7, 3.1), (math.pi / 2, 0, math.radians(90)), 0.8),
        (llave, (-4.5, 7.7, 2.9), (math.pi / 2, 0, math.radians(90)), 0.65),
        (desarmador, (5.2, 7.7, 3.2), (math.pi / 2, 0, math.radians(-90)), 1.0),
        (desarmador, (5.9, 7.7, 3.1), (math.pi / 2, 0, math.radians(-90)), 0.9),
        (martillo, (-1.6, 7.7, 4.2), (math.pi / 2, 0, math.radians(-12)), 1.1),
        (cinta, (2.2, 7.6, 4.1), (math.pi / 2, 0, 0), 1.2),
    ]
    for fabricar, pos, rot, esc in colgadas:
        raiz = vacio(fabricar.__name__, pos)
        fabricar(raiz)
        raiz.rotation_euler = rot
        raiz.scale = (esc * 1.6, esc * 1.6, esc * 1.6)
    # Banco de trabajo a la izquierda
    cubo((5.5, 2.2, 0.18), (-8.5, 5.6, 0.6), MAT["madera"], bisel=0.03)
    for x in (-10.8, -6.2):
        cubo((0.2, 2.0, 1.9), (x, 5.6, -0.4), MAT["acero_oscuro"], bisel=0.02)

    # Lámpara industrial colgante: pantalla, foco y cono de luz cálida
    bpy.ops.mesh.primitive_cone_add(vertices=64, radius1=1.1, radius2=0.25, depth=0.8, location=(3.2, 3.5, 4.5), end_fill_type="NOTHING")
    pantalla = bpy.context.active_object
    pantalla.modifiers.new("grosor", "SOLIDIFY").thickness = 0.03
    pantalla.data.materials.append(material("pantalla", "#8A7C68", metal=0.9, rugosidad=0.35))
    cilindro(0.025, 4, (3.2, 3.5, 6.9), MAT["hule"], bisel=0)
    esfera(0.17, (3.2, 3.5, 4.22), material("foco", "#FFB26B", emision=5))
    luz("lampara", (3.2, 3.5, 4.05), 2600, 0.3, "#FFA45C", mira=(1.0, 2.5, -1.3), tipo="SPOT", angulo=math.radians(75))
    luz("pared", (-3, 2, 6), 220, 6, "#FF9152", mira=(-3, 8, 3))
    luz("contra", (0, -6, 4), 90, 8, "#9DB4C8", mira=(0, 8, 2))
    luz("brillo_pantalla", (3.2, 1.2, 5.2), 45, 0.6, "#FFB26B", mira=(3.2, 3.5, 4.5))

    w = mundo("#0B0A09", 0.1)
    volumen = w.node_tree.nodes.new("ShaderNodeVolumeScatter")
    volumen.inputs["Density"].default_value = 0.012
    w.node_tree.links.new(volumen.outputs[0], w.node_tree.nodes["World Output"].inputs["Volume"])

    cam = camara((0, -9.5, 1.0), (0, 8, 2.2), 32)
    cam.data.dof.use_dof = True
    cam.data.dof.focus_distance = 5.0
    cam.data.dof.aperture_fstop = 1.0
    configurar_render(cfg.get("ancho", 1920), cfg.get("alto", 1080), cfg.get("muestras", 160), transparente=False, look="AgX - Medium High Contrast")
    renderizar("fondo.png")

print("TALLER_OK")
