import sys;sys.path.insert(0,'esc')
from base import *;import cabeza,pelo,cuerpo,json,struct,fast_simplification as fs
from scipy.spatial import cKDTree
def dec(m,f,peso=.05):
    p,n,t=m[:3];q,tt=fs.simplify(p.astype(F),t.astype(np.int32),target_reduction=1-f,agg=4);x=np.zeros_like(q);fn=np.cross(q[tt[:,1]]-q[tt[:,0]],q[tt[:,2]]-q[tt[:,0]])
    for k in range(3):np.add.at(x,tt[:,k],fn)
    x/=np.maximum(ln(x),1e-9)[:,None];_,i=cKDTree(np.hstack([p,n*peso])).query(np.hstack([q,x*peso]));return [q,n[i],tt]+[a[i] for a in m[3:]]
P={}
M,pel=cabeza.construir(True);M=dec(M,.42,.03);P['cab']=une([M,pel])
(H,ME),Q=pelo.construir(True);p,n,t,c,u=H;c0=A(0,.1,-.1)
ok=((n*(p-c0)).sum(-1)>-.02);t=t[ok[t].any(1)];k=np.unique(t);r=np.full(len(p),-1);r[k]=np.arange(len(k));H=[p[k],n[k],r[t],c[k],u[k]];P['pelo']=une([dec(H,.40),ME]);P['cola']=Q
R=cuerpo.construir();P['torso']=une([dec(R['torso'],.62),R['cuello']]);P['logo']=R['logo'];P['manga']=dec(R['manga'],.6);P['brazo']=dec(R['brazo'],.36);P['pant']=dec(R['pant'],.26);P['zapato']=dec(R['zapato'],.5)
h={};b=b''
def pon(a):
    global b
    o=len(b);b+=a.tobytes();b+=b'\0'*(-len(b)%4);return o
for k,m in P.items():
    p,n,t,c=m[:4];lo,hi=p.min(0),p.max(0);e={'n':len(p),'t':len(t)*3,'lo':lo.tolist(),'e':(hi-lo).tolist()};assert len(p)<65536,(k,len(p))
    e['p']=pon(np.round((p-lo)/(hi-lo)*65535).astype('<u2'));e['no']=pon(np.hstack([np.round(np.clip(n,-1,1)*127),np.zeros((len(n),1))]).astype('i1'));e['c']=pon(np.hstack([np.round(np.clip(c,0,1)*255),np.full((len(c),1),255)]).astype('u1'));e['i']=pon(t.astype('<u2'))
    if k=='cab':
        s=max(np.abs(x).max() for x in m[4:]);e['ms']=float(s);e['m']=[pon(np.round(x/s*32767).astype('<i2')) for x in m[4:]]
    elif len(m)>4:u=m[4];ul,uh=u.min(0),u.max(0);e['ul']=ul.tolist();e['ue']=(uh-ul).tolist();e['u']=pon(np.round((u-ul)/(uh-ul)*65535).astype('<u2'))
    h[k]=e;print(k,len(p),len(t))
j=json.dumps(h,separators=(',',':')).encode();j+=b' '*(-len(j)%4);open('site/chica.bin','wb').write(struct.pack('<I',len(j))+j+b);print(len(b)//1024,'KB')
