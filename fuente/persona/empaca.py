# Empaca la chica (malla, huesos, gestos) para la app: chica.bin + texturas
import pickle,json,struct,numpy as np,os,cv2
from PIL import Image
import bpy
from mathutils.bvhtree import BVHTree
from scipy.spatial import cKDTree
import tex_r
F=np.float32
# el logo de ICOM va tal cual lo envió ella, recortado como un parche bordado
ic=Image.open('/mnt/user-data/uploads/edf52465-image.jpg').convert('RGB').crop((2,112,398,296));ASP=ic.width/ic.height;ic=ic.resize((1024,int(1024/ASP)),Image.LANCZOS)
from PIL import ImageDraw
_m=Image.new('L',(ic.width*2,ic.height*2),0);ImageDraw.Draw(_m).rounded_rectangle((4,4,ic.width*2-5,ic.height*2-5),70,fill=255);ic.putalpha(_m.resize(ic.size,Image.LANCZOS));os.makedirs('../site/tex',exist_ok=True);ic.save('../site/tex/icom.webp',quality=94,exact=True)
D,JN,wp,par=pickle.load(open('real.pkl','rb'))
def ss(x,a,b):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
P=D['pelo'];q=P['p'].reshape(-1,22,3,3)
for _ in range(2):q[:,1:-1]=q[:,1:-1]*.5+(q[:,:-2]+q[:,2:])*.25
P['p']=q.reshape(-1,3);wh=ss(P['p'][:,1],1.27,1.40);P['j']=np.repeat([[JN.index('head'),JN.index('spine_03'),0,0]],len(wh),0);P['w']=np.c_[wh,1-wh,wh*0,wh*0].astype(F)
# dientes: una muela de arriba venía amarrada a la mandíbula; los de arriba bajan un poco para que se vean al hablar
from malla import comps
from malla import soldar
d=D['dien'];p=d['p'];l=comps(d);ba=[c for c in set(l) if (l==c).sum()>30 and np.abs(d['m']['jawOpen'][l==c]).max()>.01 and p[l==c][:,0].mean()<0 and p[l==c][:,1].max()<1.4095];kb=np.isin(l,ba);cb=np.abs(p[kb][:,0])
bl=d['u'][np.argmax(p[:,1]*0-np.abs(p[:,0]))];M_=np.asarray(d['img'].convert('L')).astype(float);H_,W_=M_.shape;uu=np.array([[x,y] for x in np.linspace(.05,.95,40) for y in np.linspace(.05,.95,40)]);bl=uu[np.argmax([cv2.blur(M_,(15,15))[int(v*H_),int(u*W_)] for u,v in uu])]
def denta(anchos,y0,al,z0,k,arriba):
    X=[];N=[];T=[];Q=[];o=0;s=np.cumsum(anchos)-np.array(anchos)/2
    for sg in(-1,1):
        for w,c in zip(anchos,s):
            # recorre el arco por longitud
            xs=np.linspace(0,.03,400);zs=z0-k*xs**2-9000*np.maximum(xs-.012,0)**3*.6;L_=np.r_[0,np.cumsum(np.hypot(np.diff(xs),np.diff(zs)))];x=np.interp(c,L_,xs);z=np.interp(c,L_,zs);tx=np.interp(c+.0005,L_,xs)-x;tz=np.interp(c+.0005,L_,zs)-z;tt=np.array([tx,0,tz]);tt/=np.linalg.norm(tt);nn=np.array([-tt[2],0,tt[0]])*1.0;nn=nn if nn[2]>0 else -nn
            borde=y0+(c/.03)**2*.0030*(1 if arriba else .4);nu,nv=9,8;G=[];GN=[]
            for j in range(nv):
                for i in range(nu):
                    a=(i/(nu-1)-.5)*np.pi*.98;b_=(j/(nv-1)-.5)*np.pi*.98;f=lambda q,e:np.sign(q)*np.abs(q)**e
                    lx=f(np.sin(a),.62)*(w*.497)*(1-.10*(j/(nv-1) if arriba else 1-j/(nv-1)));ly=f(np.sin(b_),.55)*al/2;lz=.0020*(np.cos(a)**.5)*(np.cos(b_)**.4)
                    G.append(np.array([x,0,z])+tt*lx+nn*lz+np.array([0,borde+(al/2 if arriba else -al/2)+ly,0]));n=tt*np.sin(a)**3*.8+nn*np.cos(a)+np.array([0,np.sin(b_)**5*.9,0]);GN.append(n/np.linalg.norm(n))
            G=np.array(G);GN=np.array(GN);G[:,0]*=sg;GN[:,0]*=sg;t=[]
            for j in range(nv-1):
                for i in range(nu-1):q=j*nu+i;t+=[(q,q+1,q+nu+1),(q,q+nu+1,q+nu)] if sg>0 else [(q,q+nu+1,q+1),(q,q+nu,q+nu+1)]
            X.append(G);N.append(GN);T.append(np.array(t)+o);Q.append(np.full(len(G),c));o+=len(G)
    return np.concatenate(X),np.concatenate(N),np.concatenate(T),np.concatenate(Q)
A_=denta([.0084,.0064,.0072,.0066,.0066,.0070],1.4022,.0112,.1282,38,True);B_=denta([.0054,.0058,.0066,.0066,.0068,.0070],1.4046,.0100,.1258,38,False)
if (np.cross(A_[0][A_[2][:,1]]-A_[0][A_[2][:,0]],A_[0][A_[2][:,2]]-A_[0][A_[2][:,0]])*A_[1][A_[2][:,0]]).sum()<0:A_=(A_[0],A_[1],A_[2][:,::-1],A_[3]);B_=(B_[0],B_[1],B_[2][:,::-1],B_[3])
na,nb=len(A_[0]),len(B_[0]);P_=np.r_[A_[0],B_[0]].astype(F);mm={}
for k,v in d['m'].items():
    z=np.zeros((na+nb,3),F);w=v[kb]
    for c in np.unique(B_[3]):s_=B_[3]==c;xm=np.abs(B_[0][s_][:,0]).mean();g=np.exp(-((cb-xm)/.004)**2)+1e-9;q=(w*g[:,None]).sum(0)/g.sum();q[0]=0;z[na:][s_]=q
    mm[k]=z
D['dien']=dict(p=P_,n=np.r_[A_[1],B_[1]].astype(F),u=np.repeat([bl],na+nb,0).astype(F)+(P_[:,:2]-P_[:,:2].mean(0))*.05,j=np.repeat(d['j'][:1],na+nb,0),w=np.repeat(d['w'][:1],na+nb,0),t=np.r_[A_[2],B_[2]+na],m=mm,img=d['img'])
# las formas de la boca se suavizan para que el labio no haga pico
q=D['piel'];i=soldar(q['p']);m_=i.max()+1;e_=np.unique(np.sort(np.r_[i[q['t'][:,[0,1]]],i[q['t'][:,[1,2]]],i[q['t'][:,[2,0]]]],1),axis=0)
for k in('ey_eh_uh_04','y_iy_ih_ix_06','ow_08','w_uw_07','aa_02'):
    v=np.zeros((m_,3));v[i]=q['m'][k]
    for _ in range(9 if k!='aa_02' else 3):
        s=np.zeros_like(v);n=np.zeros(m_);np.add.at(s,e_[:,0],v[e_[:,1]]);np.add.at(s,e_[:,1],v[e_[:,0]]);np.add.at(n,e_.ravel(),1);v=v*.5+s/np.maximum(n,1)[:,None]*.5
    q['m'][k]=(v[i]*(1.25 if k!='aa_02' else 1.05)).astype(F)
# logo en el pecho, pegado a la tela
po=D['polo'];b=BVHTree.FromPolygons(po['p'].tolist(),po['t'].tolist());from scipy.spatial import cKDTree
def parche(x0,yc,w,asp,off,abajo): # malla que copia la forma de la tela
    X=[];U=[];nx,ny=24,12;h=w/asp
    for j in range(ny):
        for i in range(nx):
            x=x0+w*i/(nx-1);y=yc+h*(.5-j/(ny-1));r=b.ray_cast((x,y,.5),(0,0,-1));X.append((x,y,r[0].z+off));v=j/(ny-1);U.append((i/(nx-1),v if abajo else 1-v))
    X=np.array(X,F)
    if abajo: # el bordado es una pieza firme: se alisa
        Z=cv2.GaussianBlur(X[:,2].reshape(ny,nx),(0,0),4.2,borderType=cv2.BORDER_REPLICATE);Z+=max(0,(X[:,2].reshape(ny,nx)-Z).max());X[:,2]=Z.ravel()
    t=[]
    for j in range(ny-1):
        for i in range(nx-1):a=j*nx+i;t+=[(a,a+nx,a+1),(a+1,a+nx,a+nx+1)]
    _,k=cKDTree(po['p']).query(X);return dict(p=X,n=po['n'][k],t=np.array(t),u=np.array(U,F),j=po['j'][k],w=po['w'][k],m={})
D['logo']=parche(.036,1.186,.088,2.436,.0016,False);D['icom']=parche(-.124,1.186,.088,ASP,.0040,True)
# sombra de contacto horneada
V=[];T=[];o=0
for k in('piel','polo','jean','zapa'):V.append(D[k]['p']);T.append(D[k]['t']+o);o+=len(V[-1])
bv=BVHTree.FromPolygons(np.concatenate(V).tolist(),np.concatenate(T).tolist());rg=np.random.default_rng(1);dirs=rg.normal(size=(40,3));dirs/=np.linalg.norm(dirs,axis=1)[:,None]
for k in('piel','polo','jean','zapa'):
    d=D[k];a=np.zeros(len(d['p']))
    for i,(p,n) in enumerate(zip(d['p'],d['n'])):
        s=0;c=0
        for u in dirs:
            v=u+n*1.02;l=np.linalg.norm(v);v=v/l;r=bv.ray_cast((p+n*.002+v*.001).tolist(),v.tolist(),.14)
            if r[0] is not None:s+=1-r[3]/.14
        a[i]=1-s/len(dirs)
    # suaviza sobre vecinos
    e=np.r_[d['t'][:,[0,1]],d['t'][:,[1,2]],d['t'][:,[2,0]]]
    for _ in range(2):z=a.copy();n_=np.ones(len(a));np.add.at(z,e[:,0],a[e[:,1]]);np.add.at(n_,e[:,0],1);a=z/n_
    a=np.clip(a,0,1)[:,None]
    if k=='piel':ca=(ss(d['p'][:,1],1.36,1.39)*ss(d['p'][:,2],.05,.08))[:,None];a=1-(1-a)*(1-.62*ca)
    tin=1-(1-a)*((np.array([.25,.46,.52])*(1-ca)+np.array([.38,.46,.48])*ca) if k=='piel' else np.array([.85,.85,.80]));d['c']=(d.get('c',np.ones((len(a),3)))*tin).astype(F)
GE=['blink','aa','ee','ih','oh','ou','smile','cejas','aprieta','abre','mandi']
MZ=dict(blink={'eyeBlinkLeft':1,'eyeBlinkRight':1},aa={'aa_02':1},ee={'ey_eh_uh_04':1},ih={'y_iy_ih_ix_06':1},oh={'ow_08':1},ou={'w_uw_07':1},smile={'mouthSmileLeft':1,'mouthSmileRight':1,'cheekSquintLeft':.6,'cheekSquintRight':.6},cejas={'browInnerUp':1,'browOuterUpLeft':.7,'browOuterUpRight':.7},aprieta={'mouthPressLeft':1,'mouthPressRight':1},abre={'eyeWideLeft':1,'eyeWideRight':1},mandi={'jawOpen':1})
B=b'';H={'_':{'huesos':[[n,JN.index(par[n]) if par[n] in JN else -1,*np.round(wp[n],5).tolist()] for n in JN],'gestos':GE}}
def pon(a):
    global B
    o=len(B);B+=a.tobytes();B+=b'\0'*(-len(B)%4);return o
for k,m in D.items():
    p=m['p'].astype(F);n=m['n'];t=m['t'];lo,hi=p.min(0),p.max(0);e={'n':len(p),'t':len(t)*3,'lo':lo.tolist(),'e':(hi-lo).tolist()};e['p']=pon(np.round((p-lo)/(hi-lo)*65535).astype('<u2'));f=lambda a:np.hstack([np.round(np.clip(a,-1,1)*127),np.zeros((len(a),1))]).astype('i1');e['no']=pon(f(n))
    big=len(p)>65535;e['i']=pon(t.astype('<u4' if big else '<u2'));e['b']=int(big)
    if 'c' in m:e['c']=pon(np.hstack([np.round(np.clip(m['c'],0,1)*255),np.full((len(p),1),255)]).astype('u1'))
    if 'tg' in m:e['g']=pon(f(m['tg']))
    u=m['u'];ul,uh=u.min(0),u.max(0);e['ul']=ul.tolist();e['ue']=(uh-ul).tolist();e['u']=pon(np.round((u-ul)/(uh-ul)*65535).astype('<u2'))
    e['j']=pon(m['j'].astype('u1'));w=np.round(m['w']*255).astype(int);w[:,0]+=255-w.sum(1);e['w']=pon(np.clip(w,0,255).astype('u1'))
    if m['m']:
        L=[sum((m['m'][a]*v for a,v in MZ[g].items() if a in m['m']),np.zeros_like(p)) for g in GE];s=max(np.abs(x).max() for x in L)
        if s>1e-6:e['ms']=float(s);e['m']=[pon(np.round(x/s*32767).astype('<i2')) if np.abs(x).max()>1e-6 else -1 for x in L]
    H[k]=e;print(k,len(p),len(t))
j=json.dumps(H,separators=(',',':')).encode();j+=b' '*(-len(j)%4);open('../site/chica.bin','wb').write(struct.pack('<I',len(j))+j+B);print(len(B)//1024,'KB')
M=tex_r.imgs(D);os.makedirs('../site/tex',exist_ok=True)
for k,s in dict(piel=2048,polo=2048,jean=1024,zapa=512,ojos=1024,pest=512,ceja=512,dien=256,leng=256,pelo=1024).items():
    a=Image.open(M[k]);al=k in('pest','ceja','pelo');a=a.convert('RGBA' if al else 'RGB').resize((s,s),Image.LANCZOS);f=f'../site/tex/{k}.'+('webp' if al else 'jpg');a.save(f,quality=90,**({'exact':True} if al else {}));print(k,os.path.getsize(f)//1024,'KB')
