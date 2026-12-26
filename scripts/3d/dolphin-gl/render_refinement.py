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
        for side,label in [(1,"direito"),(-1,"esquerdo")]:
            view(f"01-vidros-{label}", (side*6,0.10,1.40), (0,0.10,1.27), 2.40, 1400, 650)
            view(f"02-lataria-{label}", (side*6,-0.45,1.05), (0,0,0.85), 4.10, 1500, 680)
            view(f"03-vidros-obliquo-{label}", (side*4.8,-2.5,2.05), (side*.66,0.10,1.28), 2.4, 1400, 650)
        view("04-pneu", (3, -1.8, 0.76), (0.80, -1.245, 0.34), 0.83, 1000, 800)
        view("05-pneu-banda", (2.4,-3.1,0.47), (0.79,-1.245,0.31), 0.82, 1200, 820)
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
