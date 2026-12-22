"""Capture matching studio views from the original or a decoded GLB."""

import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector


def aim(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()


def area(name, position, target, power, width, length, color):
    light = bpy.data.lights.new(name, "AREA")
    light.energy = power
    light.shape = "RECTANGLE"
    light.size = width
    light.size_y = length
    light.color = color
    obj = bpy.data.objects.new(name, light)
    bpy.context.collection.objects.link(obj)
    obj.location = position
    aim(obj, target)
    return obj


def capture(source, output, orbit, panels_only):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if bpy.ops.import_scene.gltf(filepath=str(source)) != {"FINISHED"}:
        raise RuntimeError("Não foi possível reimportar o GLB para renderização.")
    output.mkdir()
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.eevee.taa_render_samples = 32
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 94
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "AgX"

    world = bpy.data.worlds.new("Estúdio cinza")
    world.use_nodes = True
    world.node_tree.nodes.get("Background").inputs["Color"].default_value = (0.27, 0.29, 0.32, 1)
    world.node_tree.nodes.get("Background").inputs["Strength"].default_value = 0.42
    scene.world = world
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.006))
    floor = bpy.context.object
    finish = bpy.data.materials.new("Fundo")
    finish.use_nodes = True
    shader = finish.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (0.22, 0.24, 0.27, 1)
    shader.inputs["Roughness"].default_value = 0.82
    floor.data.materials.append(finish)

    center = (0, 0, 0.8)
    area("Luz frontal", (2, -4, 4.2), center, 800, 5, 2.3, (1, 0.96, 0.90))
    area("Faixa lateral", (3.3, 0.3, 3.1), center, 550, 1.6, 6, (0.89, 0.94, 1))
    area("Preenchimento", (-3.2, -0.3, 3.0), center, 410, 2.8, 5.5, (0.91, 0.95, 1))
    area("Contorno traseiro", (-1.3, 3.3, 4.0), center, 620, 4.4, 1.9, (1, 0.92, 0.85))
    area("Faixa de teto", (0, 0.1, 5.0), center, 430, 1, 5.1, (1, 1, 1))

    camera_data = bpy.data.cameras.new("Câmera ortográfica")
    camera_data.type = "ORTHO"
    camera = bpy.data.objects.new("Câmera ortográfica", camera_data)
    bpy.context.collection.objects.link(camera)
    scene.camera = camera

    def view(name, position, target, scale, width=1000, height=620):
        camera.location = position
        aim(camera, target)
        camera_data.ortho_scale = scale
        scene.render.resolution_x = width
        scene.render.resolution_y = height
        scene.render.filepath = str(output / f"{name}.jpg")
        bpy.ops.render.render(write_still=True)

    if panels_only:
        for light in bpy.data.lights:
            light.energy *= 0.4
        hood = (0, -1.42, 0.86)
        strip = area("Faixa de inspeção do capô", (0, 0, 2.50), hood,
                     560, 2.45, 0.20, (1, 1, 1))
        view("09-capo", (0, -4.1, 2.60), hood, 1.86, 1200, 680)
        view("10-capo-obliquo", (1.35, -4.0, 2.0), hood, 1.86, 1200, 680)
        bpy.data.objects.remove(strip, do_unlink=True)
        hatch = (0, 1.75, 0.91)
        area("Faixa de inspeção da tampa", (0, 3.35, 2.28), hatch,
             490, 2.50, 0.18, (1, 1, 1))
        view("11-tampa", (0, 4.6, 1.24), hatch, 1.80, 1200, 680)
        view("12-tampa-obliqua", (1.40, 4.4, 1.52), hatch, 1.80, 1200, 680)
        return

    view("01-frente", (0, -7, 0.80), center, 4.45)
    view("02-lateral", (7, 0, 0.80), center, 4.45)
    view("03-traseira", (0, 7, 0.80), center, 4.45)
    view("04-tres-quartos", (4.8, -6, 3.8), center, 4.45)
    if not orbit:
        return
    view("05-roda", (3, -1.8, 0.76), (0.80, -1.245, 0.34), 1.01, 880, 620)
    view("06-farol", (2.4, -4, 1.9), (0.58, -1.70, 0.82), 0.92, 880, 620)
    view("07-tres-quartos-traseiro", (4.8, 6, 3.8), center, 4.45)
    for step in range(36):
        angle = math.tau * step / 36
        view(f"orbita-{step:02}", (6 * math.sin(angle), -6 * math.cos(angle), 2.35),
             center, 4.45, 600, 380)
    floor.hide_render = True
    view("08-parte-inferior", (3.5, -4, -2.7), (0, 0, 0.60), 4.45)


if __name__ == "__main__":
    arguments = sys.argv[sys.argv.index("--") + 1:]
    source, directory = map(Path, arguments[:2])
    capture(source.resolve(), directory.resolve(), "--orbit" in arguments[2:],
            "--panels-only" in arguments[2:])
