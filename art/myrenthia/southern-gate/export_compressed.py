import bpy,os
D=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=D+'/southern-gate-master.blend')
ob=bpy.data.objects['Southern gate visual set']
bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active=ob
kw=dict(export_format='GLB',use_selection=True,export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,export_draco_position_quantization=16,
        export_draco_normal_quantization=12,export_draco_texcoord_quantization=14)
bpy.ops.export_scene.gltf(filepath=D+'/southern-gate-desktop-draco.glb',**kw)
for im in list(bpy.data.images):
    if im.type=='IMAGE' and max(im.size)>256:
        im.scale(256,256); im.filepath_raw=D+'/small-'+im.name; im.file_format='PNG'; im.save(); im.pack()
bpy.ops.export_scene.gltf(filepath=D+'/southern-gate-mobile-draco.glb',**kw)
