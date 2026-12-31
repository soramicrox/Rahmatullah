"""Build a separate southern approach master. Run beside southern-gate-master.blend."""
import bpy, os, math, random
from mathutils import Vector
D=os.path.dirname(os.path.abspath(__file__))
R=random.Random(312)
bpy.ops.wm.read_factory_settings(use_empty=True)
with bpy.data.libraries.load(D+'/southern-gate-master.blend',link=False) as (src,dst):
    dst.materials=[n for n in src.materials if n in ['Warm weathered limestone','Deep mortar and shadow','Dressed pale stone']]
materials=list(dst.materials)
stone=next(m for m in materials if m.name.startswith('Warm'))
dark=next(m for m in materials if m.name.startswith('Deep'))
cap=next(m for m in materials if m.name.startswith('Dressed'))
V=[]; F=[]; M=[]
mats=[stone,dark,cap]
def poly(v,f,m):
    k=len(V); V.extend(v); F.extend([tuple(k+i for i in face) for face in f]); M.extend([mats.index(m)]*len(f))
def slab(x,y,z,w,d,h,m,chip=.045):
    a=w/2; b=d/2
    c=[min(a*.4,b*.4,chip*R.uniform(.6,1.5)) for _ in range(4)]
    xy=[(-a+c[0],-b),(a-c[1],-b),(a,-b+c[1]),(a,b-c[2]),(a-c[2],b),(-a+c[3],b),(-a,b-c[3]),(-a,-b+c[0])]
    v=[(x+u,y+v,z+t) for t in [0,h] for u,v in xy]
    poly(v,[tuple(reversed(range(8))),tuple(range(8,16))]+[(i,(i+1)%8,(i+1)%8+8,i+8) for i in range(8)],m)
# A recessed continuous bed keeps the joints dark.
slab(0,-5.7,.015,9.3,12.0,.035,dark,.02)
for row in range(25):
    y=.15-(row+.5)*.475
    x=-4.28
    while x<4.25:
        w=min(R.uniform(.43,.77),4.28-x)
        if w>.04:
            slab(x+w/2,y,.05,w-.018,.458,R.uniform(.05,.075),cap if R.random()<.20 else stone,.052)
        x+=w
# Bonded masonry and projecting coping along the existing bridge edges.
for x in [-4.65,4.65]:
    slab(x,-5.75,.01,.61,12.0,.15,dark,.04)
    for row in range(3):
        y=.23
        while y>-11.73:
            d=min(R.uniform(.72,1.12),y+11.73)
            if d>.04: slab(x,y-d/2,.16+row*.25,.53,d-.015,.235,cap if R.random()<.12 else stone,.035)
            y-=d
    for j in range(13):
        slab(x,.27-(j+.5)*.925,.91,.69,.91,.16,cap,.048)
    for y in [.05,-11.45]:
        slab(x,y,.15,.81,.82,.94,stone,.055)
        slab(x,y,1.09,.91,.92,.17,cap,.06)
me=bpy.data.meshes.new('Southern approach masonry'); me.from_pydata(V,[],F); me.update()
ob=bpy.data.objects.new('Southern approach visual set',me); bpy.context.collection.objects.link(ob)
for m in mats: me.materials.append(m)
for p,i in zip(me.polygons,M): p.material_index=i
bpy.context.view_layer.objects.active=ob; ob.select_set(True)
mod=ob.modifiers.new('Worn edges','BEVEL'); mod.width=.012; mod.segments=2; mod.limit_method='ANGLE'
bpy.ops.object.modifier_apply(modifier=mod.name)
me=ob.data; uv=me.uv_layers.new(name='SurfaceUV')
for p in me.polygons:
    axis=max(range(3),key=lambda i:abs(p.normal[i])); ax=[i for i in range(3) if i!=axis]
    for li in p.loop_indices:
        v=me.vertices[me.loops[li].vertex_index].co
        uv.data[li].uv=(v[ax[0]]/1.45,v[ax[1]]/1.45)
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=D+'/southern-approach-master.blend',compress=True)
