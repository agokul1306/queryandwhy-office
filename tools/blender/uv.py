def boxuv(o):
    me=o.data; uv=me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap'); k=o['uv']; M=o.matrix_world; N=M.to_3x3().inverted().transposed(); rnd=(hash(round(M.translation.x*7.3+M.translation.y*3.1,3))%97)/97
    big=max(me.polygons,key=lambda p:p.area).normal if me.polygons else None; ext=[max(v.co[i] for v in me.vertices)-min(v.co[i] for v in me.vertices) for i in range(3)]; la=ext.index(max(ext))
    isfloor=me.materials and me.materials[0].name=='floor'
    for p in me.polygons:
        n=p.normal; a=max(range(3),key=lambda i:abs(n[i])); ax=[i for i in range(3) if i!=a]
        if ax[1]==la: ax.reverse()
        for li in p.loop_indices:
            c=me.vertices[me.loops[li].vertex_index].co; uv.data[li].uv=((c[ax[0]])*k+(0 if isfloor else rnd),(c[ax[1]])*k+(0 if isfloor else rnd*3))
for o in OBJ:
    if o.data.materials[0].get('tex'): boxuv(o)
