"""Uniforme médico celeste: blusa con cuello en V, corte bajo el busto, bolsillos, y pantalón recto con bolsillo lateral."""
from malla import *
import cv2,bpy
from mathutils.bvhtree import BVHTree
CE=np.array([.585,.775,.885]);VY,VA,VH=1.207,.058,1.330 # punta, medio ancho arriba y altura del cuello
YC=1.082;PX=.082
vx=lambda y:VA*np.clip((y-VY)/(VH-VY),0,1)**.92
def junta(*L):
    o=0;r={k:[] for k in('p','n','u','j','w','t')}
    for d in L:
        for k in r:r[k].append(d[k]+(o if k=='t' else 0))
        o+=len(d['p'])
    r={k:np.concatenate(v) for k,v in r.items()};r['m']={};r['img']=L[0]['img'];return r
def pintar(d,fun,H):
    im=np.repeat(np.repeat((CE*255)[None,None],H,0),H,1).astype(np.uint8);p,u,t=d['p'],d['u']*H,d['t']
    for a in t:
        q=u[a];lo=np.clip(np.floor(q.min(0)).astype(int)-2,0,H-1);hi=np.clip(np.ceil(q.max(0)).astype(int)+3,1,H);xx,yy=np.meshgrid(np.arange(lo[0],hi[0])+.5,np.arange(lo[1],hi[1])+.5);v0,v1=q[1]-q[0],q[2]-q[0];den=v0[0]*v1[1]-v1[0]*v0[1]
        if abs(den)<1e-9:continue
        b1=((xx-q[0,0])*v1[1]-(yy-q[0,1])*v1[0])/den;b2=((yy-q[0,1])*v0[0]-(xx-q[0,0])*v0[1])/den;b0=1-b1-b2;m=(b0>-.2)&(b1>-.2)&(b2>-.2)
        if m.any():im[lo[1]:hi[1],lo[0]:hi[0]][m]=np.clip(fun(b0[...,None]*p[a[0]]+b1[...,None]*p[a[1]]+b2[...,None]*p[a[2]])*CE*255,0,255).astype(np.uint8)[m]
    d['img']=Image.fromarray(im)
def costura(d,puntada=True): # surco oscuro con pespunte claro a los lados
    a=np.abs(d);return 1-.26*np.exp(-(a/.0011)**2)+(.05*np.exp(-((a-.0038)/.0012)**2)-.10*np.exp(-((a-.0062)/.0007)**2) if puntada else 0)
def tela_top(X):
    x,y,z=X[...,0],X[...,1],X[...,2];ax=np.abs(x);f=np.ones(x.shape);to=ax<.20
    f*=np.where(to&(z>-.03),costura(y-(YC+.012*(ax/.12)**2)),1)
    f*=np.where((z>.02)&to,costura(ax-(PX+.018*ss(y,1.13,1.28))),1)
    f*=np.where((ax>.13)&(y>1.10),costura(ax-.163-.02*ss(y,1.30,1.18)),1)*np.where(ax>.2,costura(ax-.272),1)
    return f[...,None]*np.ones(3)
def tela_pan(X):
    x,y,z=X[...,0],X[...,1],X[...,2];f=np.ones(x.shape);f*=costura(y-.062)
    cx=np.where(y<.80,.13,.10);lat=(np.abs(x)>cx)&(np.abs(z-.012)<.03);f*=np.where(lat,costura(z-.012),1)
    f*=np.where((np.abs(y-.42)<.02)&(z>.02),costura(y-.42-.01*np.sin(x*20),False),1) # corte de rodilla
    b=(x<-.13);dz=np.maximum(np.abs(z-.030)-.052,np.abs(y-.575)-.075);f*=np.where(b,costura(dz),1)*np.where(b&(dz<0),costura(y-.628)*.985,1)
    return f[...,None]*np.ones(3)
def arbol(d):return BVHTree.FromPolygons(d['p'].tolist(),d['t'].tolist())
def sobre(d,B,P,off): # pega puntos a la tela y hereda sus huesos
    q=[];n=[]
    for p in P:r=B.find_nearest(p.tolist());q.append(r[0][:]);n.append(r[1][:])
    q,n=np.array(q),np.array(n);_,k=cKDTree(d['p']).query(q);n=d['n'][k];return q+n*np.asarray(off)[:,None],n,d['j'][k],d['w'][k]
def cinta(d,B,A,C,plano,cerrada=False,alto=.0032): # tira de tela entre los bordes A y C, con grosor
    m=len(A);pr=[(0,.0002),(0,alto*.8),(.10,alto),(.35,alto),(.65,alto),(.90,alto),(1,alto*.8),(1,.0002)];X=[];
    for u,h in pr:X.append((A*(1-u)+C*u,np.full(m,h)))
    p,n,j,w=sobre(d,B,np.concatenate([x[0] for x in X]),np.concatenate([x[1] for x in X]));k=len(pr);t=[]
    for a in range(k-1):
        for i in range(m-1):q=a*m+i;t+=[(q,q+1,q+m),(q+1,q+m+1,q+m)]
    t=np.array(t);nn=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]])
    if (nn*n[t[:,0]]).sum()<0:t=t[:,::-1]
    r=normales(dict(p=p.astype(F),n=n.astype(F),u=np.repeat([plano],len(p),0).astype(F),j=j,w=w,t=t,m={},img=None));return r
def armar(T,jean):
    # ---- pantalón: recto y suelto ----
    J=jean;p=J['p'].astype(float);y=p[:,1].copy();s=np.sign(p[:,0]);c=np.zeros((len(p),2));bins=np.linspace(.07,.72,16)
    for q in(-1,1):
        k0=s==q;cc=[]
        for b in bins:
            k=k0&(np.abs(y-b)<.045);cc.append([(p[k,0].min()+p[k,0].max())/2,(p[k,2].min()+p[k,2].max())/2])
        cc=np.array(cc);c[k0]=np.stack([np.interp(y[k0],bins,cc[:,i]) for i in(0,1)],1)
    v=p[:,[0,2]]-c;r=np.linalg.norm(v,axis=1);an=np.arctan2(v[:,1],v[:,0]);pi=ss(y,.74,.60);me=np.interp(y,[.08,.25,.42,.60],[.073,.070,.074,.086]);r2=np.where(r<me,me*.86+r*.14,r+.004)
    r2+=.0032*np.sin(y*46+an*2+s)*np.exp(-((y-.42)/.09)**2)+.0030*np.sin(an*5+y*9)*ss(y,.35,.1)+.0035*np.sin(y*70+an*1.5)*np.exp(-((y-.11)/.05)**2);nr=r*(1-pi)+r2*pi+.004*(1-pi);p[:,[0,2]]=c+v/np.maximum(r,1e-6)[:,None]*nr[:,None];p[:,1]=np.where(y<.42,.42-(.42-y)*(.42-.050)/(.42-.079),y);J['p']=p.astype(F);J=normales(J);pintar(J,tela_pan,1024)
    # ---- blusa ----
    T=normales(subdiv(normales(T)));p=T['p'].astype(float);n=T['n'];y=p[:,1].copy();tor=ss(np.abs(p[:,0]),.215,.165);an=np.arctan2(p[:,0],p[:,2]-.03);ab=ss(y,YC+.005,.84)
    p+=n*(.0040+.0045*(1-tor)*ss(np.abs(p[:,0]),.2,.27))[:,None]
    p[:,1]=np.where((y<1.03)&(tor>.5),1.03-(1.03-y)*(1.03-.775)/(1.03-.8364),y)
    h=np.stack([p[:,0],0*y,p[:,2]-.03],1);h/=np.linalg.norm(h,axis=1)[:,None]
    fo=(.0042*np.sin(an*9+.7)+.0026*np.sin(an*17+2+y*6)+.002*np.sin(an*5-y*14))*ss(y,YC,.86);p+=h*((.019*ab+.010*np.exp(-((y-.99)/.05)**2)+fo)*tor)[:,None]
    # la blusa siempre queda por fuera del pantalón
    d,k=cKDTree(J['p']).query(p);e=((p-J['p'][k])*h).sum(1);p+=h*(np.clip(.009-e,0,.05)*(d<.06)*tor*(p[:,1]<.90))[:,None]
    # arrugas suaves en la axila y el busto
    p+=n*(.0016*np.sin((y*1.0+np.abs(p[:,0])*1.3)*95)*np.exp(-((np.abs(p[:,0])-.16)/.035)**2)*ss(y,1.06,1.12))[:,None]
    T['p']=p.astype(F);T=normales(T);T=normales(subdiv(T));pintar(T,tela_top,2048);B=arbol(T)
    pl=T['u'][np.argmin(np.abs(T['p']-np.array([0,.95,.15])).sum(1))]
    # tira del cuello en V
    yy=np.linspace(VY,VH,26);R=np.stack([vx(yy),yy,np.interp(yy,[1.2,1.25,1.3,1.33],[.135,.105,.065,.030])],1);a=np.linspace(.12,1,14)*np.pi/2;esp=np.stack([VA*np.cos(a),VH+.006*np.sin(a),.022-.066*np.sin(a)],1);der=np.r_[R,esp];izq=der[::-1]*[-1,1,1]
    A=np.r_[izq[1:],der[1:]] if 0 else np.r_[izq[:-1],der];tg=np.gradient(A,axis=0);tg/=np.maximum(np.linalg.norm(tg,axis=1),1e-9)[:,None];Q,N,_,_=sobre(T,B,A,np.zeros(len(A)));la=np.cross(N,tg);la/=np.linalg.norm(la,axis=1)[:,None]
    if la[len(A)//2+12,0]<0:la=-la
    i0=len(izq)-1;la[i0]=[0,-1,0];an_=np.full(len(A),.021);an_[i0]=.030;C=Q+la*an_[:,None]
    cu=cinta(T,B,Q,C,pl)
    # bolsillos
    bo=[]
    for q in(-1,1):
        m=22;x=np.linspace(PX-.004,.158,m)*q;yt=.965-.012*np.linspace(0,1,m);z=np.linspace(.17,.115,m)
        for y0,y1,al in((yt,np.full(m,.792),.0030),(yt+.002,yt-.018,.0052)):
            A_=np.stack([x,y0,z],1);C_=np.stack([x,y1,z],1);fil=[A_*(1-u)+C_*u for u in np.linspace(0,1,14)]
            # malla con bordes doblados hacia la tela
            G_=np.stack(fil);of=np.full(G_.shape[:2],al);of[0]=of[-1]=.0003;of[:,0]=of[:,-1]=.0003;G_[1]=G_[0]*.985+G_[1]*.015;G_[-2]=G_[-1]*.985+G_[-2]*.015;G_[:,1]=G_[:,0]*.985+G_[:,1]*.015;G_[:,-2]=G_[:,-1]*.985+G_[:,-2]*.015
            pp,nn,jj,ww=sobre(T,B,G_.reshape(-1,3),of.ravel());t=[]
            for a in range(13):
                for i in range(m-1):k=a*m+i;t+=[(k,k+m,k+1),(k+1,k+m,k+m+1)]
            t=np.array(t);cr=np.cross(pp[t[:,1]]-pp[t[:,0]],pp[t[:,2]]-pp[t[:,0]])
            if (cr*nn[t[:,0]]).sum()<0:t=t[:,::-1]
            bo.append(normales(dict(p=pp.astype(F),n=nn.astype(F),u=np.repeat([pl],len(pp),0).astype(F),j=jj,w=ww,t=t,m={},img=None)))
    # escote: se quita la tela que queda dentro de la V (el borde lo tapa la tira)
    ce=T['p'][T['t']].mean(1);den=(ce[:,2]>.005)&(ce[:,1]>VY-.004)&(np.abs(ce[:,0])<vx(ce[:,1]-0)+.007*(ce[:,1]>VY+.004))|(ce[:,1]>VH+.002)&(np.abs(ce[:,0])<.075)
    T['t']=T['t'][~den];im=T['img'];T=junta(T,cu,*bo);T['img']=im;return T,J
