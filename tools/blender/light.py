import os
def world(col,st):
    w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; b=w.node_tree.nodes['Background']; b.inputs[0].default_value=lin(col); b.inputs[1].default_value=st
def sunlamp(d,col,st,ang):
    l=bpy.data.lights.new('sun','SUN'); l.energy=st; l.angle=math.radians(ang); l.color=lin(col)[:3]; o=bpy.data.objects.new('sun',l); S.collection.objects.link(o); o.rotation_euler=V(*d).to_track_quat('-Z','Y').to_euler(); return o
def area(x,y,z,w,d,col,st):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size=w; l.size_y=d; l.energy=st; l.color=lin(col)[:3]; o=bpy.data.objects.new('a',l); S.collection.objects.link(o); o.location=V(x,y,z); return o
SUN=(1,-.82,.42)
def day(): world('#dfe9ff',.85); sunlamp(SUN,'#ffebd0',4.2,1.4)
def night():
    world('#31407a',.10)
    for n,(x,z,c) in L['pods'].items(): area(x,2.7,z,c*1.7,.25,'#ffe6c4',55*c)
    for n,(x,z) in L['offices'].items(): area(x,2.6,z,1.6,.3,'#ffe6c4',60)
    area(L['lounge'][0],2.9,-7.3,5,.3,'#8fa9ff',90); area(L['server'][0],2.4,L['server'][1]+.4,2.4,.4,'#4f7bff',120); area(L['bar'][0],2.5,L['bar'][1],3,.3,'#ffd6a0',90); area(L['corner'][0],2.2,L['corner'][1],1,1,'#ffcf96',40); area(L['lounge'][0],2.8,L['lounge'][1],2.5,1,'#ffe6c4',60)
