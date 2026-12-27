import bpy,sys,pickle,numpy as np
from mathutils import Vector
D,JN,wp,par=pickle.load(open('real.pkl','rb'));sys.path.insert(0,'.')
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
import tex_r
M=tex_r.imgs(D)
W=dict(mouthSmileLeft=.6,mouthSmileRight=.6,cheekSquintLeft=.4,cheekSquintRight=.4,browInnerUp=.12,eyeWideLeft=.35,eyeWideRight=.35)
for k,d in D.items():
    p=d['p'].copy()
    for a,b in W.items():
        if a in d['m']:p+=d['m'][a]*b
    p=np.c_[p[:,0],-p[:,2],p[:,1]];me=bpy.data.meshes.new(k);me.from_pydata(p.tolist(),[],d['t'].tolist());uv=me.uv_layers.new();uv.data.foreach_set('uv',np.c_[d['u'][:,0],1-d['u'][:,1]][d['t'].ravel()].ravel().astype('f4'))
    me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));n=np.c_[d['n'][:,0],-d['n'][:,2],d['n'][:,1]];me.normals_split_custom_set_from_vertices(n.tolist())
    if 'c' in d:ca=me.color_attributes.new('c','FLOAT_COLOR','POINT');ca.data.foreach_set('color_srgb' if 0 else 'color',np.c_[np.clip(d['c'],0,1)**2.2,np.ones(len(p))].ravel().astype('f4'))
    o=bpy.data.objects.new(k,me);S.collection.objects.link(o);m=bpy.data.materials.new(k);m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;b=N['Principled BSDF'];b.inputs['Roughness'].default_value={'piel':.42,'ojos':.12,'pelo':.38,'dien':.2}.get(k,.8)
    col=None
    if M.get(k):
        t=N.new('ShaderNodeTexImage');t.image=bpy.data.images.load(M[k]);col=t.outputs[0]
        if k in('pest','ceja','pelo'):L.new(t.outputs[1],b.inputs['Alpha'])
    if 'c' in d:
        a=N.new('ShaderNodeVertexColor');a.layer_name='c'
        if col:x=N.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;L.new(col,x.inputs[6]);L.new(a.outputs[0],x.inputs[7]);col=x.outputs[2]
        else:col=a.outputs[0]
    if col:L.new(col,b.inputs['Base Color'])
    if k=='piel':b.inputs['Subsurface Weight'].default_value=.2;b.inputs['Subsurface Radius'].default_value=(1,.35,.2);b.inputs['Subsurface Scale'].default_value=.006
    me.materials.append(m)
S.render.engine='CYCLES';S.cycles.samples=40;S.cycles.use_denoising=True;S.cycles.transparent_max_bounces=24;S.view_settings.view_transform='AgX' if 0 else 'Standard'
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.85,.9,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=.55
def luz(p,e,s,c=(1,1,1)):
    l=bpy.data.lights.new('l','AREA');l.energy=e;l.size=s;l.color=c;o=bpy.data.objects.new('l',l);S.collection.objects.link(o);o.location=p;o.rotation_euler=(Vector((0,0,1.4))-Vector(p)).to_track_quat('-Z','Y').to_euler()
luz((-1.3,-2,2.3),48,1.1,(1,.95,.88));luz((2,-1.2,1.7),15,1.5,(.85,.92,1));luz((.8,1.8,2.4),50,.8)
c=bpy.data.cameras.new('c');C=bpy.data.objects.new('c',c);S.collection.objects.link(C);S.camera=C
def foto(n,p,t,f,wh):c.lens=f;C.location=p;C.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler();S.render.resolution_x,S.render.resolution_y=wh;S.render.filepath='/home/claude/r/real/'+n;bpy.ops.render.render(write_still=True)
foto('r1.png',(.16,-1.0,1.48),(0,0,1.42),66,(800,1000));foto('r2.png',(.5,-4.2,1.2),(0,0,.80),72,(560,1000))
if 'l' in sys.argv:foto('r3.png',(1.3,-.1,1.5),(0,0,1.38),66,(560,700))
