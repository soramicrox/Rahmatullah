"""Export the gate and separate approach master as one runtime asset."""
import bpy, os
D=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=D+'/southern-gate-master.blend')
gate=bpy.data.objects['Southern gate visual set']
with bpy.data.libraries.load(D+'/southern-approach-master.blend',link=False) as (src,dst):
    dst.objects=['Southern approach visual set']
approach=dst.objects[0]
bpy.context.collection.objects.link(approach)
# Reuse the gate's material instances to avoid duplicate texture sets.
for slot in approach.material_slots:
    if slot.material:
        name=slot.material.name
        for existing in gate.data.materials:
            if name == existing.name or name.startswith(existing.name+'.'):
                slot.material=existing
                break
bpy.ops.object.select_all(action='DESELECT')
gate.select_set(True); approach.select_set(True); bpy.context.view_layer.objects.active=gate
bpy.ops.object.join()
kw=dict(export_format='GLB',use_selection=True,export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,export_draco_position_quantization=16,
        export_draco_normal_quantization=12,export_draco_texcoord_quantization=14)
bpy.ops.export_scene.gltf(filepath=D+'/southern-gate-desktop-draco.glb',**kw)
for im in list(bpy.data.images):
    if im.type=='IMAGE' and max(im.size)>256:
        im.scale(256,256); im.filepath_raw=D+'/small-'+im.name; im.file_format='PNG'; im.save(); im.pack()
bpy.ops.export_scene.gltf(filepath=D+'/southern-gate-mobile-draco.glb',**kw)
