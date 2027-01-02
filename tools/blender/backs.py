# Camera pictures of the office for the Reels: python3 backs.py [samples]
import sys,os; exec(open('room.py').read()); exec(open('light.py').read()); exec(open('uv.py').read()); spp=int(sys.argv[1]) if len(sys.argv)>1 else 64
world('#eaf1ff',1.0); sunlamp((1,-.8,.35),'#ffebd0',3.6,2); c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); S.collection.objects.link(co); S.camera=co; c.sensor_fit='VERTICAL'; c.lens=34; c.dof.use_dof=True
# a wall behind the camera side keeps the far view closed: bright, slightly blue
for (w,h,x,y,z,r) in ((40,14,0,5,-13,0),(40,14,-19,5,0,math.pi/2),(40,14,19,5,0,-math.pi/2)):
    bm=bmesh.new(); bmesh.ops.create_grid(bm,x_segments=1,y_segments=1,size=.5); me=bpy.data.meshes.new('bk'); bm.to_mesh(me); o=bpy.data.objects.new('bk',me); S.collection.objects.link(o); me.materials.append(MAT['wall']); o.matrix_world=Matrix.Translation(V(x,y,z))@Matrix.Rotation(r,4,'Z')@Matrix.Rotation(math.pi/2,4,'X')@Matrix.Diagonal((w,h,1,1))
S.render.engine='CYCLES'; S.cycles.samples=spp; S.cycles.use_denoising=True; S.cycles.max_bounces=6; S.render.resolution_x,S.render.resolution_y=840,1344; S.view_settings.view_transform='Khronos PBR Neutral'; S.view_settings.exposure=.25; S.render.image_settings.file_format='PNG'; os.makedirs('out/backs',exist_ok=True)
VIEW={'pair':((-1.6,1.5,6.2),(-7.5,1.25,1.5),2.6),'phones':((4.3,1.55,-1.5),(-4.2,1.05,-6.3),2.4),'board':((-7.2,1.55,6.6),(-13,1.3,1.6),2.0),'take':((4.6,1.5,4.2),(8.9,1.2,7.4),2.0)}
VIEW['meet']=((2.6,1.5,-.4),(-6.5,1.15,-5.2),2.2)
for k,(a,b,f) in VIEW.items():
    if len(sys.argv)>2 and k not in sys.argv[2].split(','): continue
    S.render.resolution_x,S.render.resolution_y=(1344,840) if k=='meet' else (840,1344); c.lens=20 if k=='meet' else 34; co.location=V(*a); co.rotation_euler=(V(*b)-V(*a)).to_track_quat('-Z','Y').to_euler(); c.dof.focus_distance=1.0; c.dof.aperture_fstop=1.1; S.render.filepath=os.path.abspath(f'out/backs/{k}.png'); bpy.ops.render.render(write_still=True); print('back',k,flush=True)
