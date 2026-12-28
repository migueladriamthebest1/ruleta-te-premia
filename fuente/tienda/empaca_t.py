# Junta geometría + luz en site/tienda.bin y texturas webp
import numpy as np,json,struct,cv2
Z=np.load('tienda.npz');L=np.load('luz.npz');H={};B=b'';LM=3.0
def mete(a):
    global B
    while len(B)%4:B+=b'\0'
    o=len(B);B+=a.tobytes();return o
for k in('prod','mueble','deco','luz','piso'):
    P=Z[k+'p'];lo=P.min(0);e=np.maximum(P.max(0)-lo,1e-6);n=len(P);U=Z[k+'u'];I=Z[k+'i'];l=np.ones((n,3)) if k=='luz' else L[k].copy()
    if k=='mueble':l*=Z[k+'c']
    if k=='luz':l=Z[k+'c']
    c=(np.sqrt(np.clip(l/LM,0,1))*255+.5).astype(np.uint8);um=max(1,U.max())
    H[k]=dict(n=n,t=len(I),lo=lo.tolist(),e=e.tolist(),um=float(um),p=mete(((P-lo)/e*65535+.5).astype(np.uint16)),u=mete((np.clip(U/um,0,1)*65535+.5).astype(np.uint16)),c=mete(np.c_[c,c[:,:1]*0+255].astype(np.uint8)),no=mete(np.c_[(np.clip(Z[k+'n'],-1,1)*127).round(),np.zeros(n)].astype(np.int8)),i=mete(I.astype(np.uint16 if n<65536 else np.uint32)),b=int(n>=65536))
H['globos']=json.load(open('globos.json'));H['LM']=LM
h=json.dumps(H,separators=(',',':')).encode();h+=b' '*((-len(h))%4)
open('../site/tienda.bin','wb').write(struct.pack('<I',len(h))+h+B);print(len(B)//1024,'KB')
a=cv2.imread('atlas.png')[:1888];a=cv2.copyMakeBorder(a,0,160,0,0,cv2.BORDER_REPLICATE)
cv2.imwrite('../site/tex/icomprod.webp',a,[cv2.IMWRITE_WEBP_QUALITY,84]);cv2.imwrite('../site/tex/deco.webp',cv2.imread('deco.png'),[cv2.IMWRITE_WEBP_QUALITY,86])
