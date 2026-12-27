from glb import *
from PIL import Image
import io
from scipy.spatial import cKDTree
F=np.float32
def ss(x,a,b):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def leer(g,name):
    m=[m for m in g.j['meshes'] if name in m['name']][0];p=m['primitives'][0];a=p['attributes'];d=dict(p=g.acc(a['POSITION']).astype(F),n=g.acc(a['NORMAL']).astype(F),u=g.acc(a['TEXCOORD_0']).astype(F),j=g.acc(a['JOINTS_0']).astype(int),w=g.acc(a['WEIGHTS_0']).astype(F),t=g.acc(p['indices']).reshape(-1,3).astype(int))
    tn=m.get('extras',{}).get('targetNames',[]) or p.get('extras',{}).get('targetNames',[]);d['m']={k:g.acc(q['POSITION']).astype(F) for k,q in zip(tn,p.get('targets',[]))}
    mt=g.j['materials'][p['material']]['pbrMetallicRoughness'].get('baseColorTexture')
    d['img']=Image.open(io.BytesIO(g.img(g.j['textures'][mt['index']]['source']))) if mt else None;return d
def soldar(p):
    q,i=np.unique(np.round(p,5),axis=0,return_inverse=True);return i.ravel()
def normales(d):
    p,t=d['p'],d['t'];i=soldar(p);c=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]);n=np.zeros((i.max()+1,3))
    for k in range(3):np.add.at(n,i[t[:,k]],c)
    n/=np.maximum(np.linalg.norm(n,axis=1),1e-12)[:,None];d['n']=n[i].astype(F);return d
def quita(d,keep):
    t=d['t'][keep[d['t']].all(1)];u=np.unique(t);r=np.full(len(d['p']),-1);r[u]=np.arange(len(u));e={k:d[k][u] for k in('p','n','u','j','w') };e['t']=r[t];e['m']={k:v[u] for k,v in d['m'].items()};e['img']=d['img'];
    if 'c' in d:e['c']=d['c'][u]
    return e
def comps(d):
    import scipy.sparse as sp;from scipy.sparse.csgraph import connected_components as cc
    i=soldar(d['p']);J=i[d['t']];e=np.r_[J[:,[0,1]],J[:,[1,2]]];_,l=cc(sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(i.max()+1,)*2));return l[i]
def subdiv(d): # Loop sencillo: una división con suavizado, conserva costuras de textura
    p,t=d['p'],d['t'];e=np.sort(np.r_[t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]],1);E,inv=np.unique(e,axis=0,return_inverse=True);inv=inv.ravel();n=len(p);nt=len(t);a,b,c=[n+inv[k*nt:(k+1)*nt] for k in range(3)]
    med=lambda x:np.r_[x,(x[E[:,0]]+x[E[:,1]])/2]
    # curvatura: el punto medio sale hacia la superficie que dictan las normales (PN)
    A,B,na,nb=p[E[:,0]],p[E[:,1]],d['n'][E[:,0]],d['n'][E[:,1]];s=((B-A)*na).sum(1)[:,None]*na-((B-A)*nb).sum(1)[:,None]*nb;q=med(p);q[n:]-=s/8
    r=dict(d);r['p']=q.astype(F);r['u']=med(d['u']).astype(F);nn=med(d['n']);r['n']=(nn/np.maximum(np.linalg.norm(nn,axis=1),1e-9)[:,None]).astype(F);r['m']={k:med(v).astype(F) for k,v in d['m'].items()}
    W=np.zeros((len(E),8));JJ=np.c_[d['j'][E[:,0]],d['j'][E[:,1]]];WW=np.c_[d['w'][E[:,0]],d['w'][E[:,1]]]/2
    nj=np.zeros((len(E),4),int);nw=np.zeros((len(E),4),F)
    B_=JJ.max()+1;M=np.zeros((len(E),B_),F);np.add.at(M,(np.repeat(np.arange(len(E)),8),JJ.ravel()),WW.ravel());o=np.argsort(-M,1)[:,:4];nw=np.take_along_axis(M,o,1);nw/=nw.sum(1)[:,None];r['j']=np.r_[d['j'],o];r['w']=np.r_[d['w'],nw].astype(F)
    if 'c' in d:r['c']=med(d['c'])
    r['t']=np.r_[np.c_[t[:,0],a,c],np.c_[a,t[:,1],b],np.c_[c,b,t[:,2]],np.c_[a,b,c]];return r
