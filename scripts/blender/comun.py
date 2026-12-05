# Utilidades compartidas por los scripts del taller (materiales, primitivas, luces, cámara y render).
# Se importan desde taller_blender.py; motor_blender.py es independiente y no cambia.
import math

import bpy
from mathutils import Vector


def hex_a_rgb(h):
    h = h.lstrip("#")
    rgb = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    # sRGB → lineal (los colores de Blender son lineales)
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb) + (1.0,)


def escena_limpia():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    return bpy.context.scene


def material(nombre, color, metal=0.0, rugosidad=0.4, capa=0.0, capa_rug=0.1, aniso=0.0, variacion=0.0, emision=0.0):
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
    if emision:
        p.inputs["Emission Color"].default_value = hex_a_rgb(color)
        p.inputs["Emission Strength"].default_value = emision
    if variacion:
        ruido = nodos.new("ShaderNodeTexNoise")
        ruido.inputs["Scale"].default_value = 18.0
        ruido.inputs["Detail"].default_value = 8.0
        rampa = nodos.new("ShaderNodeMapRange")
        rampa.inputs["To Min"].default_value = rugosidad - variacion
        rampa.inputs["To Max"].default_value = rugosidad + variacion
        m.node_tree.links.new(ruido.outputs["Fac"], rampa.inputs["Value"])
        m.node_tree.links.new(rampa.outputs["Result"], p.inputs["Roughness"])
    return m


def material_imagen(nombre, ruta, rugosidad=0.55, alfa=1.0):
    """Material con una imagen (hoja impresa o sello con transparencia)."""
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    nodos = m.node_tree.nodes
    p = nodos["Principled BSDF"]
    img = nodos.new("ShaderNodeTexImage")
    img.image = bpy.data.images.load(ruta)
    img.interpolation = "Cubic"
    m.node_tree.links.new(img.outputs["Color"], p.inputs["Base Color"])
    p.inputs["Roughness"].default_value = rugosidad
    if alfa < 1.0 or img.image.depth == 32:
        mult = nodos.new("ShaderNodeMath")
        mult.operation = "MULTIPLY"
        mult.inputs[1].default_value = alfa
        m.node_tree.links.new(img.outputs["Alpha"], mult.inputs[0])
        m.node_tree.links.new(mult.outputs[0], p.inputs["Alpha"])
    return m


def terminar(obj, mat, bisel=0.012, suave=True, padre=None):
    if mat is not None:
        obj.data.materials.append(mat)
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


def cubo(tam, pos, mat, rot=(0, 0, 0), bisel=0.012, padre=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos, rotation=rot)
    o = bpy.context.active_object
    o.scale = tam
    bpy.ops.object.transform_apply(scale=True)
    return terminar(o, mat, bisel, suave=False, padre=padre)


EJES = {"X": (0, math.pi / 2, 0), "Y": (math.pi / 2, 0, 0), "Z": (0, 0, 0)}


def cilindro(radio, prof, pos, mat, eje="Z", vert=64, bisel=0.01, tapa="NGON", padre=None, rot=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vert, radius=radio, depth=prof, location=pos, rotation=rot or EJES[eje], end_fill_type=tapa)
    return terminar(bpy.context.active_object, mat, bisel, padre=padre)


def toro(mayor, menor, pos, mat, rot=(0, 0, 0), padre=None, seg=64):
    bpy.ops.mesh.primitive_torus_add(major_radius=mayor, minor_radius=menor, location=pos, rotation=rot, major_segments=seg, minor_segments=20)
    return terminar(bpy.context.active_object, mat, bisel=0, padre=padre)


def esfera(radio, pos, mat, padre=None, escala=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radio, location=pos, segments=48, ring_count=24)
    o = bpy.context.active_object
    o.scale = escala
    bpy.ops.object.transform_apply(scale=True)
    return terminar(o, mat, bisel=0, padre=padre)


def restar(obj, cortador):
    """Boolean de diferencia; el cortador no se renderiza."""
    mod = obj.modifiers.new("corte", "BOOLEAN")
    mod.operation = "DIFFERENCE"
    mod.object = cortador
    cortador.parent = obj.parent  # el cortador se mueve con la pieza
    cortador.hide_render = True
    cortador.hide_viewport = True
    # el bisel va después del corte
    if "bisel" in obj.modifiers:
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_move_to_index(modifier="corte", index=0)
    return obj


def vacio(nombre, pos=(0, 0, 0), padre=None):
    e = bpy.data.objects.new(nombre, None)
    bpy.context.scene.collection.objects.link(e)
    e.location = pos
    if padre:
        e.parent = padre
    return e


def apuntar(obj, mira):
    obj.rotation_euler = (Vector(mira) - obj.location).to_track_quat("-Z", "Y").to_euler()


def luz(nombre, pos, energia, tam, color="#FFFFFF", mira=(0, 0, 0), tipo="AREA", angulo=None):
    datos = bpy.data.lights.new(nombre, tipo)
    datos.energy = energia
    if tipo == "AREA":
        datos.size = tam
    elif tipo in ("SPOT", "POINT"):
        datos.shadow_soft_size = tam
    if angulo is not None:
        datos.spot_size = angulo
        datos.spot_blend = 0.6
    datos.color = hex_a_rgb(color)[:3]
    o = bpy.data.objects.new(nombre, datos)
    bpy.context.scene.collection.objects.link(o)
    o.location = pos
    apuntar(o, mira)
    return o


def camara(pos, mira, lente):
    datos = bpy.data.cameras.new("camara")
    datos.lens = lente
    cam = bpy.data.objects.new("camara", datos)
    bpy.context.scene.collection.objects.link(cam)
    cam.location = pos
    apuntar(cam, mira)
    bpy.context.scene.camera = cam
    return cam


def mundo(color, fuerza):
    w = bpy.data.worlds.new("mundo")
    bpy.context.scene.world = w
    w.use_nodes = True
    fondo = w.node_tree.nodes["Background"]
    fondo.inputs["Color"].default_value = hex_a_rgb(color)
    fondo.inputs["Strength"].default_value = fuerza
    return w


def piso_sombra(z):
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, z))
    piso = bpy.context.active_object
    piso.is_shadow_catcher = True
    return piso


def configurar_render(ancho, alto, muestras, transparente=True, look="AgX - Medium High Contrast"):
    escena = bpy.context.scene
    escena.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "OPTIX"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == "OPTIX"
    escena.cycles.device = "GPU"
    escena.cycles.samples = muestras
    escena.cycles.use_denoising = True
    escena.cycles.denoiser = "OPTIX"
    escena.render.film_transparent = transparente
    escena.view_settings.view_transform = "AgX"
    escena.view_settings.look = look
    escena.render.resolution_x = ancho
    escena.render.resolution_y = alto
    escena.render.image_settings.file_format = "PNG"
    escena.render.image_settings.color_mode = "RGBA" if transparente else "RGB"


def suave(x):
    x = min(max(x, 0.0), 1.0)
    return x * x * x * (x * (x * 6 - 15) + 10)
