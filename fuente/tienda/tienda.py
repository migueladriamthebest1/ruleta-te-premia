# Arma la droguería a escala real (1 m = 1.81), la ilumina en Blender Cycles y la guarda para la app
import numpy as np,json,sys,struct,random,cv2
m=1.81;FY=-.24;R=random.Random(5);PR=json.load(open('prod.json'));DE=json.load(open('deco.json'))
G={k:dict(p=[],n=[],u=[],c=[],i=[],k=0) for k in('prod','mueble','deco','luz','piso')}
def add(g,P,N,U,C,I):
    q=G[g];q['p'].append(np.asarray(P,float));q['n'].append(np.asarray(N,float));q['u'].append(np.asarray(U,float));q['c'].append(np.asarray(C,float));q['i'].append(np.asarray(I,int)+q['k']);q['k']+=len(P)
class X:  # colocación: giro en Y y traslado
    def __init__(s,x=0,y=0,z=0,r=0):s.o=np.array([x,y,z],float);c,n=np.cos(r),np.sin(r);s.M=np.array([[c,0,n],[0,1,0],[-n,0,c]])
    def p(s,a):return np.asarray(a,float)@s.M.T+s.o
    def v(s,a):return np.asarray(a,float)@s.M.T
ID=X()
def cara(g,t,o,u,v,col=(1,1,1),nu=1,nv=1,uv=(0,0,1,1)):
    o,u,v=map(lambda a:np.asarray(a,float),(o,u,v));n=np.cross(u,v);n/=np.linalg.norm(n);P=[];U=[];I=[]
    for j in range(nv+1):
        for i in range(nu+1):a,b=i/nu,j/nv;P.append(o+u*a+v*b);U.append((uv[0]+(uv[2]-uv[0])*a,uv[3]+(uv[1]-uv[3])*b))
    w=nu+1
    for j in range(nv):
        for i in range(nu):a=j*w+i;I+=[a,a+1,a+w+1,a,a+w+1,a+w]
    add(g,t.p(P),t.v(np.tile(n,(len(P),1))),U,np.tile(col,(len(P),1)),I)
def bloque(g,t,x,y,z,w,h,d,col,nx=1,ny=1,nz=1,sin='',uv=None):
    a,b=x-w/2,x+w/2;c,e=z-d/2,z+d/2;f=uv or(0,0,1,1)
    if 'f' not in sin:cara(g,t,(a,y,e),(w,0,0),(0,h,0),col,nx,ny,f)
    if 'b' not in sin:cara(g,t,(b,y,c),(-w,0,0),(0,h,0),col,nx,ny)
    if 'l' not in sin:cara(g,t,(a,y,c),(0,0,d),(0,h,0),col,nz,ny)
    if 'r' not in sin:cara(g,t,(b,y,e),(0,0,-d),(0,h,0),col,nz,ny)
    if 't' not in sin:cara(g,t,(a,y+h,e),(w,0,0),(0,0,-d),col,nx,nz)
    if 'd' not in sin:cara(g,t,(a,y,c),(w,0,0),(0,0,d),col,nx,nz)
def torno(g,t,x,z,perf,col,seg=20,tapa=True):  # perfil [(r,y)]
    P=[];N=[];I=[];n=len(perf)
    for k,(r,y) in enumerate(perf):
        a=perf[max(0,k-1)];b=perf[min(n-1,k+1)];dy,dr=b[1]-a[1],b[0]-a[0];l=np.hypot(dy,dr) or 1
        for s in range(seg+1):q=s/seg*2*np.pi;P.append((x+r*np.sin(q),y,z+r*np.cos(q)));N.append((np.sin(q)*dy/l,-dr/l,np.cos(q)*dy/l))
    w=seg+1
    for k in range(n-1):
        for s in range(seg):a=k*w+s;I+=[a,a+1,a+w+1,a,a+w+1,a+w]
    add(g,t.p(P),t.v(N),np.zeros((len(P),2)),np.tile(col,(len(P),1)),I)
E_=1.81/100*1.32
def medida(p):h=min(p['h'],20)*E_;return h*p['asp'],h
def producto(t,p,x,y,z,giro=0,k=1,simple=False):
    w,h=medida(p);w*=k;h*=k;u0,v0,u1,v1=p['uv'];q=X(*(t.p((x,y,z))),0);q.M=t.M@X(r=giro).M;px=1.5/2048
    if p['t']=='caja':
        d=min(w,h)*.62 if min(w,h)>.12 else min(w,h)*.9
        cara('prod',q,(-w/2,0,0),(w,0,0),(0,h,0),uv=p['uv']);cara('prod',q,(w/2,0,0),(0,0,-d),(0,h,0),uv=(u1-px,v0,u1-px,v1));cara('prod',q,(-w/2,0,-d),(0,0,d),(0,h,0),uv=(u0+px,v0,u0+px,v1));cara('prod',q,(-w/2,h,0),(w,0,0),(0,0,-d),uv=(u0,v0+px,u1,v0+px));return
    f=p['f'];n=len(f);seg=(8 if not simple else 6) if p['t']=='cil' else 4;P=[];N=[];U=[];I=[];hond=1 if p['t']=='cil' else .22 if p['asp']>.45 else .16
    if p['i'] in(53,54):hond=.55
    if p['i'] in(27,28,29,51,52,137,138,139,140):hond=.42
    for a,(tt,l,r) in enumerate(f):
        c,rr=((l+r)/2-.5)*w,(r-l)/2*w;yy=(1-tt)*h;l2,r2=f[min(n-1,a+1)][1:];rb=(r2-l2)/2*w;ra=(f[max(0,a-1)][2]-f[max(0,a-1)][1])/2*w;sl=(ra-rb)/(2*h/(n-1)) if 0<a<n-1 else 0;sl=np.clip(sl,-1.5,1.5)
        for s in range(seg+1):
            q_=(s/seg-.5)*np.pi*1.0;P.append((c+rr*np.sin(q_),yy,rr*hond*np.cos(q_)-rr*hond));no=np.array([np.sin(q_)*hond,-sl*.7,np.cos(q_)]);N.append(no/np.linalg.norm(no));U.append((u0+((l+r)/2+(r-l)/2*np.sin(q_)*.985)*(u1-u0),v0+tt*(v1-v0)))
    w_=seg+1
    for a in range(n-1):
        for s in range(seg):b=a*w_+s;I+=[b+w_,b+w_+1,b+1,b+w_,b+1,b]
    # tapa superior
    k0=len(P);P.append((((f[0][1]+f[0][2])/2-.5)*w,h,-(f[0][2]-f[0][1])/2*w*hond));N.append((0,1,0));U.append((u0+(f[0][1]+f[0][2])/2*(u1-u0),v0+.02*(v1-v0)))
    for s in range(seg):I+=[k0,s,s+1]
    add('prod',q.p(P),q.v(N),U,np.ones((len(P),3)),I)
BL=(.93,.94,.95);AZ=(.02,.12,.62);LI=(.42,.72,.02);GR=(.62,.66,.70)
A=[]
by={p['i']:p for p in PR}
VIT=[202,156,157,158,159,160,201,57,200,50,37,38,39,40,56,104,55,126,161,162,36,162];VIT=[i for i in VIT if i in by]
PER=[133,134,135,136,137,139,138,140,53,54,1,43,131,132,141,203,22,19,153,154,124]
ORA=[76,84,77,79,81,80,82,83,78,85,86,88,89,0,67,68,69,70,71,72,73,74,152]
BOT=[111,113,115,112,114,143,144,96,94,27,28,29,12,163,164,165,51,52,149,128,129]
HID=[i for i in by if i>=204]+[116,117,118,9,10,11]
usados=set(VIT+PER+ORA+BOT+HID);MED=[i for i in by if i not in usados]
print(len(MED),'medicamentos;',len(by),'productos')
MED.sort(key=lambda i:by[i]['h'])
def llena(t,ids,an,y,alto,fila2=True,simple=False):
    x=-an/2+.05;fin=an/2-.05;k=0;ids=list(ids)
    while x<fin:
        p=by[ids[k%len(ids)]];k+=1;w,h=medida(p);n=max(1,min(4,int(.62/w)));
        if h>alto-.05:s=(alto-.05)/h;w*=s;h*=s
        else:s=1
        pisos=max(1,min(4,int((alto-.08)/h))) if p['t']=='caja' and h<.23 else 1
        for r in range(n):
            if x+w>fin:break
            for q in range(pisos):
                if q and R.random()<.12:break
                producto(t,p,x+w/2,y+.004+q*(h+.003),.36-R.random()*.025,(R.random()-.5)*.07,s,simple)
                if fila2 and q==0 and pisos==1:producto(t,p,x+w/2,y+.004,.36-max(.2,w*.9),0,s,True)
            x+=w+.016+R.random()*.012
        else:x+=.022;continue
        if w<.2:break
        if x+.15>fin:break
        x+=.01
def estante(x,z,r,an,cab,surt,simple=False):
    t=X(x,FY,z,r);H=3.86;d=.82
    cara('mueble',t,(-an/2,0,-.40),(an,0,0),(0,H,0),(.95,.96,.97),10,26)
    for s in(-1,1):bloque('mueble',t,s*(an/2-.02),0,0,.04,H,d,BL,1,18,3,sin='bd')
    bloque('mueble',t,0,0,.02,an-.08,.17,d-.06,BL,8,1,1,sin='bdlr')
    ys=[.18,.80,1.42,2.04,2.66,3.26]
    for k,y in enumerate(ys):
        bloque('mueble',t,0,y-.035,0,an-.08,.035,d-.04,BL,12,1,4,sin='blr')
        cara('deco',t,(-an/2+.04,y-.075,d/2),(an-.08,0,0),(0,.082,0),(.9,.9,.9),6,1,DE['riel'])
        al=(ys[k+1] if k<5 else 3.84)-y-.05
        if k:cara('luz',t,(-an/2+.06,y-.082,.36),(an-.12,0,0),(0,.0,.045),(1.5,1.5,1.5));cara('luz',t,(-an/2+.05,y-.110,d/2+.002),(an-.10,0,0),(0,.036,0),(2.7,2.8,2.95))  # luz bajo cada entrepaño (mira abajo)
        s=surt[k%len(surt)];j=R.randrange(len(s));llena(t,s[j:]+s[:j] if len(s)>7 else s,an-.1,y,al,not simple,simple)
    bloque('mueble',t,0,H-.02,0,an,.05,d,BL,8,1,3,sin='');
    bloque('mueble',t,0,H+.03,.30,an,.40,.22,(.1,.25,.8),2,2,1,sin='f');cara('deco',t,(-an/2,H+.03,.411),(an,0,0),(0,.40,0),(.5,.6,.9),6,2,DE[cab])
    cara('luz',t,(-an/2+.05,H+.025,.33),(an-.1,0,0),(0,0,.09),(1.5,1.5,1.5));[cara('luz',t,(q-.012,.2,d/2+.002),(.024,0,0),(0,H-.24,0),(1.35,1.4,1.45)) for q in(-an/2+.02,an/2-.02)]
Zb=-4.0;an=1.82;c=lambda *a:[list(x) for x in a]
trozo=lambda L,n:[L[i::n] for i in range(n)]
M6=trozo(MED,1)[0];q=len(M6)//4
estante(-3.64,Zb,0,an,'cab0',c(BOT[:6],M6[3*q:],M6[2*q:3*q],M6[q:2*q],M6[:q],M6[3*q:]))
estante(-1.82,Zb,0,an,'cab1',c(HID,VIT[1:6],[202,201,200,50,56,104]+VIT[1:4],HID[:7]+[156,158],[37,38,39,40,55,161,162,126],VIT[1:6]))
estante(0,Zb,0,an,'cab4',c(HID,BOT[:8],BOT[8:16],BOT[5:9]+[163,164,165,96],PER[:6],M6[2*q:]))
estante(1.82,Zb,0,an,'cab2',c(ORA[:9],ORA[9:13]+ORA[:4],ORA[:13],ORA[13:],ORA[13:]+[152],ORA[:9]))
estante(3.64,Zb,0,an,'cab3',c(PER[4:8],PER[:4],PER[8:],PER[:9],[203,22,19,124,1,53,54],PER[:8]))
for s in(-1,1):
    for i,z in enumerate((-2.55,-.70,1.15)):
        estante(s*4.55,z,-s*np.pi/2,an,['cab5','cab0','cab4'][i] if s<0 else ['cab3','cab5','cab1'][i],[c(PER[:8],M6[q:2*q],M6[:q],M6[2*q:3*q],M6[3*q:],HID),c(HID,M6[:q],M6[3*q:],VIT[:8],M6[q:2*q],BOT[:6]),c(ORA[:9],PER[:8],VIT[:9],ORA[13:],M6[:q],PER[8:14])][i],True)
# paredes, cielo raso y piso
TE=FY+2.95*m
cara('mueble',ID,(-5,FY,-4.42),(10,0,0),(0,TE-FY,0),(.95,.96,.98),40,40);cara('mueble',ID,(-5,FY,9),(0,0,-13.42),(0,TE-FY,0),(.94,.95,.97),24,12);cara('mueble',ID,(5,FY,-4.42),(0,0,13.42),(0,TE-FY,0),(.94,.95,.97),24,12)
cara('mueble',ID,(-5,TE,-4.42),(10,0,0),(0,0,13.42),(.97,.97,.98),40,54);cara('piso',ID,(-5,FY,9),(10,0,0),(0,0,-13.42),(.72,.75,.79),60,80,(0,0,10/1.1,13.42/1.1))
for x in(-3.0,0,3.0):
    for z in(-2.6,.2,3.0,5.8):
        cara('luz',ID,(x-.55,TE-.012,z-.55),(1.1,0,0),(0,0,1.1),(1.5,1.5,1.5))
        for a,b,w,d in((0,-.58,1.2,.06),(0,.58,1.2,.06),(-.58,0,.06,1.1),(.58,0,.06,1.1)):bloque('mueble',ID,x+a,TE-.03,z+b,w,.03,d,(.7,.72,.75),4,1,4,sin='t')
# letrero central luminoso de la marca sobre los estantes
bloque('mueble',ID,0,4.05,-3.52,2.5,.98,.10,(.9,.92,.95),6,3,1);cara('deco',ID,(-1.21,4.08,-3.468),(2.42,0,0),(0,.92,0),(2.2,2.2,2.2),1,1,DE['logo'])
# exhibidores escalonados con producto ICOM a los lados
def exhibe(x,z,r,filas):
    t=X(x,FY,z,r);w=1.5
    for k,ids in enumerate(filas):
        h=.55+.42*k;zz=.42-.36*k;bloque('mueble',t,0,0,zz-.0,w,h,.36,BL,8,3,2,sin='bd')
        cara('deco',t,(-w/2,max(0,h-.40) if k==0 else h-.10,zz+.181),(w,0,0),(0,.40 if k==0 else .10,0),(.7,.8,.95),6,1,DE['faldon' if k==0 else 'riel'])
        x0=-w/2+.05;j=0
        while 1:
            p=by[ids[j%len(ids)]];a,b=medida(p)
            if x0+a>w/2-.03:break
            producto(t,p,x0+a/2,h+.003,zz+.10,(R.random()-.5)*.05);
            if p['t']=='caja' and b<.3:producto(t,p,x0+a/2,h+.006+b,zz+.10,(R.random()-.5)*.08)
            x0+=a+.03;j+=1
exhibe(-2.72,-1.75,.42,[[156,157,158,159,160],HID[:3]+[117,118],[202,133,135,202,134]])
exhibe(2.86,-1.75,-.42,[[201,201,201],[76,84,77,81,80,79],[203,203,117,118]])
# punto de pago a la derecha
t=X(-3.35,FY,1.6,np.pi/2);bloque('mueble',t,0,0,0,2.2,1.72,.8,BL,10,8,4,sin='d');cara('deco',t,(-1.0,.55,.402),(2.0,0,0),(0,.62,0),(.9,.95,1),6,3,DE['faldon']);bloque('mueble',t,0,1.72,.02,2.3,.06,.92,AZ,10,1,4)
bloque('mueble',t,.3,1.80,-.1,.08,.22,.08,(.1,.1,.12));bloque('mueble',t,.3,2.0,-.08,.78,.50,.04,(.05,.05,.06));cara('deco',t,(-.06,2.03,-.055),(.72,0,0),(0,.44,0),(1.3,1.3,1.3),1,1,DE['panta'])
for i,x in((203,-.8),(133,-.55),(135,-.3)):producto(t,by[i],x,1.785,.25)
# afiche en pendón
t=X(3.35,FY,.35,-.95);bloque('mueble',t,0,0,0,1.3,.10,.3,(.5,.52,.55),2,1,1);cara('deco',t,(-.62,.12,.0),(1.24,0,0),(0,1.55*1.55*.93,0),(.9,.9,.9),6,10,DE['afiche']);cara('mueble',t,(.62,.12,-.004),(-1.24,0,0),(0,2.24,0),(.7,.7,.7),2,4)
# matas
def mata(x,z,k=1,n=46):
    t=X(x,FY,z,R.random()*6);torno('mueble',t,0,0,[(0,0),(.20*k,0),(.27*k,.5*k),(.29*k,.52*k),(.25*k,.52*k),(.24*k,.47*k),(0,.47*k)],(.85,.87,.9))
    for i in range(n):
        a=i*2.39996;e=(i/n);l=(.95+.55*R.random())*k*(1-.25*e);inc=.25+1.0*(1-e)+R.random()*.2;ba=np.array([np.sin(a),0,np.cos(a)]);la=np.array([ba[2],0,-ba[0]]);P=[];N=[];U=[];I=[];C=[];S=7
        for s in range(S+1):
            f=s/S;th=inc*f*1.35;o=ba*(.05*k+l*f*np.sin(inc*.55+th*.45))+np.array([0,.47*k+l*f*np.cos(inc*.35+th*.75),0]);wd=.14*k*np.sin(np.pi*min(1,f*.93+.07))**.8
            for q in(-1,0,1):P.append(o+la*q*wd+np.array([0,-.02*abs(q)*k,0]));N.append((ba[0]*.3+la[0]*q*.3,.9,ba[2]*.3+la[2]*q*.3));U.append((0,0));g=.6+.5*R.random()*.4+(.18 if q==0 else 0);C.append((.045*g,.20*g+.05*f,.03*g))
        for s in range(S):
            for q in(0,1):b=s*3+q;I+=[b,b+1,b+4,b,b+4,b+3]
        P=np.array(P);I=np.array(I).reshape(-1,3);nn=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);I[nn[:,1]<0]=I[nn[:,1]<0][:,[0,2,1]];add('mueble',t.p(P),t.v(N),U,C,I.ravel())
mata(-2.25,-3.05,1.15);mata(2.15,-3.05,1.0);mata(-2.7,.35,1.05);mata(3.2,-.75,1.1)
# banderines
CO=[(.02,.16,.75),(.95,.96,.98),(.08,.36,.92),(.95,.96,.98)]
def cuerda(a,b,cae,n):
    a,b=np.array(a,float),np.array(b,float);f=lambda t:a+(b-a)*t-np.array([0,4*cae*t*(1-t),0]);dr=(b-a)/np.linalg.norm(b-a)
    for i in range(n):
        t0,t1=(i+.08)/n,(i+.92)/n;p,q=f(t0),f(t1);c_=(p+q)/2-np.array([0,.30,0])+np.array([0,0,.03*np.sin(i*2.1)]);no=np.cross(q-p,[0,1,0]);no/=np.linalg.norm(no);no=no if no[2]>0 else -no
        g=f((i+.5)/n);add('mueble',[p,g,q,(p+c_)/2,(q+c_)/2,c_],[no]*6,[(0,0)]*6,[CO[i%4]]*6,[0,3,1,1,3,4,1,4,2,3,5,4])
    for i in range(n):p,q=f(i/n),f((i+1)/n);add('mueble',[p,q,q+[0,.015,0],p+[0,.015,0]],[(0,0,1)]*4,[(0,0)]*4,[(.9,.9,.9)]*4,[0,1,2,0,2,3])
cuerda((-4.6,5.04,-.6),(0,5.04,-.6),.20,17);cuerda((0,5.04,-.6),(4.6,5.04,-.6),.20,17)
# globos (se dibujan en la app; aquí solo cuentan para la luz)
GL=[]
def racimo(x,y0,y1,z,r,n,col=(0,1,2,3)):
    for i in range(n):
        f=(i+.5)/n;a=i*2.39996;rr=r*(1-.35*f)*(.75+.5*R.random());e=.17*(1.15-.35*f)*(.72+.6*R.random());GL.append([round(v,3) for v in(x+np.sin(a)*rr*.62,y0+(y1-y0)*f,z+np.cos(a)*rr*.62,e)]+[col[R.randrange(len(col))]])
racimo(-2.1,FY+.15,1.75,-1.05,.42,40);racimo(2.35,FY+.15,2.05,-1.05,.42,44)
for s in(-1,1):
    for i in range(20):f=i/19;GL.append([round(v,3) for v in(s*(1.35+f*2.9),4.45-.5*np.sin(f*3.14)*.6+.10*np.sin(i*2.4),-3.35+.16*np.cos(i*2.4),.13+.09*R.random())]+[R.randrange(4)])
for k,q in G.items():
    for a in 'pnuc':q[a]=np.concatenate(q[a]).astype(np.float32)
    q['i']=np.concatenate(q['i']);print(k,len(q['p']),'vértices',len(q['i'])//3,'triángulos')
json.dump(GL,open('globos.json','w'))
np.savez('tienda.npz',**{k+a:q[a] for k,q in G.items() for a in 'pnuci'})
