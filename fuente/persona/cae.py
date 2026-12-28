"""Caída real de la tela: la prenda se simula en Blender con los brazos abajo y luego se devuelve a la pose de armado."""
import bpy,numpy as np,time
from malla import *
def huesos(wp,JN,ang):
    A=np.repeat(np.eye(4)[None],len(JN),0)
    for s,l in((1,'l'),(-1,'r')):
        c,n=np.cos(-s*ang),np.sin(-s*ang);R=np.eye(4);R[:2,:2]=[[c,-n],[n,c]];o=np.array(wp['upperarm_'+l]);R[:3,3]=o-R[:3,:3]@o
        for k,j in enumerate(JN):
            if j.endswith('_'+l) and any(j.startswith(q) for q in('upperarm','lowerarm','hand','index','middle','ring','pinky','thumb')):A[k]=R
        c,n=np.cos(-s*.10),np.sin(-s*.10)
    return A
def mat(d,A):return np.einsum('vk,vkab->vab',d['w'].astype(float),A[d['j']])
def aplica(M,p):return np.einsum('vab,vb->va',M[:,:3,:3],p)+M[:,:3,3]
az=lambda p:np.c_[p[:,0],-p[:,2],p[:,1]].tolist()
def simular(d,choques,A,pin,cuadros=55,holgura=.06,doblez=.35,suaviza=0):
    t0=time.time();bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.frame_start=1;S.frame_end=cuadros;S.render.fps=24
    M=mat(d,A);p=aplica(M,d['p'].astype(float));i=soldar(d['p']);m=i.max()+1;P=np.zeros((m,3));P[i]=p;pw=np.zeros(m);pw[i]=pin
    t=i[d['t']];t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
    for c,corr in choques:
        q=aplica(mat(c,A),(c['p']+c['n']*corr).astype(float));me=bpy.data.meshes.new('c');me.from_pydata(az(q),[],c['t'].tolist());o=bpy.data.objects.new('c',me);S.collection.objects.link(o);bpy.context.view_layer.objects.active=o;o.modifiers.new('k','COLLISION');o.collision.thickness_outer=.002;o.collision.thickness_inner=.02;o.collision.cloth_friction=8
    me=bpy.data.meshes.new('t');me.from_pydata(az(P),[],t.tolist());o=bpy.data.objects.new('t',me);S.collection.objects.link(o);g=o.vertex_groups.new(name='pin')
    for v in np.where(pw>.001)[0]:g.add([int(v)],float(pw[v]),'REPLACE')
    mo=o.modifiers.new('cl','CLOTH');s=mo.settings;s.quality=7;s.mass=.18;s.tension_stiffness=s.compression_stiffness=22;s.shear_stiffness=8;s.bending_stiffness=doblez;s.tension_damping=s.compression_damping=8;s.bending_damping=.6;s.air_damping=1.5;s.vertex_group_mass='pin';s.pin_stiffness=1;s.shrink_min=-holgura
    mo.collision_settings.distance_min=.0025;mo.collision_settings.collision_quality=3;mo.collision_settings.use_self_collision=False;mo.point_cache.frame_end=cuadros
    for f in range(1,cuadros+1):S.frame_set(f)
    ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get());q=np.array([v.co[:] for v in ev.data.vertices]);q=np.c_[q[:,0],q[:,2],-q[:,1]]
    print('tela',m,'puntos',round(time.time()-t0),'s; movimiento medio cm',round(np.linalg.norm(q-P,axis=1).mean()*100,2),'máx',round(np.linalg.norm(q-P,axis=1).max()*100,1),flush=True)
    e=np.unique(np.sort(np.r_[t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]],1),axis=0)
    for it in range(suaviza*2): # Taubin: quita picos sin encoger
        s_=np.zeros_like(q);n_=np.zeros(m);np.add.at(s_,e[:,0],q[e[:,1]]);np.add.at(s_,e[:,1],q[e[:,0]]);np.add.at(n_,e.ravel(),1);q=q+(.55 if it%2==0 else -.50)*(s_/np.maximum(n_,1)[:,None]-q)*((n_>0)[:,None])
    q=q[i];Mi=np.linalg.inv(M);r=dict(d);r['p']=aplica(Mi,q).astype(F);return normales(r)
