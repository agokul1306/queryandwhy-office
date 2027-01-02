# A photograph of everybody, taken inside the office: python3 photos.py [names|all] [samples] [part/parts]
import sys,os; exec(open('room.py').read()); exec(open('light.py').read()); exec(open('uv.py').read()); import numpy as np
MEN='Ravi Arjun Karthik Neel Sanjay Vikram Rahul Kiran Suresh Arvind Rohan Varun Ajay'.split(); DIR='out/plain/'
names=sys.argv[1].split(',') if len(sys.argv)>1 and sys.argv[1]!='all' else sorted(f[:-4] for f in os.listdir(DIR) if f[0].isupper() and f.endswith('.glb')); spp=int(sys.argv[2]) if len(sys.argv)>2 else 96
world('#e6eeff',.9); sunlamp((1,-.9,-.35),'#ffe9cc',2.6,3)
def load(f):
    a=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.abspath(f)); return [o for o in bpy.data.objects if o not in a]
c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); S.collection.objects.link(co); S.camera=co; c.lens=85; c.dof.use_dof=True; c.dof.aperture_fstop=2.0
key=area(0,0,0,1.4,1.4,'#fff1e0',70)
S.render.engine='CYCLES'; S.cycles.samples=spp; S.cycles.use_denoising=True; S.cycles.max_bounces=6; S.cycles.transparent_max_bounces=40; S.render.resolution_x,S.render.resolution_y=640,640; S.view_settings.view_transform='Khronos PBR Neutral'; S.view_settings.exposure=-.15; S.render.image_settings.file_format='PNG'
SPOTS=[(-1.5,1.0,.0,.55),(3.4,-.9,-.3,.2),(-3.2,-1.6,.25,-.25),(3.9,5.3,.1,-.5)]; os.makedirs('out/photos',exist_ok=True)
part,parts=(int(v) for v in (sys.argv[3] if len(sys.argv)>3 else '0/1').split('/'))
for i,n in enumerate(names):
    if i%parts!=part: continue
    ob=load(DIR+n+'.glb'); arm=[o for o in ob if o.type=='ARMATURE'][0]
    for o in ob:
        if o.type!='MESH': continue
        for m in o.data.materials:
            b=m.node_tree.nodes.get('Principled BSDF'); nm=m.name.split('.')[0]
            if nm=='head':
                b.inputs['Subsurface Weight'].default_value=.16; b.inputs['Subsurface Radius'].default_value=(.012,.004,.002); b.inputs['Subsurface Scale'].default_value=1; b.inputs['Roughness'].default_value=.5
                nt=m.node_tree; tx=next(l.from_node for l in nt.links if l.to_node==b and l.to_socket.name=='Base Color'); bw=nt.nodes.new('ShaderNodeRGBToBW'); nt.links.new(tx.outputs[0],bw.inputs[0]) # painted hair does not shine like skin
                for k,top in (('Subsurface Weight',.16),('Specular IOR Level',.45)): mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=.035; mr.inputs['From Max'].default_value=.12; mr.inputs['To Max'].default_value=top; nt.links.new(bw.outputs[0],mr.inputs[0]); nt.links.new(mr.outputs[0],b.inputs[k])
            if nm=='opacity':
                tx=next(n for n in m.node_tree.nodes if n.type=='TEX_IMAGE'); [m.node_tree.links.remove(l) for l in list(m.node_tree.links) if l.to_socket.name=='Alpha' and l.to_node==b]; m.node_tree.links.new(tx.outputs['Alpha'],b.inputs['Alpha']); b.inputs['Specular IOR Level'].default_value=.03; b.inputs['Roughness'].default_value=.9
    root=[o for o in ob if o.parent is None]; x,z,yaw,cam=SPOTS[i%4]
    R=Matrix.Translation(V(x,0,z))@Matrix.Rotation(cam+[.22,-.2,.12,-.12][i%4],4,'Z');
    for r in root: r.matrix_world=R@r.matrix_world
    bpy.context.view_layer.update(); H=arm.matrix_world@next(b for b in arm.pose.bones if b.name in ('Bip01 Head','Bip01_Head')).head;
    d=Vector((math.sin(cam),-math.cos(cam),0)); side=Vector((d.y,-d.x,0)); co.location=H+d*1.5+Vector((0,0,.03)); t=H+Vector((0,0,.015)); co.rotation_euler=(t-co.location).to_track_quat('-Z','Y').to_euler(); c.dof.focus_distance=1.42
    key.location=H+d*1.3+side*1.0+Vector((0,0,.75)); key.rotation_euler=(H-key.location).to_track_quat('-Z','Y').to_euler()
    S.render.filepath=os.path.abspath(f'out/photos/{n}.png'); bpy.ops.render.render(write_still=True); print('photo',n,flush=True)
    for o in ob: bpy.data.objects.remove(o)
