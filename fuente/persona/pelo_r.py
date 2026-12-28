from malla import *
import cv2
from scipy.interpolate import CubicSpline
rng=np.random.default_rng(7)
LZ=[-.05,0,.02,.035,.065,.082,.098,.125,.16];LY=[1.402,1.408,1.438,1.474,1.470,1.486,1.516,1.533,1.538]
XP=.018
def guias(b,obst,N=1500,largo=.46):
    """Traza mechones desde el cuero cabelludo: caen, chocan con la cabeza, el cuello y la ropa."""
    p,n,t=b['p'],b['n'],b['t'];c=p[t].mean(1);A=np.linalg.norm(np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]),axis=1)/2
    ok=(c[:,1]>np.interp(c[:,2],LZ,LY)+rng.normal(0,.0045,len(c)))&(np.abs(c[:,0])<.09)&(n[t].mean(1)[:,1]>-.75);pr=A*ok*(1+1.3*np.exp(-((c[:,0]-XP)/.02)**2)+1.2*(c[:,2]>.10));pr/=pr.sum()
    f=rng.choice(len(t),N,p=pr);r=rng.dirichlet((1,1,1),N);R=(p[t[f]]*r[:,:,None]).sum(1);NN=(n[t[f]]*r[:,:,None]).sum(1);NN/=np.linalg.norm(NN,axis=1)[:,None]
    OP=np.concatenate([o['p'] for o in obst]);ON=np.concatenate([o['n'] for o in obst]);K=cKDTree(OP)
    s=np.where(R[:,0]+rng.normal(0,.0025,N)>XP,1.,-1.);capa=rng.uniform(0,1,N);cap=(.007+.019*capa)*(.55+.45*ss(np.abs(R[:,0]-XP),0,.03))
    D=np.stack([s*1.0,.15+0*s,-.55-1.2*ss(R[:,2],.08,.14)*0+0*s],1);atras=ss(R[:,2],.06,-.02);D=D*(1-atras[:,None])+np.stack([s*.35,-.6+0*s,-.6+0*s],1)*atras[:,None]
    D-=NN*(D*NN).sum(1)[:,None];D/=np.linalg.norm(D,axis=1)[:,None]
    S=21;L=largo*rng.uniform(.93,1.05,N)+.05*(R[:,1]-1.45)/.1;L*=1-.23*ss(R[:,2],.03,.07);h=L/S;P=[R-NN*.001];q=R+NN*.002;fase=rng.uniform(-.5,.5,N)+np.sign(s)*1.2+R[:,2]*14
    for i in range(1,S+1):
        a=i/S;D=D+np.array([0,-1,0])*(.10+.25*a);
        # la cara queda despejada: el pelo del frente se abre hacia los lados y atrás
        fr=(q[:,2]>.075)&(q[:,1]<1.545)&(q[:,1]>1.33);emp=np.clip(.086-np.abs(q[:,0]),0,.06)/.03*fr;D[:,0]+=s*emp*.9;D[:,2]-=emp*.55
        D/=np.linalg.norm(D,axis=1)[:,None];q=q+D*h[:,None]
        for _ in range(2):
            d,k=K.query(q,k=4);w=1/(d+1e-4);w/=w.sum(1)[:,None];vp=(OP[k]*w[:,:,None]).sum(1);vn=(ON[k]*w[:,:,None]).sum(1);vn/=np.maximum(np.linalg.norm(vn,axis=1),1e-6)[:,None]
            off=cap*ss(np.array(a),0,.10)+.0012+.004*a;e=((q-vp)*vn).sum(1);cerca=d[:,0]<.05;q=q+vn*(np.clip(off-e,0,.03)*cerca)[:,None];jal=ss(q[:,1],1.36,1.42);q=q-vn*(np.clip(e-off,0,.03)*jal*.55)[:,None];choca=(e<off+.002)&cerca;dn=(D*vn).sum(1);D=D-vn*(np.where(choca,np.minimum(dn,0),0))[:,None]
        hom=(q[:,1]<1.345)&(vn[:,1]>.45)&cerca;D[:,2]+=np.where(hom,np.where(R[:,2]>.045,.34,-.04),0);D[:,0]+=np.where(q[:,1]<1.375,np.clip((s*(.070+.035*capa)-q[:,0])*7,-.32,.32),0)
        on=.0115*ss(np.array(a),.25,.8);lat=np.stack([np.cos(fase*0+s*.3),0*s,.5*np.sin(s)],1);P.append(q+lat*(on*np.sin(a*13+fase))[:,None]+np.stack([0*s,0*s,1+0*s],1)*(on*.8*np.cos(a*13+fase))[:,None]);D=P[-1]*0+D
    P=np.stack(P,1)
    # atrás: cae recto por la espalda en vez de abrirse sobre los hombros
    at=(P[:,-1,2]<=.03)[:,None]
    y=P[...,1];b_=ss(y,1.44,1.33)*at;sx=np.sign(s)[:,None];lim=.082+.026*capa[:,None];x=P[...,0];x2=np.where(np.abs(x)>lim,np.sign(x)*(lim+.10*(np.abs(x)-lim)),x);P[...,0]=x*(1-b_)+x2*b_
    de_=ss(y,1.40,1.30)*(~at);x=P[...,0];lm=(.086+.040*capa[:,None])*(1+.06*np.sin(y*60+fase[:,None]));P[...,0]=np.where(np.abs(x)>lm,np.sign(x)*(lm+.30*(np.abs(x)-lm)),x)*de_+x*(1-de_);P[...,2]=P[...,2]*(1-de_)+np.maximum(P[...,2],.066+.035*ss(y,1.32,1.24))*de_
    zt=-.062-.030*capa[:,None]-.02*ss(y,1.30,1.22);P[...,2]=P[...,2]*(1-b_)+np.minimum(P[...,2],zt)*b_
    for i in range(N):
        if at[i,0]:
            yc=1.165+rng.normal(0,.020);k=np.argmax(P[i,:,1]<yc)
            if k>4:x=np.linspace(0,k,S+1);P[i]=np.stack([np.interp(x,np.arange(S+1),P[i,:,j]) for j in range(3)],1)
    for _ in range(3):
        q=P.reshape(-1,3);d,k=K.query(q,k=4);w=1/(d+1e-4);w/=w.sum(1)[:,None];vp=(OP[k]*w[...,None]).sum(1);vn=(ON[k]*w[...,None]).sum(1);vn/=np.maximum(np.linalg.norm(vn,axis=1),1e-6)[:,None];e=((q-vp)*vn).sum(1);mi=(.0015+.010*np.repeat(capa,S+1)*np.tile(ss(np.linspace(0,1,S+1),0,.12),N));P=P+(vn*(np.clip(mi-e,0,.03)*(d[:,0]<.05))[:,None]).reshape(P.shape)
        P[:,1:-1]=P[:,1:-1]*.5+(P[:,:-2]+P[:,2:])*.25
    for i in range(N): # lo que cae por delante llega a la clavícula; atrás queda largo
        if P[i,-1,2]>.03:
            yc=1.250+rng.normal(0,.020);k=np.argmax(P[i,:,1]<yc)
            if k>4:x=np.linspace(0,k,S+1);P[i]=np.stack([np.interp(x,np.arange(S+1),P[i,:,j]) for j in range(3)],1)
    return P,NN,s,capa,K,ON,OP
def flequillo(K,ON,OP,N=560):
    """Mechones largos tipo cortina: nacen en la raya, cubren las entradas y las sienes y enmarcan la cara."""
    out=[];S=21
    for i in range(N):
        s=1 if i%2 else -1;a=rng.beta(1.0,1.25);b=rng.normal(0,1);w=rng.uniform(0,1);x0=XP if s>0 else -XP # la raya va corrida: un lado recorre más frente
        e=lambda k:rng.normal(0,k)
        C=np.array([[XP+s*(.001+.003*w),1.572-.030*(1-a)**1.5,.125-.095*a],
            [XP+s*(.016+.004*w),1.555-.028*(1-a)+.006*w,.147-.082*a],
            [XP*.5+s*(.043+.006*w),1.519-.018*(1-a)+.018*a,.143-.068*a],
            [s*(.060+.006*w),1.492-.012*(1-a)+.018*a,.124-.056*a],
            [s*(.0705+.007*w),1.446+.006*a,.104-.042*a],
            [s*(.0735+.009*w)+e(.002),1.405,.092-.034*a],
            [s*(.068+.011*w)+e(.003),1.360,.084-.022*a],
            [s*(.078+.013*w)+e(.004),1.312,.088-.012*a],
            [s*(.090+.010*w)+e(.005),1.268+e(.006),.104],
            [s*(.078+.012*w)+e(.007),1.236+e(.012),.116]])
        t=np.linspace(0,1,len(C));from_=np.linspace(0,1,S+1);P=CubicSpline(t,C)(from_);f=rng.normal(s*.8,.45);on=.0070*ss(from_,.42,.8);P[:,0]+=on*np.sin(from_*15+f);P[:,2]+=on*np.cos(from_*15+f);out.append((P,s,.35+.65*w))
    P=np.stack([o[0] for o in out]);ca=np.array([o[2] for o in out]);v=np.linspace(0,1,S+1);mi=(.0015+(.006+.010*ca[:,None])*ss(v,0,.12)[None])
    for _ in range(3):
        d,k=K.query(P.reshape(-1,3),k=4);w=1/(d+1e-4);w/=w.sum(1)[:,None];vp=(OP[k]*w[...,None]).sum(1);vn=(ON[k]*w[...,None]).sum(1);vn/=np.maximum(np.linalg.norm(vn,axis=1),1e-6)[:,None];e=((P.reshape(-1,3)-vp)*vn).sum(1);P=P+(vn*(np.clip(mi.ravel()-e,0,.04)*(d[:,0]<.06))[:,None]).reshape(P.shape)
        P[:,1:-1]=P[:,1:-1]*.6+(P[:,:-2]+P[:,2:])*.2
    return P,ca
def tarjetas(P,NN,capa,K,ON,OP,ancho=.0145):
    N,S,_=P.shape;S-=1;T=np.gradient(P,axis=1);T/=np.maximum(np.linalg.norm(T,axis=2),1e-9)[...,None]
    cen=np.array([0,1.47,.045]);out=P-np.where(P[...,1:2]>1.40,cen,np.stack([P[...,0]*.35,P[...,1],0*P[...,2]+.02],-1));out/=np.maximum(np.linalg.norm(out,axis=2),1e-6)[...,None]
    giro=rng.uniform(-.55,.55,(N,1));L=np.cross(T,out);L/=np.maximum(np.linalg.norm(L,axis=2),1e-6)[...,None];O=np.cross(L,T);L2=L*np.cos(giro)[...,None]+O*np.sin(giro)[...,None]
    v=np.linspace(0,1,S+1);w=ancho*rng.uniform(.7,1.35,(N,1))*(.55+.45*ss(v,0,.12))*(1+.35*ss(v,.3,.7))*(1-.55*ss(v,.80,1.))
    A=P-L2*w[...,None]/2+0*O;B=P+L2*w[...,None]/2;M=P+O*w[...,None]*.10
    X=np.stack([A,M,B],2).reshape(-1,3);nn=out*.65+O*.35
    n3=np.stack([nn-L2*.35,nn,nn+L2*.35],2).reshape(-1,3);n3/=np.linalg.norm(n3,axis=1)[:,None]
    col=rng.integers(0,4,N)/4;fl=rng.integers(0,2,N);uu=np.array([.0,.5,1.])[None,None]*np.ones((N,S+1,1));uu=np.where(fl[:,None,None]>0,1-uu,uu);U=np.stack([col[:,None,None]+.004+uu*.242,v[None,:,None]*np.ones((N,1,3))],-1).reshape(-1,2)
    tn=np.repeat(T[:,:,None],3,2).reshape(-1,3)
    base=np.array([.040,.0215,.0135]);mech=np.array([.135,.072,.040]);tono=np.clip(rng.normal(.22,.16,N),0,1)[:,None]+.45*v[None]**1.3;tono=np.clip(tono,0,1)[...,None];c=base*(1-tono)+mech*tono;osc=(.58+.42*np.clip(capa*1.25,0,1))[:,None]*(.86+.14*ss(v,0,.18))[None];c=np.clip(c*osc[...,None],0,1)**(1/2.2);c=np.repeat(c[:,:,None],3,2).reshape(-1,3)
    t=[]
    for i in range(S):
        a=i*3;t+=[(a,a+1,a+3),(a+1,a+4,a+3),(a+1,a+2,a+4),(a+2,a+5,a+4)]
    t=np.array(t);t=(t[None]+np.arange(N)[:,None,None]*(S+1)*3).reshape(-1,3)
    return X.astype(F),n3.astype(F),t,c.astype(F),U.astype(F),tn.astype(F)
def textura(f='pelo.webp'):
    W,H=1024,1024;k=2;al=np.zeros((H,W*k),np.uint8);gr=np.full((H,W*k),120,np.uint8)
    for c in range(4):
        x0=c*W*k//4;an=W*k//4
        for i in range([74,64,54,38][c]):
            m=(rng.normal(.5,.19) if c<3 else rng.uniform(.08,.92));m=np.clip(m,.05,.95);v1=rng.uniform(.88,1.0) if rng.random()<.85 else rng.uniform(.5,.9);amp=rng.uniform(.0,.045);f0=rng.uniform(0,6.3);conv=rng.uniform(-.10,.10);Y=np.linspace(rng.uniform(-.01,.055),v1,60);xx=x0+(np.clip(m+amp*np.sin(Y*rng.uniform(4,9)+f0)+conv*Y**2,.02,.98))*an
            g=int(rng.uniform(70,255));th=int(rng.integers(3,8))
            for j in range(59):
                w=max(1,int(round(th*(1-ss(np.array(Y[j]/v1),.75,1.02)*.8))));a=(int(xx[j]),int(Y[j]*H));b_=(int(xx[j+1]),int(Y[j+1]*H));cv2.line(al,a,b_,255,w,cv2.LINE_AA);cv2.line(gr,a,b_,g,w+2,cv2.LINE_AA)
    al=cv2.resize(al,(W,H),interpolation=cv2.INTER_AREA);gr=cv2.resize(gr,(W,H),interpolation=cv2.INTER_AREA);g=(gr/255.)**.5;g=np.clip(g*255,0,255).astype(np.uint8)
    bx=(np.arange(W)%(W//4))/(W//4);al=(al*np.clip(np.minimum(bx,1-bx)/.07,0,1)[None]).astype(np.uint8)
    Image.fromarray(np.dstack([g,g,g,al])).save(f,quality=88,exact=True);Image.fromarray(np.dstack([g,g,g,al])).save(f.replace('webp','png'))
