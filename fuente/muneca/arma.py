# Construye una muñeca animable (malla + huesos + gestos) para la app: python3 arma.py peli|mini
import sys,json,struct,numpy as np,time;sys.path.insert(0,'/home/claude/r/op')
from sdf import smin,smax,el,rc,cadena,frente,lin,A
from skimage.measure import marching_cubes
import fast_simplification as fs
from mathutils.bvhtree import BVHTree
import cv2
ver=sys.argv[1];mini=ver=='mini';F=np.float32
def ss(x,a,b):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
b_=open('/home/claude/r/site/chica.bin','rb').read();H0=json.loads(b_[4:4+struct.unpack('<I',b_[:4])[0]])['_'];JN=[x[0] for x in H0['huesos']];PA={x[0]:x[1] for x in H0['huesos']};W={x[0]:A(*x[2:]) for x in H0['huesos']}
# ------- medidas (y arriba, z al frente) -------
hs=.285 if mini else .186;hc=A(0,1.625,.035) if mini else A(0,1.558,.035);DEL=.46 if mini else .10;HIP=.86 if mini else .80
RA=.052 if mini else .041;HS=1.05 if mini else .98
SH=A(.15103,1.24154,.02007);EL=A(.37943,1.24154,.02007);HA=A(.58723,1.24154,.02007)
for n in('pelvis','thigh_l','thigh_r','calf_l','calf_r','foot_l','foot_r','ball_l','ball_r'):W[n][1]=DEL+W[n][1]*(HIP-DEL)/.80 if 'pelvis' not in n else HIP+.012
for s in('l','r'):
    g=1 if s=='l' else -1;px=.088 if mini else .083
    for n,x in(('thigh',px),('calf',px*1.02),('foot',px*1.05),('ball',px*1.05)):W[f'{n}_{s}'][0]=g*x
    for i,(f,(x,L)) in enumerate(zip(('index','middle','ring','pinky'),((.026,.052),(.0085,.060),(-.0090,.055),(-.0255,.042)))):
        a=.10*(x/.026)
        for j,t in enumerate((0,.40,.72)):W[f'{f}_0{j+1}_{s}']=A(g*(HA[0]+HS*(.066+np.cos(a)*L*t)),HA[1]-HS*.004*t,HA[2]+HS*(x+np.sin(a)*L*t))
    for j,(x,n_,d) in enumerate(((.022,.004,.016),(.040,.008,.033),(.052,.011,.050))):W[f'thumb_0{j+1}_{s}']=A(g*(HA[0]+HS*d),HA[1]-HS*n_,HA[2]+HS*x)
W['neck_01']=A(0,1.30,.005);W['head']=hc+hs*A(0,-.52,-.08)
# ------- cabeza, en radios: x, y (atrás), z (arriba) -------
loc=lambda P:np.stack([(P[...,0]-hc[0])/hs,-(P[...,2]-hc[2])/hs,(P[...,1]-hc[1])/hs],-1)
mun=lambda p:np.stack([p[...,0]*hs+hc[0],p[...,2]*hs+hc[1],-p[...,1]*hs+hc[2]],-1)
PIEL=lin('F0BD98');CEL=lin('8CC4E6');CEL2=lin('6CACD6');PELO=lin('58321F')
ex,ez=(.37,-.10) if mini else (.355,-.06);er=A(.235,.17,.285) if mini else A(.215,.17,.245)
craneo=lambda P,o=0:el(P,(0,.06,.12),A(.97,1.,.98)+o)
def carabase(P):
    X=P.copy();X[...,0]=np.abs(X[...,0]);d=craneo(P)
    d=smin(d,el(X,(.36,-.42,-.38),(.5,.48,.44)) if mini else el(X,(.33,-.45,-.32),(.46,.45,.40)),.35);return smin(d,el(P,(0,-.52,-.60),(.30,.30,.24)) if mini else el(P,(0,-.58,-.80),(.23,.27,.20)),.40)
Yc=lambda x,z:frente(carabase,x,z)
eye_y=float(Yc(ex,ez)[0])+.115
def ojo(P,o=0):X=P.copy();X[...,0]=np.abs(X[...,0]);return el(X,(ex,eye_y,ez),er+o)
top0=lambda x:(.205-2.85*x*x+.10*x) if mini else (.185-3.0*x*x+.12*x)
bot0=lambda x:(-.215+2.6*x*x-.02*x) if mini else (-.175+2.6*x*x+.05*x)
OW=.20 if mini else .185
def abre(x,z):v=np.abs(x)-ex;zz=z-ez;return np.maximum(np.maximum(zz-top0(v),bot0(v)-zz),np.abs(v)-OW)
mz=-.52 if mini else -.545;mw=.20 if mini else .22;AB=(mw,mz+.05,mz,mz-.14) # boca esculpida: ancho, comisura, centro de arriba, centro de abajo
def curva(s,u): # orilla de arriba y de abajo; s[4]: 2 = sonrisa en punta, 1 = boca redonda
    f=np.maximum(1-u*u,0)**((s[4] if len(s)>4 else 2.)/2);return s[1]+(s[2]-s[1])*f,s[1]+(s[3]-s[1])*f
def boca(x,z):t,b=curva(AB,x/mw);return np.maximum(np.maximum(z-t,b-z)*.8,np.abs(x)-mw)
def cara(P,corte=True):
    X=P.copy();X[...,0]=np.abs(X[...,0]);d=carabase(P)
    d=smin(d,el(P,(0,-.985,-.27),(.085,.10,.075)) if mini else smin(el(P,(0,-1.0,-.285),(.095,.12,.08)),el(X,(.075,-.93,-.30),(.055,.07,.05)),.06),.12 if mini else .10)
    if not mini:d=smin(d,rc(P,A(0,-.93,-.02),A(0,-1.0,-.24),.05,.06),.16)
    d=smin(d,el(X,(.97,.10,-.14),(.09,.17,.21)),.08);d=smin(d,ojo(P,.028),.07);d=smax(d,-np.maximum(abre(P[...,0],P[...,2]),P[...,1]+.55),.018)
    return smax(d,-np.maximum(boca(P[...,0],P[...,2]),P[...,1]+.60),.026) if corte else d
# ------- cuerpo -------
if mini:tor=[(A(0,1.19,.0),(.168,.135,.118)),(A(0,1.02,.012),(.180,.165,.142)),(A(0,.91,.012),(.195,.105,.150))];hem=.745;zt=1.335;prof=.135;ab=.62
else:tor=[(A(0,1.205,-.012),(.158,.105,.100)),(A(0,1.145,.022),(.134,.095,.106)),(A(0,1.0,-.005),(.124,.15,.094)),(A(0,.86,-.005),(.148,.14,.112))];hem=.685;zt=1.335;prof=.150;ab=.50
INC=np.radians(52);ca,sa=np.cos(INC),np.sin(INC)   # la camisa se esculpe con los brazos abajo a 52 grados
def torso(P,o=0):
    d=None
    for c,r in tor:e=el(P,c,A(*r)+o);d=e if d is None else smin(d,e,.09)
    X=P.copy();X[...,0]=np.abs(X[...,0]);return smin(d,el(X,SH+A(-.012,-.004,0),A(.055,.052,.056)+o),.07)
from scipy.interpolate import PchipInterpolator
_y=[hem-.05,hem,.86,.98,1.08,1.16,1.24];_x=[.205,.203,.200,.194,.184,.168,.140] if mini else [.176,.174,.166,.152,.148,.150,.130];_z=[.166,.165,.163,.158,.146,.126,.095] if mini else [.134,.133,.127,.115,.112,.108,.085]
PX,PZ=PchipInterpolator(_y,_x),PchipInterpolator(_y,_z)
def cuerpo_t(P): # un solo contorno de arriba abajo: la tela cae lisa, sin pliegue en la cintura
    y=np.clip(P[...,1],hem-.05,1.24);rx,rz=PX(y),PZ(y);an=np.arctan2(P[...,2],P[...,0]);q=np.sqrt((P[...,0]/rx)**2+((P[...,2]-.006)/rz)**2);d=(q-1)*np.minimum(rx,rz)-.004*np.clip((hem+.10-P[...,1])/.10,0,1)*np.sin(an*7)
    d=smax(d,P[...,1]-1.235,.06);X=P.copy();X[...,0]=np.abs(X[...,0]);c,r=tor[0];d=smin(d,el(P,c,A(*r)+.014),.10);d=smin(d,el(X,SH+A(-.012,-.004,0),A(.069,.066,.070)),.08);return smax(d,hem-P[...,1],.012)
def manga(P):
    X=P.copy();X[...,0]=np.abs(X[...,0]);v=X-SH;t=v[...,0]*ca-v[...,1]*sa;L=.150 if mini else .142;q=v-t[...,None]*A(ca,-sa,0);r=np.sqrt((q**2).sum(-1));r0=RA*(1.30 if mini else 1.38)
    c=np.maximum(smax(r-(r0+.012*np.clip(t/L,0,1)),t-L,.010),-t-.01);return smax(c,-np.maximum(r-r0*.86,L-.045-t),.008)
def cuelloV(P):k=(P[...,1]-(zt-prof))*ab;return np.maximum(np.abs(P[...,0])-k,-P[...,2]-.0)
rcu=.082 if mini else .068
def camisa(P):
    d=smin(cuerpo_t(P),manga(P),.045);d=smax(d,-cuelloV(P),.012);r=np.sqrt(P[...,0]**2+(P[...,2]+.012)**2)-rcu;return smax(d,-np.maximum(r,zt-.085-P[...,1]),.012)
def vivo(P):
    k=(P[...,1]-(zt-prof))*ab;b=np.abs(np.abs(P[...,0])-k-.009)-.010;b=np.maximum(b,np.maximum(-P[...,2]+.02,zt-prof-.022-P[...,1]));return np.maximum(b,np.abs(smax(smin(cuerpo_t(P),manga(P),.045),-np.maximum(np.sqrt(P[...,0]**2+(P[...,2]+.012)**2)-rcu,zt-.085-P[...,1]),.012)-.001)-.0055)
def cuello(P):return rc(P,hc+A(0,-hs*.70,-.01),A(0,1.27,-.012),hs*(.27 if mini else .265),hs*(.30 if mini else .31))
piel=lambda P:smin(smin(cara(loc(P))*hs,cuello(P),.03),np.maximum(torso(P,-.002),np.maximum(np.maximum(P[...,1]-1.30,1.12-P[...,1]),np.abs(P[...,0])-.11)),.04)
def brazo(P): # en T, lado izquierdo
    d=smin(rc(P,SH+A(.112,0,0),EL,RA*.95,RA*.92),rc(P,EL,HA,RA*.92,RA*.66),.02);c=np.stack([P[...,2]-HA[2],-(P[...,1]-HA[1]),P[...,0]-HA[0]],-1)/HS;h=el(c,(0,0,.035),(.036,.019,.044))
    for x,L,r in((.026,.052,.0118),(.0085,.060,.0122),(-.0090,.055,.0118),(-.0255,.042,.0108)):
        a=.10*(x/.026);p0=A(x,0,.066);p2=p0+A(np.sin(a)*L,.004,np.cos(a)*L);h=smin(h,rc(c,p0-A(0,0,.01),p2,r*1.08,r*.88),.009)
    h=smin(h,np.minimum(rc(c,A(.020,.004,.012),A(.040,.008,.033),.0145,.0132),rc(c,A(.040,.008,.033),A(.060,.013,.062),.0132,.0108)),.016);return smin(d,h*HS,.022)
def pant(P):
    X=P.copy();X[...,0]=np.abs(X[...,0]);px=W['thigh_l'][0];r1,r2=(.092,.076) if mini else (.086,.062);d=rc(X,A(px,HIP,-.004),A(px*1.03,DEL+.075,-.004),r1,r2);d=smin(d,el(P,(0,HIP,-.004),(r1*(1.85 if mini else 1.6),r1*.8,r1*1.15)),.05);return np.maximum(np.maximum(d,DEL+.050-P[...,1]),P[...,1]-(HIP+.05))
def zap(P):
    X=P.copy();X[...,0]=np.abs(X[...,0]);px=W['foot_l'][0];s=1.12 if mini else 1.;d=smin(el(X,(px*1.03,DEL+.034,.045),A(.052,.044,.092)*s),el(X,(px,DEL+.045,-.018),A(.046,.055,.050)*s),.03);return np.maximum(d,DEL-P[...,1])
suela=lambda P:P[...,1]-(DEL+.016)
# ------- pelo -------
rng=np.random.default_rng(4)
def sobre(p,o):
    c=A(0,.06,.12);u=A(*p)-c
    for _ in range(12):u=u-(craneo((u+c)[None])[0]-o)*u/np.linalg.norm(u)
    return u+c
M=[];par=A(.30,-.52,.98)
for i,(tx,tz,ty,r) in enumerate([(-.96,-.10,-.30,.13),(-.90,.16,-.50,.15),(-.70,.42,-.74,.14),(.96,-.10,-.28,.13),(.92,.22,-.44,.13)]):
    s=np.sign(tx);p0=par+A(.02*s,.10*i%.3,0);a=[sobre(p0+(A(tx,ty,tz)-p0)*t+A(0,-.25,.30)*np.sin(t*np.pi)*.6,.075+.05*np.sin(t*np.pi)) for t in(0,.25,.5,.75,1)]
    cae=[A(s*1.02,-.18,-.45),A(s*.98,-.12,-.80)] if abs(tz)<.12 else [];M.append((a+cae,list(np.array([.08,1.0,1.1,1.,.8])*r)+[r*.55,.02][:len(cae)] if cae else list(np.array([.5,1.0,1.1,.85,.25])*r)))
largo=-1.62 if not mini else -1.05
for i,a in enumerate(np.linspace(.05,np.pi-.05,11)):
    x,y=np.cos(a),np.sin(a);L=largo+.12*rng.random();M.append(([A(x*.95,.06+y*.95,.1),A(x,.06+y*.98,-.35),A(x*.92,.10+y*.85,-.85),A(x*.88+.05*np.sin(i*2),.12+y*.72,(L-.85)/2),A(x*.72,.10+y*.62,L)],[.15,.19,.20,.17,.03]))
def pelo(P):
    p=loc(P);d=craneo(p,.085);l=.60-.715*np.abs(p[...,0]-.12)**2;d=smax(d,-np.maximum(p[...,2]-l,p[...,1]+.20),.05);d=smax(d,-(p[...,2]+.55),.1)
    for pts,r in M:d=smin(d,cadena(p,pts,r),.055)
    phi=np.arctan2(p[...,0]-.1,p[...,1]);g=np.sin(phi*46+3*np.sin(p[...,2]*2.2))*.55+np.sin(phi*21+1.5*np.sin(p[...,2]*3))*.45;return (d+.011*g*np.clip(1.2-p[...,2],0,1))*hs*.8
# ------- mallas -------
def malla(f,lo,hi,h,nv):
    lo=A(*lo);hi=A(*hi);N=np.ceil((hi-lo)/h).astype(int)+1;V=np.empty(N,'f4');Y,Z=np.meshgrid(lo[1]+h*np.arange(N[1]),lo[2]+h*np.arange(N[2]),indexing='ij')
    for i in range(0,N[0],8):
        xs=lo[0]+h*np.arange(i,min(i+8,N[0]));P=np.empty((len(xs),N[1],N[2],3));P[...,0]=xs[:,None,None];P[...,1]=Y;P[...,2]=Z;V[i:i+8]=f(P)
    v,t,_,_=marching_cubes(V,0);p=(v*h+lo).astype(F);t=t.astype(np.int32)
    if len(p)>nv:p,t=fs.simplify(p,t,target_reduction=1-nv/len(p))
    n=normal(p,t);e=1e-3;g=np.stack([f(p+e*np.eye(3)[i])-f(p-e*np.eye(3)[i]) for i in range(3)],-1)
    if (g*n).sum()<0:t=t[:,::-1]
    g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-9;return dict(p=p.astype(float),t=t,n=g,m={})
def normal(p,t):
    c=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]);n=np.zeros_like(p,dtype=float)
    for i in range(3):np.add.at(n,t[:,i],c)
    return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
def pesos(d,L): # L: lista de (hueso, peso por vértice)
    n=len(d['p']);w=np.stack([np.broadcast_to(x,(n,)) for _,x in L],1);j=np.array([JN.index(b) for b,_ in L]);o=np.argsort(-w,1)[:,:4];q=np.take_along_axis(w,o,1);J=j[o]
    if q.shape[1]<4:J=np.hstack([J,np.zeros((n,4-q.shape[1]),int)]);q=np.hstack([q,np.zeros((n,4-q.shape[1]))])
    d['j']=J;d['w']=q/q.sum(1,keepdims=True)
def tronco(p,q=1): # pesos de la columna por altura
    y=p[:,1];K=['pelvis','spine_01','spine_02','spine_03'];Y=[W['pelvis'][1]+.02,.93,1.02,1.12];o=[]
    for i,k in enumerate(K):
        a=ss(y,Y[i-1],Y[i]) if i else 1.;b=1-ss(y,Y[i],Y[i+1]) if i<3 else 1.;o.append((k,a*b*q+1e-6))
    return o
t0=time.time();D={};k=1.25 if mini else 1.;b=hs*1.25
D['piel']=d=malla(piel,hc-A(b,max(hs*1.2,hc[1]-1.11),b),hc+A(b,hs*1.2,b),.0024*k,24000);p=d['p']
# color de la piel
q=loc(p);x=np.abs(q[:,0]);c=np.repeat(PIEL[None],len(p),0);mx=lambda c,m,k:c*(1-m[:,None])+m[:,None]*lin(k);fr=q[:,1]<-.2
c=mx(c,.42*np.exp(-((x-.56)/.20)**2-((q[:,2]+.36)/.15)**2)*fr,'E8705F');c=mx(c,np.exp(-(q[:,0]/.12)**2-((q[:,2]+.30)/.10)**2)*(q[:,1]<-.85)*.30,'E0705C')
c=mx(c,.55/(1+np.exp((boca(q[:,0],q[:,2])-.012)/.008))*(q[:,1]<-.5)*0,'B8545A');_z=(np.abs(boca(q[:,0],q[:,2]))<.09)&(q[:,1]<-.3);_h=np.zeros(len(q));_h[_z]=ss(q[_z,1]-frente(lambda P:cara(P,False),q[_z,0],q[_z,2]),.006,.020);_h=np.maximum(_h,_z*ss(-boca(q[:,0],q[:,2]),-.004,.004));c=mx(c,_h,'7A2028');c=mx(c,np.exp(-(np.maximum(abre(q[:,0],q[:,2]),0)/.05)**2)*(q[:,2]>ez+.05)*(q[:,1]<-.3)*.35,'9A5B48');d['c']=c
cu=1/(1+np.exp((cuello(p)-cara(q)*hs)/.004))*(p[:,1]<hc[1]-hs*.5);u=ss(p[:,1],1.27,hc[1]-hs*.85);pesos(d,[('head',(1-cu)+cu*ss(u,.55,1)),('neck_01',cu*ss(u,.0,.5)*(1-ss(u,.55,1))),('spine_03',cu*(1-ss(u,0,.5)))])
# ------- gestos -------
BN=(.182 if mini else .195,mz+.010,mz-.050,mz-.0525,2.) # boca en reposo, cerrada
# por sonido: ancho, comisura, arriba, abajo, redondez | hacia adelante | grosor del labio de arriba y de abajo | mentón
S_=dict(smile=((.056,.052,.004,-.006,0),-.006,(-.10,-.06),0),aa=((-.004,-.018,.034,-.172,-.35),.0,(-.05,-.05),.030),ee=((.034,.012,.026,-.088,-.05),-.004,(-.10,-.08),.008),ih=((.044,.016,.024,-.055,0),-.006,(-.14,-.10),0),oh=((-.074,-.042,.036,-.128,-.95),.040,(.12,.10),.018),ou=((-.108,-.046,.010,-.056,-1.),.078,(.30,.22),0),aprieta=((.004,.004,-.004,.004,0),.006,(-.42,-.42),0),mandi=((0,-.010,0,-.050,0),.0,(0,0),.05),efe=((.012,.004,.030,-.004,0),-.010,(-.05,-.35),0))
def labio(q,s,pr=0,jaw=0,sigue=True):
    s=(s[0]-.004,s[1],s[2]+.018,s[3]-.024,*s[4:]) # el corte de la piel queda escondido debajo de los labios
    x,y,z=q.T;u=x/mw;uc=np.clip(u,-1,1);T0,B0=curva(AB,uc);T1,B1=curva(s,uc);ff=ss(-y,.40,.62);lat=np.exp(-(np.maximum(np.abs(u)-1,0)*mw/.13)**2)
    dz=np.where(z>=T0,(T1-T0)*np.exp(-(np.maximum(z-T0,0)/.13)**2),np.where(z<=B0,(B1-B0)*np.exp(-(np.maximum(B0-z,0)/(.13 if mini else .24))**2),(T1-T0)+((B1-B0)-(T1-T0))*(T0-z)/np.maximum(T0-B0,1e-6)))*lat
    dv=np.maximum(np.maximum(z-T0,B0-z),0);dx=uc*(s[0]-mw)*np.exp(-(dv/.19)**2)*np.exp(-(np.maximum(np.abs(u)-1,0)*mw/.20)**2)
    if jaw:dz=dz-jaw*np.exp(-((z+.88)/.25)**2)*np.exp(-(x/.40)**2)
    x1,z1=x+dx*ff,z+dz*ff;dy=(Yc(x1,z1)-Yc(x,z)) if sigue else 0*x;dy=np.where(np.isfinite(dy)&(np.abs(dy)<.3),dy,0)+.016*np.exp(-(dv/.022)**2)*(np.abs(u)<1.08)-pr*np.exp(-(dv/.09)**2)*np.exp(-(np.maximum(np.abs(u)-.6,0)*mw/.08)**2);return np.stack([x1,y+dy*ff,z1],1)
def parpado(q,k,off,lin_=False):
    x,y,z=q.T;v=np.clip(np.abs(x)-ex,-OW,OW);T0,B0=ez+top0(v),ez+bot0(v);T1=B0+.035 if k>0 else T0+.030;lat=np.exp(-(np.maximum(np.abs(np.abs(x)-ex)-OW,0)/.05)**2);ff=ss(-y,.30,.5)
    dz=np.where(z>=(T0+B0)/2,(T1-T0)*(1 if lin_ else np.exp(-(np.maximum(z-T0,0)/.15)**2)),(.03 if k>0 else 0)*np.exp(-(np.maximum(B0-z,0)/.08)**2))*lat*ff;z1=z+dz;y1=y+np.where(np.abs(dz)>1e-5,Yc(x,z1)-Yc(x,z),0)
    if k>0:ye=frente(lambda P:ojo(P,.030),x,z1);cerca=(np.abs(dz)>1e-4)&(ye<.5)&(y<-.45);y1=np.where(cerca,np.minimum(y1,ye-off+np.maximum(y-Yc(x,z)-.10,0)*0),y1)
    return np.stack([x,y1,z1],1)
q1=labio(q,BN);d['p']=mun(q1);n0=normal(d['p'],d['t']);d['n']=n0;d['mn']={}
suma=lambda s:tuple(a+b for a,b in zip(BN,s))
def gesto(d,g,p1):d['m'][g]=(p1-d['p']);d['mn'][g]=normal(p1,d['t'])-n0
for g,(s,pr,gr,jaw) in S_.items():
    r=labio(q,suma(s),pr*.6,jaw*(.35 if mini else 1.))
    if g=='smile':a=np.exp(-((np.abs(r[:,0])-.47)/.17)**2-((r[:,2]+.36)/.16)**2)*(r[:,1]<-.3);r[:,2]+=.030*a;r[:,1]-=.030*a
    r=q1+(r-q1)*(1-cu)[:,None];gesto(d,g,mun(r))
gesto(d,'abre',mun(q1+(parpado(q,-1,0)-q)));print('cara',len(p),len(d['t']),round(time.time()-t0))
def cabeza(d,w=None):pesos(d,[('head',1.)])
# labios: un anillo continuo con arco de cupido, más lleno abajo
Ys=lambda x,z:frente(lambda P:cara(P,False),x,z)
KN,MN=112,13
def anillo(s,pr,gr,mete=0):
    a=np.linspace(0,2*np.pi,KN,endpoint=False);u=np.sin(a);ar=np.cos(a)>=0;T1,B1=curva(s,u);x=s[0]*u;z=np.where(ar,T1,B1);C=np.stack([x,z],1)
    t=np.roll(C,-1,0)-np.roll(C,1,0);n=np.stack([-t[:,1],t[:,0]],1);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    ref=np.stack([u*.9,np.where(ar,1,-1)*np.sqrt(np.maximum(1-u*u,0))+1e-6],1);n=np.where((n*ref).sum(1,keepdims=True)<0,-n,n);n=n*.55+ref*.45
    for _ in range(5):n=(np.roll(n,1,0)+n*2+np.roll(n,-1,0))/4
    n/=np.linalg.norm(n,axis=1,keepdims=True);k=np.maximum(np.cos(a),0)**.62;j=np.maximum(-np.cos(a),0)**.55;v=np.abs(u)
    hu=(.040*(1+gr[0]))*k*(1+.20*np.exp(-((v-.30)/.17)**2)-.22*np.exp(-(v/.12)**2));hl=(.050*(1+gr[1]))*j*(1+.12*np.exp(-(v/.45)**2));th=.021+hu+hl;bu=.009+(.024*(1+gr[0]))*k+(.031*(1+gr[1]))*j
    X=[]
    for m in range(MN):
        f=-.55+(np.pi+.25+.55)*m/(MN-1);o=th*(1-np.cos(f))/2*np.sign(1);d=bu*np.sin(f);xz=C+n*o[:,None];y=Ys(xz[:,0],xz[:,1])
        y=y-d-pr*np.exp(-(o/.09)**2)+(mete*(~ar)*np.cos(a)**2 if mete else 0);X.append(np.stack([xz[:,0],y,xz[:,1]],1))
    return np.stack(X,1).reshape(-1,3)
def tlab():
    T=[]
    for i in range(KN):
        for m in range(MN-1):a=i*MN+m;b_=((i+1)%KN)*MN+m;T+=[(a,b_,b_+1),(a,b_+1,a+1)]
    return np.array(T)
r0=anillo(BN,0,(0,0));D['labio']=e=dict(p=mun(r0),t=tlab(),m={},mn={});n0_=normal(e['p'],e['t'])
if (n0_.reshape(KN,MN,3)[:,MN//2,2]).mean()<0:e['t']=e['t'][:,::-1];n0_=-n0_
e['n']=n0_
for g,(s_,pr,gr,_j) in S_.items():w_=mun(anillo(suma(s_),pr,gr,.010 if g=='efe' else 0));e['m'][g]=w_-e['p'];e['mn'][g]=normal(w_,e['t'])-n0_
an_=np.repeat(np.arange(KN),MN);fi=np.tile(np.linspace(0,1,MN),KN);dentro=np.exp(-(fi/.22)**2)[:,None];e['c']=lin('E3897C')*(1-dentro)+lin('A5434A')*dentro;cabeza(e)
# pestañas y cejas
yo=lambda x,z:np.minimum(frente(cara,x,z+.012),frente(ojo,x,z))
def linea(fz,x0,x1,rs,n,off,yf,nv,suma_=None):
    f_=[]
    for s in(-1,1):
        t=np.linspace(0,1,n);x=s*(x0+(x1-x0)*t);z=np.array([fz(abs(v),u) for v,u in zip(x,t)]);y=yf(x,z);y=np.minimum(y,np.median(y)+.12);r=np.interp(t,np.linspace(0,1,len(rs)),rs);f_.append((np.c_[x,y-off,z],r))
    return f_
def tubo(L,nv,h=.0011):
    f=lambda P:np.minimum.reduce([rc(loc(P),pts[i],pts[i+1],r[i],r[i+1]) for pts,r in L for i in range(len(pts)-1)])*hs
    Q=np.concatenate([a for a,_ in L]);lo=mun(Q);return malla(f,lo.min(0)-.012*k,lo.max(0)+.012*k,h*k,nv)
xx=.20;tp=lambda v,u=0:ez+top0(v-ex)
L=linea(tp,ex-xx,ex+xx,[.010,.020,.024,.026,.024],12,.004,yo,0);A2=linea(lambda v,u:tp(ex+xx-.01)+.075*u,ex+xx-.015,ex+xx+.065,[.024,.005],4,.006,lambda x,z:frente(cara,x,z),0)
D['pest']=e=tubo(L+A2,2600);qe=loc(e['p']);e['mn']={};n0=e['n'];r=parpado(qe,1,.018,True);dz=r[:,2]-qe[:,2];v=np.clip(np.abs(qe[:,0])-ex,-OW,OW);r[:,2]+=0;e['m']['blink']=mun(r)-e['p'];e['m']['abre']=mun(parpado(qe,-1,0,True))-e['p'];cabeza(e)
D['ceja']=e=tubo(linea(lambda v,u:ez+(.40 if mini else .335)+.055*np.sin(u*2.5)-.045*u,ex-.17,ex+.22,[.020,.034,.030,.010],10,-.004,lambda x,z:frente(cara,x,z),0),1800);qe=loc(e['p']);r=qe.copy();r[:,2]+=.085;r[:,1]+=Yc(r[:,0],r[:,2])-Yc(qe[:,0],qe[:,2])-.004;e['m']['cejas']=mun(r)-e['p'];r=qe.copy();r[:,2]-=.03;e['m']['blink']=mun(r)-e['p'];cabeza(e)
# ojos: el frente del globo, con u,v para pintar iris
def rejilla(cx,nu=26,nv=30):
    u,v=np.meshgrid(np.linspace(-1,1,nu),np.linspace(-1,1,nv));a=u*np.sqrt(1-v*v/2);b=v*np.sqrt(1-u*u/2);r=np.minimum(np.hypot(a,b),1)*.985;an=np.arctan2(b,a);X=np.stack([cx+er[0]*r*np.cos(an),eye_y-er[1]*np.sqrt(1-r*r),ez+er[2]*r*np.sin(an)],-1).reshape(-1,3);T=[]
    for j in range(nv-1):
        for i in range(nu-1):s=j*nu+i;T+=[(s,s+1,s+nu+1),(s,s+nu+1,s+nu)]
    N=(X-A(cx,eye_y,ez))/er**2;N/=np.linalg.norm(N,axis=1,keepdims=True);return X,np.array(T),N
R1,R2=rejilla(-ex),rejilla(ex);X=np.r_[R1[0],R2[0]];N=np.r_[R1[2],R2[2]];D['ojos']=e=dict(p=mun(X),t=np.r_[R1[1],R2[1]+len(R1[0])],n=np.stack([N[:,0],N[:,2],-N[:,1]],1),m={},u=np.c_[(X[:,0]-np.sign(X[:,0])*(ex-.015))/.6+.5+2*(X[:,0]<0),(X[:,2]-ez-.005)/.6+.5]);cabeza(e)
c_=np.cross(e['p'][e['t'][:,1]]-e['p'][e['t'][:,0]],e['p'][e['t'][:,2]]-e['p'][e['t'][:,0]])
if (c_*e['n'][e['t'][:,0]]).sum()<0:e['t']=e['t'][:,::-1]
# boca por dentro
yb=float(Yc(0,mz)[0]);caja=lambda a,b_:(mun(A(a[0],b_[1],a[2])),mun(A(b_[0],a[1],b_[2])))
D['boca']=e=malla(lambda P:el(loc(P),(0,yb+.30,mz-.04),(.34,.20,.26))*hs,*caja(A(-.45,-1.2,mz-.4),A(.45,-.2,mz+.3)),.004*k,900);cabeza(e)
D['dien']=e=malla(lambda P:np.maximum(el(loc(P),(0,yb+.17,mz+.035),(.235,.115,.110)),-(loc(P)[...,2]-(mz-.104)))*hs,*caja(A(-.4,-1.2,mz-.2),A(.4,-.3,mz+.25)),.0022*k,1500);cabeza(e)
D['leng']=e=malla(lambda P:el(loc(P),(0,yb+.19,mz-.165),(.125,.10,.060))*hs,*caja(A(-.4,-1.2,mz-.4),A(.4,-.3,mz+.2)),.0025*k,700);cabeza(e);z_=np.zeros_like(e['p']);z_[:,1]=1
for g,a in(('aa',-.030),('mandi',-.03),('ee',.030),('ih',.040),('oh',-.01)):e['m'][g]=z_*a*hs
q_=loc(e['p']);pu=ss(-q_[:,1],-yb-.25,-yb-.10)[:,None];e['m']['lengua']=(A(0,.115,.045)*pu+A(0,.03,0))*hs
# pelo
D['pelo']=e=malla(pelo,mun(A(-1.45,1.5,largo-.15)),mun(A(1.45,-1.5,1.45)),.0030*k,24000);r=loc(e['p']);z=np.clip((r[:,2]+1.6)/2.6,0,1)[:,None];e['c']=lin('8E5638')*(1-z)+PELO*z;w=ss(r[:,2],largo,-.75);pesos(e,[('head',.35+.65*w),('spine_03',(1-w)*.65+1e-6)])
print('pelo',len(e['p']),round(time.time()-t0))
# ropa
D['polo']=e=malla(camisa,(-.36,hem-.03,-.22),(.36,1.37,.22),.0026,24000);p=e['p'];a=ss((cuerpo_t(p)-manga(p))/.10,-.5,.5);Lz=np.where(p[:,0]>0,1,0);y=ss(p[:,1],hem-.02,HIP+.05);pi=(1-y)*.30
tr=[(n_,w_*(1-a)*(1-pi)) for n_,w_ in tronco(p)];pesos(e,tr+[('upperarm_l',a*Lz),('upperarm_r',a*(1-Lz)),('thigh_l',pi*(1-a)*ss(p[:,0],-.06,.06)),('thigh_r',pi*(1-a)*(1-ss(p[:,0],-.06,.06)))])
c=np.repeat(CEL[None],len(p),0);bm=np.exp(-((p[:,1]-(hem+.030))/.0035)**2)*.0;c=c*(1-bm[:,None])+bm[:,None]*lin('5F9FC8');e['c']=c
D['vivo']=v=malla(vivo,(-.16,zt-prof-.04,-.02),(.16,1.37,.2),.0014,9000);from scipy.spatial import cKDTree;_,i=cKDTree(p).query(v['p']);v['j'],v['w']=e['j'][i],e['w'][i]
D['pant']=e=malla(pant,(-.24,DEL,-.16),(.24,HIP+.08,.16),.0042,5000);p=e['p'];y=p[:,1];Lz=ss(p[:,0],-.03,.03);pe=ss(y,HIP-.05,HIP+.06);kn=W['calf_l'][1];ca_=1-ss(y,kn-.05,kn+.05);pesos(e,[('pelvis',pe),('thigh_l',(1-pe)*(1-ca_)*Lz),('thigh_r',(1-pe)*(1-ca_)*(1-Lz)),('calf_l',(1-pe)*ca_*Lz),('calf_r',(1-pe)*ca_*(1-Lz))])
D['zapa']=e=malla(zap,(-.22,DEL-.01,-.1),(.22,DEL+.14,.17),.0034,2600);p=e['p'];pesos(e,[('foot_l',(p[:,0]>0)*1.),('foot_r',(p[:,0]<=0)*1.)]);s=(suela(p)<0)[:,None];e['c']=np.where(s,lin('BFD9EA'),lin('F4F6F8'))
# brazos: los dos lados, en T
e=malla(brazo,(.18,1.13,-.09),(.80,1.32,.15),.0022,9000);p=e['p'];x=p[:,0];a1=ss(x,EL[0]-.045,EL[0]+.045);a2=ss(x,HA[0]-.03,HA[0]+.02);cz=(p-HA)/HS;Lw=[('upperarm',1-a1),('lowerarm',a1*(1-a2))];ma=a2.copy();ded=[]
G=np.array([.026,.0085,-.0090,-.0255]);
seg=lambda P,a,b_:np.linalg.norm(P-a-np.clip(((P-a)@(b_-a))/((b_-a)@(b_-a)),0,1)[:,None]*(b_-a),axis=1)
FI=['index','middle','ring','pinky','thumb'];ds=[]
for f in FI:
    B0,B1,B2=[W[f'{f}_0{j}_l'] for j in(1,2,3)];ds.append(np.minimum.reduce([seg(p,B0,B1),seg(p,B1,B2),seg(p,B2,B2+(B2-B1)*1.2)]))
ds=np.array(ds);cual=ds.argmin(0)
for i,f in enumerate(FI):
    B0,B1,B2=[W[f'{f}_0{j}_l'] for j in(1,2,3)];dr=(B2-B0)/np.linalg.norm(B2-B0);t=(p-B0)@dr;l1=(B1-B0)@dr;l2=(B2-B0)@dr;on=(cual==i)*(ds[i]<.030*HS)*a2;g0=ss(t,-.010,.006)*on;g1=ss(t,l1-.007,l1+.007);g2=ss(t,l2-.006,l2+.006);ma=ma-g0;ded+=[(f+'_01',g0*(1-g1)),(f+'_02',g0*g1*(1-g2)),(f+'_03',g0*g1*g2)]
Lw+=[('hand',np.maximum(ma,0))]+ded;pesos(e,[(n_+'_l',w_+1e-7) for n_,w_ in Lw]);e2=dict(p=p*A(-1,1,1),n=e['n']*A(-1,1,1),t=e['t'][:,::-1]+len(p),m={});pesos(e2,[(n_+'_r',w_+1e-7) for n_,w_ in Lw]);D['brazos']={k_:np.concatenate([e[k_],e2[k_]]) for k_ in('p','n','t','j','w')};D['brazos']['m']={};n_=np.exp(-((cz[:,0]-.128)/.02)**2)*.0;D['brazos']['c']=np.repeat(PIEL[None],2*len(p),0)
# logos
po=D['polo'];bv=BVHTree.FromPolygons(po['p'].tolist(),po['t'].tolist());ic=cv2.imread('/home/claude/r/op/icom.png',-1).shape;kd=cKDTree(po['p'])
def parche(cx,yc,w,asp,off,abajo):
    X=[];U=[];nx,ny=24,12;h=w/asp
    for j in range(ny):
        for i in range(nx):x=cx-w/2+w*i/(nx-1);y=yc+h*(.5-j/(ny-1));r=bv.ray_cast((x,y,.5),(0,0,-1));X.append((x,y,r[0].z+off));v=j/(ny-1);U.append((i/(nx-1),v if abajo else 1-v))
    X=np.array(X);Z=cv2.GaussianBlur(X[:,2].reshape(ny,nx),(0,0),2.5,borderType=cv2.BORDER_REPLICATE);X[:,2]=np.maximum(X[:,2],Z.ravel());t=[]
    for j in range(ny-1):
        for i in range(nx-1):a=j*nx+i;t+=[(a,a+nx,a+1),(a+1,a+nx,a+nx+1)]
    _,k_=kd.query(X);return dict(p=X,n=po['n'][k_],t=np.array(t),u=np.array(U),j=po['j'][k_],w=po['w'][k_],m={})
yl=1.145 if mini else 1.150;D['logo']=parche(.080,yl,.105 if mini else .094,2.436,.0022,False);D['icom']=parche(-.080,yl,.105 if mini else .094,ic[1]/ic[0],.0022,True)
# sombra de contacto (los brazos no cuentan: se mueven)
V=[];T=[];o=0
for k_ in('piel','polo','pant','zapa','pelo'):V.append(D[k_]['p']);T.append(D[k_]['t']+o);o+=len(V[-1])
bv=BVHTree.FromPolygons(np.concatenate(V).tolist(),np.concatenate(T).tolist());rg=np.random.default_rng(1);dirs=rg.normal(size=(28,3));dirs/=np.linalg.norm(dirs,axis=1)[:,None]
for k_ in('piel','polo','pant','zapa','pelo'):
    e=D[k_];a=np.zeros(len(e['p']))
    for i,(p,n) in enumerate(zip(e['p'],e['n'])):
        s=0
        for u in dirs:
            v=u+n*1.02;v=v/np.linalg.norm(v);r=bv.ray_cast((p+n*.003+v*.001).tolist(),v.tolist(),.13)
            if r[0] is not None:s+=1-r[3]/.13
        a[i]=1-s/len(dirs)
    E=np.r_[e['t'][:,[0,1]],e['t'][:,[1,2]],e['t'][:,[2,0]]]
    for _ in range(2):z=a.copy();nn=np.ones(len(a));np.add.at(z,E[:,0],a[E[:,1]]);np.add.at(nn,E[:,0],1);a=z/nn
    a=np.clip(a,0,1)[:,None];e.setdefault('c',np.repeat(CEL[None],len(a),0));e['c']=e['c']*(1-(1-a)*(A(.45,.68,.78) if k_=='piel' else A(.85,.82,.75)))
print('sombra',round(time.time()-t0))
# óvalos del cuerpo para que las manos no lo atraviesen
PF=[]
for y in(.55,.80,.92,1.02,1.12,1.20,1.27,1.34):
    g=np.linspace(.0,.32,200);P=np.zeros((200,3));P[:,1]=max(y,hem+.02);P[:,0]=g;P[:,2]=.0;dx=cuerpo_t(P);rx=g[np.argmax(dx>0)] if (dx<0).any() else .05;P[:,0]=0;P[:,2]=g;zf=g[np.argmax(cuerpo_t(P)>0)] if (cuerpo_t(P)<0).any() else .05;P[:,2]=-g;zb=g[np.argmax(cuerpo_t(P)>0)] if (cuerpo_t(P)<0).any() else .05
    PF.append([y,round(float(rx)+.012,3),round(float(zf+zb)/2+.012,3),round(float(zf-zb)/2,3)])
PF[-2][1:]=[.10,.09,.0];PF[-1][1:]=[.05,.055,0]
W['eye_l']=mun(A(ex,eye_y,ez));W['eye_r']=mun(A(-ex,eye_y,ez))
GE=H0['gestos']+['efe','lengua'];B=b'';HH={'_':{'huesos':[[n,PA[n],*np.round(W[n],5).tolist()] for n in JN],'gestos':GE,'eq':[ex,ez,OW,.205 if mini else .185,2.85 if mini else 3.0,.10 if mini else .12,-.215 if mini else -.175,2.6,-.02 if mini else .05],'inc':float(INC),'PF':PF,'cab':[float(hc[1]+.02*hs),float(hc[2]-.03*hs),float(hs*1.12),float(hc[1]-hs*.93)],'del':DEL,'mini':mini}}
def pon(a):
    global B
    o=len(B);B+=a.tobytes();B+=b'\0'*(-len(B)%4);return o
srgb=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055)
for k_,m in D.items():
    p=m['p'].astype(F);n=m['n'];t=m['t'];lo,hi=p.min(0),p.max(0);e={'n':len(p),'t':len(t)*3,'lo':lo.tolist(),'e':(hi-lo).tolist()};e['p']=pon(np.round((p-lo)/(hi-lo)*65535).astype('<u2'));f=lambda a:np.hstack([np.round(np.clip(a,-1,1)*127),np.zeros((len(a),1))]).astype('i1');e['no']=pon(f(n));e['i']=pon(t.astype('<u2'));e['b']=0;assert len(p)<65536
    if 'c' in m:e['c']=pon(np.hstack([np.round(np.clip(srgb(m['c']),0,1)*255),np.full((len(p),1),255)]).astype('u1'))
    u=m.get('u');u=p[:,:2]*3 if u is None else u
    if k_ in('polo','pant'):u=np.c_[np.arctan2(p[:,0],p[:,2]+1e-4)*.16,p[:,1]]*3
    ul,uh=u.min(0),u.max(0);e['ul']=ul.tolist();e['ue']=(uh-ul).tolist();e['u']=pon(np.round((u-ul)/(uh-ul)*65535).astype('<u2'))
    e['j']=pon(m['j'].astype('u1'));w=np.round(m['w']*255).astype(int);w[:,0]+=255-w.sum(1);e['w']=pon(np.clip(w,0,255).astype('u1'))
    if m['m']:
        L=[m['m'].get(g,np.zeros_like(p)) for g in GE];s=max(np.abs(x).max() for x in L);e['ms']=float(s);e['m']=[pon(np.round(x/s*32767).astype('<i2')) if np.abs(x).max()>1e-6 else -1 for x in L]
        if m.get('mn'):e['mn']=[pon(np.round(np.clip(m['mn'][g]/2,-1,1)*127).astype('i1')) if g in m['mn'] else -1 for g in GE]
    HH[k_]=e;print(k_,len(p),len(t))
j=json.dumps(HH,separators=(',',':')).encode();j+=b' '*(-len(j)%4);open(f'/home/claude/r/site/{ver}.bin','wb').write(struct.pack('<I',len(j))+j+B);print(len(B)//1024,'KB',round(time.time()-t0),'s',PF)
