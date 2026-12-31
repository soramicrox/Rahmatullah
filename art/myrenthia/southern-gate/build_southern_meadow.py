"""Build the southern gate meadow master and Draco delivery mesh in Blender 3.6."""
import bpy, os, math, random, struct, zlib
import numpy as np
from mathutils import Vector, noise
D=os.path.dirname(os.path.abspath(__file__))
R=random.Random(81); rng=np.random.default_rng(81)
bpy.ops.wm.read_factory_settings(use_empty=True)
N=512
u,v=np.meshgrid(np.arange(N)/N,np.arange(N)/N)
def tile(n):
    g=rng.random((n,n)); xx=u*n; yy=v*n
    ix=xx.astype(int); iy=yy.astype(int)
    tx=xx-ix; ty=yy-iy; tx=tx*tx*(3-2*tx); ty=ty*ty*(3-2*ty)
    return (g[iy%n,ix%n]*(1-tx)+g[iy%n,(ix+1)%n]*tx)*(1-ty)+(g[(iy+1)%n,ix%n]*(1-tx)+g[(iy+1)%n,(ix+1)%n]*tx)*ty
broad=tile(5)*.65+tile(11)*.35
fine=tile(46)*.42+tile(97)*.28+tile(193)*.18+rng.random((N,N))*.12
dry=np.clip((broad-.48)*3.8,0,1)
grain=(fine-.5)*52
base=np.stack([73+dry*29+grain,82+dry*9+grain,48+dry*13+grain*.72],axis=2)
# Sparse mineral grains and fine grass streaks, wrapped at the tile borders.
height=fine*.48+broad*.35
for i in range(18000):
    x=R.randrange(N); y=R.randrange(N); val=R.uniform(-14,19)
    length=R.choice([1,1,2,3,4]); dx=R.choice([-1,0,1])
    for k in range(length):
        xx=(x+dx*k)%N; yy=(y+k)%N
        base[yy,xx,:]+=val; height[yy,xx]+=val*.002
def png(path,arr):
    arr=np.clip(arr,0,255).astype(np.uint8); h,w=arr.shape[:2]
    raw=b''.join(bytes([0])+row.tobytes() for row in arr)
    def chunk(t,d): return struct.pack('!I',len(d))+t+d+struct.pack('!I',zlib.crc32(t+d)&0xffffffff)
    with open(path,'wb') as f: f.write(bytes.fromhex('89504e470d0a1a0a')+chunk(b'IHDR',struct.pack('!2I5B',w,h,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(raw,6))+chunk(b'IEND',b''))
png(D+'/meadow-color.png',base)
dx=(np.roll(height,1,1)-np.roll(height,-1,1))*3
dy=(np.roll(height,1,0)-np.roll(height,-1,0))*3
norm=np.stack([dx,dy,np.ones_like(dx)],2); norm/=np.linalg.norm(norm,axis=2)[:,:,None]
png(D+'/meadow-normal.png',(norm*.5+.5)*255)
def material(n,c):
    m=bpy.data.materials.new(n); m.diffuse_color=(*c,1); m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value=(*c,1); p.inputs['Roughness'].default_value=.94
    return m
earth=material('Meadow soil and turf',(.13,.16,.07))
nt=earth.node_tree; p=nt.nodes.get('Principled BSDF')
for path,normal in [('meadow-color.png',False),('meadow-normal.png',True)]:
    im=bpy.data.images.load(D+'/'+path)
    if normal: im.colorspace_settings.name='Non-Color'
    im.pack(); t=nt.nodes.new('ShaderNodeTexImage'); t.image=im
    if normal:
        n=nt.nodes.new('ShaderNodeNormalMap'); n.inputs['Strength'].default_value=.7
        nt.links.new(t.outputs['Color'],n.inputs['Color']); nt.links.new(n.outputs['Normal'],p.inputs['Normal'])
    else: nt.links.new(t.outputs['Color'],p.inputs['Base Color'])
grasses=[material('Grass olive',(.15,.20,.075)),material('Grass straw',(.24,.23,.10)),material('Grass shade',(.085,.13,.045))]
V=[]; F=[]; MI=[]; UV=[]
def add(v,f,m):
    k=len(V); V.extend(v); F.extend([tuple(k+j for j in face) for face in f]); MI.extend([m]*len(f))
def smooth(t):
    t=max(0,min(1,t)); return t*t*(3-2*t)
def elev(x,y):
    edge=min(abs(x)-5.8,24-abs(x),-1.8-y,y+40)
    fade=smooth(edge/2.2)
    n=noise.fractal(Vector((x*.22,y*.22,2.4)),1.0,2.0,4)
    return -.095+fade*(.12+.075*n)
for side in [-1,1]:
    nx=44; ny=92
    vv=[]
    for j in range(ny+1):
        y=-40+j*38.2/ny
        for i in range(nx+1):
            x=side*(5.8+i*18.2/nx); vv.append((x,y,elev(x,y)))
    ff=[]
    for j in range(ny):
        for i in range(nx):
            a=j*(nx+1)+i
            f=(a,a+1,a+nx+2,a+nx+1)
            ff.append(f if side>0 else tuple(reversed(f)))
    add(vv,ff,0)
# Bent tapered blades grow in irregular clusters away from the paving.
for side in [-1,1]:
    for i in range(1050):
        x=side*R.uniform(7.5,22.2); y=R.uniform(-37.6,-4.2); z=elev(x,y)-.015
        patch=noise.noise(Vector((x*.37,y*.37,7)))
        if patch<-.25: continue
        for k in range(R.randint(4,7)):
            a=R.random()*math.tau; dx=math.cos(a); dy=math.sin(a)
            h=R.uniform(.09,.30); w=R.uniform(.013,.026); lean=R.uniform(.04,.15)
            xx=x+R.uniform(-.07,.07); yy=y+R.uniform(-.07,.07)
            add([(xx-dy*w,yy+dx*w,z),(xx+dy*w,yy-dx*w,z),
                 (xx+dx*lean*.4+dy*w*.4,yy+dy*lean*.4-dx*w*.4,z+h*.62),
                 (xx+dx*lean*.4-dy*w*.4,yy+dy*lean*.4+dx*w*.4,z+h*.62),
                 (xx+dx*lean,yy+dy*lean,z+h)],[(0,1,2,3),(3,2,4)],R.choice([1,1,1,2,3]))
me=bpy.data.meshes.new('Sculpted meadow surface and grasses'); me.from_pydata(V,[],F); me.update()
ob=bpy.data.objects.new('Southern meadow visual set',me); bpy.context.collection.objects.link(ob)
for m in [earth]+grasses: me.materials.append(m)
for p,i in zip(me.polygons,MI): p.material_index=i; p.use_smooth=(i==0)
uv=me.uv_layers.new(name='SurfaceUV')
for p in me.polygons:
    for li in p.loop_indices:
        q=me.vertices[me.loops[li].vertex_index].co; uv.data[li].uv=(q.x/5,q.y/5)
bpy.context.view_layer.objects.active=ob; ob.select_set(True)
bpy.ops.wm.save_as_mainfile(filepath=D+'/southern-meadow-master.blend',compress=True)
bpy.ops.export_scene.gltf(filepath=D+'/southern-meadow.glb',export_format='GLB',use_selection=True,
    export_draco_mesh_compression_enable=True,export_draco_mesh_compression_level=6,
    export_draco_position_quantization=16,export_draco_normal_quantization=12,export_draco_texcoord_quantization=14)
