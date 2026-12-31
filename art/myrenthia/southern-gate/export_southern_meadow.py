"""Export separate desktop and mobile meadow profiles from the unchanged master."""
import bpy, bmesh, os
D=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=D+'/southern-meadow-master.blend')
ob=bpy.data.objects['Southern meadow visual set']
bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active=ob
kw=dict(export_format='GLB',use_selection=True,export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,export_draco_position_quantization=16,
        export_draco_normal_quantization=12,export_draco_texcoord_quantization=14)
bpy.ops.export_scene.gltf(filepath=D+'/southern-meadow-desktop.glb',**kw)
bm=bmesh.new(); bm.from_mesh(ob.data); bm.faces.ensure_lookup_table()
grass=[f for f in bm.faces if f.material_index>0]
remove=[f for i,f in enumerate(grass) if (i//2)%3!=0]
bmesh.ops.delete(bm,geom=remove,context='FACES'); bm.to_mesh(ob.data); bm.free(); ob.data.update()
for im in list(bpy.data.images):
    if im.type=='IMAGE' and max(im.size)>256:
        im.scale(256,256); im.filepath_raw=D+'/mobile-'+im.name; im.file_format='PNG'; im.save(); im.pack()
bpy.ops.export_scene.gltf(filepath=D+'/southern-meadow-mobile.glb',**kw)
