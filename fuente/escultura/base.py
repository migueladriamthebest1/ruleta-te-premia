import numpy as np
from skimage.measure import marching_cubes
from scipy.ndimage import map_coordinates
F=np.float32
def A(*v):return np.array(v,F)
def ln(v):return np.sqrt((v*v).sum(-1))
def sph(p,c,r):return ln(p-A(*c))-r
def ell(p,c,r):
    q=p-A(*c);r=A(*r);k0=ln(q/r);k1=ln(q/(r*r));return k0*(k0-1)/np.maximum(k1,1e-6)
def cap(p,a,b,r0,r1=None):
    r1=r0 if r1 is None else r1;a=A(*a);d=A(*b)-a;h=np.clip(((p-a)@d)/(d@d),0,1);return ln(p-a-h[...,None]*d)-(r0+(r1-r0)*h)
def smin(a,b,k):h=np.maximum(k-np.abs(a-b),0)/k;return np.minimum(a,b)-h*h*k*.25
def smax(a,b,k):return -smin(-a,-b,k)
def ss(x,a,b):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def gau(p,c,r):q=p-A(*c);return np.exp(-(q*q).sum(-1)/(r*r))
def mallar(f,lo,hi,h):
    ax=[np.arange(l,u+h,h,dtype=F) for l,u in zip(lo,hi)];n=[len(a) for a in ax];D=np.empty(n,F)
    for i in range(0,n[0],8):
        g=np.stack(np.meshgrid(ax[0][i:i+8],ax[1],ax[2],indexing='ij'),-1).astype(F);D[i:i+8]=f(g)
    v,t,_,_=marching_cubes(D,0);v=v.astype(F);t=t[:,::-1].copy()
    G=lambda p:map_coordinates(D,((p-A(*lo))/h).T,order=1,mode='nearest')
    p=v*h+A(*lo);e=h*1.1;nn=np.stack([G(p+A(*o)*e)-G(p-A(*o)*e) for o in((1,0,0),(0,1,0),(0,0,1))],-1);nn/=np.maximum(ln(nn),1e-6)[:,None]
    # asegurar orientación hacia afuera
    c=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]);
    if ((c*nn[t[:,0]]).sum(-1)).mean()<0:t=t[:,::-1]
    ao=np.zeros(len(p),F)
    for i,s in enumerate((1.5,3,6,11,18)):ao+=np.clip((s*h-G(p+nn*s*h)),0,None)/(s*h)*(.34*.82**i)
    return p,nn,t,np.clip(1-ao*.72,0,1)
def recorta(m,keep):
    p,n,t,ao=m;ok=keep(p);t=t[ok[t].all(1)];u=np.unique(t);r=np.full(len(p),-1);r[u]=np.arange(len(u));return p[u],n[u],r[t],ao[u]
def tubo(P,R,seg=24,rad=8,flat=1.,up=None):
    """Mechón: curva Catmull-Rom con grosor variable y sección aplanada."""
    P=np.array(P,float);n=len(P);T=np.linspace(0,n-1,seg+1);Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]);c=[]
    for x in T:
        i=min(int(x),n-2);u=x-i;a,b,d,e=Q[i:i+4];c.append(.5*(2*b+(d-a)*u+(2*a-5*b+4*d-e)*u*u+(-a+3*b-3*d+e)*u**3))
    c=np.array(c);tg=np.gradient(c,axis=0);tg/=np.linalg.norm(tg,axis=1)[:,None];up=np.array([0,0,1.]) if up is None else up
    V=[];N=[];U=[]
    for i in range(seg+1):
        o=up(c[i]) if callable(up) else up;s=np.cross(tg[i],o);s/=max(np.linalg.norm(s),1e-6);o=np.cross(s,tg[i]);r=R(i/seg)
        for j in range(rad):
            a=j/rad*2*np.pi;ca,sa=np.cos(a),np.sin(a);V.append(c[i]+s*ca*r+o*sa*r*flat);k=s*ca*flat+o*sa;N.append(k/np.linalg.norm(k));U.append((j/rad*2 if j<=rad/2 else 2-j/rad*2,i/seg))
    t=[]
    for i in range(seg):
        for j in range(rad):
            a=i*rad+j;b=i*rad+(j+1)%rad;t+=[(a,b,a+rad),(b,b+rad,a+rad)]
    V=np.array(V,F);N=np.array(N,F);t=np.array(t);x=np.cross(V[t[:,1]]-V[t[:,0]],V[t[:,2]]-V[t[:,0]])
    if (x*N[t[:,0]]).sum()<0:t=t[:,::-1]
    return V,N,t,np.array(U,F)
def une(L):
    o=0;R=[[] for _ in L[0]]
    for m in L:
        for i,x in enumerate(m):R[i].append(x+o if i==2 else x)
        o+=len(m[0])
    return [np.concatenate(x) for x in R]
def hexa(s):return np.array([int(s[i:i+2],16)/255 for i in(1,3,5)],F)
def mix(a,b,w):return a+(b-a)*w[:,None]

def alisa(m,it):
    p,n,t,ao=m;from scipy.sparse import coo_matrix;i=np.concatenate([t[:,0],t[:,1],t[:,2]]);j=np.concatenate([t[:,1],t[:,2],t[:,0]]);W=coo_matrix((np.ones(len(i)*2),(np.r_[i,j],np.r_[j,i])),shape=(len(p),)*2).tocsr();W.data[:]=1;g=np.asarray(W.sum(1)).ravel()[:,None]
    for _ in range(it):p=p+.5*(W@p/g-p);p=p-.52*(W@p/g-p);n=n+.6*(W@n/g-n)
    n=n/np.maximum(ln(n),1e-6)[:,None];ao=(W@ao[:,None]/g)[:,0]*.5+ao*.5;return p.astype(F),n.astype(F),t,ao.astype(F)
def bola(k):
    th,ph=np.meshgrid(np.linspace(0,np.pi,k),np.linspace(0,2*np.pi,k*2),indexing='ij');d=np.stack([np.sin(th)*np.cos(ph),np.cos(th),-np.sin(th)*np.sin(ph)],-1).reshape(-1,3).astype(F);w=k*2;t=[]
    for i in range(k-1):
        for j in range(w-1):a=i*w+j;t+=[(a,a+w,a+1),(a+1,a+w,a+w+1)]
    return d,d.copy(),np.array(t),None
def deci(m,k): # simplifica
    return m
