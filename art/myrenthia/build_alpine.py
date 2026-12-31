"""Build a fractured alpine massif. Run with Blender 3.6 in background mode."""
import bpy, math, os
import numpy as np
from mathutils import Vector

OUT = os.environ.get("MYRENTHIA_ART_OUT", os.path.join(os.path.dirname(os.path.abspath(__file__)), "exports"))
os.makedirs(OUT, exist_ok=True)
bpy.ops.object.select_all(action='DESELECT')
scene = bpy.data.scenes.new("Myrenthia | Alpine studio")
bpy.context.window.scene = scene
asset = bpy.data.collections.new("Alpine massif")
scene.collection.children.link(asset)
studio = bpy.data.collections.new("Studio")
scene.collection.children.link(studio)

def smooth(x):
    x = np.clip(x, 0, 1)
    return x*x*(3-2*x)

def noise(x, y, seed):
    ix = np.floor(x).astype(np.int64); iy = np.floor(y).astype(np.int64)
    u = smooth(x-ix); v = smooth(y-iy)
    def h(a,b):
        n = (a*374761393 + b*668265263 + seed*1442695041) & 0xffffffff
        n = ((n ^ (n >> 13))*1274126177) & 0xffffffff
        return ((n ^ (n >> 16)) & 0xffffffff) / 4294967295.0
    return ((1-u)*h(ix,iy)+u*h(ix+1,iy))*(1-v)+((1-u)*h(ix,iy+1)+u*h(ix+1,iy+1))*v

def fbm(x,y,seed):
    return (noise(x,y,seed)*.53 + noise(x*2.03,y*2.03,seed+1)*.26 +
            noise(x*4.11,y*4.11,seed+2)*.14 + noise(x*8.27,y*8.27,seed+3)*.07)

def terrain(x,y):
    xx=x+(fbm(x*3+5,y*3-8,21)-.5)*.20
    yy=y+(fbm(x*3-4,y*3+2,35)-.5)*.19
    edge=smooth((1-np.sqrt(x*x+y*y))*3.4)
    ridges=[
        [(-.70,.00,.24),(-.40,.10,.82),(-.18,.16,.57),(.04,.12,1.0),(.23,.03,.65),(.43,-.04,.85),(.68,-.19,.23)],
        [(-.40,.10,.82),(-.34,-.19,.53),(-.57,-.48,.16)],
        [(.04,.12,1.0),(-.03,-.19,.63),(.12,-.42,.35),(.04,-.70,.10)],
        [(.43,-.04,.85),(.48,-.30,.48),(.65,-.48,.14)],
        [(.04,.12,1.0),(.18,.40,.59),(.06,.70,.16)],
    ]
    mass=np.zeros_like(x)
    for line in ridges:
        for (ax,ay,ah),(bx,by,bh) in zip(line,line[1:]):
            vx=bx-ax; vy=by-ay
            t=np.clip(((xx-ax)*vx+(yy-ay)*vy)/(vx*vx+vy*vy),0,1)
            d=np.sqrt((xx-ax-t*vx)**2+(yy-ay-t*vy)**2)
            crest=ah+(bh-ah)*t
            mass=np.maximum(mass,crest*np.maximum(0,1-d/.56)**1.38)
    foothill=np.maximum(0,1-np.sqrt(xx*xx+yy*yy))**1.7*.15
    rid=1-np.abs(2*fbm(xx*9,yy*9,74)-1)
    fine=1-np.abs(2*fbm(xx*29,yy*29,91)-1)
    gullies=(fine-.70)*.065
    return np.maximum(0,(mass*(.70+.30*rid)+foothill+edge*gullies)*edge)

axis=np.linspace(-1,1,513)
gx,gy=np.meshgrid(axis,axis)
HEIGHT_SCALE=72.0/float(terrain(gx,gy).max())

def mesh_at(name,n,material):
    axis=np.linspace(-1,1,n); x,y=np.meshgrid(axis,axis)
    h=terrain(x,y)*HEIGHT_SCALE
    verts=np.stack((x*50,y*50,h),axis=-1).reshape(-1,3)
    a=(np.arange(n-1)[:,None]*n+np.arange(n-1)[None,:]).ravel()
    faces=np.stack((a,a+1,a+n+1,a+n),axis=1)
    me=bpy.data.meshes.new(name)
    me.vertices.add(len(verts)); me.vertices.foreach_set("co",verts.astype(np.float32).ravel())
    me.loops.add(len(faces)*4); me.loops.foreach_set("vertex_index",faces.astype(np.int32).ravel())
    me.polygons.add(len(faces))
    me.polygons.foreach_set("loop_start",np.arange(len(faces),dtype=np.int32)*4)
    me.polygons.foreach_set("loop_total",np.full(len(faces),4,dtype=np.int32))
    me.polygons.foreach_set("use_smooth",np.ones(len(faces),dtype=bool))
    me.update()
    uv=me.uv_layers.new(name="UVMap")
    uvco=np.stack(((x.ravel()+1)*.5,(y.ravel()+1)*.5),axis=1)
    uv.data.foreach_set("uv",uvco[faces.ravel()].astype(np.float32).ravel())
    ob=bpy.data.objects.new(name,me); asset.objects.link(ob); me.materials.append(material)
    return ob

def packed_image(name,arr,noncolor=False):
    n=arr.shape[0]; im=bpy.data.images.new(name,width=n,height=n,alpha=True)
    if noncolor: im.colorspace_settings.name="Non-Color"
    rgba=np.ones((n,n,4),dtype=np.float32); rgba[:,:,:3]=np.clip(arr,0,1)
    im.pixels.foreach_set(rgba.ravel()); im.pack()
    return im

def make_material():
    n=1024; axis=np.linspace(-1,1,n); x,y=np.meshgrid(axis,axis)
    h=terrain(x,y)*HEIGHT_SCALE
    dy,dx=np.gradient(h,100/(n-1)); slope=np.sqrt(dx*dx+dy*dy)
    broad=fbm(x*15,y*15,121)
    grit=fbm(x*155,y*155,144)
    grain=np.random.default_rng(97).random((n,n))
    strata=np.sin((h*.74+x*3+broad*1.8)*math.tau)*.5+.5
    rock=np.stack((.26+.10*broad,.245+.095*broad,.22+.085*broad),axis=-1)
    rock*=((.73+.22*grit+.10*grain+.12*strata)[:,:,None])
    grass=np.stack((.07+.065*grit,.105+.095*broad,.038+.035*grit),axis=-1)
    grassmask=(1-smooth((h-16)/15))*(1-smooth((slope-.62)/.60))
    col=rock*(1-grassmask[:,:,None])+grass*grassmask[:,:,None]
    snow=smooth((h-(43+(broad-.5)*12+slope*2.5))/5)
    snow*=1-smooth((slope-1.3)/1.8)*.55
    snowcol=np.stack((.66+grit*.10,.70+grit*.10,.72+grit*.10),axis=-1)
    col=col*(1-snow[:,:,None])+snowcol*snow[:,:,None]
    micro=grit*.42+grain*.12+strata*.18
    nx=(np.roll(micro,1,1)-np.roll(micro,-1,1))*.75
    ny=(np.roll(micro,1,0)-np.roll(micro,-1,0))*.75
    normal=np.stack((nx,ny,np.ones_like(nx)),axis=-1)
    normal/=np.linalg.norm(normal,axis=-1)[:,:,None]
    albedo=packed_image("Alpine geology | albedo",col)
    normal=packed_image("Alpine geology | normal",normal*.5+.5,True)
    mat=bpy.data.materials.new("Alpine geology"); mat.use_nodes=True
    nt=mat.node_tree; bs=nt.nodes.get("Principled BSDF")
    bs.inputs["Roughness"].default_value=.94
    tex=nt.nodes.new("ShaderNodeTexImage"); tex.image=albedo
    nt.links.new(tex.outputs["Color"],bs.inputs["Base Color"])
    texn=nt.nodes.new("ShaderNodeTexImage"); texn.image=normal
    norm=nt.nodes.new("ShaderNodeNormalMap"); norm.inputs["Strength"].default_value=.7
    nt.links.new(texn.outputs["Color"],norm.inputs["Color"])
    nt.links.new(norm.outputs["Normal"],bs.inputs["Normal"])
    return mat,albedo,normal

mat,albedo,normal=make_material()
master=mesh_at("Alpine massif master",385,mat)

def obj(name,data,loc):
    ob=bpy.data.objects.new(name,data); studio.objects.link(ob); ob.location=loc; return ob
def aim(ob,at):
    ob.rotation_euler=(Vector(at)-ob.location).to_track_quat("-Z","Y").to_euler()
cam=obj("Review camera",bpy.data.cameras.new("Review camera"),(115,-158,101))
cam.data.type="ORTHO"; cam.data.ortho_scale=149; aim(cam,(0,0,23)); scene.camera=cam
sun=obj("Sun",bpy.data.lights.new("Sun","SUN"),(30,-50,90))
sun.data.energy=3.1; sun.data.angle=.12; sun.data.color=(1,.84,.68); aim(sun,(0,0,0))
world=bpy.data.worlds.new("Alpine sky"); world.use_nodes=True
world.node_tree.nodes["Background"].inputs["Color"].default_value=(.42,.55,.75,1)
world.node_tree.nodes["Background"].inputs["Strength"].default_value=.5; scene.world=world
scene.render.engine="CYCLES"; scene.cycles.samples=8; scene.cycles.use_denoising=True
scene.render.resolution_x=900; scene.render.resolution_y=720; scene.render.resolution_percentage=80
scene.view_settings.view_transform="Filmic"; scene.view_settings.look="Medium High Contrast"
scene.render.image_settings.file_format="PNG"
scene.render.filepath=os.path.join(OUT,"alpine-master-review.png")
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT,"alpine-master.blend"),copy=True,compress=True)
bpy.ops.render.render(write_still=True)
# Export from the same height function and material, without modifying the saved master.
master.hide_render=True
for profile,n,res in [("desktop",257,1024),("mobile",193,512)]:
    ob=mesh_at("Alpine massif "+profile,n,mat)
    if res!=1024:
        for im in (normal,):
            im.scale(res,res)
            im.filepath_raw=os.path.join(OUT,im.name.split(" | ")[-1]+"-mobile.png")
            im.file_format="PNG"; im.save(); im.pack()
    for item in bpy.context.view_layer.objects: item.select_set(False)
    ob.select_set(True); bpy.context.view_layer.objects.active=ob
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,"alpine-"+profile+".glb"),
        export_format="GLB",use_selection=True,export_apply=True,export_yup=True)
    scene.render.filepath=os.path.join(OUT,"alpine-"+profile+"-review.png")
    bpy.ops.render.render(write_still=True)
    ob.hide_render=True
