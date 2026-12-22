"""Prepare an editable exterior from the exact GLB selected in RD-05."""

import hashlib
import math
from pathlib import Path
import sys

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree


SOURCE_SHA256 = "4e8ae61ae9837721820cb23972622ef310ff9d5216ffde232d67a94f1db4e7c0"
SOURCE_URL = "https://sketchfab.com/3d-models/2024-byd-dolphin-mini-c4a97baaadda487faa7ed90ecd1b057d"
LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/"
ATTRIBUTE = f"2024 BYD Dolphin Mini · tonielpro520 · CC BY 4.0 · {SOURCE_URL}"


def material(name, color, roughness, metallic=0.0, coat=0.0):
    result = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    result.diffuse_color = (*color, 1.0)
    result.use_nodes = True
    shader = result.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1.0)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Coat Weight"].default_value = coat
    shader.inputs["Coat Roughness"].default_value = 0.23
    return result


def mesh_part(name, vertices, faces, finish, *, smooth=False):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces, shade_flat=not smooth)
    edit = bmesh.new()
    edit.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(edit, faces=list(edit.faces))
    edit.to_mesh(mesh)
    edit.free()
    mesh.materials.append(finish)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def wheel_point(side, axle, height, face, depth, radius, angle):
    return (
        side * (face - depth),
        axle + radius * math.sin(angle),
        height + radius * math.cos(angle),
    )


def wheel_ring(name, point, profile, finish, steps=72):
    vertices = [
        point(depth, radius, math.tau * step / steps)
        for depth, radius in profile
        for step in range(steps)
    ]
    faces = [
        (row * steps + step, row * steps + after, next_row * steps + after, next_row * steps + step)
        for row in range(len(profile))
        for next_row in [(row + 1) % len(profile)]
        for step in range(steps)
        for after in [(step + 1) % steps]
    ]
    return mesh_part(name, vertices, faces, finish, smooth=True)


def wheel_spoke(name, point, angle, finish, profile, front, back):
    vertices = [
        point(depth, radius, angle + math.radians(offset))
        for depth in (front, back)
        for radius, offset in profile
    ]
    count = len(profile)
    faces = [tuple(range(count)), tuple(reversed(range(count, 2 * count)))]
    faces.extend(
        (i, (i + 1) % count, (i + 1) % count + count, i + count)
        for i in range(count)
    )
    return mesh_part(name, vertices, faces, finish)


def wheel_cap(name, point, finish, profile, steps=32):
    vertices = [
        point(depth, radius, math.tau * step / steps)
        for depth, radius in profile
        for step in range(steps)
    ]
    faces = [tuple(reversed(range(steps))), tuple(range(len(vertices) - steps, len(vertices)))]
    faces.extend(
        (row * steps + i, row * steps + (i + 1) % steps,
         (row + 1) * steps + (i + 1) % steps, (row + 1) * steps + i)
        for row in range(len(profile) - 1)
        for i in range(steps)
    )
    cap = mesh_part(name, vertices, faces, finish, smooth=True)
    cap.data.polygons[0].use_smooth = False
    cap.data.polygons[1].use_smooth = False
    return cap


def build_wheels():
    graphite = material("Roda GS · grafite", (0.034, 0.039, 0.046), 0.27, 0.67)
    machined = material("Roda GS · alumínio usinado", (0.58, 0.62, 0.68), 0.23, 0.85)
    wheel_dimensions = [
        (-1, -1.22735, 0.31160, 0.817),
        (-1, 1.26865, 0.31160, 0.817),
        (1, -1.22675, 0.31160, 0.818),
        (1, 1.26925, 0.31160, 0.818),
    ]
    for side, axle, height, face in wheel_dimensions:
        position = ("E" if side < 0 else "D") + ("F" if axle < 0 else "T")

        def point(depth, radius, angle):
            return wheel_point(side, axle, height, face, depth, radius, angle)

        wheel_ring(f"Aro {position}", point, [(0.0, 0.199), (0.006, 0.222),
                   (0.083, 0.221), (0.097, 0.193), (0.011, 0.193)], graphite)
        wheel_cap(f"Cubo {position}", point,
                  graphite, [(0.011, 0.047), (0.016, 0.065), (0.034, 0.068)])
        wheel_cap(f"Centro {position}", point,
                  graphite, [(0.007, 0.027), (0.011, 0.030), (0.018, 0.031)])
        for lug in range(4):
            angle = math.tau * (lug + 0.5) / 4
            radial = 0.048
            lug_axle = axle + radial * math.sin(angle)
            lug_height = height + radial * math.cos(angle)

            def lug_point(depth, radius, azimuth):
                return wheel_point(side, lug_axle, lug_height, face, depth, radius, azimuth)

            wheel_cap(f"Fixador {position}.{lug + 1}", lug_point,
                      machined, [(0.011, 0.005), (0.014, 0.006), (0.021, 0.007)], steps=8)
        for spoke in range(5):
            angle = math.tau * spoke / 5
            wheel_spoke(
                f"Raio {position}.{spoke + 1}", point, angle, graphite,
                [(0.054, -28), (0.150, -12), (0.209, -26), (0.215, 14),
                 (0.153, 13), (0.060, 24)],
                0.011, 0.047,
            )
            wheel_spoke(
                f"Face usinada {position}.{spoke + 1}", point, angle, machined,
                [(0.066, -16), (0.148, -9), (0.207, -25), (0.215, -19),
                 (0.201, -8), (0.146, 4), (0.069, 5)],
                0.008, 0.013,
            )


def close_underbody():
    finish = material("Parte inferior · polímero fosco", (0.027, 0.031, 0.037), 0.78)
    perimeter = [
        (-0.61, -1.79), (0.61, -1.79), (0.68, -1.63), (0.59, -1.49),
        (0.59, -0.94), (0.76, -0.84), (0.76, 0.85), (0.59, 0.98),
        (0.59, 1.57), (0.68, 1.66), (0.56, 1.79), (-0.56, 1.79),
        (-0.68, 1.66), (-0.59, 1.57), (-0.59, 0.98), (-0.76, 0.85),
        (-0.76, -0.84), (-0.59, -0.94), (-0.59, -1.49), (-0.68, -1.63),
    ]
    vertices = [
        (x, y, height + 0.075 * max(0, (abs(y) - 1.42) / 0.37))
        for height in (0.161, 0.307)
        for x, y in perimeter
    ]
    count = len(perimeter)
    faces = [tuple(reversed(range(count))), tuple(range(count, 2 * count))]
    faces.extend(
        (i, (i + 1) % count, (i + 1) % count + count, i + count)
        for i in range(count)
    )
    tray = mesh_part("Proteção inferior", vertices, faces, finish)
    bevel = tray.modifiers.new("Arredondamento da proteção", "BEVEL")
    bevel.width = 0.013
    bevel.segments = 2

    steps = 32
    for side in (-1, 1):
        for axle in (-1.227, 1.269):
            vertices = [
                (side * x, axle + radius * math.cos(angle), 0.3116 + radius * math.sin(angle))
                for x, radius in [(0.575, 0.328), (0.73, 0.334), (0.807, 0.350), (0.805, 0.371)]
                for angle in [math.pi * step / steps for step in range(steps + 1)]
            ]
            width = steps + 1
            faces = [
                (row * width + i, row * width + i + 1,
                 (row + 1) * width + i + 1, (row + 1) * width + i)
                for row in range(3)
                for i in range(steps)
            ]
            liner = mesh_part("Forro de caixa de roda", vertices, faces, finish, smooth=True)
            liner.modifiers.new("Espessura do forro", "SOLIDIFY").thickness = 0.008


def add_antenna():
    finish = material("Antena · preto acetinado", (0.024, 0.028, 0.034), 0.30, 0.12)
    sections = [
        (0.865, 0.013, 1.552, 1.559), (0.896, 0.025, 1.551, 1.570),
        (0.962, 0.024, 1.546, 1.598), (1.004, 0.019, 1.542, 1.613),
        (1.037, 0.015, 1.539, 1.601), (1.060, 0.007, 1.538, 1.545),
    ]
    steps = 12
    vertices = [
        (width * math.cos(angle), y, (low + high + (high - low) * math.sin(angle)) / 2)
        for y, width, low, high in sections
        for angle in [math.tau * step / steps for step in range(steps)]
    ]
    faces = [tuple(reversed(range(steps))), tuple(range(len(vertices) - steps, len(vertices)))]
    faces.extend(
        (row * steps + i, row * steps + (i + 1) % steps,
         (row + 1) * steps + (i + 1) % steps, (row + 1) * steps + i)
        for row in range(len(sections) - 1)
        for i in range(steps)
    )
    mesh_part("Antena barbatana", vertices, faces, finish, smooth=True)


def optics_and_finish(meshes):
    material("Carro_Pintura", (0.025, 0.029, 0.035), 0.29, 0.16, coat=0.22)
    material("Carro_Plastico_Brilho", (0.019, 0.023, 0.030), 0.36, 0.13)
    material("Carro_Plastico", (0.026, 0.029, 0.034), 0.64)
    material("Carro_Freio", (0.11, 0.12, 0.135), 0.44, 0.28)
    material("Carro_Freio_Disco", (0.23, 0.24, 0.26), 0.42, 0.62)
    material("Carro_Metal_Farol", (0.48, 0.50, 0.53), 0.24, 0.64)
    material("Carro_Metal_Farol_1", (0.24, 0.26, 0.29), 0.29, 0.53)
    material("Carro_Cromado", (0.52, 0.55, 0.59), 0.29, 0.73)
    rubber = material("Pneus · borracha", (0.019, 0.021, 0.024), 0.82)
    glass = material("Vidros GS · fumê com fundo opaco", (0.020, 0.030, 0.042), 0.24, 0.12)
    lens = bpy.data.materials["Carro_Vidros2"].copy()
    lens.name = "Faróis · lente externa"
    shader = lens.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.18
    shader.inputs["Alpha"].default_value = 0.13
    lens_faces = 0
    for obj in meshes:
        if obj.active_material.name == "Carro_Pneu":
            obj.active_material = rubber
        if obj.active_material.name != "Carro_Vidros2":
            continue
        obj.data.materials[0] = glass
        obj.data.materials.append(lens)
        # The source batches the clear headlight covers with cabin glazing.
        # Keep the optical cavity visible inside each front fascia cutout.
        for polygon in obj.data.polygons:
            center = obj.matrix_world @ polygon.center
            if center.y < -1.38 and center.z < 0.94:
                polygon.material_index = 1
                lens_faces += 1
    if not lens_faces:
        raise ValueError("As lentes dianteiras não foram encontradas no material de vidro.")


def paint_surface(meshes):
    vertices = []
    faces = []
    for obj in meshes:
        if obj.active_material.name != "Carro_Pintura":
            continue
        offset = len(vertices)
        vertices.extend(obj.matrix_world @ vertex.co for vertex in obj.data.vertices)
        faces.extend(tuple(offset + i for i in poly.vertices) for poly in obj.data.polygons)
    return BVHTree.FromPolygons(vertices, faces)


def project_rear(surface, x, z, relief):
    hit, _, _, _ = surface.ray_cast((x, 2.5, z), (0, -1, 0))
    if hit is None:
        raise ValueError(f"Emblema fora da tampa traseira em x={x:.4f}, z={z:.4f}.")
    return x, hit.y + relief, z


def update_rear_badges(meshes):
    surface = paint_surface(meshes)
    chrome = bpy.data.materials["Carro_Cromado"]
    source_vertices = []
    badge_faces = []
    removed = 0
    for obj in meshes:
        if obj.active_material != chrome:
            continue
        remap = {}
        for polygon in obj.data.polygons:
            center = obj.matrix_world @ polygon.center
            if not (abs(center.x) < 0.135 and center.y < -1.77 and 0.73 < center.z < 0.775):
                continue
            for index in polygon.vertices:
                if index not in remap:
                    remap[index] = len(source_vertices)
                    source_vertices.append(obj.matrix_world @ obj.data.vertices[index].co)
            badge_faces.append(tuple(remap[index] for index in polygon.vertices))

        edit = bmesh.new()
        edit.from_mesh(obj.data)
        old_badge = [
            face for face in edit.faces
            if ((center := obj.matrix_world @ face.calc_center_median()).y > 1.72
                and abs(center.x) < 0.26 and 1.000 < center.z < 1.030)
        ]
        bmesh.ops.delete(edit, geom=old_badge, context="FACES")
        removed += len(old_badge)
        edit.to_mesh(obj.data)
        edit.free()

    if not source_vertices or not removed:
        raise ValueError("A geometria dos emblemas do original diverge do inventário.")
    badge_vertices = [
        project_rear(surface, -(point.x + 0.003) * 0.95, 0.997 + (point.z - 0.751) * 1.16,
                     0.0038 - 0.08 * (point.y + 1.80))
        for point in source_vertices
    ]
    mesh_part("Emblema BYD traseiro", badge_vertices, badge_faces, chrome)

    letters = bpy.data.curves.new("Inscrição Dolphin Mini", type="FONT")
    letters.body = "DOLPHIN MINI"
    letters.size = 0.023
    letters.align_x = "CENTER"
    letters.space_character = 1.13
    letters.extrude = 0.0007
    text = bpy.data.objects.new(letters.name, letters)
    bpy.context.collection.objects.link(text)
    evaluated = text.evaluated_get(bpy.context.evaluated_depsgraph_get())
    lettering = evaluated.to_mesh()
    vertices = [
        project_rear(surface, -0.495 - v.co.x, 0.865 + v.co.y, 0.0025 + v.co.z)
        for v in lettering.vertices
    ]
    mesh_part(letters.name, vertices, [tuple(p.vertices) for p in lettering.polygons], chrome)
    evaluated.to_mesh_clear()
    bpy.data.objects.remove(text, do_unlink=True)


def prepare(source, output):
    if not bpy.app.background:
        raise RuntimeError("Execute no Blender em segundo plano.")
    with source.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != SOURCE_SHA256:
            raise ValueError("O SHA-256 diverge da RD-05. Solicite o original conferido ao mantenedor.")
    work_scene = output / "dolphin-mini-gs.blend"
    uncompressed = output / "dolphin-mini-gs-malhas.glb"
    for path in (work_scene, uncompressed):
        if path.exists():
            raise FileExistsError(path)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    if bpy.ops.import_scene.gltf(filepath=str(source)) != {"FINISHED"}:
        raise RuntimeError("Falha ao importar o original da RD-05.")
    meshes = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
    internal = [obj for obj in meshes if any(slot.name == "Carro_Interno" for slot in obj.material_slots)]
    substituted = [obj for obj in meshes if obj.active_material.name in {"Carro_Metal_Preto_1", "Carro_Roda"}]
    if (len(meshes), len(internal), len(substituted)) != (78, 4, 9):
        raise ValueError("O inventário importado diverge do original conferido.")
    for obj in internal + substituted:
        bpy.data.objects.remove(obj, do_unlink=True)

    exterior = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
    optics_and_finish(exterior)
    update_rear_badges(exterior)
    build_wheels()
    close_underbody()
    add_antenna()

    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1
    objects = list(scene.objects)
    corners = [
        obj.matrix_world @ Vector(corner)
        for obj in objects if obj.type == "MESH"
        for corner in obj.bound_box
    ]
    lower = [min(v[i] for v in corners) for i in range(3)]
    upper = [max(v[i] for v in corners) for i in range(3)]
    offset = Vector((-(lower[0] + upper[0]) / 2, -(lower[1] + upper[1]) / 2, -lower[2]))
    origin = bpy.data.objects.new("BYD Dolphin Mini GS 2027", None)
    bpy.context.collection.objects.link(origin)
    origin["atribuicao"] = ATTRIBUTE
    origin["licenca_original"] = LICENSE_URL
    for obj in objects:
        if obj.parent is None:
            obj.parent = origin
            obj.location += offset

    bpy.data.orphans_purge(do_recursive=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(work_scene))
    exported = bpy.ops.export_scene.gltf(
        filepath=str(uncompressed), export_format="GLB", export_apply=True,
        export_animations=False, export_cameras=False, export_lights=False,
        export_yup=True, export_extras=True, export_image_format="AUTO",
    )
    if exported != {"FINISHED"}:
        raise RuntimeError(f"Falha na exportação: {exported}")


if __name__ == "__main__":
    original, directory = map(Path, sys.argv[sys.argv.index("--") + 1:])
    prepare(original.resolve(), directory.resolve())
