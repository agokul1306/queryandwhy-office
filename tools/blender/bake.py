# python3 bake.py day|night quality   -> out/room_<k>.glb, out/light_<k>.webp, out/floor_<k>.webp, out/env_<k>.hdr
import sys,os,time,numpy as np; K=sys.argv[1]; QL=float(sys.argv[2]) if len(sys.argv)>2 else 1
exec(open('room.py').read()); exec(open('light.py').read()); exec(open('uv.py').read()); {'day':day,'night':night}[K]()
S.render.engine='CYCLES'; S.cycles.max_bounces=5; S.cycles.diffuse_bounces=4; S.cycles.caustics_reflective=False; S.cycles.sample_clamp_indirect=4
def join(obs,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active=obs[0]; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); bpy.ops.object.join(); o=bpy.context.view_layer.objects.active; o.name=name; return o
for o in OBJ:
    if not o.data.uv_layers: o.data.uv_layers.new(name='UVMap')
floor=[o for o in OBJ if o.data.materials[0].name=='floor'][0]
def big(o):
    s=o.matrix_world.to_scale()[0]**2; return max(p.area for p in o.data.polygons)*s>.03
maps=[o for o in OBJ if o is not floor and o['kind']=='map' and big(o)]; verts=[o for o in OBJ if o is not floor and o not in maps]
print('map',len(maps),'vert',len(verts)); A=join(maps,'solid'); B=join(verts,'fine'); join([floor],'floor'); floor=bpy.context.view_layer.objects.active
def only(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
only(A); A.data.uv_layers.new(name='LM'); A.data.uv_layers.active=A.data.uv_layers['LM']; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); t=time.time(); bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=.0009,area_weight=0,correct_aspect=True,scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT'); print('uv',round(time.time()-t))
u=floor.data.uv_layers.new(name='LM')
for p in floor.data.polygons:
    for li in p.loop_indices:
        c=floor.data.vertices[floor.data.loops[li].vertex_index].co; u.data[li].uv=(c.x/(2*HX)+.5,c.y/(2*HZ)+.5) if p.normal.z>.5 else (0,0)
floor.data.uv_layers.active=u
def target(o,img):
    for m in o.data.materials:
        nt=m.node_tree; n=nt.nodes.get('BK') or nt.nodes.new('ShaderNodeTexImage'); n.name='BK'; n.image=img; nt.nodes.active=n
def baked(o,w,h,spp,name):
    img=bpy.data.images.new(name,w,h,float_buffer=True,alpha=False); img.colorspace_settings.name='Non-Color'; target(o,img); only(o); S.cycles.samples=max(4,int(spp*QL)); t=time.time()
    bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},margin=10,margin_type='EXTEND'); print(name,'baked',round(time.time()-t),flush=True); a=np.empty(w*h*4,'f'); img.pixels.foreach_get(a); return a.reshape(h,w,4)[::-1,:,:3].copy()
RG=2.5
def denoise(a):
    import subprocess; np.save('/tmp/dn.npy',a); subprocess.run([sys.executable,'dn.py'],check=True); return np.load('/tmp/dn_out.npy')
from PIL import Image
def enc(a,f,w=None):
    v=(np.clip(a/RG,0,1)**.5*255+.5).astype('uint8'); im=Image.fromarray(v); im=im.resize(w,Image.LANCZOS) if w else im; im.save(f,quality=88,method=6); print(f,os.path.getsize(f)//1024,'KB max',a.max(),np.percentile(a,[50,95,99]).round(2))
N=int(4096*min(1,max(.25,QL))) if QL<1 else 4096
fl=denoise(baked(floor,2048 if QL>=1 else 1024,1260 if QL>=1 else 630,48,'floorlm')); enc(fl,f'out/floor_{K}.webp')
lm=denoise(baked(A,N,N,24,'solidlm')); enc(lm,f'out/light_{K}.webp'); enc(lm,f'out/light_{K}_s.webp',(2048,2048))
# small things keep their light in the corners
ca=B.data.color_attributes.new('L','FLOAT_COLOR','POINT'); B.data.color_attributes.active_color=ca; only(B); S.cycles.samples=max(16,int(200*QL)); t=time.time(); bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},target='VERTEX_COLORS'); print('corners',round(time.time()-t))
v=np.empty(len(ca.data)*4,'f'); ca.data.foreach_get('color',v); v=v.reshape(-1,4); print('corner light',np.percentile(v[:,:3],[5,50,95]).round(2)); # corners hidden inside something else take the light of their neighbours
ed=np.empty(len(B.data.edges)*2,'i'); B.data.edges.foreach_get('vertices',ed); ed=ed.reshape(-1,2); lum=v[:,:3].mean(1); bad=lum<.012; c3=v[:,:3].copy()
for it in range(6):
    acc=np.zeros_like(c3); n=np.zeros(len(c3))
    for p,q in ((0,1),(1,0)): ok=~bad[ed[:,p]]; np.add.at(acc,ed[ok,q],c3[ed[ok,p]]); np.add.at(n,ed[ok,q],1)
    fix=bad&(n>0); c3[fix]=acc[fix]/n[fix,None]; bad&=~fix
v[:,:3]=c3; v[:,:3]=np.clip(v[:,:3]/RG,0,1)**.5; v[:,3]=1; ca.data.foreach_set('color',v.ravel())
# what the room looks like from the middle: reflections, and the light on the people
c=bpy.data.cameras.new('p'); co=bpy.data.objects.new('p',c); S.collection.objects.link(co); S.camera=co; co.location=V(1.5,1.7,-1.2); co.rotation_euler=(math.pi/2,0,0); c.type='PANO'
try: c.panorama_type='EQUIRECTANGULAR'
except Exception: c.cycles.panorama_type='EQUIRECTANGULAR'
S.cycles.samples=96; S.cycles.use_denoising=True; S.render.resolution_x,S.render.resolution_y=512,256; S.render.image_settings.file_format='HDR'; S.render.filepath=os.path.abspath(f'out/env_{K}.hdr'); bpy.ops.render.render(write_still=True)
for m in bpy.data.materials:
    if m.node_tree and m.node_tree.nodes.get('BK'): m.node_tree.nodes.remove(m.node_tree.nodes['BK'])
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in (A,B,floor)]
bpy.ops.export_scene.gltf(filepath=os.path.abspath(f'out/raw_{K}.glb'),use_selection=True,export_materials='EXPORT',export_image_format='NONE',export_vertex_color='ACTIVE',export_normals=True,export_tangents=False,export_animations=False,export_yup=True)
json.dump({m.name:[m['tex'],m['col'],round(m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value,3),round(m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value,3),round(m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value,2)] for m in bpy.data.materials if 'tex' in m},open('out/mats.json','w')); print('done',os.path.getsize(f'out/raw_{K}.glb')//1024)
