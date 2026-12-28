# Fotos de empaques → atlas + ficha 3D de cada producto
import cv2,numpy as np,json
U='/mnt/user-data/uploads/'
Q={5:'86,96 376,70 376,325 86,357',7:'156,64 306,53 306,370 156,378',8:'86,92 376,68 376,312 88,357',13:'38,157 382,122 378,262 42,303',32:'52,80 378,68 378,335 52,343',33:'14,158 396,143 394,240 16,272',41:'117,22 310,24 306,378 118,388',42:'36,78 382,80 380,318 40,330',45:'88,38 337,30 322,365 88,385',47:'55,167 386,136 382,250 56,281',49:'38,118 386,112 380,252 38,290',58:'68,78 393,48 388,326 72,375',62:'112,110 356,102 354,300 114,314',92:'52,68 368,70 362,324 54,340',94:'68,98 382,104 380,312 70,324',102:'92,160 322,133 320,245 95,285',107:'48,92 374,75 370,306 50,337',108:'46,88 372,70 370,300 50,331',111:'52,22 372,18 368,376 52,399',112:'38,128 383,112 374,272 42,303',113:'68,44 376,36 370,362 74,386',114:'40,126 390,120 386,282 42,303',115:'125,88 308,86 310,372 128,386',123:'70,110 385,90 380,298 70,340',128:'54,147 394,148 394,290 56,290',129:'54,146 400,115 398,258 56,290',132:'50,92 380,82 376,306 54,327',141:'58,48 382,42 378,360 60,384',149:'90,22 337,16 336,372 90,396',162:'144,180 320,148 316,364 146,394',166:'142,22 290,20 290,380 142,384'}
# altura real en cm por producto (cajas: la altura del frente)
FR=[14,25,30,34,35,37,38,39,40,46,48,50,55,61,65,66,90,91,93,98,100,103,105,110,119,125,127,130,131,143,144,146,161,167,43]
CIL={1:17,4:8,9:25,10:20,11:22,12:12,15:10,19:12,22:22,26:13,36:13,53:14,54:14,56:14,60:13,76:20,77:16,78:16,79:20,80:16,81:20,82:16,83:20,84:20,85:11,86:11,88:11,89:11,96:12,104:13,116:21,117:21,118:21,121:14,122:18,124:16,126:13,133:17,134:20,135:17,136:20,156:14,157:14,158:14,159:14,160:14,163:11,164:11,165:11}
PLA={0:21,27:17,28:12,29:14,67:21,68:21,69:19,70:22,71:22,72:22,73:22,74:22,152:20,153:17,154:19,51:20,52:22,137:23,138:19,139:23,140:19}
ALT={33:4,46:3,47:3.4,48:5,49:4.6,13:4.6,25:5.2,30:4.2,35:4.2,65:5,66:4.6,102:4.6,105:3.6,110:3.6,127:3.6,119:4.4,146:4.2,167:4.8,128:7,129:7,14:11,7:13,41:14,166:13,45:14,50:11,37:14,38:14,39:14,40:14,61:13,100:9,103:14,143:15,144:16,111:12,113:12,112:7,114:7,115:12,149:17,162:12,43:12,98:11,55:11,94:8,125:8,130:6}
def lee(i):return cv2.imread(f'p/{i:03d}.png')
def quad(im,q,esc,mx=230):
    q=np.float32(q)*esc;w=(np.linalg.norm(q[1]-q[0])+np.linalg.norm(q[2]-q[3]))/2;h=(np.linalg.norm(q[3]-q[0])+np.linalg.norm(q[2]-q[1]))/2
    # se corrige el escorzo: el frente se ve algo más angosto de lo que es
    w*=1.06;k=min(mx/max(w,h),1.6);W,H=int(w*k),int(h*k);q=q+(q.mean(0)-q)*.012
    return cv2.warpPerspective(im,cv2.getPerspectiveTransform(q,np.float32([[0,0],[W,0],[W,H],[0,H]])),(W,H),flags=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
def mascara(im,u=9):
    d=255-im.min(2);m=(cv2.GaussianBlur(d,(3,3),0)>u).astype(np.uint8);n,l,s,_=cv2.connectedComponentsWithStats(m);
    if n>2:
        for i in range(1,n):
            if s[i,4]<.02*s[1:,4].max():m[l==i]=0
    return m
def caja(im):
    m=mascara(im);y=np.where(m.sum(1)>6)[0];x=np.where(m.sum(0)>6)[0];return x[0],y[0],x[-1]+1,y[-1]+1
P=[]
def nit(im):b=cv2.GaussianBlur(im,(0,0),1.1);return cv2.addWeighted(im,1.55,b,-.55,0)
def pon(tipo,im,alto,i=None,**k):P.append(dict(t=tipo,im=im,h=alto,i=i if i is not None else 200+len(P),**k))
u=lambda f:cv2.imread(U+f+'-image.jpg')
pon('caja',quad(u('387159f0'),[[151,52],[345,52],[347,447],[152,445]],447/500,300),13)
pon('caja',quad(u('4f29fed2'),[[550,112],[960,98],[952,370],[558,414]]-np.float32([500,0]),.5,300),9)
pon('caja',quad(u('f51ca87a'),[[1158,30],[1360,30],[1360,480],[1158,485]]-np.float32([1000,0]),554/500,330),17)
a=u('2fdaf843');x0,y0,x1,y1=caja(a);A2=a[y0:y1,x0:x1];pon('cil',cv2.resize(A2,None,fx=.72,fy=.72,interpolation=cv2.INTER_AREA),13,orig=1)
hz=u('70446c0e')
for x0,x1,y0,y1 in((87,164,200,380),(337,419,177,356),(207,290,264,440)):
    c=hz[int(y0*1.002):int(y1*1.002),int(x0*.798):int(x1*.798)];pon('cil',cv2.resize(c,None,fx=1.3,fy=1.3,interpolation=cv2.INTER_CUBIC),17,prof=[(0,.36),(.10,.37),(.13,.40),(.20,.82),(.25,.98),(.5,.97),(.95,.98),(1,.9)])
for i,q in Q.items():
    im=quad(lee(i),[[float(v) for v in p.split(',')] for p in q.split()],256/400);pon('caja',nit(im),ALT.get(i,8.5),i)
for i in FR:
    im=lee(i);x0,y0,x1,y1=caja(im);c=im[y0+2:y1-2,x0+2:x1-2];pon('caja',nit(c),ALT.get(i,8.5),i)
for D,t in((CIL,'cil'),(PLA,'pla')):
    for i,h in D.items():
        im=lee(i);x0,y0,x1,y1=caja(im);pon(t,nit(im[y0:y1,x0:x1]),h,i,orig=1)
print(len(P))
# perfil de botellas
for p in P:
    im=p['im'];H,W=im.shape[:2]
    if p['t']=='caja':
        c=lambda a:[int(v) for v in np.median(a.reshape(-1,3),0)[::-1]];p['lado']=c(im[:,:5]);p['der']=c(im[:,-5:]);p['tapa']=c(im[:5]);p['asp']=W/H;continue
    N=16 if p['t']=='cil' else 8;f=[]
    if 'prof' in p:
        y=[a for a,_ in p['prof']];r=[b for _,b in p['prof']]
        for k in range(N):t=k/(N-1);v=np.interp(t,y,r)/2;f.append((t,.5-v,.5+v))
    else:
        m=mascara(im,7);L=[];R=[]
        for y in range(H):
            x=np.where(m[y])[0];L.append(x[0] if len(x) else np.nan);R.append(x[-1]+1 if len(x) else np.nan)
        L=np.array(L,float);R=np.array(R,float);g=np.isnan(L);iy=np.arange(H);L[g]=np.interp(iy[g],iy[~g],L[~g]);R[g]=np.interp(iy[g],iy[~g],R[~g])
        for k in range(N):
            t=k/(N-1);y=int(t*(H-1));a,b=max(0,y-2),min(H,y+3);f.append((t,float(np.median(L[a:b]))/W+.006,float(np.median(R[a:b]))/W-.006))
    p['f']=f;p['asp']=W/H
# empacar
for p in P:
    k=(192 if p['t']=='cil' else 200)/max(p['im'].shape[:2])
    if k<.98 and max(p['im'].shape)<270:p['im']=cv2.resize(p['im'],None,fx=k,fy=k,interpolation=cv2.INTER_AREA)
S=2048;P.sort(key=lambda p:-p['im'].shape[0]);at=np.full((S,S,3),235,np.uint8);x=y=4;rh=0
for p in P:
    H,W=p['im'].shape[:2]
    if x+W+6>S:x=4;y+=rh+6;rh=0
    assert y+H<S,y
    b=cv2.copyMakeBorder(p['im'],3,3,3,3,cv2.BORDER_REPLICATE);at[y-3:y+H+3,x-3:x+W+3]=b;p['uv']=[x/S,y/S,(x+W)/S,(y+H)/S];x+=W+6;rh=max(rh,H)
print('alto usado',y+rh)
cv2.imwrite('atlas.png',at);json.dump([{k:v for k,v in p.items() if k not in('im','orig','prof')} for p in P],open('prod.json','w'))
