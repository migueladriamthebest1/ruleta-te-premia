from pelo_r import *
import pickle,sys
g=G('base.glb');gj=G('jean.glb');JN=[g.j['nodes'][x]['name'] for x in g.j['skins'][0]['joints']]
D={k:leer(g,n) for k,n in dict(piel='body',ojos='eyes',pest='eyelashes',dien='teeth',leng='tongue',ceja='eyebrow',zapa='shoes',polo='polo').items()}
# los huesos del jean pueden venir en otro orden
JJ=[gj.j['nodes'][x]['name'] for x in gj.j['skins'][0]['joints']];jean=leer(gj,'casualsuit');l=comps(jean);jean=quita(jean,l==1);mp=np.array([JN.index(x) if x in JN else 0 for x in JJ]);jean['j']=mp[jean['j']]
cuer=leer(gj,'body')
# zapatos sin media
z=D['zapa'];l=comps(z);D['zapa']=quita(z,np.isin(l,[c for c in set(l) if (l==c).sum()>300]))
# uniforme
import uniforme as U
b=[g.j['nodes'][x] for x in g.j['skins'][0]['joints']]
wp={};par={}
def rec(i,o,pa):
    n=g.j['nodes'][i];q=np.array(o)+np.array(n.get('translation',[0,0,0]));wp[n['name']]=q.tolist();par[n['name']]=pa
    for c in n.get('children',[]):rec(c,q,n['name'])
rec(0,(0,0,0),None)
import cae
T=leer(gj,'casualsuit');cho=normales(leer(gj,'casualsuit'));cho['j']=mp[cho['j']];T=quita(T,comps(T)==0);T['j']=mp[T['j']];cuer['j']=mp[cuer['j']];cuer=normales(cuer);
if 'rapido' in sys.argv:D['polo'],D['jean']=pickle.load(open('ropa.pkl','rb'))
else:
    D['polo'],D['jean']=U.armar(T,jean,cho,cuer,cae.huesos(wp,JN,1.22));pickle.dump((D['polo'],D['jean']),open('ropa.pkl','wb'))
nu=G('nuda.glb');JJ=[nu.j['nodes'][x]['name'] for x in nu.j['skins'][0]['joints']];pn=leer(nu,'body');mp=np.array([JN.index(x) if x in JN else 0 for x in JJ]);pn['j']=mp[pn['j']];q=pn['p'];ax=np.abs(q[:,0]);D['piel']=quita(pn,(q[:,1]>1.315)|(ax>.225)&(q[:,1]>.9)|(q[:,1]>1.17)&(ax<.10)&(q[:,2]>.0))
for k in('piel','zapa','ceja'):D[k]=normales(D[k])
cara=D['piel'];P=cara['p']
P=cara['p'];rr=np.random.default_rng(3);bo=P[:,1]-np.interp(P[:,2],LZ,LY);hw=(cara['w']*(cara['j']==JN.index('head'))).sum(1);or_=np.exp(-((np.abs(P[:,0])-.078)/.012)**2-((P[:,2]-.045)/.028)**2-((P[:,1]-1.455)/.035)**2);cu=ss(bo,-.006,.010)*(hw>.5)*(1-np.clip(or_*1.6,0,1));cara['c']=(1-cu[:,None]*(1-np.array([.24,.165,.125]))).astype(F)
gu=guias(cara,[cara,D['polo']]);P_,NN,s,capa,Kd,ON,OP=gu;Pf,cf=flequillo(Kd,ON,OP);P_=np.r_[P_,Pf];capa=np.r_[capa,cf];_o=np.random.default_rng(5).permutation(len(P_));_o=_o[~((np.abs(P_[_o][...,0])>.122)&(P_[_o][...,1]<1.34)).any(1)];P_=P_[_o];capa=capa[_o];X,n3,t,c,U,tn=tarjetas(P_,NN,capa,Kd,ON,OP);textura();hi=JN.index('head')
D['pelo']=dict(p=X,n=n3,t=t,c=c,u=U,tg=tn,j=np.repeat([[hi,0,0,0]],len(X),0),w=np.repeat([[1.,0,0,0]],len(X),0).astype(F),m={},img=None)
pickle.dump((D,JN,wp,par),open('real.pkl','wb'));print({k:(len(v['p']),len(v['t']),len(v['m'])) for k,v in D.items()});print({k:np.round(wp[k],3).tolist() for k in('head','neck_01','upperarm_l','hand_l','eye_l')})
