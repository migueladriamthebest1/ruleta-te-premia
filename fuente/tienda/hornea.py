import bpy,numpy as np,json,sys,time
Z=np.load('tienda.npz');bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=int(sys.argv[1]) if len(sys.argv)>1 else 48
S.cycles.max_bounces=6;S.cycles.diffuse_bounces=5;S.cycles.sample_clamp_indirect=6;S.view_settings.view_transform='Standard'
W=bpy.data.worlds.new('w');S.world=W;W.use_nodes=True;W.node_tree.nodes['Background'].inputs[0].default_value=(.9,.95,1,1);W.node_tree.nodes['Background'].inputs[1].default_value=.55
img=bpy.data.images.load('/home/claude/r/icom/atlas.png');dec=bpy.data.images.load('/home/claude/r/icom/deco.png')
def malla(k):
    P,U,C,I=Z[k+'p'],Z[k+'u'],Z[k+'c'],Z[k+'i'].reshape(-1,3);P=P[:,[0,2,1]]*[1,-1,1]
    me=bpy.data.meshes.new(k);me.from_pydata(P.tolist(),[],I.tolist());uv=me.uv_layers.new(name='u');u=U[I.ravel()].copy();u[:,1]=1-u[:,1];uv.data.foreach_set('uv',u.ravel())
    a=me.color_attributes.new('base','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.c_[C,np.ones(len(C))].astype(np.float32).ravel());b=me.color_attributes.new('hor','FLOAT_COLOR','POINT');me.color_attributes.active_color=b
    N=Z[k+'n'][:,[0,2,1]]*[1,-1,1];me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));me.normals_split_custom_set_from_vertices(N.tolist())
    o=bpy.data.objects.new(k,me);S.collection.objects.link(o);mt=bpy.data.materials.new(k);mt.use_nodes=True;t=mt.node_tree;t.nodes.clear();out=t.nodes.new('ShaderNodeOutputMaterial')
    if k=='luz':
        s=t.nodes.new('ShaderNodeEmission');s.inputs[1].default_value=1;at=t.nodes.new('ShaderNodeAttribute');at.attribute_name='base';mu=t.nodes.new('ShaderNodeVectorMath');mu.operation='SCALE';mu.inputs[3].default_value=5.5;t.links.new(at.outputs[0],mu.inputs[0]);t.links.new(mu.outputs[0],s.inputs[0])
    else:
        s=t.nodes.new('ShaderNodeBsdfDiffuse')
        if k in('prod','deco'):
            ti=t.nodes.new('ShaderNodeTexImage');ti.image=img if k=='prod' else dec;t.links.new(ti.outputs[0],s.inputs[0])
        else:at=t.nodes.new('ShaderNodeAttribute');at.attribute_name='base';t.links.new(at.outputs[0],s.inputs[0])
    t.links.new(s.outputs[0],out.inputs[0]);me.materials.append(mt);return o
O={k:malla(k) for k in('prod','mueble','deco','luz','piso')}
for x,y,z,r,c in json.load(open('globos.json')):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=r,location=(x,-z,y));o=bpy.context.object
    mt=bpy.data.materials.get('g%d'%c) or bpy.data.materials.new('g%d'%c);mt.use_nodes=True;mt.node_tree.nodes['Principled BSDF'].inputs[0].default_value=[(.02,.16,.75,1),(.92,.93,.96,1),(.92,.93,.96,1),(.10,.42,.95,1)][c];o.data.materials.append(mt)
# baño de luz blanca sobre las estanterías, como el riel de focos que llevan las farmacias (alumbra, no se dibuja)
from mathutils import Vector
def foco(p,m,e,a,l):
    L=bpy.data.lights.new('f','AREA');L.shape='RECTANGLE';L.size=a;L.size_y=l;L.energy=e;o=bpy.data.objects.new('f',L);S.collection.objects.link(o);o.location=(p[0],-p[2],p[1]);o.rotation_euler=(Vector((m[0],-m[2],m[1]))-o.location).to_track_quat('-Z','Y').to_euler()
foco((0,4.3,-1.5),(0,1.7,-3.9),52,8.6,.5);foco((0,1.6,-.9),(0,1.4,-3.9),24,8.0,1.2)
for s_ in(-1,1):foco((s_*2.4,4.3,-.7),(s_*4.5,1.7,-.7),40,6.5,.5)
# luz indirecta: baña de blanco el cielo raso y la pared que rodea el letrero
foco((0,3.75,-1.2),(0,5.4,-1.2),15,9,3.2);foco((0,3.75,2.6),(0,5.4,2.6),15,9,4.0)
foco((0,4.55,-2.2),(0,4.35,-4.4),7,9,.6)
b=S.render.bake;b.target='VERTEX_COLORS';b.use_pass_direct=True;b.use_pass_indirect=True;b.use_pass_color=False
R={}
for k in('mueble','prod','deco','piso'):
    t0=time.time();bpy.ops.object.select_all(action='DESELECT');o=O[k];o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},target='VERTEX_COLORS')
    a=o.data.color_attributes['hor'];v=np.zeros(len(a.data)*4,np.float32);a.data.foreach_get('color',v);R[k]=v.reshape(-1,4)[:,:3];print(k,round(time.time()-t0),'s',R[k].mean(0),np.percentile(R[k],[1,50,99]),flush=True)
np.savez('luz.npz',**R)
