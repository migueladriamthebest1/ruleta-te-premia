# Empaca la chica (malla, huesos, gestos) para la app: chica.bin + texturas
import pickle,json,struct,numpy as np,os,cv2
from PIL import Image
import bpy
from mathutils.bvhtree import BVHTree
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
# logo en el pecho, pegado a la tela
po=D['polo'];b=BVHTree.FromPolygons(po['p'].tolist(),po['t'].tolist());from scipy.spatial import cKDTree
def parche(x0,yc,w,asp,off,abajo): # malla que copia la forma de la tela
    X=[];U=[];nx,ny=24,12;h=w/asp
    for j in range(ny):
        for i in range(nx):
            x=x0+w*i/(nx-1);y=yc+h*(.5-j/(ny-1));r=b.ray_cast((x,y,.5),(0,0,-1));X.append((x,y,r[0].z+off));v=j/(ny-1);U.append((i/(nx-1),v if abajo else 1-v))
    X=np.array(X,F)
    if abajo: # el bordado es una pieza firme: se alisa
        Z=cv2.GaussianBlur(X[:,2].reshape(ny,nx),(0,0),3.4,borderType=cv2.BORDER_REPLICATE);Z+=max(0,(X[:,2].reshape(ny,nx)-Z).max());X[:,2]=Z.ravel()
    t=[]
    for j in range(ny-1):
        for i in range(nx-1):a=j*nx+i;t+=[(a,a+nx,a+1),(a+1,a+nx,a+nx+1)]
    _,k=cKDTree(po['p']).query(X);return dict(p=X,n=po['n'][k],t=np.array(t),u=np.array(U,F),j=po['j'][k],w=po['w'][k],m={})
D['logo']=parche(.036,1.186,.088,2.436,.0016,False);D['icom']=parche(-.124,1.186,.088,ASP,.0012,True)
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
    a=np.clip(a,0,1)[:,None];tin=1-(1-a)*(np.array([.25,.46,.52]) if k=='piel' else np.array([.85,.85,.80]));d['c']=(d.get('c',np.ones((len(a),3)))*tin).astype(F)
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
