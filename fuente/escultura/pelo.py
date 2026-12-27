from base import *
POLO=A(0,.62,-.80)  # donde nace la cola, unidades de cabeza
def craneo(p):return smin(ell(p,(0,.20,-.13),(.70,.68,.80)),ell(p,(0,-.20,.05),(.60,.62,.56)),.35)
def linea(x):x=x-.10;return np.where(x<0,.56-.50*np.clip(-x-.05,0,1)**1.25,.56-.68*np.clip(x-.02,0,1)**1.15)
def flujo(p): # ángulo alrededor del eje hacia la cola: los surcos convergen ahí
    d=p-POLO;a=A(0,.20,.55)-POLO;a=a/np.linalg.norm(a);u=A(1,0,0);v=np.cross(a,u);return np.arctan2(d@u,d@v),ln(d)
rng=np.random.default_rng(9);fs=[(rng.integers(9,34)*1.,rng.uniform(0,6.28),rng.uniform(.4,1)) for _ in range(7)]
def surco(f):return sum(a*np.sin(k*f+o) for k,o,a in fs)/3.6
def casco(p):
    d=craneo(p)-.062;x,y,z=p[...,0],p[...,1],p[...,2];f,_=flujo(p);d=d-.013*surco(f)-.006*np.sin(f*71)
    # contorno: frente, sien y detrás de la oreja, nuca
    ax=np.abs(x);cara=np.minimum(z+.02+.18*ss(-y,-.2,.3),linea(x)-y);cara=np.where(y<.02,np.minimum(z+.10,.10-y),cara)
    ore=ell(np.stack([ax,y,z],-1),(.70,-.12,-.06),(.16,.24,.17));nuca=-(y+.52)-.25*np.abs(x)
    d=smax(d,cara,.05);d=smax(d,-ore,.05);d=smax(d,nuca,.06);return smax(d,-(craneo(p)+.05),.02)
def color(k,f,u):c=mix(np.repeat(hexa('#2b150d')[None],k,0),hexa('#6a3a20'),np.clip(.42+.34*np.sin(f*53+1)*np.sin(f*17)+.22*np.sin(f*131),0,1));return mix(c,hexa('#8a5230'),.20*np.clip(np.sin(f*29+2),0,1)*np.clip(u*1.0,0,1))
def construir(partes=False):
    m=alisa(mallar(casco,(-.90,-.75,-1.10),(.90,1.05,.85),.0165),1);p,n,t,ao=m;f,l=flujo(p);c=color(len(p),f,.5)*(1-(1-ao)[:,None]*.75);L=[[p,n,t,c,np.stack([f*2.4,l*1.0],-1).astype(F)]]
    sup=lambda x,y,z0=1.:None
    def apoya(q,al): # lleva un punto a la superficie del cráneo y lo levanta
        q=np.array(q,float);c0=np.array([0,.1,-.1]);d=q-c0;d/=np.linalg.norm(d);a=0.;b=1.6
        for _ in range(26):
            h=(a+b)/2
            if craneo((c0+d*h).astype(F)[None])[0]<0:a=h
            else:b=h
        return c0+d*(a+al)
    fuera=lambda q:(q-np.array([0,.1,-.1]))/np.linalg.norm(q-np.array([0,.1,-.1]))
    def mech(P,r,fl,k,seg=26):
        V,N,T,U=tubo(P,lambda u:r*np.sin(np.pi*min(.985,u*.80+.17))**.75+.0008,seg,10,fl,fuera);w=U[:,0]*9+k*1.7;V=V+N*(.0035*np.sin(U[:,0]*np.pi*7))[:,None];cc=color(len(V),w,U[:,1])*(.72+.28*ss(np.abs(U[:,0]-.5)*0+N[:,2]*.5+.5,.2,.8))[:,None];L.append([V.astype(F),N,T,cc,np.stack([U[:,0]*2+k*.37,U[:,1]*1.3],-1).astype(F)])
    # flequillo de lado: nace en la raya y cae hacia las sienes
    for i in range(15):
        a=i/14;x0=.11-.02*a;P=[apoya((x0,.72-.10*a,.34-.36*a+.10),.055),apoya((-.10-.05*a,.47+.19*a,.60-.34*a),.130-.03*a),apoya((-.34-.08*a,.25+.23*a,.54-.38*a),.120-.01*a),apoya((-.56-.02*a,.05+.13*a,.34-.30*a),.095),apoya((-.66,-.14+.08*a,.10-.14*a),.065)]
        mech(P,.062-.012*a,.36,i)
    for i in range(10):
        a=i/9;P=[apoya((.12,.72-.10*a,.34-.36*a+.10),.055),apoya((.28+.04*a,.47+.16*a,.54-.36*a),.115),apoya((.47+.05*a,.25+.15*a,.42-.34*a),.105),apoya((.61,.15,.20-.20*a),.07),apoya((.67,-.05,.04-.08*a),.05)]
        mech(P,.055-.01*a,.36,i+20)
    # mechones sueltos junto a la cara y pelitos finos
    for s,x,w in((-1,.60,.046),(-1,.64,.034),(1,.615,.042),(1,.65,.030)):
        mech([apoya((s*x*.93,.28,.30),.075),apoya((s*x,.02,.26),.075),(s*(x+.050),-.26,.22),(s*(x-.005),-.52,.27),(s*(x+.035),-.80,.26),(s*(x-.05),-1.0,.33)],w,.45,40+x*10)
    for i in range(26):
        x=rng.uniform(-.55,.55);y=float(linea(np.array(x)))+.01;a=apoya((x,y,.55-.5*abs(x)),.012);b=apoya((x*1.05,y+.09,.5-.5*abs(x)),.10);mech([a,(a+b)/2+fuera(a)*.012,b],.0035,1,i+60,8)
    casq=une(L) if not partes else (L[0],une(L[1:]))
    # cola de caballo: muchos mechones con vida propia (origen en el nacimiento)
    L=[]
    for i in range(44):
        a=rng.uniform(0,6.28);q=np.sqrt(rng.uniform(0,1));ox,oy=np.cos(a)*q,np.sin(a)*q;lg=rng.uniform(.86,1.08);cu=rng.uniform(-.06,.06)
        P=[(ox*.05,.02+oy*.05,-.02),(ox*.13-.06,.17+oy*.08,-.20+oy*.06),(ox*.22-.16+cu,.02+oy*.05,-.42+oy*.13),(ox*.27-.30+cu,-.50*lg,-.40+oy*.19),(ox*.27-.42-cu*1.5,-1.10*lg,-.18+oy*.17),(ox*.23-.34+cu*1.6,-1.70*lg,.02+oy*.14),(ox*.12-.44-cu,-2.22*lg,.06+oy*.09)]
        V,N,T,U=tubo(P,lambda u:rng.uniform(.0,.0)+.098*np.sin(np.pi*min(.985,u*.80+.17))**.7+.001,42,10,.6);V=V+N*(.005*np.sin(U[:,0]*np.pi*6))[:,None];dd=np.clip((V-np.array([-.16,0,-.42]))[:,2]*0+ln(np.stack([ox*np.ones(len(V)),oy*np.ones(len(V))],-1))*.45+.55,0,1);L.append([V.astype(F),N,T,color(len(V),U[:,0]*9+i*1.3,U[:,1])*dd[:,None],np.stack([U[:,0]*2+i*.41,U[:,1]*2],-1).astype(F)])
    return casq,une(L)
