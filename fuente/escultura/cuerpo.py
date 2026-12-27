from base import *
AZ,LI=hexa('#1246c0'),hexa('#9bd30a')
def esp(p):return np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1)
def ond(p,k,d,f=0):return np.sin((p@A(*d))*k+f)
def torso0(p):
    m=esp(p);d=smin(ell(p,(0,1.71,-.005),(.205,.27,.140)),ell(p,(0,1.44,0),(.150,.24,.112)),.14);d=smin(d,ell(p,(0,1.235,-.008),(.214,.17,.154)),.16)
    d=smin(d,ell(m,(.082,1.725,.082),(.088,.080,.075)),.075);d=smin(d,cap(m,(0,1.925,-.025),(.165,1.900,-.022),.072,.060),.10);return smin(d,cap(p,(0,1.90,-.03),(0,2.06,-.04),.10,.078),.07)
def torso(p):
    d=torso0(p);x,y,z=p[...,0],p[...,1],p[...,2];cint=np.exp(-((y-1.43)/.15)**2);ax=np.exp(-((np.abs(x)-.17)/.07)**2-((y-1.80)/.12)**2);fr=ss(z,-.1,.06)
    pl=lambda k,di,f,s:np.maximum(ond(p,k,di,f),0)**2*s
    d=d-cint*(pl(46,(.55,1,.2),.4+1.2*np.sin(x*9),.0085)*(.45+.55*np.sin(x*8+y*9+1))+pl(31,(-.45,1,.3),2.1+1.6*np.sin(y*9+x*7),.0055)*np.clip(np.sin(x*7-1+y*5),0,1))-ax*(pl(52,(np.sign(1),.55,0),1.,.007))-.0045*np.exp(-((y-1.60)/.09)**2)*pl(34,(.9,.6,0),.7,1.)*fr-.004*ss(1.36-y,0,.15)*np.sin(np.arctan2(x,z)*7+1.5*np.sin(y*14))
    d=d-.010*ss(1.32-y,0,.15)
    pk=(np.abs(x)<.021)&(z>0)&(y>1.80);d=d-.0045*ss(.0235-np.abs(x),0,.004)*ss(y,1.795,1.80)*(z>0);d=d-.003*ss(1.198-y,0,.004)
    d=smax(d,1.168-y,.008);d=np.maximum(d,-(ell(p,(0,1.10,-.008),(.196,.12,.142))));return smax(d,-cap(p,(0,2.075,-.035),(0,2.3,-.045),.080,.080),.012)
def colT(p,ao):
    c=np.repeat(AZ[None],len(p),0);x,y,z=p.T;c=mix(c,LI,((y<1.198)*1.));c=mix(c,LI,(ss(.0225-np.abs(x),0,.002)*(z>0)*(y>1.797)*(y<2.02)));return c*(1-(1-ao)[:,None]*A(.80,.72,.62))
def cuello():
    L=[];n,mv=90,12;ga=.115
    for cara in(0,1):
        V=np.zeros((n,mv,3),F)
        for i in range(n):
            f=ga+(2*np.pi-2*ga)*i/(n-1);g=min(f,2*np.pi-f);lar=1+.42*np.exp(-((g-.16)/.42)**2)
            for j in range(mv):
                v=j/(mv-1);s=v*lar;r=.0885+.020*np.sin(min(v*3,1)*np.pi/2)+.043*s;y=2.052+.012*np.sin(np.pi*min(v*2.2,1))-.078*s**1.12-.012*np.cos(f)*0-.030*np.exp(-(g/.8)**2)*1;fx=f-np.sign(np.pi-f)*0.0+(.20*v*np.exp(-(g/.35)**2))*np.sign(np.pi-f);V[i,j]=(np.sin(fx)*r,y,np.cos(fx)*r*.94-.035)
        P=V.reshape(-1,3)
        for _ in range(8):
            d=torso0(P)-.0135;e=.004;N=np.stack([torso0(P+A(*o)*e)-torso0(P-A(*o)*e) for o in((1,0,0),(0,1,0),(0,0,1))],-1);N/=np.maximum(ln(N),1e-6)[:,None];jj=np.tile(np.arange(mv)>2,n);P=P-N*np.minimum(d,0)[:,None]*jj[:,None]
        V=P.reshape(n,mv,3);du=np.gradient(V,axis=0);dv=np.gradient(V,axis=1);N=np.cross(dv,du);N/=np.maximum(ln(N),1e-6)[...,None];N[0]=N[2];N[1]=N[2];N[-1]=N[-3];N[-2]=N[-3];
        if (N[n//2,mv-1]@A(0,.2,-1))<0:N=-N
        e=.004;Q=V.reshape(-1,3);K=np.stack([torso0(Q+A(*o)*e)-torso0(Q-A(*o)*e) for o in((1,0,0),(0,1,0),(0,0,1))],-1);K/=np.maximum(ln(K),1e-6)[:,None];K=K.reshape(V.shape);wv=ss(np.arange(mv)/(mv-1),.25,.6)[None,:,None];N=np.nan_to_num(N)*(1-wv)+K*wv+1e-5;N/=np.maximum(ln(N),1e-6)[...,None]
        gr=.0085*np.minimum(1,np.minimum(np.arange(mv)[::-1]/1.5,1))[None,:,None];gr=gr*np.minimum(1,np.minimum(np.arange(n),np.arange(n)[::-1])/1.)[:,None,None]
        W=V+(N*gr if cara==0 else 0);N=N if cara==0 else -N;t=[]
        for i in range(n-1):
            for j in range(mv-1):a=i*mv+j;t+=[(a,a+1,a+mv),(a+1,a+mv+1,a+mv)]
        t=np.array(t);W=W.reshape(-1,3).astype(F);N=N.reshape(-1,3).astype(F);x=np.cross(W[t[:,1]]-W[t[:,0]],W[t[:,2]]-W[t[:,0]])
        if (x*N[t[:,0]]).sum()<0:t=t[:,::-1]
        vv=np.tile(np.arange(mv)/(mv-1),n);c=np.repeat(LI[None],len(W),0)*(.72+.28*vv**.5)[:,None]
        L.append([W,N,t,c.astype(F)])
    return L
def botones():
    L=[]
    for y in(1.955,1.895,1.835):
        d,_,t,_=bola(9);z=0.;b=.3
        for _ in range(22):
            h=(z+b)/2;z,b=(h,b) if torso(A(0,y,h)[None])[0]<0 else (z,h)
        L.append([(d*A(.0085,.0085,.004)+A(0,y,z+.002)).astype(F),d,t,np.repeat(hexa('#f6f8f2')[None],len(d),0)])
    return L
def logo():
    n,k=26,12;w,h=.125,.125/2.45;V=[];U=[]
    for j in range(k):
        for i in range(n):
            x=.034+w*i/(n-1);y=1.765+h*(1-j/(k-1));z=0.;b=.35
            for _ in range(22):
                q=(z+b)/2;z,b=(q,b) if torso(A(x,y,q)[None])[0]<0 else (z,q)
            V.append((x,y,z+.0022));U.append((i/(n-1),1-j/(k-1)))
    V=np.array(V,F);t=[]
    for j in range(k-1):
        for i in range(n-1):a=j*n+i;t+=[(a,a+n,a+1),(a+1,a+n,a+n+1)]
    G=V.reshape(k,n,3);N=np.cross(np.gradient(G,axis=1),-np.gradient(G,axis=0));N/=ln(N)[...,None];return [V,N.reshape(-1,3).astype(F),np.array(t),np.ones((len(V),3),F),np.array(U,F)]
def manga(p):
    y=p[...,1];d=cap(p,(0,-.004,0),(0,-.24,.0),.0655,.077);d=d-.006*np.exp(-((y+.12)/.06)**2)*np.maximum(np.sin(y*60+p[...,0]*34),0)**2-.004*np.maximum(np.sin(y*44-p[...,2]*40+2),0)**2;d=d-.003*ss(-.178-y,0,.004)
    d=smax(d,-.205-y,.007);return np.maximum(d,-np.maximum(cap(p,(0,-.10,0),(0,-.3,0),.061,.067),y+.08))
L1,L2=.36,.335
def brazo(p):
    q=p.copy();d=smin(cap(p,(0,-.02,0),(0,-L1,0),.050,.0375),cap(p,(0,-L1,0),(0,-L1-L2,0),.0385,.0245),.03);d=smin(d,ell(p,(.006,-L1-.09,.004),(.041,.10,.040)),.03)
    y0=-L1-L2;d=smin(d,ell(p,(0,y0-.055,0),(.0365,.058,.0165)),.03);d=smin(d,ell(p,(-.022,y0-.045,.008),(.019,.035,.016)),.02)
    ded=[(-.0255,.066,.0092,-.10),(-.0085,.076,.0095,-.02),(.0088,.071,.0092,.05),(.0245,.056,.0080,.14)];f=None
    for x,l,r,a in ded:
        b0=A(x,y0-.098,.0);b1=b0+A(np.sin(a)*l*.45,-l*.45,.006);b2=b1+A(np.sin(a)*l*.30,-l*.32,.013);b3=b2+A(np.sin(a)*l*.2,-l*.22,.015);g=np.minimum.reduce([cap(p,b0,b1,r,r*.96),cap(p,b1,b2,r*.97,r*.88),cap(p,b2,b3,r*.88,r*.74)]);f=g if f is None else smin(f,g,.004)
    d=smin(d,f,.010);t=np.minimum(cap(p,(-.026,y0-.040,.008),(-.052,y0-.072,.022),.0125,.0110),cap(p,(-.052,y0-.072,.022),(-.060,y0-.105,.030),.0108,.0088));return smin(d,t,.014)
def colB(p,ao):
    c=np.repeat(hexa('#f0b995')[None],len(p),0);y=p[:,1];y0=-L1-L2;c=mix(c,hexa('#e8937a'),.34*np.exp(-((y+L1)/.05)**2)*(p[:,2]<0));c=mix(c,hexa('#e88f78'),.42*ss(y0-.10-y,0,.07))
    for x,l,a in((-.0255,.066,-.10),(-.0085,.076,-.02),(.0088,.071,.05),(.0245,.056,.14)):c=mix(c,hexa('#f7c4b8'),.9*(ln((p-A(x+np.sin(a)*l*.93,y0-.098-l*.97,.021))/A(.0065,.0095,.011))<1))
    return c*(1-(1-ao)[:,None]*A(.55,.78,.84))
def pant(p):
    m=esp(p);y=p[...,1];d=smin(ell(p,(0,1.20,-.010),(.196,.14,.140)),smin(cap(m,(.092,1.10,-.006),(.098,.64,.006),.098,.064),cap(m,(.098,.64,.006),(.100,.095,-.012),.064,.052),.04),.07)
    ar=np.maximum(np.sin(y*96+m[...,0]*22+2*np.sin(p[...,2]*30)),0)**2;d=d-ar*(.0065*np.exp(-((y-.16)/.075)**2)+.0045*np.exp(-((y-.63)/.07)**2)+.004*np.exp(-((y-1.02)/.05)**2))-.003*np.maximum(np.sin(y*40+m[...,2]*60),0)**2;d=d-.003*ss(.112-y,0,.005)
    return smax(smax(d,.088-y,.006),y-1.26,.01)
def zapato(p): # pie derecho, centrado en x=0
    x,y,z=p[...,0],p[...,1],p[...,2];an=.040+.007*ss(z,.02,.09)-.003*ss(-z,.0,.06)
    q=np.stack([x/an*.045,y,z],-1);b=np.maximum(np.abs(q-A(0,.0,.045))-A(.030,.0,.085),0);suela=np.maximum(ln(b[...,[0,2]])-.018,np.abs(y-.016)-.016);suela=smax(ln(b[...,[0,2]])-.020,np.abs(y-.016)-.017,.008)
    u=smin(ell(p,(0,.050,.105),(.043,.036,.062)),ell(p,(0,.062,.0),(.041,.060,.074)),.04);u=smin(u,cap(p,(0,.07,.075),(0,.128,.010),.026,.026),.03);u=smax(u,y-.126+.28*np.clip(-z-.01,0,1)*0,.008);u=np.maximum(u,-cap(p,(0,.115,-.014),(0,.2,-.016),.034,.036));u=np.maximum(u,.022-y)
    for i in range(4):f=i/3;u=np.minimum(u,cap(p,(-.021+.003*f,.074+.036*f,.086-.045*f),(.021-.003*f,.078+.036*f,.080-.045*f),.0042))
    return np.minimum(suela,u)
def colZ(p,ao):
    x,y,z=p.T;c=np.repeat(hexa('#f3f4f6')[None],len(p),0);c=mix(c,LI,((y>.0125)&(y<.0205)&(np.abs(x)>.02))*.0+((y<.007)*1.));c=mix(c,AZ,ss(-z,.038,.042)*(y>.034)*(y<.10));c=mix(c,AZ,((np.abs(y-.062-(z-.02)*.35)<.0065)&(np.abs(x)>.030)&(z>-.04)&(z<.062))*1.);return c*(1-(1-ao)[:,None]*.75)
def construir():
    R={};uvc=lambda p,cx=0:np.stack([np.arctan2(p[:,0]-cx,p[:,2])*.19*1.,p[:,1]],-1).astype(F)
    p,n,t,ao=mallar(torso,(-.29,1.14,-.21),(.29,2.09,.22),.0068);T=une([[p,n,t,colT(p,ao)]]+cuello()+botones());R['torso']=T+[uvc(T[0])];R['logo']=logo()
    p,n,t,ao=mallar(manga,(-.11,-.23,-.11),(.11,.10,.11),.0055);c=np.repeat(AZ[None],len(p),0);c=mix(c,LI,(p[:,1]<-.180)*1.)*(1-(1-ao)[:,None]*.72);R['manga']=[p,n,t,c,uvc(p)]
    p,n,t,ao=mallar(brazo,(-.085,-.90,-.07),(.07,.05,.075),.0042);R['brazo']=[p,n,t,colB(p,ao),uvc(p)]
    p,n,t,ao=mallar(pant,(-.24,.07,-.19),(.24,1.29,.18),.0080);c=np.repeat(hexa('#1b2a4f')[None],len(p),0);c=mix(c,hexa('#3a4f80'),.30*np.exp(-((p[:,1]-.72)/.22)**2)*ss(p[:,2],0,.06))*(1-(1-ao)[:,None]*.8);R['pant']=[p,n,t,c,uvc(p)]
    p,n,t,ao=mallar(zapato,(-.07,-.006,-.10),(.07,.17,.19),.0042);R['zapato']=[p,n,t,colZ(p,ao),uvc(p)]
    return R
