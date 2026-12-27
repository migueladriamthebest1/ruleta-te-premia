from base import *
E_=.272;EC=lambda s:(s*E_,-.06,.475);R=.205  # ojos
eu=lambda a:.55*np.sqrt(np.clip(1-(a/np.where(a<0,.76,.86))**2,0,1))**.85+.085*a
el=lambda a:-.45*np.sqrt(np.clip(1-(a/np.where(a<0,.76,.86))**2,0,1))+.085*a
ym=lambda x:-.516+.70*x*x+.006*np.cos(x*22)*np.exp(-(x/.09)**2)
def ang(p,s):
    q=p-A(*EC(s));l=np.maximum(ln(q),1e-6);return np.arctan2(q[...,0]*s,q[...,2])-.10,np.arcsin(np.clip(q[...,1]/l,-1,1)),l
def cab(p):
    x,y,z=p[...,0],p[...,1],p[...,2];m=np.stack([np.abs(x),y,z],-1)
    d=smin(ell(p,(0,.20,-.13),(.70,.68,.80)),ell(p,(0,-.20,.10),(.60,.60,.575)),.35)
    d=smin(d,ell(p,(0,-.70,.335),(.135,.11,.14)),.34)
    d=smin(d,ell(m,(.29,-.34,.36),(.25,.21,.225)),.20)
    d=smax(d,-ell(m,(.27,.055,.80),(.20,.10,.17)),.20)                     # cuenca, solo arriba
    d=smin(d,ell(m,(.24,.165,.515),(.15,.045,.07)),.18)
    d=smin(d,cap(p,(0,-1.75,-.34),(0,-.5,-.18),.215,.19),.16)
    d=smin(d,cap(p,(0,.0,.56),(0,-.23,.690),.026,.036),.12)               # nariz pequeña y respingada
    d=smin(d,ell(p,(0,-.252,.712),(.056,.048,.056)),.055);d=smin(d,ell(m,(.050,-.272,.662),(.034,.030,.044)),.04)
    d=smax(d,-ell(m,(.028,-.304,.690),(.017,.013,.024)),.02)
    d=smax(d,-cap(p,(0,-.375,.685),(0,-.43,.69),.010,.016),.05)
    # labios
    u=smin(ell(m,(.052,-.476,.625),(.068,.030,.040)),cap(m,(.06,-.480,.622),(.180,-.497,.535),.026,.009),.03);d=smin(d,u,.034)
    u=smin(ell(p,(0,-.560,.610),(.10,.038,.044)),cap(m,(.05,-.556,.606),(.170,-.512,.535),.030,.009),.03);d=smin(d,u,.036)
    d=smax(d,-cap(p,(-.05,-.632,.63),(.05,-.632,.63),.016),.06)            # bajo el labio
    # orejas
    e=ell(m,(.70,-.10,-.10),(.055,.165,.105));e=smax(e,-ell(m,(.765,-.085,-.085),(.045,.10,.055)),.03);e=smin(e,ell(m,(.715,-.225,-.07),(.034,.05,.04)),.04);d=smin(d,e,.045)
    # párpados reales: cáscara sobre el globo con abertura almendrada
    for s in(-1,1):
        a,b,l=ang(p,s);front=p[...,2]>EC(s)[2]-.05
        wf=ss(p[...,2],EC(s)[2]-.02,EC(s)[2]+.10)*(1-ss(np.abs(a),1.0,1.35));d=d+(smin(d,l-(R+.030),.07+.055*ss(-b,-.15,.45))-d)*wf
        ple=np.exp(-((b-(eu(a)+.21))/.045)**2)*np.exp(-((l-R-.04)/.05)**2)*(np.abs(a)<1.0)*front;d=d+ple*.011  # pliegue
        d=np.maximum(d,-(l-0)+(R+.002));op=np.minimum(eu(a)-b,b-el(a))*l;d=np.where(front&(np.abs(a)<.9),np.maximum(d,np.minimum(op,(R+.12)-l)),d)
    sl=np.maximum.reduce([np.abs(y-ym(x))-.012*np.sqrt(np.clip(1-(x/.175)**2,0,1)),np.abs(x)-.170,.30-z]);d=np.maximum(d,-sl);d=np.maximum(d,-ell(p,(0,-.52,.36),(.19,.12,.20)))
    return d
def construir(partes=False):
    m=alisa(mallar(cab,(-.84,-1.55,-.95),(.84,.85,1.0),.0125),3)
    linea=lambda p:.60-.62*np.clip(np.abs(p[:,0]-.05)-.16,0,1)**1.5
    p,n,t,ao=recorta(m,lambda p:~((p[:,2]<-.32)&(p[:,1]>-.42))&~((p[:,1]>linea(p)+.16)&(np.abs(p[:,0])<.62))&~((p[:,2]<-.24)&(p[:,1]>.12))&(ln(p-A(0,-.52,.36))>0))
    m2=np.abs(p[:,0]);q=np.stack([m2,p[:,1],p[:,2]],-1)
    c=np.repeat(hexa('#f2bd98')[None],len(p),0)
    c=mix(c,hexa('#ee8f78'),.50*gau(q,(.36,-.33,.48),.21));c=mix(c,hexa('#ec947c'),.42*gau(p,(0,-.25,.76),.075));c=mix(c,hexa('#e88a74'),.30*gau(q,(.72,-.1,-.08),.17));c=mix(c,hexa('#ee9c84'),.22*gau(p,(0,-.72,.45),.14))
    c=mix(c,hexa('#fbd6b6'),.35*gau(p,(0,.33,.6),.28))
    # cerrar los labios en reposo
    dy=p[:,1]-ym(p[:,0]);e0=np.sqrt(np.clip(1-(p[:,0]/.18)**2,0,1))*(p[:,2]>.45);p[:,1]+=np.where(dy<0,.013,-.006)*e0*np.exp(-(dy/.05)**2)
    c=mix(c,hexa('#d08464'),.42*gau(q,(.078,-.258,.64),.032));c=mix(c,hexa('#cf8566'),.30*gau(q,(.0,-.318,.66),.05));c=mix(c,hexa('#ffe3cb'),.45*gau(p,(0,-.225,.74),.030))
    # párpados
    ble=np.zeros_like(p);zona=np.zeros(len(p),bool)
    for s in(-1,1):
        a,b,l=ang(p,s);k=(p[:,2]>EC(s)[2]-.04)&(l<R+.075)&(np.abs(a)<1.05);c=mix(c,hexa('#cf8069'),.36*k*ss(b,-.1,.15)*(1-ss(b,.55,.85)))
        bor=np.minimum(np.abs(b-eu(a)),np.abs(b-el(a)));c=mix(c,hexa('#b5604f'),.55*k*np.exp(-(bor/.05)**2)*(np.abs(a)<.95));c=mix(c,hexa('#2a130c'),.92*k*np.exp(-((b-eu(a)-.015)/.034)**2)*(np.abs(a)<.84))
        et=eu(a)+.36;w=np.clip((et-b)/(et-eu(a)),0,1)*(b>(eu(a)+el(a))/2)*k*(1-ss(np.abs(a),.80,1.02));w=np.where(b<=eu(a)+.03,k*1.*(b>(eu(a)+el(a))/2)*(1-ss(np.abs(a),.84,1.0)),w);nb=b-w*(eu(a)-el(a))*.90
        w2=np.clip((b-(el(a)-.3))/.3,0,1)*(b<=(eu(a)+el(a))/2)*k*(1-ss(np.abs(a),.80,1.02));nb=nb+w2*(eu(a)-el(a))*.09
        aa=a+.10;L=l;new=np.stack([s*np.sin(aa)*np.cos(nb)*L,np.sin(nb)*L,np.cos(aa)*np.cos(nb)*L],-1)+A(*EC(s));ble=np.where((k&((w+w2)>0))[:,None],new-p,ble)
    # labios
    dy=dy*1;fr=p[:,2]>.45;an=np.sqrt(np.clip(1-(p[:,0]/.186)**2,0,1));sup=np.clip(1-dy/(.066*an**.6+.004-.014*np.exp(-(p[:,0]/.022)**2)),0,1)*(dy>=0);inf=np.clip(1+dy/(.084*an**.7+.004),0,1)*(dy<0);lab=ss(np.maximum(sup,inf),0,.22)*fr*(an>.02)
    c=mix(c,hexa('#d4706a'),.72*lab);c=mix(c,hexa('#9c4240'),.5*fr*np.exp(-(dy/.014)**2)*(np.abs(p[:,0])<.2))
    dentro=(ln((p-A(0,-.52,.36))/A(.207,.137,.217))<1)&(p[:,2]<.575);c=mix(c,hexa('#4d1016'),dentro*1.)
    na=gau(q,(.028,-.306,.69),.02);c=mix(c,hexa('#8f4a3a'),.7*na)
    rng=np.random.default_rng(4)
    for _ in range(30):
        x=rng.choice([-1,1])*rng.uniform(.17,.42);y=-.2-rng.uniform(0,.13)+.1*abs(x);i=np.argmin((p[:,0]-x)**2+(p[:,1]-y)**2+100*(p[:,2]<.3));c=mix(c,hexa('#c07a58'),.24*gau(p,p[i],rng.uniform(.008,.013)))
    c=c*(1-(1-ao)[:,None]*A(.55,.78,.84))
    # gestos
    x,y,z=p.T;med=dy<0;e1=np.where(np.abs(x)<.18,np.sqrt(np.clip(1-(x/.18)**2,0,1)),0);w=med*(e1+(1-e1)*ss(-dy,0,.26));w=w*(1-ss(-y,.80,1.05)*ss(-z,-.28,.1))*ss(z,-.25,.32)*(1-ss(-y,.95,1.2))
    th=.27;py,pz=y+.22,z+.12;abre=np.stack([0*x,py*np.cos(th)-pz*np.sin(th)-py,pz*np.cos(th)+py*np.sin(th)-pz],-1)*w[:,None];alto=((~med)&fr)*np.exp(-((y+.47)/.07)**2)*np.exp(-(x/.13)**2);abre[:,1]+=alto*.018;abre[:,0]-=np.sign(x)*.016*np.exp(-((np.abs(x)-.17)/.07)**2-((y+.52)/.09)**2)*fr
    g=np.exp(-((np.abs(x)-.175)/.10)**2-((y+.51)/.13)**2)*ss(z,.3,.5);ch=gau(q,(.32,-.30,.52),.19);son=np.stack([np.sign(x)*(.050*g+.012*ch),.044*g+.040*ch,-.026*g+.020*ch],-1);
    for s in(-1,1):
        a,b,l=ang(p,s);kk=(p[:,2]>EC(s)[2])&(l<R+.09)&(b<(eu(a)+el(a))/2);son[:,1]+=.020*kk*(1-ss(np.abs(a),.6,1.))*ss(b,-.95,-.45)
    son[:,1]-=.010*np.exp(-(x/.1)**2-((y+.56)/.05)**2)*fr
    o=np.exp(-((y+.52)/.13)**2)*ss(z,.4,.55)*np.exp(-(x/.27)**2);oo=np.stack([-x*.34*o,0*x,.040*o*np.exp(-(x/.14)**2)],-1)
    M=[p,n,t,c,ble,abre,son,oo]
    # pestañas y cejas como pelos con su propio movimiento
    pel=[];osc=hexa('#1d0d08')
    def pelo(P,rr,col,mb,ms):
        V,N,T,_=tubo(P,lambda u:rr*(1-u)**.7+.0004,5,4);k=len(V);pel.append([V,N,T,np.repeat(col[None],k,0),mb(V),np.zeros((k,3),F),ms(V),np.zeros((k,3),F)])
    for s in(-1,1):
        C=A(*EC(s))
        def pos(a,b,l):return C+l*np.array([s*np.sin(a+.10)*np.cos(b),np.sin(b),np.cos(a+.10)*np.cos(b)])
        for i in range(38):
            a=-.60+1.40*i/37+rng.uniform(-.022,.022);b=float(eu(a));lg=(.020+.044*ss(np.array(a),-.5,.6))*rng.uniform(.72,1.2);da=.10+.42*a+rng.uniform(-.22,.22)
            P=[pos(a,b+.02,R+.020),pos(a+da*lg*1.2,b-.02,R+.034+lg*.5),pos(a+da*lg*3.2,b+.10+lg*1.1,R+.036+lg*.95)]
            g_=-(float(eu(a))-float(el(a)))*.90
            def mb(V,g_=g_,C=C):q=V-C;c_,s_=np.cos(g_),np.sin(g_);y=q[:,1]*c_+q[:,2]*s_;z=-q[:,1]*s_+q[:,2]*c_;return np.stack([q[:,0],y,z],-1).astype(F)+C-V
            pelo(P,.0044,osc,mb,lambda V:np.zeros_like(V))
        for i in range(13):
            a=-.1+.85*i/12;b=float(el(a));P=[pos(a,b-.02,R+.026),pos(a+.03+.05*a,b-.05,R+.040)];pelo(P,.0026,mix(osc[None],hexa('#7a4430'),np.array([.45]))[0],lambda V:np.zeros_like(V),lambda V:np.zeros_like(V))
        # superficie para apoyar la ceja
        fz=p[(p[:,2]>.35)]
        def sobre(x,y):i=np.argmin((fz[:,0]-x)**2+(fz[:,1]-y)**2);return float(fz[i,2])
        for i in range(150):
            f=rng.uniform(0,1);v=rng.uniform(-1,1);gr=.021*(1-f)**.55+.004;x0=s*(.115+.335*f);y0=.200+.062*np.sin(np.pi*min(f*.80+.10,1))-.055*f*f+v*gr;lg=.050*(1-.35*f);dx=s*lg*(.55+.45*f);dy=lg*(.62*(1-f)-.32*f-.25*v)
            P=[(x0+dx*k,y0+dy*k-.006*k*k,sobre(x0+dx*k,y0+dy*k)+.005+.006*np.sin(np.pi*k)) for k in(0,.5,1)]
            pelo(P,.0046,hexa('#54301f')*rng.uniform(.8,1.25),lambda V:np.zeros_like(V),lambda V:np.zeros_like(V)+A(0,.018,0))
    for s in(-1,1): # lagrimal
        C=A(*EC(s));V,N,T,_=bola(10);V=V*A(.034,.028,.03)+C+(R-.012)*np.array([s*np.sin(-.70),-.035,np.cos(-.70)]);k=len(V);z0=np.zeros((k,3),F);pel.append([V.astype(F),N,T,np.repeat(hexa('#e0a08c')[None],k,0),z0,z0,z0,z0])
    return une([M]+pel) if not partes else (M,une(pel))
