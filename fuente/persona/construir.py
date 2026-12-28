from pelo_r import *
import pickle,sys
g=G('base.glb');gj=G('jean.glb');JN=[g.j['nodes'][x]['name'] for x in g.j['skins'][0]['joints']]
D={k:leer(g,n) for k,n in dict(piel='body',ojos='eyes',pest='eyelashes',dien='teeth',leng='tongue',ceja='eyebrow',zapa='shoes',polo='polo').items()}
# los huesos del jean pueden venir en otro orden
JJ=[gj.j['nodes'][x]['name'] for x in gj.j['skins'][0]['joints']];jean=leer(gj,'casualsuit');l=comps(jean);jean=quita(jean,l==1);mp=np.array([JN.index(x) if x in JN else 0 for x in JJ]);jean['j']=mp[jean['j']]
cuer=leer(gj,'body')
# zapatos sin media
z=D['zapa'];l=comps(z);D['zapa']=quita(z,np.isin(l,[c for c in set(l) if (l==c).sum()>300]))
def pinta(d,AZ,LI): # pinta la tela por posición real, así los bordes salen nítidos
    H=2048;im=np.repeat((np.clip(AZ,0,1)[None,None]*255),H,0).repeat(H,1).astype(np.uint8).copy();gr=np.asarray(d['img'].convert('L').resize((H,H)),np.float32);gr=np.where(gr<60,146,gr);med=cv2.GaussianBlur(gr,(0,0),12);tx=np.clip(1+(gr-med)/med*1.6,.7,1.25)
    p,u,t,l=d['p'],d['u']*H,d['t'],d['parte'];col={1:LI,2:LI,3:(.96,.97,.95),4:(.96,.97,.95)}
    for a in t:
        q=u[a];lo=np.floor(q.min(0)).astype(int)-2;hi=np.ceil(q.max(0)).astype(int)+3;lo=np.clip(lo,0,H-1);hi=np.clip(hi,1,H);xx,yy=np.meshgrid(np.arange(lo[0],hi[0])+.5,np.arange(lo[1],hi[1])+.5);v0,v1=q[1]-q[0],q[2]-q[0];den=v0[0]*v1[1]-v1[0]*v0[1]
        if abs(den)<1e-9:continue
        b1=((xx-q[0,0])*v1[1]-(yy-q[0,1])*v1[0])/den;b2=((yy-q[0,1])*v0[0]-(xx-q[0,0])*v0[1])/den;b0=1-b1-b2;m=(b0>-.12)&(b1>-.12)&(b2>-.12)
        if not m.any():continue
        X=b0[...,None]*p[a[0]]+b1[...,None]*p[a[1]]+b2[...,None]*p[a[2]];k=l[a[0]];c=np.zeros(X.shape)+col.get(k,AZ)
        if k==0:
            tira=(X[...,0]>-.0065)&(X[...,0]<.0245)&(X[...,1]>1.222)&(X[...,2]>.05);pu=np.abs(X[...,0])>.314;c[tira|pu]=LI
        im[lo[1]:hi[1],lo[0]:hi[0]][m]=(np.clip(c,0,1)*255).astype(np.uint8)[m]
    im=np.clip(im*tx[...,None],0,255).astype(np.uint8);d['img']=Image.fromarray(im)
# polo entallado al cuerpo
po=D['polo'];l=comps(po);cb=quita(cuer,(cuer['p'][:,1]>.7)&(cuer['p'][:,1]<1.36));T=leer(gj,'casualsuit');T=quita(T,comps(T)==0)
K=cKDTree(T['p']);d,k=K.query(po['p'],k=6);w=1/(d+2e-3);w/=w.sum(1)[:,None];q=(T['p'][k]*w[...,None]).sum(1);nn=(T['n'][k]*w[...,None]).sum(1);nn/=np.linalg.norm(nn,axis=1)[:,None]
e=((po['p']-q)*nn).sum(1);y=po['p'][:,1];x=np.abs(po['p'][:,0]);en=ss(1.24-y,0,.12)*(x<.24);ceñ=np.exp(-((y-.99)/.10)**2)
meta=np.minimum(e,.004+.45*np.clip(e,0,None)*(1-.6*ceñ));po['p']=(po['p']+nn*((meta-e)*en)[:,None]).astype(F)
AZ,LI=np.array([.055,.20,.66]),np.array([.60,.86,.06]);sr=lambda c:np.clip(c,0,1)**(1/2.2)
AZ,LI=np.array([.045,.23,.72]),np.array([.60,.83,.05])
po['parte']=l;D['polo']=po;pinta(po,AZ,LI)
print('polo y',[(int(i),(l==i).sum(),po['p'][l==i].min(0).round(3),po['p'][l==i].max(0).round(3)) for i in set(l)])
D['jean']=jean
def boton(d,cs): # botones redondos en lugar de los cuadrados
    l=d['parte'];cen=[(d['p'][l==c].mean(0),d['n'][l==c].mean(0),np.where(l==c)[0][0]) for c in cs];d2=quita(d,~np.isin(l,cs));d2['parte']=l[np.unique(d['t'][(~np.isin(l,cs))[d['t']].all(1)])]
    for c,n,i in cen:
        n=n/np.linalg.norm(n);k=24;a=np.arange(k)/k*2*np.pi;ex=np.array([1,0,0])-n*n[0];ex/=np.linalg.norm(ex);ey=np.cross(n,ex);P=[c+n*.0032];N=[n]
        for r,h,w in((.0048,.0030,.15),(.0062,.0022,.75),(.0066,.0,1.)):
            for x in a:v=ex*np.cos(x)+ey*np.sin(x);P.append(c+v*r+n*h);N.append(n*(1-w)+v*w)
        t=[(0,1+j,1+(j+1)%k) for j in range(k)]
        for s in range(2):
            for j in range(k):A,B,C,E=1+s*k+j,1+s*k+(j+1)%k,1+(s+1)*k+j,1+(s+1)*k+(j+1)%k;t+=[(A,C,B),(B,C,E)]
        o=len(d2['p']);m=len(P);d2['p']=np.r_[d2['p'],np.array(P,F)];N=np.array(N);d2['n']=np.r_[d2['n'],(N/np.linalg.norm(N,axis=1)[:,None]).astype(F)];d2['u']=np.r_[d2['u'],np.repeat(d['u'][i][None],m,0)];d2['j']=np.r_[d2['j'],np.repeat(d['j'][i][None],m,0)];d2['w']=np.r_[d2['w'],np.repeat(d['w'][i][None],m,0)];d2['t']=np.r_[d2['t'],np.array(t)+o];d2['m']={q:np.r_[v,np.zeros((m,3),F)] for q,v in d2['m'].items()}
    return d2
for k in('piel','polo','jean','zapa','ceja'):D[k]=normales(D[k])
D['piel']=quita(D['piel'],~((D['piel']['p'][:,1]<.80)&(np.abs(D['piel']['p'][:,0])<.27)));cara=D['piel'];P=cara['p']
P=cara['p'];rr=np.random.default_rng(3);bo=P[:,1]-np.interp(P[:,2],LZ,LY);hw=(cara['w']*(cara['j']==JN.index('head'))).sum(1);or_=np.exp(-((np.abs(P[:,0])-.078)/.012)**2-((P[:,2]-.045)/.028)**2-((P[:,1]-1.455)/.035)**2);cu=ss(bo,-.006,.010)*(hw>.5)*(1-np.clip(or_*1.6,0,1));cara['c']=(1-cu[:,None]*(1-np.array([.24,.165,.125]))).astype(F)
_po=D['polo'];_l=_po['parte'];_c=[(c,) for c in(3,4)];D['polo']=boton(_po,(3,4));D['polo'].pop('parte',0);D['polo']=normales(subdiv(D['polo']));D['jean']=normales(subdiv(D['jean']))
gu=guias(cara,[cara,D['polo']]);P_,NN,s,capa,Kd,ON,OP=gu;Pf,cf=flequillo(Kd,ON,OP);P_=np.r_[P_,Pf];capa=np.r_[capa,cf];_o=np.random.default_rng(5).permutation(len(P_));P_=P_[_o];capa=capa[_o];X,n3,t,c,U,tn=tarjetas(P_,NN,capa,Kd,ON,OP);textura();hi=JN.index('head')
D['pelo']=dict(p=X,n=n3,t=t,c=c,u=U,tg=tn,j=np.repeat([[hi,0,0,0]],len(X),0),w=np.repeat([[1.,0,0,0]],len(X),0).astype(F),m={},img=None)
b=[g.j['nodes'][x] for x in g.j['skins'][0]['joints']]
wp={};par={}
def rec(i,o,pa):
    n=g.j['nodes'][i];q=np.array(o)+np.array(n.get('translation',[0,0,0]));wp[n['name']]=q.tolist();par[n['name']]=pa
    for c in n.get('children',[]):rec(c,q,n['name'])
rec(0,(0,0,0),None)
pickle.dump((D,JN,wp,par),open('real.pkl','wb'));print({k:(len(v['p']),len(v['t']),len(v['m'])) for k,v in D.items()});print({k:np.round(wp[k],3).tolist() for k in('head','neck_01','upperarm_l','hand_l','eye_l')})
