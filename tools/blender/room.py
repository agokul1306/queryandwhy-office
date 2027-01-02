# The Query & Why office. Coordinates below are the web page's: x right, y up, z to the viewer, metres.
import bpy, bmesh, math, os, random, json, sys
from mathutils import Vector, Matrix
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene; random.seed(4)
HX,HZ=13,8
L=json.load(open('layout.json'))
def V(x,y,z): return Vector((x,-z,y))
def lin(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]; return [(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4) for v in c]+[1]
MAT={}
def mat(n,col='#ffffff',r=.6,m=0,tex=None,emit=0,ecol=None):
    M=bpy.data.materials.new(n); M.use_nodes=True; b=M.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=lin(col); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=m
    if tex:
        t=M.node_tree.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(os.path.abspath(tex)); u=M.node_tree.nodes.new('ShaderNodeUVMap'); u.uv_map='UVMap'; M.node_tree.links.new(u.outputs[0],t.inputs[0])
        if col!='#ffffff':
            x=M.node_tree.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; x.inputs[7].default_value=lin(col); M.node_tree.links.new(t.outputs[0],x.inputs[6]); M.node_tree.links.new(x.outputs[2],b.inputs['Base Color'])
        else: M.node_tree.links.new(t.outputs[0],b.inputs['Base Color'])
    if emit: b.inputs['Emission Color'].default_value=lin(ecol or col); b.inputs['Emission Strength'].default_value=emit
    M['tex']=tex or ''; M['col']=col; MAT[n]=M; return n
mat('floor',r=.42,tex='out/floor.png'); mat('oak',r=.55,tex='out/oak.png'); mat('oakdark','#8d7355',r=.6,tex='out/oak.png')
mat('wall','#f4f4f1',.9); mat('white','#f7f8f8',.38); mat('soft','#e4e6e8',.75); mat('ink','#1d2433',.5); mat('metal','#b9c0c8',.32,.9); mat('steel','#3a4252',.4,.7)
mat('blue','#3558dc',.9); mat('bluesoft','#a9b7e6',.9); mat('lime','#cfe86a',.8); mat('coral','#ea8468',.85); mat('sand','#d9cfc0',.95); mat('grey','#8d97a6',.95)
mat('rugblue','#c6cfec',1,tex='out/rug.png'); mat('ruggrey','#dfe2e6',1,tex='out/rug.png'); mat('ruglime','#dfe5c3',1,tex='out/rug.png'); mat('rugsand','#ebe1d3',1,tex='out/rug.png')
mat('leaf','#3f7d3a',.55); mat('leaf2','#6fa04b',.55); mat('leaf3','#2c5f41',.5); mat('soil','#3b2c22',1); mat('pot','#efece6',.8); mat('potblue','#2f5bff',.6); mat('stem','#6d5a41',.9)
mat('black','#10141d',.35); mat('led','#dfe8ff',.5,emit=3,ecol='#dfe8ff'); mat('ledblue','#5d86ff',.5,emit=4,ecol='#4f7bff'); mat('warm','#ffe2b8',.5,emit=5,ecol='#ffd29a'); mat('paper','#fbfaf6',.95)
OBJ=[]   # (object, kind)   kind: map = own place in the light map, vert = light kept in the corners
def reg(me,mats,kind='map',M=None,uv=1.0):
    o=bpy.data.objects.new(me.name,me); S.collection.objects.link(o)
    for m in mats: me.materials.append(MAT[m])
    if M is not None: o.matrix_world=M
    o['kind']=kind; o['uv']=uv; OBJ.append(o); return o
def place(x,y,z,ry=0): return Matrix.Translation(V(x,y,z))@Matrix.Rotation(ry,4,'Z')
def bevel(bm,r,seg=2):
    if r>0: bmesh.ops.bevel(bm,geom=list(bm.edges),offset=r,segments=seg,profile=.5,affect='EDGES',clamp_overlap=True)
def bake_in(bm,P,ang=40):
    me=bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); me.transform(P) if P is not None else None
    for p in me.polygons: p.use_smooth=True
    me.set_sharp_from_angle(angle=math.radians(ang)); return me
def box(w,h,d,m,x,y,z,P=None,r=.008,seg=2,kind='map',rot=None,uv=1.0):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(w,d,h),verts=bm.verts); bevel(bm,min(r,min(w,h,d)*.45),seg)
    T=Matrix.Translation(V(x,y,z)); T=T@rot if rot is not None else T
    return reg(bake_in(bm,T),[m],kind,P,uv)
def slab(w,d,h,rad,m,x,y,z,P=None,r=.006,kind='map',seg=8,uv=1.0): # rounded rectangle plate
    bm=bmesh.new(); vs=[]
    for cx,cz,a0 in ((w/2-rad,d/2-rad,0),(-w/2+rad,d/2-rad,90),(-w/2+rad,-d/2+rad,180),(w/2-rad,-d/2+rad,270)):
        for i in range(seg+1): a=math.radians(a0+90*i/seg); vs.append(bm.verts.new((cx+rad*math.cos(a),cz+rad*math.sin(a),0)))
    f=bm.faces.new(vs); e=bmesh.ops.extrude_face_region(bm,geom=[f]); bmesh.ops.translate(bm,vec=(0,0,h),verts=[v for v in e['geom'] if isinstance(v,bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if r: bmesh.ops.bevel(bm,geom=[e for e in bm.edges if abs(e.verts[0].co.z-e.verts[1].co.z)<1e-6],offset=r,segments=2,profile=.5,affect='EDGES',clamp_overlap=True)
    return reg(bake_in(bm,Matrix.Translation(V(x,y-h/2,z))),[m],kind,P,uv)
def cyl(r1,h,m,x,y,z,P=None,r2=None,seg=28,kind='map',b=.004,rot=None):
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r1,radius2=r1 if r2 is None else r2,depth=h)
    if b: bmesh.ops.bevel(bm,geom=[e for e in bm.edges if abs(e.verts[0].co.z-e.verts[1].co.z)<1e-6],offset=min(b,h*.4),segments=2,profile=.5,affect='EDGES',clamp_overlap=True)
    T=Matrix.Translation(V(x,y,z)); T=T@rot if rot is not None else T; return reg(bake_in(bm,T),[m],kind,P)
def rod(a,b,r,m,P=None,kind='map',seg=10):
    a,b=V(*a),V(*b); d=b-a; bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r,radius2=r,depth=d.length)
    if d.length>.12: bmesh.ops.subdivide_edges(bm,edges=[e for e in bm.edges if abs(e.verts[0].co.z-e.verts[1].co.z)>1e-4],cuts=3 if d.length>.3 else 2)
    return reg(bake_in(bm,Matrix.Translation((a+b)/2)@d.to_track_quat('Z','Y').to_matrix().to_4x4()),[m],kind,P)
def ball(r,m,x,y,z,P=None,kind='map',sc=(1,1,1),u=20,v=12):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=u,v_segments=v,radius=r); bmesh.ops.scale(bm,vec=(sc[0],sc[2],sc[1]),verts=bm.verts); return reg(bake_in(bm,Matrix.Translation(V(x,y,z))),[m],kind,P)
def cushion(w,h,d,m,x,y,z,P=None,puff=.35,rot=None,kind='map',n=10):
    # soft box: a subdivided cube pushed towards a superellipsoid
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=2); bmesh.ops.subdivide_edges(bm,edges=bm.edges,cuts=n,use_grid_fill=True)
    for v in bm.verts:
        c=v.co; p=5.5; k=(abs(c.x)**p+abs(c.y)**p+abs(c.z)**p)**(-1/p); q=c*k
        bulge=1+puff*.18*(1-min(1,(q.x**2+q.y**2)/1.4)); v.co=Vector((q.x*w/2,q.y*d/2,q.z*h/2*bulge))
    T=Matrix.Translation(V(x,y,z)); T=T@rot if rot is not None else T; return reg(bake_in(bm,T,180),[m],kind,P)
# ---------- the building ----------
slab(2*HX+.5,2*HZ+.5,.38,.35,'white',0,-.21,0,r=.03)
box(2*HX,.02,2*HZ,'floor',0,0.0,0,r=0,uv=1/4.0)
H=3.1
def window_wall(a,b,axis,pos):  # slim white frames
    n=max(1,round((b-a)/1.6)); st=(b-a)/n
    for i in range(n+1):
        t=a+i*st;
        if axis=='x': box(.07,H,.12,'white',t,H/2,pos)
        else: box(.12,H,.07,'white',pos,H/2,t)
    for y,h in ((.06,.12),(H+.005,.09),(.95,.045)):
        if axis=='x': box(b-a+.09,h,.14,'white',(a+b)/2,y,pos)
        else: box(.14,h,b-a+.09,'white',pos,y,(a+b)/2)
window_wall(-HZ,HZ,'z',-HX); window_wall(-HX,-4.1,'x',-HZ)
box(17.1,H,.2,'wall',4.45,H/2,-HZ-.04,r=.01)
# oak slats behind the video wall
box(8.4,H-.02,.04,'oakdark',.4,H/2,-HZ+.08,r=0)
for i in range(70): box(.06,H-.06,.05,'oak',.4-4.14+i*.12,H/2,-HZ+.125,r=.004,seg=1,uv=1)
box(5.9,2.28,.07,'black',.4,1.72,-HZ+.19,r=.01); box(5.7,.012,.03,'ledblue',.4,.545,-HZ+.18,r=0)
# ---------- desks ----------
def chair(P,col='ink',fab='grey'):
    k='vert'
    for i in range(5):
        a=i*2*math.pi/5+.3; rod((0,.085,0),(math.cos(a)*.29,.065,math.sin(a)*.29),.016,'metal',P,k,6); ball(.03,'black',math.cos(a)*.29,.032,math.sin(a)*.29,P,k,(1,1,.7),8,6)
    cyl(.026,.34,'metal',0,.26,0,P,kind=k,seg=12,b=0); box(.3,.035,.26,'black',0,.425,0,P,.012,1,k)
    cushion(.5,.095,.49,fab,0,.485,0,P,.5,kind=k,n=7)
    # curved mesh back in a frame
    bm=bmesh.new(); nx,ny=12,12; g=[]
    for s in (0,1):
        row=[]
        for j in range(ny+1):
            for i in range(nx+1):
                u=i/nx*2-1; v=j/ny; wd=.235*(1-.10*v)*(1-.22*max(0,(v-.8)/.2)**2); x=u*wd; y=.56+.56*v; z=-.235-.05*math.sin(v*math.pi*.9)*-1-.10*v**1.6+.075*u*u+(s-.5)*.022
                row.append(bm.verts.new(V(x,y,z)))
        g.append(row)
    W=nx+1
    for j in range(ny):
        for i in range(nx):
            a=[j*W+i,j*W+i+1,(j+1)*W+i+1,(j+1)*W+i]; bm.faces.new([g[0][q] for q in a]); bm.faces.new([g[1][q] for q in reversed(a)])
    rim=[i for i in range(W)]+[j*W+nx for j in range(1,ny+1)]+[ny*W+i for i in range(nx-1,-1,-1)]+[j*W for j in range(ny-1,0,-1)]
    for a,b in zip(rim,rim[1:]+rim[:1]): bm.faces.new([g[0][b],g[0][a],g[1][a],g[1][b]])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); reg(bake_in(bm,None,60),[fab],k,P)
    rod((0,.42,-.1),(0,.6,-.265),.018,'black',P,k,8); rod((0,.6,-.265),(0,.95,-.335),.016,'black',P,k,8)
    for s in (-1,1): rod((s*.2,.43,-.02),(s*.285,.5,-.02),.012,'black',P,k,6); rod((s*.285,.5,-.02),(s*.285,.66,-.02),.013,'black',P,k,6); box(.07,.028,.24,'black',s*.285,.672,.02,P,.012,2,k)
def plant_pot(P,r,h,m='pot'): cyl(r*.78,h,m,0,h/2,0,P,r2=r,seg=32,b=.012); cyl(r*.9,.01,'soil',0,h-.02,0,P,b=0)
def leafmesh(bm,T,l,w,fold=.25,droop=.5,seg=6):
    rows=[]
    for i in range(seg+1):
        t=i/seg; ww=w*math.sin(math.pi*min(1,t**.75*.97+.03))**.9 if 0<t<1 else .002; y=l*t; z=-droop*l*t*t*.5
        rows.append([bm.verts.new(T@Vector((s*ww/2,y,z+abs(s)*fold*ww))) for s in (-1,0,1)])
    for a,b in zip(rows,rows[1:]):
        for k in (0,1): bm.faces.new((a[k],a[k+1],b[k+1],b[k]))
def tree(P,h=1.7,n=60,l=.26,w=.15,m='leaf',seed=1,spread=.42):  # fiddle-leaf fig
    R=random.Random(seed); trunks=[]
    for k in range(3):
        a=k*2.1+R.random(); p=Vector((math.cos(a)*.03,math.sin(a)*.03,.3)); pts=[p.copy()]; d=Vector((math.cos(a)*.16,math.sin(a)*.16,1))
        for s in range(7): d+=Vector((R.uniform(-.12,.12),R.uniform(-.12,.12),0)); p=p+d.normalized()*(h-.35)*(.8+.2*k/2)/7; pts.append(p.copy())
        for a1,b1 in zip(pts,pts[1:]):
            rod((a1.x,a1.z,-a1.y),(b1.x,b1.z,-b1.y),.011,'stem',P,'vert',6)
        trunks.append(pts)
    bm=bmesh.new()
    for i in range(n):
        pts=trunks[i%3]; t=.28+.72*(i/n); q=t*(len(pts)-1); j=min(len(pts)-2,int(q)); p=pts[j].lerp(pts[j+1],q-j); a=i*2.4+R.uniform(-.3,.3); el=R.uniform(.15,.95)+t*.25
        T=Matrix.Translation(p)@Matrix.Rotation(a,4,'Z')@Matrix.Rotation(el,4,'X'); s=R.uniform(.75,1.15)*(1.1-.3*t); leafmesh(bm,T@Matrix.Translation((0,.03,0)),l*s,w*s,.22,R.uniform(.3,.9))
    reg(bake_in(bm,None,180),[m],'vert',P)
def palm(P,n=13,l=1.15,m='leaf2',seed=1):
    R=random.Random(seed); bm=bmesh.new()
    for i in range(n):
        a=i*2.4+R.uniform(-.2,.2); el=R.uniform(.75,1.35); L=l*R.uniform(.75,1.1); p=Vector((0,0,.3)); d=Vector((math.cos(a)*math.cos(el),math.sin(a)*math.cos(el),math.sin(el))); pts=[]; N=15
        for s in range(N+1): pts.append((p.copy(),d.copy())); p=p+d*L/N; d=(d+Vector((math.cos(a)*.02,math.sin(a)*.02,-.085))).normalized()
        for (a1,_),(b1,_) in zip(pts[::3],pts[3::3]): rod((a1.x,a1.z,-a1.y),(b1.x,b1.z,-b1.y),.006,m,P,'vert',5)
        side=Vector((-math.sin(a),math.cos(a),0))
        for s in range(4,N+1):
            q,dd=pts[s]; up=side.cross(dd); ll=.27*math.sin(math.pi*min(1,(s-3)/(N-2)*.85+.12))
            for sg in (-1,1):
                y=(side*sg*.85+dd*.55+Vector((0,0,.1))).normalized(); z=up.normalized(); x=y.cross(z).normalized(); z=x.cross(y); T=Matrix((x,y,z)).transposed().to_4x4(); T.translation=q; leafmesh(bm,T,ll,.032,.25,.5,3)
    reg(bake_in(bm,None,180),[m],'vert',P)
def snake(P,n=14,h=.75,m='leaf3',seed=1,base=.3):
    R=random.Random(seed); bm=bmesh.new()
    for i in range(n): a=i*2.4; T=Matrix.Translation((math.cos(a)*.07*(i/n+.2),math.sin(a)*.07*(i/n+.2),base-.02))@Matrix.Rotation(a+1.5,4,'Z')@Matrix.Rotation(math.pi/2-R.uniform(.05,.3),4,'X'); leafmesh(bm,T,h*R.uniform(.55,1),.075,.3,-.15,5)
    reg(bake_in(bm,None,180),[m],'vert',P)
def plant(x,z,kind,k=1,pot='pot',seed=1):
    P=place(x,0,z,seed)@Matrix.Scale(k,4); plant_pot(P,.22,.34,pot); {'tree':lambda:tree(P,seed=seed),'palm':lambda:palm(P,seed=seed),'snake':lambda:snake(P,seed=seed)}[kind]()
DK=0
def desk(x,z,ry,felt):
    global DK; DK+=1; R=random.Random(DK*13); P=place(x,0,z,ry)
    slab(1.64,.78,.032,.05,'oak',0,.735,0,P,uv=.7)
    for s in (-1,1): rod((s*.7,.72,-.3),(s*.76,.0,-.34),.017,'white',P); rod((s*.7,.72,.3),(s*.76,0,.34),.017,'white',P); rod((s*.7,.705,-.3),(s*.7,.705,.3),.014,'white',P)
    # monitor
    box(.68,.395,.022,'black',0,1.16,.235,P,.008); box(.3,.16,.03,'black',0,1.14,.252,P,.01); rod((0,1.12,.262),(0,.76,.285),.014,'metal',P); slab(.25,.17,.01,.02,'metal',0,.757,.265,P,r=.002)
    slab(.42,.13,.014,.015,'white',0,.759,-.11,P,r=.003); slab(.06,.1,.022,.028,'white',.3,.762,-.11,P,r=.006)
    c=R.choice(['blue','lime','coral','white']); mx=R.choice([-.55,.56]); cyl(.038,.09,c,mx,.796,-.02,P,r2=.042,seg=24);
    if R.random()<.6: slab(.16,.22,.012,.008,R.choice(['blue','ink','coral','paper']),-mx,.758,-.1,P,r=.002); slab(.15,.21,.008,.006,'paper',-mx+.01,.768,-.1,P,r=.001)
    if R.random()<.45: Q=P@place(-mx*1.15,.751,.22)@Matrix.Scale(.34,4); plant_pot(Q,.2,.3,R.choice(['pot','potblue'])); snake(Q,9,.6,'leaf',DK)
    elif R.random()<.7: # lamp
        X=-mx*1.15; cyl(.07,.014,'ink',X,.758,.24,P); rod((X,.76,.24),(X,1.08,.27),.007,'ink',P); rod((X,1.08,.27),(X-.16*(1 if X>0 else -1),1.2,.1),.007,'ink',P); cyl(.06,.06,'ink',X-.17*(1 if X>0 else -1),1.17,.08,P,r2=.03,seg=20)
    chair(P@place(0,0,-.72+R.uniform(-.02,.02),R.uniform(-.06,.06)),fab=felt)
FAB={'content':'bluesoft','quality':'grey','growth':'sand','operations':'grey'}; RUG={'content':'rugblue','quality':'ruggrey','growth':'rugsand','operations':'ruglime'}; FELT={'content':'blue','quality':'soft','growth':'coral','operations':'lime'}
for n,(x,z,c) in L['pods'].items():
    W=c*1.7
    slab(W+1.3,4.5,.016,.3,RUG[n],x,.018,z,r=.004,uv=1)
    for i in range(c):
        for k in (-1,1): desk(x+(i-(c-1)/2)*1.7,z+k*.43,0 if k<0 else math.pi,FAB[n])
    box(W-.1,.3,.028,FELT[n],x,.9,z,r=.012)
# ---------- manager rooms ----------
for n,(x,z) in L['offices'].items():
    slab(3.0,3.4,.016,.3,'rugsand' if n=='Geetha' else 'rugblue',x,.018,z-.1,r=.004)
    desk(x,z,0,'ink'); sh=x+(.2)
    for y in (1.35,1.75): box(1.9,.035,.26,'oak',sh,y,-HZ+.2,r=.004)
    R=random.Random(int(x*10)); bx=sh-.85
    while bx<sh+.8:
        w=R.uniform(.025,.055); y=R.choice([1.35,1.75]); h=R.uniform(.17,.26); box(w,h,.17,R.choice(['blue','ink','paper','coral','soft','lime','sand']),bx,y+.018+h/2,-HZ+.19,r=.002,seg=1); bx+=w+(.004 if R.random()<.8 else .22)
    plant(x+1.35,z-2.0,'tree' if n=='Lakshmi' else 'palm',.95,'pot',int(x))
def glassframe(x0,z0,x1,z1,h=2.5):
    L0=math.hypot(x1-x0,z1-z0); ry=math.atan2(-(z1-z0),x1-x0); P=place((x0+x1)/2,0,(z0+z1)/2,ry); box(L0,.04,.05,'ink',0,.02,0,P,.004); box(L0,.045,.05,'ink',0,h,0,P,.004)
    k=max(1,round(L0/1.25))
    for i in range(k+1): box(.035,h,.05,'ink',-L0/2+i*L0/k,h/2,0,P,.004)
for g in L['glass']: glassframe(*g)
# ---------- server room ----------
x,z=L['server']
for i in range(3):
    X=x-1.05+i*1.0; box(.78,2.05,.9,'ink',X,1.03,z-.75,r=.015); box(.68,1.9,.02,'black',X,1.03,z-.295,r=.004)
    for k in range(13): box(.56,.012,.01,'ledblue' if (i*3+k)%5 else 'led',X,.25+k*.135,z-.283,r=0); box(.6,.1,.012,'steel',X,.19+k*.135,z-.288,r=.003,seg=1)
# ---------- lounge under the video wall ----------
def sofa(x,z,ry,m='blue',w=2.3):
    P=place(x,0,z,ry); box(w,.2,.86,m,0,.27,0,P,.05,4)
    for s in (-1,1): cushion(w/2-.1,.2,.72,m,s*(w/4-.05),.42,.06,P,.6); cushion(w/2-.12,.42,.2,m,s*(w/4-.05),.66,-.28,P,.5,Matrix.Rotation(.18,4,'X')); cushion(.17,.36,.86,m,s*(w/2-.02),.42,0,P,.2)
    cushion(w,.5,.17,m,0,.5,-.42,P,.15); cushion(.42,.4,.15,'lime' if m=='blue' else 'blue',-w/2+.42,.72,-.1,P,1.2,Matrix.Rotation(.35,4,'X')); cushion(.38,.36,.14,'paper',w/2-.4,.7,-.1,P,1.2,Matrix.Rotation(.35,4,'X'))
    for a in (-1,1):
        for b in (-1,1): cyl(.018,.17,'ink',a*(w/2-.15),.085,b*.32,P,r2=.026,seg=14)
lx,lz=L['lounge']; slab(5.6,3.4,.016,.3,'ruggrey',lx,.018,lz,r=.004); sofa(lx-2.0,lz,math.pi/2,'blue'); sofa(lx+2.0,lz,-math.pi/2,'sand')
cyl(.52,.035,'oak',lx-.15,.38,lz+.1,seg=48);
for i in range(3): a=i*2.09; rod((lx-.15+math.cos(a)*.3,.37,lz+.1+math.sin(a)*.3),(lx-.15+math.cos(a)*.4,0,lz+.1+math.sin(a)*.4),.014,'ink')
cyl(.34,.03,'white',lx+.52,.47,lz-.45,seg=40); cyl(.02,.45,'ink',lx+.52,.23,lz-.45); cyl(.2,.02,'ink',lx+.52,.02,lz-.45)
slab(.22,.3,.02,.01,'paper',lx-.3,.41,lz+.2); slab(.2,.27,.016,.01,'blue',lx-.29,.43,lz+.19); cyl(.05,.12,'potblue',lx+.05,.455,lz-.05)
# ---------- coffee bar ----------
bx,bz=L['bar']; box(3.6,.94,.7,'white',bx,.47,bz,r=.012)
for i in range(44): box(.05,.9,.025,'oak',bx-1.75+i*.0815,.47,bz+.362,r=.004,seg=1)
slab(3.8,.86,.045,.05,'oak',bx,1.0-.03,bz,uv=.6); box(.52,.42,.42,'metal',bx+1.2,1.2,bz+.05,r=.03,seg=3); box(.5,.06,.44,'black',bx+1.2,1.44,bz+.05,r=.012); box(.3,.1,.1,'black',bx+1.2,1.24,bz-.2,r=.02); cyl(.09,.3,'black',bx+.68,1.14,bz+.1,r2=.06)
for i in range(5): cyl(.036,.085,['white','blue','white','lime','white'][i],bx-.1+i*.11,1.035,bz+.16+(i%2)*.07,r2=.04,seg=20)
cushion(.0001+.34,.1,.34,'pot',bx-1.2,1.04,bz,puff=.3);
for i,(a,b) in enumerate([(-.08,0),(.05,.06),(.03,-.07),(-.02,.07)]): ball(.045,['coral','lime','coral','lime'][i],bx-1.2+a,1.11,bz+b)
for i in range(4):
    X=bx-1.35+i*.9; P=place(X,0,bz-.72); cyl(.17,.05,['blue','sand','blue','sand'][i],0,.69,0,P,seg=28,b=.018)
    for a in range(4): t=a*math.pi/2+.78; rod((math.cos(t)*.09,.67,math.sin(t)*.09),(math.cos(t)*.19,0,math.sin(t)*.19),.011,'ink',P)
    for a in range(4): t=a*math.pi/2+.78; u=t+math.pi/2; rod((math.cos(t)*.157,.25,math.sin(t)*.157),(math.cos(u)*.157,.25,math.sin(u)*.157),.008,'ink',P)
# ---------- reading corner ----------
rx,rz=L['corner']
def armchair(x,z,ry,m):
    P=place(x,0,z,ry); cushion(.66,.17,.62,m,0,.42,.02,P,.6); cushion(.66,.5,.15,m,0,.7,-.3,P,.4,Matrix.Rotation(.22,4,'X'))
    for s in (-1,1): cushion(.11,.26,.6,m,s*.37,.5,.0,P,.2);
    for a in (-1,1):
        for b in (-1,1): rod((a*.28,.34,b*.24),(a*.33,0,b*.3),.016,'oak',P)
slab(4.6,2.5,.016,1.2,'rugsand',rx,.018,rz,r=.004,seg=20); armchair(rx-1.35,rz+.2,1.2,'coral'); armchair(rx+1.35,rz+.25,-1.2,'blue'); cyl(.3,.03,'white',rx,.45,rz+.1,seg=40); cyl(.018,.44,'ink',rx,.22,rz+.1); cyl(.18,.02,'ink',rx,.02,rz+.1); cyl(.045,.08,'white',rx+.1,.505,rz+.05); slab(.18,.25,.014,.01,'lime',rx-.08,.474,rz+.12)
P=place(rx,0,rz-.85); cyl(.16,.025,'ink',0,.012,0,P); rod((0,0,0),(0,1.55,0),.011,'ink',P); cyl(.2,.24,'warm',0,1.62,0,P,r2=.15,seg=36)
# low shelf that separates the walkway
sx,sz=L['shelf']
for s in (-1,1): box(.03,.92,.34,'white',sx+s*1.5,.46,sz,r=.004)
for y in (.05,.48,.905): box(3.03,.03,.34,'white',sx,y,sz,r=.004)
box(.03,.86,.33,'white',sx,.47,sz,r=.004); R=random.Random(5)
for y in (.065,.495):
    X=sx-1.45
    while X<sx+1.42:
        if abs(X-sx)<.06: X=sx+.03
        w=R.uniform(.02,.05); h=R.uniform(.22,.34); box(w,h,.2,R.choice(['blue','bluesoft','ink','paper','coral','soft','lime','sand','grey']),X+w/2,y+h/2,sz+.02,r=.002,seg=1); X+=w+(.003 if R.random()<.88 else R.uniform(.1,.35))
for i,X in enumerate((sx-1.15,sx+.1,sx+1.15)): Q=place(X,.92,sz)@Matrix.Scale(.55,4); plant_pot(Q,.2,.28,['potblue','pot','pot'][i]); (palm(Q,10,.75,'leaf2',i) if i!=1 else snake(Q,12,.7,'leaf3',i,.26))
for x,z,k,s,p in L['plants']: plant(x,z,k,s,p,int(abs(x*7+z*3))%19)
print('objects',len(OBJ))
