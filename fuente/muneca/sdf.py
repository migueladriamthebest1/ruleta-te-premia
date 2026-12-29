import numpy as np,bpy
from skimage.measure import marching_cubes
from scipy.ndimage import map_coordinates
A=lambda *v:np.array(v,float)
def smin(a,b,k):
    if k<=0:return np.minimum(a,b)
    h=np.maximum(k-np.abs(a-b),0)/k;return np.minimum(a,b)-h*h*k*.25
def smax(a,b,k):return -smin(-a,-b,k)
def el(P,c,r):
    r=np.asarray(r,float);q=P-np.asarray(c);k0=np.sqrt(((q/r)**2).sum(-1));k1=np.sqrt(((q/(r*r))**2).sum(-1));return k0*(k0-1)/np.maximum(k1,1e-9)
def rc(P,a,b,r1,r2):
    a=np.asarray(a,float);b=np.asarray(b,float);d=b-a;t=np.clip(((P-a)@d)/max(d@d,1e-12),0,1);return np.sqrt(((P-a-t[...,None]*d)**2).sum(-1))-(r1+(r2-r1)*t)
def cadena(P,pts,rs,k=.0,ap=None):
    """mechon: puntos suavizados, radios"""
    pts=np.asarray(pts,float);n=len(pts);u=np.linspace(0,n-1,max(9,3*n));from scipy.interpolate import CubicSpline
    q=CubicSpline(range(n),pts)(u) if n>2 else np.c_[[np.interp(u,range(n),pts[:,i]) for i in range(3)]].T;r=np.interp(u,range(n),rs);d=None
    for i in range(len(q)-1):
        e=rc(P,q[i],q[i+1],r[i],r[i+1]);d=e if d is None else np.minimum(d,e)
    return d
def malla(f,lo,hi,h,n,mats,col=None,S=None,suave=1):
    lo=np.asarray(lo,float);hi=np.asarray(hi,float);N=np.ceil((hi-lo)/h).astype(int)+1;V=np.empty(N,'f4');ys=lo[1]+h*np.arange(N[1]);zs=lo[2]+h*np.arange(N[2]);Y,Z=np.meshgrid(ys,zs,indexing='ij')
    for i in range(0,N[0],8):
        xs=lo[0]+h*np.arange(i,min(i+8,N[0]));P=np.empty((len(xs),N[1],N[2],3));P[...,0]=xs[:,None,None];P[...,1]=Y;P[...,2]=Z;V[i:i+8]=f(P)
    v,t,_,_=marching_cubes(V,0);p=v*h+lo;me=bpy.data.meshes.new(n);me.from_pydata(p.tolist(),[],t.tolist());me.polygons.foreach_set('use_smooth',[True]*len(t))
    e=1e-3;g=np.stack([f(p+e*np.eye(3)[i])-f(p-e*np.eye(3)[i]) for i in range(3)],-1);g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-9;me.normals_split_custom_set_from_vertices(g.tolist())
    o=bpy.data.objects.new(n,me);bpy.context.scene.collection.objects.link(o)
    if col is not None:
        c=col(p,g);a=me.color_attributes.new('c','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.c_[c,np.ones(len(c))].ravel().astype('f4'))
        L=mats.node_tree;x=L.nodes.new('ShaderNodeVertexColor');x.layer_name='c';L.links.new(x.outputs[0],L.nodes['Principled BSDF'].inputs['Base Color'])
    me.materials.append(mats);return o
def frente(f,x,z,y0=-3.,y1=1.,n=60):
    """y de la superficie vista desde el frente"""
    x=np.atleast_1d(x).astype(float);z=np.atleast_1d(z).astype(float);y=np.full(x.shape,y0)
    for _ in range(n):y=np.minimum(y+f(np.stack([x,y,z],-1))*.8,y1)
    return y
def lin(h):
    c=np.array([int(h[i:i+2],16) for i in(0,2,4)])/255;return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def parche(f,img,cx,cz,w,asp,off=.004,name='logo'):
    n,m=24,12;u,v=np.meshgrid(np.linspace(0,1,n),np.linspace(0,1,m));x=cx+(u-.5)*w;z=cz+(v-.5)*w/asp;y=frente(f,x.ravel(),z.ravel())-off
    me=bpy.data.meshes.new(name);F=[(j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i) for j in range(m-1) for i in range(n-1)];me.from_pydata(np.c_[x.ravel(),y,z.ravel()].tolist(),[],F);uv=me.uv_layers.new();l=np.array(F).ravel();uv.data.foreach_set('uv',np.c_[u.ravel()[l],v.ravel()[l]].ravel().astype('f4'));me.polygons.foreach_set('use_smooth',[True]*len(F))
    o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);M=bpy.data.materials.new(name);M.use_nodes=True;b=M.node_tree.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=.7;t=M.node_tree.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(img);M.node_tree.links.new(t.outputs[0],b.inputs['Base Color']);M.node_tree.links.new(t.outputs[1],b.inputs['Alpha']);me.materials.append(M);return o
