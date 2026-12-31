import bpy,os
from mathutils import Vector
D=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True); scene=bpy.context.scene
bpy.ops.import_scene.gltf(filepath=D+'/southern-gate-desktop-draco.glb')
with bpy.data.libraries.load(D+'/southern-meadow-master.blend',link=False) as (src,dst):
    dst.objects=['Southern meadow visual set']
meadow=dst.objects[0]; bpy.context.collection.objects.link(meadow)
bpy.ops.mesh.primitive_plane_add(size=100,location=(0,-8,-.085))
g=bpy.context.object; m=bpy.data.materials.new('Review earth'); m.diffuse_color=(.18,.14,.09,1); g.data.materials.append(m)
world=bpy.data.worlds.new('Review sky'); world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(.42,.52,.65,1)
world.node_tree.nodes['Background'].inputs[1].default_value=.7; scene.world=world
def aim(o,p): o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.light_add(type='AREA',location=(5,-18,21)); l=bpy.context.object
l.data.energy=14000; l.data.shape='DISK'; l.data.size=14; l.data.color=(1,.82,.62); aim(l,(-2,-2,2))
bpy.ops.object.camera_add(location=(14,-30,16)); cam=bpy.context.object; aim(cam,(-4,-3,3))
cam.data.type='ORTHO'; cam.data.ortho_scale=33; scene.camera=cam
scene.render.engine='CYCLES'; scene.cycles.samples=8; scene.cycles.use_denoising=True
scene.render.resolution_x=1100; scene.render.resolution_y=760; scene.render.resolution_percentage=100
scene.view_settings.view_transform='Filmic'
scene.render.filepath=D+'/southern-gate-meadow-review.png'; bpy.ops.render.render(write_still=True)
