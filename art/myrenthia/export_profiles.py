"""Export from cottage-master.blend in Blender background mode.

The loaded master is modified in memory only. The source file is never saved.
Run deduplicate-glb.mjs on both raw exports afterwards.
"""
import bpy
import os
import tempfile

out = os.environ.get("MYRENTHIA_ART_OUT", os.path.join(os.path.dirname(os.path.abspath(__file__)), "exports"))
os.makedirs(out, exist_ok=True)
asset = max((c for c in bpy.data.collections if c.name.startswith("Cottage | game asset")), key=lambda c: len(c.objects))
for ob in bpy.context.view_layer.objects:
    ob.select_set(False)
for ob in asset.objects:
    ob.select_set(True)
bpy.context.view_layer.objects.active = next(iter(asset.objects))
bpy.ops.export_scene.gltf(filepath=os.path.join(out, "cottage-desktop-raw.glb"),
    export_format="GLB", use_selection=True, export_apply=True, export_yup=True)

for ob in asset.objects:
    if ob.name.startswith("Slate courses"):
        for mod in list(ob.modifiers):
            ob.modifiers.remove(mod)
    else:
        for mod in ob.modifiers:
            if mod.type == "BEVEL":
                mod.segments = 1
shared = None
for mat in bpy.data.materials:
    if mat.name.startswith("Slate tile |") and mat.use_nodes:
        for node in mat.node_tree.nodes:
            if node.type == "TEX_IMAGE" and node.image and "normal" in node.image.name:
                if shared is None:
                    shared = node.image
                else:
                    node.image = shared
with tempfile.TemporaryDirectory() as tmp:
    for im in list(bpy.data.images):
        if im.type == "IMAGE" and im.packed_file and max(im.size) > 256:
            im.scale(256, 256)
            im.filepath_raw = os.path.join(tmp, str(im.as_pointer()) + ".png")
            im.file_format = "PNG"
            im.save()
            im.pack()
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, "cottage-mobile-raw.glb"),
        export_format="GLB", use_selection=True, export_apply=True, export_yup=True)
