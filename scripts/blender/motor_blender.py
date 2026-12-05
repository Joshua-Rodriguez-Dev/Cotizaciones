# Motor de inducción industrial (tipo TEFC, carcasa con aletas) modelado por código y
# renderizado con Cycles. Uso:
#   blender --background --factory-startup --python motor_blender.py -- <config.json>
# config: { "salida": "ruta.png", "pintura": "#51667A", "explosion": 0.0, "camara": "hero|despiece|bajo",
#           "borde": "#9fc4e8", "clave": 1.0, "ancho": 1600, "alto": 1100, "muestras": 160 }
import json
import math
import sys

import bpy
from mathutils import Vector

cfg = json.loads(open(sys.argv[sys.argv.index("--") + 1], encoding="utf-8-sig").read())
EXPLOSION = cfg.get("explosion", 0.0)


def hex_a_rgb(h):
    h = h.lstrip("#")
    rgb = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    # sRGB → lineal (los colores de Blender son lineales)
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb) + (1.0,)


# ── Escena limpia ─────────────────────────────────────────────────────────
bpy.ops.wm.read_factory_settings(use_empty=True)
escena = bpy.context.scene


# ── Materiales ────────────────────────────────────────────────────────────
def material(nombre, color, metal=0.0, rugosidad=0.4, capa=0.0, capa_rug=0.1, aniso=0.0, variacion=0.0):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    nodos = m.node_tree.nodes
    p = nodos["Principled BSDF"]
    p.inputs["Base Color"].default_value = hex_a_rgb(color)
    p.inputs["Metallic"].default_value = metal
    p.inputs["Roughness"].default_value = rugosidad
    p.inputs["Coat Weight"].default_value = capa
    p.inputs["Coat Roughness"].default_value = capa_rug
    if aniso:
        p.inputs["Anisotropic"].default_value = aniso
    if variacion:
        # Rugosidad irregular: la pintura y el metal reales no son perfectamente uniformes
        ruido = nodos.new("ShaderNodeTexNoise")
        ruido.inputs["Scale"].default_value = 18.0
        ruido.inputs["Detail"].default_value = 8.0
        rampa = nodos.new("ShaderNodeMapRange")
        rampa.inputs["To Min"].default_value = rugosidad - variacion
        rampa.inputs["To Max"].default_value = rugosidad + variacion
        m.node_tree.links.new(ruido.outputs["Fac"], rampa.inputs["Value"])
        m.node_tree.links.new(rampa.outputs["Result"], p.inputs["Roughness"])
    return m


MAT = {
    "pintura": material("pintura", cfg.get("pintura", "#51667A"), rugosidad=0.38, capa=0.55, capa_rug=0.18, variacion=0.08),
    "acero": material("acero", "#B8BEC4", metal=1.0, rugosidad=0.22, aniso=0.6, variacion=0.05),
    "acero_oscuro": material("acero_oscuro", "#3A4046", metal=1.0, rugosidad=0.42, variacion=0.06),
    "cobre": material("cobre", "#E08A5A", metal=1.0, rugosidad=0.24, variacion=0.06),
    "aluminio": material("aluminio", "#D2D6D9", metal=1.0, rugosidad=0.36, aniso=0.8),
    "hule": material("hule", "#1A1C1E", rugosidad=0.7),
    "interior": material("interior", "#16191C", metal=0.6, rugosidad=0.55),
}


# ── Utilidades de modelado ────────────────────────────────────────────────
def terminar(obj, mat, bisel=0.012, suave=True, padre=None):
    obj.data.materials.append(MAT[mat])
    if bisel:
        mod = obj.modifiers.new("bisel", "BEVEL")
        mod.width = bisel
        mod.segments = 3
        mod.limit_method = "ANGLE"
        mod.harden_normals = True
    if suave:
        bpy.context.view_layer.objects.active = obj
        obj.select_set(True)
        try:
            bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35))
        except Exception:
            bpy.ops.object.shade_smooth()
        obj.select_set(False)
    if padre:
        obj.parent = padre
    return obj


def cubo(tam, pos, rot=(0, 0, 0), mat="pintura", bisel=0.012, padre=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos, rotation=rot)
    o = bpy.context.active_object
    o.scale = tam
    bpy.ops.object.transform_apply(scale=True)
    return terminar(o, mat, bisel, suave=False, padre=padre)


EJES = {"X": (0, math.pi / 2, 0), "Y": (math.pi / 2, 0, 0), "Z": (0, 0, 0)}


def cilindro(radio, prof, pos, eje="X", mat="pintura", vert=96, bisel=0.012, tapa="NGON", padre=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vert, radius=radio, depth=prof, location=pos, rotation=EJES[eje], end_fill_type=tapa)
    return terminar(bpy.context.active_object, mat, bisel, padre=padre)


def toro(mayor, menor, pos, rot=(0, math.pi / 2, 0), mat="cobre", padre=None, seg=96):
    bpy.ops.mesh.primitive_torus_add(major_radius=mayor, minor_radius=menor, location=pos, rotation=rot, major_segments=seg, minor_segments=24)
    return terminar(bpy.context.active_object, mat, bisel=0, padre=padre)


GRUPOS = {}


def grupo(nombre, desplazamiento):
    e = bpy.data.objects.new(nombre, None)
    escena.collection.objects.link(e)
    e.location = Vector(desplazamiento) * EXPLOSION
    GRUPOS[nombre] = (e, Vector(desplazamiento))
    return e


# ── Piezas (eje del motor = X; la flecha sale hacia +X) ─────────────────
g_carcasa = grupo("carcasa", (0, 0, 0))
g_tapa_f = grupo("tapa_frontal", (1.25, 0, 0))
g_rotor = grupo("rotor", (2.6, 0, 0))
g_tapa_t = grupo("tapa_trasera", (-1.15, 0, 0))
g_vent = grupo("ventilador", (-1.85, 0, 0))
g_cubierta = grupo("cubierta", (-2.75, 0, 0))
g_caja = grupo("caja", (0, 0, 0.95))

# Carcasa: cilindro abierto (se ve el estator al despiezar) + núcleo interior oscuro
cilindro(1.0, 2.0, (0, 0, 0), tapa="NOTHING", padre=g_carcasa, bisel=0)
cilindro(0.93, 1.96, (0, 0, 0), mat="interior", tapa="NOTHING", padre=g_carcasa, bisel=0)
for x in (-0.995, 0.995):  # anillos de cierre en los extremos
    toro(0.965, 0.04, (x, 0, 0), mat="pintura", padre=g_carcasa)

# Aletas de enfriamiento (no en la parte baja, donde van las patas)
N_ALETAS = 44
for i in range(N_ALETAS):
    a = i / N_ALETAS * math.tau
    if math.sin(a) < -0.55:
        continue
    r = 1.09
    cubo((1.86, 0.045, 0.2), (0, math.cos(a) * r, math.sin(a) * r), rot=(a - math.pi / 2, 0, 0), padre=g_carcasa, bisel=0.008)

# Patas y base
for y in (-0.62, 0.62):
    cubo((1.78, 0.42, 0.09), (0, y, -1.24), padre=g_carcasa)
    for x in (-0.62, 0.62):
        cubo((0.32, 0.28, 0.36), (x, y * 0.97, -1.02), padre=g_carcasa)
    for x in (-0.72, 0.72):  # barrenos de anclaje
        cilindro(0.05, 0.1, (x, y, -1.2), eje="Z", mat="interior", vert=24, padre=g_carcasa, bisel=0)

# Estator: bobinas de cobre en ambos extremos (visibles al despiezar)
for x in (-0.86, 0.86):
    toro(0.72, 0.13, (x, 0, 0), padre=g_carcasa)
    for i in range(24):  # cabezas de bobina
        a = i / 24 * math.tau
        toro(0.09, 0.035, (x + math.copysign(0.08, x), math.cos(a) * 0.72, math.sin(a) * 0.72), rot=(a, 0, 0), padre=g_carcasa, seg=32)

# Tapa frontal con rodamiento y tornillos
cilindro(1.05, 0.16, (1.08, 0, 0), padre=g_tapa_f, bisel=0.03)
cilindro(0.86, 0.06, (1.18, 0, 0), padre=g_tapa_f, bisel=0.015)
cilindro(0.38, 0.2, (1.25, 0, 0), padre=g_tapa_f, bisel=0.02)
cilindro(0.2, 0.06, (1.36, 0, 0), mat="hule", vert=48, padre=g_tapa_f, bisel=0.01)  # retén
for i in range(6):
    a = i / 6 * math.tau + math.pi / 6
    cilindro(0.055, 0.07, (1.19, math.cos(a) * 0.94, math.sin(a) * 0.94), mat="acero", vert=6, padre=g_tapa_f, bisel=0.008)

# Rotor + flecha con cuña
cilindro(0.5, 1.4, (0, 0, 0), mat="acero_oscuro", padre=g_rotor, bisel=0.01)
for x in (-0.72, 0.72):
    toro(0.47, 0.06, (x, 0, 0), padre=g_rotor)
for i in range(28):
    a = i / 28 * math.tau
    cubo((1.42, 0.045, 0.025), (0, math.cos(a) * 0.5, math.sin(a) * 0.5), rot=(a - math.pi / 2, 0, 0), mat="cobre", padre=g_rotor, bisel=0.004)
cilindro(0.15, 3.3, (0.45, 0, 0), mat="acero", padre=g_rotor, bisel=0.02)
cubo((0.55, 0.07, 0.06), (1.82, 0, 0.15), mat="acero_oscuro", padre=g_rotor, bisel=0.006)

# Tapa trasera
cilindro(1.05, 0.16, (-1.08, 0, 0), padre=g_tapa_t, bisel=0.03)
for i in range(6):
    a = i / 6 * math.tau + math.pi / 6
    cilindro(0.055, 0.07, (-1.19, math.cos(a) * 0.94, math.sin(a) * 0.94), mat="acero", vert=6, padre=g_tapa_t, bisel=0.008)

# Ventilador (aspas sobre la flecha)
cilindro(0.18, 0.18, (-1.38, 0, 0), mat="pintura", padre=g_vent)
for i in range(10):
    a = i / 10 * math.tau
    cubo((0.16, 0.04, 0.42), (-1.38, math.cos(a) * 0.42, math.sin(a) * 0.42), rot=(a - math.pi / 2, 0.35, 0), mat="pintura", padre=g_vent, bisel=0.006)

# Cubierta del ventilador con rejilla
cilindro(1.03, 0.62, (-1.47, 0, 0), tapa="NOTHING", padre=g_cubierta, bisel=0)
toro(1.0, 0.035, (-1.78, 0, 0), mat="pintura", padre=g_cubierta)
cilindro(0.97, 0.02, (-1.72, 0, 0), mat="interior", padre=g_cubierta, bisel=0)
for r in (0.22, 0.4, 0.58, 0.76):
    toro(r, 0.022, (-1.76, 0, 0), mat="pintura", padre=g_cubierta)
for i in range(12):
    a = i / 12 * math.tau
    cubo((0.04, 0.03, 0.8), (-1.76, math.cos(a) * 0.55, math.sin(a) * 0.55), rot=(a - math.pi / 2, 0, 0), padre=g_cubierta, bisel=0.004)

# Caja de conexiones, tapa, prensaestopas y placa de datos
cubo((0.72, 0.62, 0.36), (0.25, 0, 1.3), padre=g_caja, bisel=0.03)
cubo((0.78, 0.68, 0.06), (0.25, 0, 1.51), padre=g_caja, bisel=0.02)
for x in (-0.05, 0.55):
    for y in (-0.28, 0.28):
        cilindro(0.025, 0.03, (x, y, 1.55), eje="Z", mat="acero", vert=6, padre=g_caja, bisel=0.004)
cilindro(0.1, 0.16, (0.25, 0.38, 1.28), eje="Y", mat="acero_oscuro", vert=6, padre=g_caja, bisel=0.01)
cilindro(0.07, 0.12, (0.25, 0.48, 1.28), eje="Y", mat="hule", vert=48, padre=g_caja, bisel=0.01)
cubo((0.46, 0.012, 0.24), (0.25, -0.316, 1.3), mat="aluminio", padre=g_caja, bisel=0.003)
for i, z in enumerate((1.36, 1.32, 1.28, 1.24)):  # renglones grabados de la placa
    cubo((0.36 - 0.06 * (i % 2), 0.002, 0.012), (0.23, -0.323, z), mat="acero_oscuro", padre=g_caja, bisel=0)

# Argolla de izaje
toro(0.11, 0.03, (-0.55, 0, 1.33), rot=(math.pi / 2, 0, 0), mat="acero", padre=g_carcasa)
cilindro(0.04, 0.16, (-0.55, 0, 1.17), eje="Z", mat="acero", padre=g_carcasa)

# ── Piso que solo recibe la sombra (el fondo lo pone la página) ──────────
bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, -1.285))
piso = bpy.context.active_object
piso.is_shadow_catcher = True

# ── Luces de estudio ──────────────────────────────────────────────────────
def luz(nombre, pos, energia, tam, color="#FFFFFF", mira=(0, 0, 0)):
    datos = bpy.data.lights.new(nombre, "AREA")
    datos.energy = energia
    datos.size = tam
    datos.color = hex_a_rgb(color)[:3]
    o = bpy.data.objects.new(nombre, datos)
    escena.collection.objects.link(o)
    o.location = pos
    direccion = Vector(mira) - Vector(pos)
    o.rotation_euler = direccion.to_track_quat("-Z", "Y").to_euler()
    return o


k = cfg.get("clave", 1.0)
luz("clave", (3.5, -5.0, 6.0), 1400 * k, 5.0)
luz("borde", (-5.5, 4.5, 3.0), 1100 * cfg.get("borde_fuerza", 1.0), 3.0, cfg.get("borde", "#9FC4E8"))
luz("relleno", (7.0, 1.5, 0.5), 260 * cfg.get("relleno", 1.0), 4.0)
luz("techo", (0, 0, 7.0), 500 * k, 8.0)

mundo = bpy.data.worlds.new("mundo")
escena.world = mundo
mundo.use_nodes = True
fondo = mundo.node_tree.nodes["Background"]
fondo.inputs["Color"].default_value = hex_a_rgb(cfg.get("ambiente", "#2A3138"))
fondo.inputs["Strength"].default_value = cfg.get("ambiente_fuerza", 0.6)

# ── Cámara ────────────────────────────────────────────────────────────────
CAMARAS = {
    "hero": ((6.8, -6.2, 2.4), (0.15, 0, -0.05), 58),
    "despiece": ((4.8, -9.6, 3.4), (0.1, 0, 0.0), 42),
    "bajo": ((7.4, -4.6, 0.25), (0.2, 0, 0.1), 52),
}
pos, mira, lente = CAMARAS[cfg.get("camara", "hero")]
datos_cam = bpy.data.cameras.new("camara")
datos_cam.lens = lente
cam = bpy.data.objects.new("camara", datos_cam)
escena.collection.objects.link(cam)
cam.location = pos
cam.rotation_euler = (Vector(mira) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
escena.camera = cam

# ── Render: Cycles en la GPU NVIDIA (OptiX), fondo transparente ──────────
escena.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
prefs.compute_device_type = "OPTIX"
prefs.get_devices()
for d in prefs.devices:
    d.use = d.type == "OPTIX"
escena.cycles.device = "GPU"
escena.cycles.samples = cfg.get("muestras", 160)
escena.cycles.use_denoising = True
escena.cycles.denoiser = "OPTIX"
escena.render.film_transparent = True
escena.view_settings.view_transform = "AgX"
escena.view_settings.look = cfg.get("look", "AgX - Medium High Contrast")
escena.render.resolution_x = cfg.get("ancho", 1600)
escena.render.resolution_y = cfg.get("alto", 1100)
escena.render.image_settings.file_format = "PNG"
escena.render.image_settings.color_mode = "RGBA"
if not cfg.get("secuencia"):
    escena.render.filepath = cfg["salida"]
    bpy.ops.render.render(write_still=True)
    print("RENDER_OK", cfg["salida"])
    raise SystemExit

# ── Secuencia para el scroll: el motor se despieza mientras la cámara se abre ──
import os

from bpy_extras.object_utils import world_to_camera_view

N = cfg["secuencia"]
carpeta = cfg["carpeta"]
os.makedirs(carpeta, exist_ok=True)

# Cada grupo empieza a separarse con un pequeño retraso: el despiece se lee pieza por pieza
RETRASO = {"carcasa": 0, "caja": 0.0, "tapa_frontal": 0.08, "rotor": 0.18, "tapa_trasera": 0.12, "ventilador": 0.22, "cubierta": 0.3}
DURACION = 0.62

# Puntos donde se ancla cada cota (coordenadas locales del grupo)
ANCLAS = {
    "caja": ("caja", (0.25, -0.32, 1.3)),
    "estator": ("carcasa", (0.9, -0.5, 0.5)),
    "rodamiento": ("tapa_frontal", (1.25, -0.27, 0.27)),
    "rotor": ("rotor", (0.3, -0.5, 0.0)),
    "ventilador": ("ventilador", (-1.38, -0.3, 0.3)),
}

cam_ini = CAMARAS[cfg.get("camara_inicio", "bajo")]
cam_fin = CAMARAS[cfg.get("camara_fin", "despiece_bajo")] if cfg.get("camara_fin") in CAMARAS else ((4.6, -10.4, 1.9), (0.05, 0, 0.15), 38)


def suave(x):
    x = min(max(x, 0.0), 1.0)
    return x * x * x * (x * (x * 6 - 15) + 10)


def mezclar(a, b, t):
    return Vector(a).lerp(Vector(b), t)


rotor_obj = GRUPOS["rotor"][0]
vent_obj = GRUPOS["ventilador"][0]
datos_cuadros = []
for i in range(N):
    t = i / (N - 1)
    for nombre, (obj, despl) in GRUPOS.items():
        local = suave((t - RETRASO.get(nombre, 0)) / DURACION)
        obj.location = despl * local
    giro = t * math.pi * 0.75  # el rotor y el ventilador giran apenas: el motor "vive"
    rotor_obj.rotation_euler.x = giro
    vent_obj.rotation_euler.x = giro

    tc = suave(t)
    cam.location = mezclar(cam_ini[0], cam_fin[0], tc)
    mira = mezclar(cam_ini[1], cam_fin[1], tc)
    cam.rotation_euler = (mira - cam.location).to_track_quat("-Z", "Y").to_euler()
    datos_cam.lens = cam_ini[2] + (cam_fin[2] - cam_ini[2]) * tc
    bpy.context.view_layer.update()

    puntos = {}
    for clave, (nombre_grupo, local_pt) in ANCLAS.items():
        mundo = GRUPOS[nombre_grupo][0].matrix_world @ Vector(local_pt)
        p = world_to_camera_view(escena, cam, mundo)
        puntos[clave] = [round(p.x, 4), round(1 - p.y, 4)]  # 0..1 desde arriba a la izquierda
    datos_cuadros.append(puntos)

    escena.render.filepath = os.path.join(carpeta, f"cuadro_{i:03d}.png")
    if not (cfg.get("saltar_existentes") and os.path.exists(escena.render.filepath)):
        bpy.ops.render.render(write_still=True)
    print(f"CUADRO {i + 1}/{N}", flush=True)

with open(os.path.join(carpeta, "puntos.json"), "w", encoding="utf-8") as f:
    json.dump({"cuadros": N, "ancho": escena.render.resolution_x, "alto": escena.render.resolution_y, "puntos": datos_cuadros}, f)
print("SECUENCIA_OK")
