"""Inspect a static GLB in a fresh background Blender process."""

import hashlib
import json
from pathlib import Path
import sys

import bpy
from mathutils import Vector


def inspect(source):
    if not bpy.app.background:
        raise RuntimeError("Execute a inspeção com blender --background.")

    with source.open("rb") as stream:
        if stream.read(4) != b"glTF":
            raise ValueError("A inspeção exige um arquivo GLB.")
        stream.seek(0)
        digest = hashlib.file_digest(stream, "sha256").hexdigest()

    bpy.ops.wm.read_factory_settings(use_empty=True)
    imported = bpy.ops.import_scene.gltf(filepath=str(source))
    if imported != {"FINISHED"}:
        raise RuntimeError(f"A importação GLB falhou: {imported}")

    graph = bpy.context.evaluated_depsgraph_get()
    minimum = [float("inf")] * 3
    maximum = [float("-inf")] * 3
    triangles = 0
    meshes = 0
    for instance in graph.object_instances:
        obj = instance.object
        if obj.type != "MESH" or obj.hide_render:
            continue
        mesh = obj.data
        mesh.calc_loop_triangles()
        triangles += len(mesh.loop_triangles)
        meshes += 1
        for vertex in mesh.vertices:
            point = instance.matrix_world @ vertex.co
            for axis in range(3):
                minimum[axis] = min(minimum[axis], point[axis])
                maximum[axis] = max(maximum[axis], point[axis])
    if triangles == 0:
        raise ValueError("GLB sem triângulos na cena importada")

    return {
        "file": source.name,
        "sha256": digest,
        "bytes": source.stat().st_size,
        "blender": bpy.app.version_string,
        "mesh_instances": meshes,
        "triangles": triangles,
        "bounds_min_xyz": minimum,
        "bounds_max_xyz": maximum,
        "size_xyz": list(Vector(maximum) - Vector(minimum)),
        "materials": len(bpy.data.materials),
        "images": [
            {"name": image.name, "size": list(image.size), "packed": bool(image.packed_file)}
            for image in bpy.data.images
        ],
    }


if __name__ == "__main__":
    source, output = map(Path, sys.argv[sys.argv.index("--") + 1:])
    report = inspect(source)
    with output.open("x", encoding="utf-8") as stream:
        json.dump(report, stream, indent=2, ensure_ascii=False)
        stream.write("\n")
