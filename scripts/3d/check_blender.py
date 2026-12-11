"""Verifica a exportação e a reimportação GLB na cena de fábrica do Blender."""

import json
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy


if not bpy.app.background:
    raise RuntimeError("Execute o diagnóstico com blender --background.")

bpy.ops.wm.read_factory_settings(use_empty=False)

with TemporaryDirectory(prefix="recomendrive-blender-") as directory:
    glb_path = Path(directory) / "diagnostico.glb"
    exported = bpy.ops.export_scene.gltf(filepath=str(glb_path), export_format="GLB")
    if exported != {"FINISHED"}:
        raise RuntimeError(f"A exportação GLB falhou: {exported}")

    bpy.ops.wm.read_factory_settings(use_empty=True)
    imported = bpy.ops.import_scene.gltf(filepath=str(glb_path))
    if imported != {"FINISHED"} or not any(obj.type == "MESH" for obj in bpy.context.scene.objects):
        raise RuntimeError(f"A reimportação GLB não recuperou uma malha: {imported}")

print(json.dumps({
    "blender": bpy.app.version_string,
    "background": bpy.app.background,
    "gltfImport": True,
    "glbExport": True,
}))
