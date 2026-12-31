"""Southern Gate visual set. Blender 3.6+; exports never modify existing masters."""
import bpy, math, random, os, struct, zlib
from mathutils import Vector
import numpy as np
D=os.path.dirname(os.path.abspath(__file__)); R=random.Random(702)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
def mat(n,c,rough=.85,metal=0):
    m=bpy.data.materials.new(n); m.diffuse_color=(*c,1); m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*c,1); p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal
    return m
stone=mat('Warm weathered limestone',(.30,.265,.21))
dark=mat('Deep mortar and shadow',(.105,.095,.078))
cap=mat('Dressed pale stone',(.39,.35,.28))
slate=mat('Blue slate',(.075,.10,.12),.72)
rock=mat('Lichen rock',(.18,.19,.14))
soil=mat('Road earth',(.18,.14,.09))
leaf=mat('Olive leaf',(.12,.19,.055))
bark=mat('Weathered bark',(.12,.075,.038))
cloth=mat('Kingdom indigo woven cloth',(.036,.075,.11),.88)
gilt=mat('Aged ochre embroidery',(.44,.28,.095),.53,.35)
mats=[stone,dark,cap,slate,rock,soil,leaf,bark,cloth,gilt]
# Periodic, multi-scale weathering and tangent-space normal maps, packed into master.
N=512; yy,xx=np.mgrid[0:N,0:N].astype(float)/N; nr=np.random.default_rng(20)
grain=nr.normal(0,.035,(N,N))
for freq,amp in [(2,.15),(5,.11),(11,.08),(23,.052),(47,.035),(97,.022)]:
    for _ in range(4):
        a=int(nr.integers(1,freq+1)); b=int(nr.integers(1,freq+1))
        grain+=amp*.25*np.sin(math.tau*(xx*a+yy*b)+nr.random()*6.28)
def png(path,arr):
    arr=np.clip(arr,0,255).astype('uint8')
    def ch(t,d): return struct.pack('!I',len(d))+t+d+struct.pack('!I',zlib.crc32(t+d)&0xffffffff)
    raw=b''.join(b'\0'+row.tobytes() for row in arr)
    open(path,'wb').write(b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',struct.pack('!2I5B',N,N,8,2,0,0,0))+ch(b'IDAT',zlib.compress(raw,9))+ch(b'IEND',b''))
def srgb(x): return 1.055*np.maximum(x,0)**(1/2.4)-.055
dx=(np.roll(grain,1,1)-np.roll(grain,-1,1))*2.8
dy=(np.roll(grain,1,0)-np.roll(grain,-1,0))*2.8
normal=np.stack([dx,dy,np.ones_like(dx)],2); normal/=np.linalg.norm(normal,axis=2)[:,:,None]
png(D+'/gate-normal.png',(normal*.5+.5)*255)
ni=bpy.data.images.load(D+'/gate-normal.png'); ni.colorspace_settings.name='Non-Color'; ni.pack()
for i,m in enumerate(mats):
    base=np.array(m.diffuse_color[:3]); h=grain
    if m==bark: h=grain+.16*np.sin(math.tau*(xx*31+np.sin(math.tau*yy*3)*.3))
    png(D+'/gate-color-'+str(i)+'.png',srgb(base[None,None,:]*(1+h[:,:,None]))*255)
    im=bpy.data.images.load(D+'/gate-color-'+str(i)+'.png'); im.pack()
    nt=m.node_tree; p=nt.nodes.get('Principled BSDF')
    t=nt.nodes.new('ShaderNodeTexImage'); t.image=im; nt.links.new(t.outputs['Color'],p.inputs['Base Color'])
    t=nt.nodes.new('ShaderNodeTexImage'); t.image=ni
    nm=nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value=.55
    nt.links.new(t.outputs['Color'],nm.inputs['Color']); nt.links.new(nm.outputs['Normal'],p.inputs['Normal'])
V=[]; F=[]; M=[]
def poly(v,f,m):
    k=len(V); V.extend([tuple(p) for p in v]); F.extend([tuple(k+i for i in q) for q in f]); M.extend([mats.index(m)]*len(f))
def box(c,d,m):
    x,y,z=c; a,b,h=[s/2 for s in d]
    v=[(x+u*a,y+v*b,z+w*h) for w in [-1,1] for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    poly(v,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m)
def archpiece(cx,cy,base,ri,ro,a,b,depth,m):
    v=[]
    for y in [cy-depth/2,cy+depth/2]:
        for r,t in [(ri,a),(ro,a),(ro,b),(ri,b)]:
            v.append((cx+r*math.cos(t),y,base+r*math.sin(t)))
    poly(v,[(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],m)
def wedge(cx,cy,z0,z1,ri,ro,a,b,m,steps=3,rt=None):
    rt=ro if rt is None else rt
    v=[]
    for z,r in [(z0,ri),(z0,ro),(z1,min(ri,max(.001,rt-.07)) if rt<ro else ri),(z1,rt)]:
        for j in range(steps+1):
            t=a+(b-a)*j/steps; v.append((cx+r*math.cos(t),cy+r*math.sin(t),z))
    n=steps+1; f=[]
    for j in range(steps):
        f.extend([(j,j+1,n+j+1,n+j),(n+j,n+j+1,3*n+j+1,3*n+j),
                  (2*n+j,3*n+j,3*n+j+1,2*n+j+1),(j,2*n+j,2*n+j+1,j+1)])
    f.extend([(0,n,3*n,2*n),(steps,2*n+steps,3*n+steps,n+steps)])
    poly(v,f,m)
# Masonry facing follows the existing wall, with a real open arch in the visual set.
for side in [-1,1]:
    x0,x1=(-20,-5.0) if side<0 else (5.0,20)
    box(((x0+x1)/2,-.12,2),(x1-x0,.24,4),dark)
    for row in range(12):
        z=.18+row*.32; x=x0
        while x<x1-.03:
            w=min(R.uniform(.66,1.35),x1-x)
            if w>.03: box((x+w/2,-.29-R.uniform(0,.025),z),(w-.025,.22,.295),cap if R.random()<.075 else stone)
            x+=w
    box(((x0+x1)/2,-.35,3.91),(x1-x0,.42,.17),cap)
# Gatehouse piers and radial arch stones.
for x in [-3.85,3.85]:
    box((x,-.63,2.6),(2.22,.84,5.2),dark)
    for row in range(16):
        z=.16+row*.325
        for k in range(2):
            box((x+(k-.5)*1.09,-1.08,z),(1.06,.34,.303),stone if row%4 else cap)
    box((x,-.76,.19),(2.55,1.3,.38),cap)
    box((x,-.76,5.16),(2.5,1.25,.22),cap)
for j in range(17):
    a=j*math.pi/17+.004; b=(j+1)*math.pi/17-.004
    archpiece(0,-.96,2.62,2.65,3.34,a,b,.72,cap if j==8 else stone)
# Continuous dressed spandrel behind the radial stonework.
for j in range(32):
    a=j*math.pi/32; b=(j+1)*math.pi/32
    xa,za=3.31*math.cos(a),2.62+3.31*math.sin(a)
    xb,zb=3.31*math.cos(b),2.62+3.31*math.sin(b)
    poly([(xa,-.94,za),(xb,-.94,zb),(xb,-.94,6.08),(xa,-.94,6.08),
          (xa,-.24,za),(xb,-.24,zb),(xb,-.24,6.08),(xa,-.24,6.08)],
         [(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],stone)
# Spandrels and upper cornice.
box((0,-.66,5.80),(10.15,1.00,.63),stone)
box((0,-.68,6.16),(10.55,1.14,.20),cap)
for x in np.arange(-4.65,4.8,1.4):
    box((float(x),-.69,6.52),(.76,.9,.55),stone)
    box((float(x),-.69,6.82),(.88,1.0,.12),cap)
# Shallow architectural pilasters and carved drip courses.
for x in [-18,-15.5,-7.2,7.2,12.3,17.5]:
    box((x,-.43,.20),(1.0,.55,.4),cap)
    for j in range(11):
        box((x,-.43,.49+j*.31),(.62,.43,.295),stone if j%4 else cap)
    box((x,-.47,3.92),(.87,.60,.18),cap)
# Curved heraldic cloth on the two gatehouse piers.
for cx in [-3.85,3.85]:
    vv=[]; ff=[]; cols=10; rows=20
    for j in range(rows+1):
        t=j/rows
        for i in range(cols+1):
            u=i/cols
            z=4.78-t*3.14 + (t**12)*(.24*(1-abs(2*u-1)))
            vv.append((cx+(u-.5)*.78,-1.32-.10*math.sin(t*6+u*3)*t,z))
    for j in range(rows):
        for i in range(cols):
            k=j*(cols+1)+i; ff.append((k,k+1,k+cols+2,k+cols+1))
    poly(vv,ff,cloth)
    box((cx,-1.36,4.81),(.99,.13,.10),gilt)
    # A simple diamond and paired bands identify the kingdom.
    poly([(cx,-1.46,4.14),(cx+.19,-1.46,3.80),(cx,-1.46,3.46),(cx-.19,-1.46,3.80)],
         [(0,1,2,3)],gilt)
    for z in [2.02,2.13]:
        box((cx,-1.41,z),(.69,.035,.035),gilt)
# Attached round watchtower, staggered radial masonry and a tiled roof.
cx,cy=-11.6,-3.05
wedge(cx,cy,-1.15,-.55,.15,2.62,0,math.tau,cap,32)
for row in range(22):
    z0=-.55+row*.31; z1=z0+.293
    r=2.42-(row/22)*.18
    for j in range(18):
        a=(j+(row%2)*.5)*math.tau/18
        # Narrow glazed recesses are decorative architectural openings.
        if False: continue
        wedge(cx,cy,z0,z1,1.85,r,a+.004,a+math.tau/18-.004,stone,2)
for z,r in [(0,2.52),(3.65,2.45),(5.95,2.53),(6.22,2.63)]:
    wedge(cx,cy,z,z+.15,1.82,r,0,math.tau,cap,32)
# Belfry-like open upper storey with stone piers and a slate cap.
for j in range(8):
    a=j*math.tau/8
    wedge(cx,cy,6.36,7.48,1.83,2.35,a-.17,a+.17,stone,3)
wedge(cx,cy,7.45,7.65,1.65,2.61,0,math.tau,cap,32)
for row in range(10):
    z0=7.64+row*.25; z1=z0+.27
    r0=2.62*(1-row/10)**.9; r1=2.62*(1-(row+1)/10)**.9
    count=max(6,round(22*(1-row/10)))
    for j in range(count):
        a=(j+(row%2)*.5)*math.tau/count
        wedge(cx,cy,z0,z1,max(.001,r0-.10),r0,a+.002,a+math.tau/count-.002,slate,2,max(.008,r1))
# Dressed surround and dark inset for the tower's exterior slit.
box((cx,cy-2.34,4.48),(.28,.10,.93),dark)
for xx in [-.23,.23]: box((cx+xx,cy-2.37,4.48),(.16,.20,1.06),cap)
box((cx,cy-2.39,3.95),(.64,.24,.15),cap)
box((cx,cy-2.39,5.03),(.64,.24,.15),cap)
# Approach paving, stopping at the existing bridge.
for row in range(27):
    y=-12.3-row*.55
    for col in range(11):
        x=(col-5)*.65+(row%2)*.16
        if col in [0,10] and R.random()<.22: continue
        box((x,y,.015+R.uniform(0,.008)),(.625,.523,.055),stone if R.random()<.88 else cap)
# Natural fractured rocks, irregular stratified surfaces.
for side in [-1,1]:
    for i in range(14):
        x=side*R.uniform(8,19); y=R.uniform(-26,-15)
        sx=R.uniform(.35,1.4); sy=R.uniform(.4,1.15); sz=R.uniform(.25,.95)
        v=[]; n=13
        for row,(z,rad) in enumerate([(-.18,.82),(.08,1),(.30,.94),(.54,.76),(.75,.51),(.87,.20)]):
            for j in range(n):
                a=j*math.tau/n; q=R.uniform(.79,1.16)*rad
                v.append((x+math.cos(a)*sx*q,y+math.sin(a)*sy*q,sz*(z+R.uniform(-.07,.07))))
        f=[]
        for k in range(5):
            for j in range(n):
                a=k*n+j; b=k*n+(j+1)%n
                f.extend([(a,b,b+n),(a,b+n,a+n)])
        f.append(tuple(range(5*n,6*n))); poly(v,f,rock)
# Botanical shrubs with individually shaped leaves and tapering stems.
def stem(a,b,r):
    d=(b-a).normalized(); u=d.cross(Vector((0,0,1)))
    if u.length<.01: u=d.cross(Vector((1,0,0)))
    u.normalize(); v=d.cross(u).normalized(); pts=[]
    for p,rr in [(a,r),(b,r*.30)]:
        for j in range(5): pts.append(p+(u*math.cos(j*math.tau/5)+v*math.sin(j*math.tau/5))*rr)
    poly(pts,[(j,(j+1)%5,(j+1)%5+5,j+5) for j in range(5)],bark)
for side in [-1,1]:
    for i in range(42):
        x=side*R.uniform(8,20); y=R.uniform(-27,-15); base=Vector((x,y,.01))
        for k in range(7):
            a=k*2.399+R.random()*.4
            tip=base+Vector((math.cos(a)*R.uniform(.2,.5),math.sin(a)*R.uniform(.2,.5),R.uniform(.45,1.1)))
            stem(base,tip,.022)
            for j in range(8):
                p=base.lerp(tip,.35+j*.085); t=a+j*2.4
                d=Vector((math.cos(t),math.sin(t),R.uniform(.1,.65))).normalized()*R.uniform(.12,.23)
                u=Vector((-math.sin(t),math.cos(t),0))*.055
                poly([p,p+d*.48+u,p+d,p+d*.48-u,p+d*.48+Vector((0,0,.018))],
                     [(0,1,4),(1,2,4),(2,3,4),(3,0,4)],leaf)
me=bpy.data.meshes.new('Southern gate architectural set'); me.from_pydata(V,[],F); me.update()
ob=bpy.data.objects.new('Southern gate visual set',me); scene.collection.objects.link(ob)
for m in mats: me.materials.append(m)
for p,i in zip(me.polygons,M): p.material_index=i
bpy.context.view_layer.objects.active=ob; ob.select_set(True)
be=ob.modifiers.new('Dressed edges','BEVEL'); be.width=.022; be.segments=2
be.limit_method='ANGLE'; be.angle_limit=.48
bpy.ops.object.modifier_apply(modifier=be.name)
# Face-aligned world-scale UV projection for packed material maps.
me=ob.data; uv=me.uv_layers.new(name='SurfaceUV')
for p in me.polygons:
    axis=max(range(3),key=lambda i:abs(p.normal[i])); ax=[i for i in range(3) if i!=axis]
    for li in p.loop_indices:
        v=me.vertices[me.loops[li].vertex_index].co
        uv.data[li].uv=(v[ax[0]]/1.45,v[ax[1]]/1.45)
bpy.ops.wm.save_as_mainfile(filepath=D+'/southern-gate-master.blend',compress=True)
# Run export_compressed.py separately to produce the delivery profiles.
