"""Construye los ositos navideños para la web a partir de blend/ositos.blend.

Uso (Blender 4.2+ en modo fondo):
  blender -b blend/ositos.blend --python scripts/blender/build_ositos.py -- assets/models/ositos-navidad.glb [blend/ositos-navidad.blend]

Qué hace:
  1. Separa los dos ositos de la malla única y reduce sus polígonos.
  2. Les pone un esqueleto sencillo (cuerpo, cabeza, brazos, piernas) con pesos
     calculados por zonas, y anima sus acciones: Patinar, Saludar, Conducir,
     SaludarTrineo.
  3. Viste a la osita de pingüinita: traje con barriga blanca, capucha con pico,
     gorro navideño con lazo, patitas naranjas y patines.
  4. Al oso le pone gorro navideño y bufanda, y lo sienta en un trineo con reno.
  5. Exporta un GLB con nodos nombrados para animarlos desde Three.js.

El .blend original no se modifica.
"""
import bpy
import bmesh
import math
import os
import sys
from mathutils import Vector, Quaternion, Matrix

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
GLB_PATH = os.path.abspath(ARGS[0]) if ARGS else os.path.abspath("ositos-navidad.glb")
BLEND_OUT = os.path.abspath(ARGS[1]) if len(ARGS) > 1 else None
FPS = 24
TEXTURE_SIZE = 1024
DECIMATE_RATIO = 0.03

scene = bpy.context.scene
scene.render.fps = FPS


# ---------------------------------------------------------------- utilidades
def srgb(hex_color):
    hex_color = hex_color.lstrip("#")
    out = []
    for index in range(3):
        c = int(hex_color[index * 2:index * 2 + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, 1.0)


def principled(mat):
    """Devuelve el BSDF del material, creándolo si la versión de Blender no lo pone."""
    mat.use_nodes = True
    tree = mat.node_tree
    bsdf = next((n for n in tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if bsdf is None:
        bsdf = tree.nodes.new("ShaderNodeBsdfPrincipled")
        output = next((n for n in tree.nodes if n.type == "OUTPUT_MATERIAL"), None) or tree.nodes.new("ShaderNodeOutputMaterial")
        tree.links.new(bsdf.outputs["BSDF"], output.inputs["Surface"])
    return bsdf


MATERIALS = {}


def material(name, color, roughness=0.65, metallic=0.0, emission=None, strength=1.0):
    if name in MATERIALS:
        return MATERIALS[name]
    mat = bpy.data.materials.new(name)
    bsdf = principled(mat)
    bsdf.inputs["Base Color"].default_value = srgb(color)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission:
        bsdf.inputs["Emission Color"].default_value = srgb(emission)
        bsdf.inputs["Emission Strength"].default_value = strength
    MATERIALS[name] = mat
    return mat


def deselect_all():
    for obj in bpy.context.selected_objects:
        obj.select_set(False)


def activate(obj):
    deselect_all()
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def finish(obj, name, mat, smooth=True):
    obj.name = name
    obj.data.name = name
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    if smooth:
        for poly in obj.data.polygons:
            poly.use_smooth = True
    return obj


def sphere(name, location, scale, mat, segments=24, rings=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, radius=1, location=location)
    obj = bpy.context.active_object
    obj.scale = scale
    activate(obj)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(obj, name, mat)


def torus(name, location, major, minor, mat, rotation=(0, 0, 0), scale=(1, 1, 1), segments=36):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=segments,
                                     minor_segments=12, location=location, rotation=rotation)
    obj = bpy.context.active_object
    obj.scale = scale
    activate(obj)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return finish(obj, name, mat)


def cylinder(name, start, end, radius, mat, radius_end=None, vertices=12):
    start, end = Vector(start), Vector(end)
    direction = end - start
    bpy.ops.mesh.primitive_cone_add(vertices=vertices, radius1=radius, radius2=radius if radius_end is None else radius_end,
                                    depth=direction.length, location=(start + end) / 2)
    obj = bpy.context.active_object
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(direction.normalized())
    activate(obj)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return finish(obj, name, mat)


def tube_mesh(name, points, radii, mat, ring=14, cap_end=True, closed=False):
    """Tubo suave a lo largo de una lista de puntos con radio variable."""
    bm = bmesh.new()
    rings = []
    count = len(points)
    for index, point in enumerate(points):
        point = Vector(point)
        if closed:
            tangent = Vector(points[(index + 1) % count]) - Vector(points[index - 1])
        elif index == 0:
            tangent = Vector(points[1]) - point
        elif index == count - 1:
            tangent = point - Vector(points[index - 1])
        else:
            tangent = Vector(points[index + 1]) - Vector(points[index - 1])
        tangent.normalize()
        helper = Vector((0, 1, 0)) if abs(tangent.y) < 0.9 else Vector((1, 0, 0))
        normal = tangent.cross(helper).normalized()
        binormal = tangent.cross(normal).normalized()
        verts = []
        for step in range(ring):
            angle = step / ring * math.tau
            offset = (normal * math.cos(angle) + binormal * math.sin(angle)) * radii[index]
            verts.append(bm.verts.new(point + offset))
        rings.append(verts)
    pairs = list(zip(rings, rings[1:])) + ([(rings[-1], rings[0])] if closed else [])
    for a, b in pairs:
        for step in range(ring):
            bm.faces.new((a[step], a[(step + 1) % ring], b[(step + 1) % ring], b[step]))
    if not closed:
        bm.faces.new(list(reversed(rings[0])))
        if cap_end:
            bm.faces.new(rings[-1])
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return finish(obj, name, mat)


def join(name, objects):
    activate(objects[0])
    for obj in objects[1:]:
        obj.select_set(True)
    bpy.ops.object.join()
    obj = bpy.context.active_object
    obj.name = name
    obj.data.name = name
    return obj


def smoothstep(edge0, edge1, value):
    t = max(0.0, min(1.0, (value - edge0) / (edge1 - edge0)))
    return t * t * (3 - 2 * t)


# ------------------------------------------------------- 1. separar ositos
source = bpy.data.objects["model"]
diffuse = next(img for img in bpy.data.images if "diffuse" in img.name)
diffuse.scale(TEXTURE_SIZE, TEXTURE_SIZE)
diffuse.file_format = "JPEG"
bear_material = bpy.data.materials.new("Osito_Pelaje")
bsdf = principled(bear_material)
nodes = bear_material.node_tree.nodes
bsdf.inputs["Roughness"].default_value = 0.85
texture_node = nodes.new("ShaderNodeTexImage")
texture_node.image = diffuse
bear_material.node_tree.links.new(texture_node.outputs["Color"], bsdf.inputs["Base Color"])


def make_bear(name, keep_negative_x):
    obj = source.copy()
    obj.data = source.data.copy()
    bpy.context.collection.objects.link(obj)
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    doomed = [f for f in bm.faces if (f.calc_center_median().x < 0) != keep_negative_x]
    bmesh.ops.delete(bm, geom=doomed, context="FACES")
    bm.to_mesh(obj.data)
    bm.free()
    modifier = obj.modifiers.new("Decimate", "DECIMATE")
    modifier.ratio = DECIMATE_RATIO
    activate(obj)
    bpy.ops.object.modifier_apply(modifier="Decimate")
    coords = [v.co for v in obj.data.vertices]
    center = Vector(((min(c.x for c in coords) + max(c.x for c in coords)) / 2,
                     (min(c.y for c in coords) + max(c.y for c in coords)) / 2,
                     min(c.z for c in coords)))
    for v in obj.data.vertices:
        v.co -= center
    obj.location = (0, 0, 0)
    finish(obj, name, bear_material)
    return obj


oso_mesh = make_bear("Oso_Cuerpo", True)
osita_mesh = make_bear("Osita_Cuerpo", False)
bpy.data.objects.remove(source)
for obj in list(bpy.data.objects):
    if obj.type in {"CAMERA", "LIGHT"}:
        bpy.data.objects.remove(obj)


# --------------------------------------------------------- 2. esqueleto
# Zonas medidas en la malla (altura total ~1.04, mira hacia -Y):
# piernas z < 0.24, brazos 0.27 < z < 0.42 con |x| > 0.27, cabeza z > 0.44.
BONES = {
    "cuerpo": ((0, 0, 0.12), (0, 0, 0.43), None),
    "cabeza": ((0, 0, 0.43), (0, 0, 0.95), "cuerpo"),
    "brazo.L": ((0.24, 0, 0.35), (0.41, 0, 0.35), "cuerpo"),
    "brazo.R": ((-0.24, 0, 0.35), (-0.41, 0, 0.35), "cuerpo"),
    "mano.L": ((0.41, 0, 0.35), (0.46, 0, 0.35), "brazo.L"),
    "mano.R": ((-0.41, 0, 0.35), (-0.46, 0, 0.35), "brazo.R"),
    "pierna.L": ((0.11, 0, 0.13), (0.11, 0, 0.0), "cuerpo"),
    "pierna.R": ((-0.11, 0, 0.13), (-0.11, 0, 0.0), "cuerpo"),
}
DEFORM = ["cuerpo", "cabeza", "brazo.L", "brazo.R", "pierna.L", "pierna.R"]


def zone_weights(co):
    head = smoothstep(0.38, 0.48, co.z)
    side = abs(co.x)
    arm = smoothstep(0.24, 0.32, side) * smoothstep(0.22, 0.28, co.z) * (1 - head)
    # Solo las patitas (bajo la entrepierna) siguen a las piernas: el traje
    # no es piel y la barriga no debe estirarse con cada paso.
    leg = (1 - smoothstep(0.04, 0.12, co.z)) * (1 - arm) * (1 - head)
    left = smoothstep(-0.03, 0.03, co.x)
    body = max(0.0, 1 - head - arm - leg)
    return {
        "cabeza": head, "cuerpo": body,
        "brazo.L": arm * (1 if co.x > 0 else 0), "brazo.R": arm * (1 if co.x <= 0 else 0),
        "pierna.L": leg * left, "pierna.R": leg * (1 - left),
    }


def skin(obj, armature):
    obj.vertex_groups.clear()
    groups = {name: obj.vertex_groups.new(name=name) for name in DEFORM}
    for vertex in obj.data.vertices:
        for name, weight in zone_weights(vertex.co).items():
            if weight > 0.001:
                groups[name].add([vertex.index], weight, "REPLACE")
    modifier = obj.modifiers.new("Esqueleto", "ARMATURE")
    modifier.object = armature
    obj.parent = armature


def make_armature(name):
    data = bpy.data.armatures.new(name)
    armature = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(armature)
    activate(armature)
    bpy.ops.object.mode_set(mode="EDIT")
    for bone_name, (head, tail, parent) in BONES.items():
        bone = data.edit_bones.new(bone_name)
        bone.head, bone.tail = head, tail
        bone.roll = 0
        bone.use_deform = bone_name in DEFORM
        if parent:
            bone.parent = data.edit_bones[parent]
    bpy.ops.object.mode_set(mode="OBJECT")
    for pose_bone in armature.pose.bones:
        pose_bone.rotation_mode = "QUATERNION"
    return armature


def drop_islands(bm, min_faces=400):
    """Quita trocitos sueltos que quedan al recortar (p. ej. sobre la boca)."""
    seen = set()
    doomed = []
    for face in bm.faces:
        if face.index in seen:
            continue
        island, stack = [], [face]
        seen.add(face.index)
        while stack:
            current = stack.pop()
            island.append(current)
            for edge in current.edges:
                for other in edge.link_faces:
                    if other.index not in seen:
                        seen.add(other.index)
                        stack.append(other)
        if len(island) < min_faces:
            doomed.extend(island)
    bmesh.ops.delete(bm, geom=doomed, context="FACES")


def boundary_loops(bm):
    """Bordes abiertos del traje, cada uno como lista ordenada de vértices."""
    edges = {e for e in bm.edges if e.is_boundary}
    loops = []
    while edges:
        edge = edges.pop()
        loop = [edge.verts[0], edge.verts[1]]
        while True:
            tail = loop[-1]
            following = next((e for e in tail.link_edges if e in edges), None)
            if following is None:
                break
            edges.discard(following)
            nxt = following.other_vert(tail)
            if nxt == loop[0]:
                break
            loop.append(nxt)
        if len(loop) > 12:
            loops.append(loop)
    return loops


def taubin_boundary(bm, iterations=40):
    """Alisa cada borde abierto a lo largo de sí mismo sin encogerlo
    (pasos alternos lambda/mu), para que el recorte no quede en zigzag."""
    for loop in boundary_loops(bm):
        count = len(loop)
        for _ in range(iterations):
            for factor in (0.5, -0.53):
                targets = [(loop[i - 1].co + loop[(i + 1) % count].co) / 2 for i in range(count)]
                for vertex, target in zip(loop, targets):
                    vertex.co += (target - vertex.co) * factor


def resample(points, spacing=0.01):
    total = sum((points[(i + 1) % len(points)] - points[i]).length for i in range(len(points)))
    count = max(16, int(total / spacing))
    out, walked, index = [], 0.0, 0
    for step in range(count):
        target = step / count * total
        while True:
            a, b = points[index % len(points)], points[(index + 1) % len(points)]
            seg = (b - a).length
            if walked + seg >= target or seg == 0:
                out.append(a.lerp(b, 0 if seg == 0 else (target - walked) / seg))
                break
            walked += seg
            index += 1
    return out


def offset_shell(name, base, keep, offset, mat):
    """Copia la superficie de un osito (solo caras donde keep(centro, normal)),
    la suaviza y la infla un poco: así el traje queda a la medida. Cada abertura
    lleva un ribete redondo que nace justo en el borde del traje y baja hasta
    tocar el pelaje, así no queda ninguna rendija."""
    bm = bmesh.new()
    bm.from_mesh(base.data)
    bm.normal_update()
    doomed = [f for f in bm.faces if not keep(f.calc_center_median(), f.normal)]
    bmesh.ops.delete(bm, geom=doomed, context="FACES")
    bm.faces.index_update()
    drop_islands(bm)
    loose = [v for v in bm.verts if not v.link_faces]
    bmesh.ops.delete(bm, geom=loose, context="VERTS")
    bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=0.6, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    finish(obj, name, mat)
    while mesh.uv_layers:
        mesh.uv_layers.remove(mesh.uv_layers[0])
    # El traje es liso: se aligera antes de fijar el borde, para no moverlo después.
    reduce = obj.modifiers.new("Reducir", "DECIMATE")
    reduce.ratio = 0.35
    activate(obj)
    bpy.ops.object.modifier_apply(modifier="Reducir")

    bm = bmesh.new()
    bm.from_mesh(mesh)
    taubin_boundary(bm)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bm.normal_update()
    rest = {v: (v.co.copy(), v.normal.copy()) for v in bm.verts}
    for vertex in bm.verts:
        vertex.co += vertex.normal * offset
    rims = []
    for number, loop in enumerate(boundary_loops(bm)):
        # Centro del ribete entre la piel y el traje; su radio cubre ambos.
        points = [rest[v][0] + rest[v][1] * (offset * 0.55) for v in loop]
        points = resample(points)
        count = len(points)
        for _ in range(30):
            for factor in (0.5, -0.53):
                points = [p + ((points[i - 1] + points[(i + 1) % count]) / 2 - p) * factor for i, p in enumerate(points)]
        rims.append(tube_mesh(f"{name}_Ribete{number}", points, [offset + 0.012] * len(points), mat, ring=10, closed=True))
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth = True
    solid = obj.modifiers.new("Grosor", "SOLIDIFY")
    solid.thickness = 0.01
    solid.offset = -1
    activate(obj)
    bpy.ops.object.modifier_apply(modifier="Grosor")
    return join(name, [obj] + rims) if rims else obj


def santa_hat(prefix, base_center, radius_x, radius_y, height, bend, tilt_side=1):
    red = material("Gorro_Rojo", "#c8303c", 0.8)
    fur = material("Gorro_Peluche", "#fbf6ee", 0.95)
    points, radii = [], []
    steps = 18
    for step in range(steps + 1):
        t = step / steps
        x = tilt_side * bend * t * t
        z = height * math.sin(t * math.pi / 2 * 0.95) - bend * 0.55 * t ** 3
        points.append(Vector(base_center) + Vector((x, 0, z)))
        radii.append(max(0.012, radius_x * (1 - t) ** 1.05))
    hat = tube_mesh(f"{prefix}_Gorro", points, radii, red, ring=24)
    for vertex in hat.data.vertices:
        local = vertex.co - Vector(base_center)
        vertex.co.y = base_center[1] + local.y * (radius_y / radius_x)
    brim = torus(f"{prefix}_GorroBorde", (base_center[0], base_center[1], base_center[2] + 0.01),
                 radius_x * 1.02, 0.05, fur, scale=(1, radius_y / radius_x, 1))
    tip = points[-1]
    pompom = sphere(f"{prefix}_Pompon", tip + Vector((tilt_side * 0.02, 0, -0.02)), (0.065, 0.065, 0.065), fur)
    return join(f"{prefix}_Gorro", [hat, brim, pompom]), tip


def bow(prefix, location, size, mat, facing=Vector((0, -1, 0))):
    loops = []
    for side in (-1, 1):
        loop = torus(f"{prefix}_Lazo{side}", (location[0] + side * size * 0.75, location[1], location[2]),
                     size * 0.6, size * 0.2, mat, rotation=(math.pi / 2, side * 0.35, 0), scale=(1, 1, 0.55))
        loops.append(loop)
    knot = sphere(f"{prefix}_LazoNudo", location, (size * 0.32, size * 0.26, size * 0.3), mat)
    tails = []
    for side in (-1, 1):
        start = Vector(location)
        tails.append(tube_mesh(f"{prefix}_LazoCola{side}", [
            start, start + Vector((side * size * 0.35, -0.005, -size * 0.6)), start + Vector((side * size * 0.6, -0.01, -size * 1.2)),
        ], [size * 0.16, size * 0.15, size * 0.1], mat, ring=8))
    return join(f"{prefix}_Lazo", loops + [knot] + tails)


# ----------------------------------------------------- 3. osita pingüinita
osita = make_armature("Osita")
skin(osita_mesh, osita)

suit_black = material("Pinguino_Traje", "#1f2536", 0.55)
beak_orange = material("Pinguino_Pico", "#f29a2e", 0.5)
ribbon_red = material("Lazo_Rojo", "#e0384a", 0.45)
blade = material("Patin_Cuchilla", "#d9e3ee", 0.25, metallic=0.8)


def suit_keep(center, normal):
    """Traje de una sola pieza (capucha y cuerpo), sin costura en el cuello:
    solo se abren la cara y la barriga."""
    front = center.y < 0
    face = (center.x / 0.31) ** 2 + ((center.z - 0.615) / 0.195) ** 2 < 1 and front and center.z < 0.775
    belly = (center.x / 0.19) ** 2 + ((center.z - 0.3) / 0.145) ** 2 < 1 and front
    return not face and not belly and center.z > 0.045


suit = offset_shell("Osita_Traje", osita_mesh, suit_keep, 0.014, suit_black)
skin(suit, osita)

# Medidas del frente de la cabeza para colocar pico y gorro.
head_front = min(v.co.y for v in osita_mesh.data.vertices if 0.8 < v.co.z < 0.9 and abs(v.co.x) < 0.08)
beak = cylinder("Osita_Pico", (0, head_front - 0.005, 0.85), (0, head_front - 0.12, 0.83), 0.05, beak_orange, radius_end=0.008, vertices=16)
beak.scale = (1.2, 1, 0.75)
activate(beak)
bpy.ops.object.transform_apply(scale=True)
eye_white = material("Pinguino_OjoBlanco", "#fbfbf7", 0.4)
eye_black = material("Pinguino_OjoNegro", "#111111", 0.3)
hood_eyes = []
for side in (-1, 1):
    hood_eyes.append(sphere(f"Osita_CapuchaOjo{side}", (side * 0.085, head_front - 0.004, 0.9), (0.035, 0.018, 0.04), eye_white))
    hood_eyes.append(sphere(f"Osita_CapuchaPupila{side}", (side * 0.085, head_front - 0.02, 0.9), (0.016, 0.01, 0.02), eye_black))
hood_face = join("Osita_CaraPinguino", [beak] + hood_eyes)

osita_hat, osita_hat_tip = santa_hat("Osita", (0.02, 0.0, 0.93), 0.25, 0.19, 0.36, 0.26, tilt_side=1)
osita_hat.rotation_euler = (0, -0.18, 0)
activate(osita_hat)
bpy.ops.object.transform_apply(rotation=True)
osita_bow = bow("Osita", (-0.2, -0.13, 0.98), 0.075, ribbon_red)

feet = []
for side, name in ((1, "L"), (-1, "R")):
    foot = sphere(f"Osita_Pata.{name}", (side * 0.11, -0.07, 0.03), (0.085, 0.12, 0.035), beak_orange)
    skate = cylinder(f"Osita_Patin.{name}", (side * 0.11, 0.07, -0.012), (side * 0.11, -0.19, -0.012), 0.012, blade, vertices=8)
    skate.scale = (0.6, 1, 1.6)
    activate(skate)
    bpy.ops.object.transform_apply(scale=True)
    curl = tube_mesh(f"Osita_PatinPunta.{name}", [
        (side * 0.11, -0.18, -0.012), (side * 0.11, -0.22, 0.0), (side * 0.11, -0.215, 0.035),
    ], [0.012, 0.011, 0.009], blade, ring=8)
    strut = cylinder(f"Osita_PatinSoporte.{name}", (side * 0.11, -0.07, -0.01), (side * 0.11, -0.07, 0.02), 0.01, blade)
    feet.append((join(f"Osita_Pie.{name}", [foot, skate, curl, strut]), f"pierna.{name}"))

for obj, bone in [(hood_face, "cabeza"), (osita_hat, "cabeza"), (osita_bow, "cabeza")] + feet:
    world = obj.matrix_world.copy()
    obj.parent = osita
    obj.parent_type = "BONE"
    obj.parent_bone = bone
    obj.matrix_world = world


# ------------------------------------------------------------- 4. oso
oso = make_armature("Oso")
skin(oso_mesh, oso)
oso_hat, _ = santa_hat("Oso", (-0.02, 0.0, 0.92), 0.26, 0.2, 0.38, 0.28, tilt_side=-1)
oso_hat.rotation_euler = (0, 0.18, 0)
activate(oso_hat)
bpy.ops.object.transform_apply(rotation=True)
scarf_red = material("Bufanda_Roja", "#c8303c", 0.9)
scarf_green = material("Bufanda_Verde", "#2f7a52", 0.9)
scarf = torus("Oso_Bufanda", (0, -0.005, 0.445), 0.27, 0.05, scarf_red, scale=(1, 0.72, 0.8))
scarf_tail = tube_mesh("Oso_BufandaCola", [
    (0.12, -0.19, 0.44), (0.15, -0.22, 0.38), (0.17, -0.22, 0.3), (0.18, -0.21, 0.24),
], [0.045, 0.045, 0.043, 0.04], scarf_green, ring=10)
for obj, bone in ((oso_hat, "cabeza"), (scarf, "cuerpo"), (scarf_tail, "cuerpo")):
    world = obj.matrix_world.copy()
    obj.parent = oso
    obj.parent_type = "BONE"
    obj.parent_bone = bone
    obj.matrix_world = world


# ---------------------------------------------------------- 5. trineo y reno
sleigh_red = material("Trineo_Rojo", "#b8283a", 0.75)
sleigh_gold = material("Trineo_Oro", "#e8b54a", 0.3, metallic=0.7)
sleigh_inside = material("Trineo_Interior", "#6d1a26", 0.8)
sack = material("Trineo_Saco", "#9a6a3e", 0.95)

sleigh_root = bpy.data.objects.new("Trineo", None)
bpy.context.collection.objects.link(sleigh_root)


def sleigh_side(y):
    # Perfil lateral (x adelante, z arriba): respaldo alto atrás y voluta delante.
    profile = [(-0.78, 0.12), (-0.86, 0.5), (-0.8, 0.86), (-0.66, 0.9), (-0.6, 0.62), (-0.4, 0.4),
               (0.2, 0.36), (0.5, 0.42), (0.7, 0.6), (0.86, 0.66), (0.9, 0.56), (0.74, 0.3), (0.5, 0.12)]
    bm = bmesh.new()
    verts = [bm.verts.new((x, y, z)) for x, z in profile]
    bm.faces.new(verts)
    mesh = bpy.data.meshes.new("side")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new("side", mesh)
    bpy.context.collection.objects.link(obj)
    solid = obj.modifiers.new("s", "SOLIDIFY")
    solid.thickness = 0.06
    bevel = obj.modifiers.new("b", "BEVEL")
    bevel.width = 0.02
    bevel.segments = 3
    sub = obj.modifiers.new("sub", "SUBSURF")
    sub.levels = 1
    activate(obj)
    for modifier in list(obj.modifiers):
        bpy.ops.object.modifier_apply(modifier=modifier.name)
    return finish(obj, "side", sleigh_red)


sides = [sleigh_side(-0.36), sleigh_side(0.42)]
floor = cylinder("piso", (-0.75, 0, 0.14), (0.62, 0, 0.14), 0.38, sleigh_inside, vertices=16)
floor.scale = (1, 1, 0.18)
activate(floor)
bpy.ops.object.transform_apply(scale=True)
back = cylinder("respaldo", (-0.74, -0.36, 0.5), (-0.74, 0.42, 0.5), 0.36, sleigh_inside, vertices=16)
back.scale = (0.18, 1, 1)
activate(back)
bpy.ops.object.transform_apply(scale=True)
trims = []
for y in (-0.4, 0.46):
    trims.append(tube_mesh(f"borde{y}", [(-0.66, y, 0.9), (-0.6, y, 0.62), (-0.4, y, 0.41), (0.2, y, 0.37), (0.5, y, 0.43), (0.7, y, 0.61), (0.86, y, 0.67)],
                           [0.022] * 7, sleigh_gold, ring=8))
body = join("Trineo_Caja", sides + [floor, back] + trims)
runners = []
for y in (-0.34, 0.4):
    path = [(-0.9, y, 0.06), (-0.4, y, 0.0), (0.4, y, 0.0), (0.9, y, 0.02), (1.08, y, 0.12), (1.1, y, 0.26), (1.0, y, 0.3), (0.94, y, 0.22)]
    runners.append(tube_mesh(f"patin{y}", path, [0.028] * len(path), sleigh_gold, ring=10))
    for x in (-0.55, 0.0, 0.5):
        runners.append(cylinder(f"soporte{y}{x}", (x, y, 0.0), (x, y, 0.16), 0.022, sleigh_gold))
runner_obj = join("Trineo_Patines", runners)
sack_obj = sphere("Trineo_Saco", (-0.52, 0.12, 0.56), (0.24, 0.2, 0.3), sack)
gift_colors = [("#2f7a52", "#e8b54a"), ("#3f78b5", "#f3f6fb"), ("#f3e3bf", "#c8303c")]
gifts = []
for index, ((paper, ribbon), position) in enumerate(zip(gift_colors, [(-0.3, 0.16, 0.56), (-0.62, -0.08, 0.74), (-0.42, 0.24, 0.78)])):
    bpy.ops.mesh.primitive_cube_add(size=0.18 - index * 0.02, location=position, rotation=(0.1 * index, 0.2, 0.4 * index))
    box = finish(bpy.context.active_object, f"regalo{index}", material(f"Regalo_{index}", paper, 0.7), smooth=False)
    bevel = box.modifiers.new("b", "BEVEL")
    bevel.width = 0.015
    bevel.segments = 2
    activate(box)
    bpy.ops.object.modifier_apply(modifier="b")
    gifts.append(box)
gifts_obj = join("Trineo_Regalos", gifts)
for obj in (body, runner_obj, sack_obj, gifts_obj):
    obj.parent = sleigh_root

# El oso va sentado en el trineo, mirando al frente y un poco hacia la marcha.
oso.parent = sleigh_root
oso.location = (-0.08, -0.04, 0.2)
oso.rotation_euler = (0, 0, 0.32)
oso.scale = (1.0, 1.0, 1.0)

# Reno: cuerpo, cabeza, astas, nariz roja que brilla y patas con pivote en la cadera.
fur_brown = material("Reno_Pelaje", "#a8683f", 0.9)
fur_cream = material("Reno_Crema", "#f2dcc0", 0.9)
hoof = material("Reno_Pezuna", "#3b2a22", 0.7)
antler = material("Reno_Asta", "#d8b98a", 0.8)
nose = material("Reno_Nariz", "#ff3b3b", 0.3, emission="#ff4a3a", strength=2.5)
reindeer = bpy.data.objects.new("Reno", None)
bpy.context.collection.objects.link(reindeer)
reindeer.parent = sleigh_root
reindeer.location = (1.75, 0.02, 0.0)
parts = [
    sphere("cuerpo", (0, 0, 0.62), (0.36, 0.2, 0.2), fur_brown),
    sphere("barriga", (0.02, -0.06, 0.56), (0.28, 0.15, 0.14), fur_cream),
    cylinder("cuello", (0.22, 0, 0.66), (0.36, -0.02, 0.88), 0.1, fur_brown, radius_end=0.085),
    sphere("cola", (-0.36, 0, 0.7), (0.06, 0.05, 0.07), fur_cream),
    sphere("arnes", (0.05, 0, 0.62), (0.11, 0.215, 0.215), sleigh_red),
]
for index, x in enumerate((-0.06, 0.06, 0.16)):
    parts.append(sphere(f"cascabel{index}", (x, -0.205, 0.5), (0.032, 0.032, 0.032), sleigh_gold))
body_r = join("Reno_Cuerpo", parts)
body_r.parent = reindeer
head_parts = [
    sphere("cabeza", (0.4, -0.02, 0.96), (0.15, 0.14, 0.14), fur_brown),
    sphere("hocico", (0.55, -0.04, 0.92), (0.1, 0.085, 0.075), fur_cream),
    sphere("ojoL", (0.47, -0.12, 1.0), (0.022, 0.014, 0.028), eye_black),
    sphere("ojoR", (0.47, 0.08, 1.0), (0.022, 0.014, 0.028), eye_black),
    sphere("orejaL", (0.33, -0.15, 1.06), (0.07, 0.025, 0.035), fur_brown),
    sphere("orejaR", (0.33, 0.12, 1.06), (0.07, 0.025, 0.035), fur_brown),
]
for side in (-1, 1):
    y = side * 0.07 - 0.02
    head_parts.append(tube_mesh(f"asta{side}", [(0.36, y, 1.07), (0.34, y + side * 0.04, 1.2), (0.28, y + side * 0.08, 1.3)], [0.02, 0.017, 0.012], antler, ring=8))
    head_parts.append(tube_mesh(f"rama{side}", [(0.345, y + side * 0.035, 1.18), (0.42, y + side * 0.06, 1.25), (0.45, y + side * 0.07, 1.31)], [0.014, 0.012, 0.009], antler, ring=8))
head_r = join("Reno_Cabeza", head_parts)
head_r.parent = reindeer
nose_obj = sphere("Reno_Nariz", (0.645, -0.045, 0.94), (0.04, 0.04, 0.04), nose)
nose_obj.parent = reindeer
for name, x, y in (("DI", 0.2, -0.1), ("DD", 0.2, 0.1), ("TI", -0.22, -0.1), ("TD", -0.22, 0.1)):
    pivot = bpy.data.objects.new(f"Reno_Pata{name}", None)
    bpy.context.collection.objects.link(pivot)
    pivot.parent = reindeer
    pivot.location = (x, y, 0.56)
    leg = cylinder(f"pata{name}", (0, 0, 0), (0, 0, -0.5), 0.045, fur_brown, radius_end=0.035)
    foot_obj = cylinder(f"pezuna{name}", (0, 0, -0.49), (0, 0, -0.56), 0.042, hoof)
    leg_obj = join(f"Reno_PataMalla{name}", [leg, foot_obj])
    leg_obj.parent = pivot
harness = bpy.data.objects.new("Reno_Riendas", None)
bpy.context.collection.objects.link(harness)
harness.parent = reindeer
harness.location = (0.05, -0.2, 0.66)


# ------------------------------------------------------------ 6. animaciones
def pose(armature, frame, rotations):
    """rotations: hueso -> lista de (eje en espacio de armadura, ángulo)."""
    for pose_bone in armature.pose.bones:
        rotation = Quaternion()
        for axis, angle in rotations.get(pose_bone.name, []):
            rotation = Quaternion(Vector(axis), angle) @ rotation
        rest = pose_bone.bone.matrix_local.to_quaternion()
        pose_bone.rotation_quaternion = rest.inverted() @ rotation @ rest
        pose_bone.keyframe_insert("rotation_quaternion", frame=frame)


X, Y, Z = (1, 0, 0), (0, 1, 0), (0, 0, 1)


def action(armature, name, length, sample, step=4):
    armature.animation_data_create()
    act = bpy.data.actions.new(name)
    act.use_fake_user = True
    armature.animation_data.action = act
    for frame in range(0, length + 1, step):
        phase = frame / length * math.tau
        pose(armature, frame, sample(phase))
    track = armature.animation_data.nla_tracks.new()
    track.name = name
    track.strips.new(name, 0, act)
    track.mute = True
    armature.animation_data.action = None


def skate(p):
    push_l, push_r = max(0, math.sin(p)), max(0, -math.sin(p))
    return {
        "cuerpo": [(Y, 0.13 * math.sin(p)), (X, 0.08)],
        "cabeza": [(Y, -0.1 * math.sin(p)), (X, -0.06)],
        "brazo.L": [(Y, -0.22 - 0.16 * math.sin(p + 0.6)), (Z, 0.15)],
        "brazo.R": [(Y, 0.22 - 0.16 * math.sin(p + 0.6)), (Z, -0.15)],
        "pierna.L": [(X, 0.45 * push_l), (Y, -0.22 * push_l)],
        "pierna.R": [(X, 0.45 * push_r), (Y, 0.22 * push_r)],
    }


def wave(p):
    return {
        "cuerpo": [(Y, -0.06)],
        "cabeza": [(Y, 0.16 + 0.04 * math.sin(p))],
        "brazo.L": [(Y, 0.55)],
        "brazo.R": [(Y, 0.8 + 0.3 * math.sin(p * 3)), (X, -0.25)],
    }


def drive(p):
    flick = math.sin(p * 2)
    return {
        "cuerpo": [(X, 0.05 + 0.04 * math.sin(p * 2)), (Y, 0.05 * math.sin(p))],
        "cabeza": [(Y, 0.08 * math.sin(p)), (X, -0.05 * flick)],
        "brazo.L": [(Z, -0.95), (Y, 0.35 + 0.12 * flick)],
        "brazo.R": [(Z, 0.95), (Y, -0.35 - 0.12 * flick)],
    }


def drive_wave(p):
    return {
        "cuerpo": [(Y, -0.06)],
        "cabeza": [(Y, 0.14), (Z, -0.15)],
        "brazo.L": [(Z, -0.95), (Y, 0.4)],
        "brazo.R": [(Y, 0.85 + 0.3 * math.sin(p * 3)), (X, -0.25)],
    }


action(osita, "Patinar", 48, skate)
action(osita, "Saludar", 48, wave, step=2)
action(oso, "Conducir", 24, drive)
action(oso, "SaludarTrineo", 48, drive_wave, step=2)
for armature in (osita, oso):
    for pose_bone in armature.pose.bones:
        pose_bone.rotation_quaternion = Quaternion()

# La osita va aparte; el trineo con oso y reno es otra escena del GLB.
osita.location = (0, 0, 0)
osita_root = bpy.data.objects.new("Pinguinita", None)
bpy.context.collection.objects.link(osita_root)
osita.parent = osita_root
sleigh_root.location = (0, 0, 0)

# ------------------------------------------------------------- 7. exportar
if BLEND_OUT:
    os.makedirs(os.path.dirname(BLEND_OUT), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT, compress=True)
os.makedirs(os.path.dirname(GLB_PATH), exist_ok=True)
deselect_all()
bpy.ops.export_scene.gltf(
    filepath=GLB_PATH,
    export_format="GLB",
    export_image_format="JPEG",
    export_jpeg_quality=82,
    export_animations=True,
    export_animation_mode="ACTIONS",
    export_nla_strips=True,
    export_apply=True,
    export_yup=True,
    export_texcoords=True,
    export_normals=True,
    export_materials="EXPORT",
    export_cameras=False,
    export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=7,
    export_draco_position_quantization=14,
    export_draco_normal_quantization=10,
    export_draco_texcoord_quantization=12,
    export_lights=False,
)
print("EXPORTED", GLB_PATH, os.path.getsize(GLB_PATH))
