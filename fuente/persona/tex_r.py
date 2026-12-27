import numpy as np,cv2
from PIL import Image
def imgs(D):
    M={}
    for k,d in D.items():
        if k=='pelo':M[k]='/home/claude/r/real/pelo.png';continue
        a=d.get('img')
        if a is None:continue
        x=np.asarray(a.convert('RGBA')).astype(np.float32);r=x[...,:3]
        if k=='polo': # tela lisa con trama; el color va aparte
            pass
        if k=='zapa':L=r.mean(-1,keepdims=True);r=np.clip(150+L*.75,0,250)*np.array([1,1,1.01])
        if k=='jean':L=r.mean(-1,keepdims=True);r=(r*.35+L*.65)*np.array([.36,.43,.62])
        if k=='ojos':
            s=(r[...,0]>r[...,1]*1.8);s=cv2.GaussianBlur(s.astype(np.float32),(0,0),2)[...,None];L=r.max(-1,keepdims=True);r=r*(1-s)+s*np.clip(L*np.array([1.05,.62,.34])*1.35,0,255)
        if k=='piel':r=np.clip(r*np.array([1.06,1.02,.99]),0,255)
        o=np.dstack([np.clip(r,0,255),x[...,3]]).astype(np.uint8);M[k]=f'/home/claude/r/real/t_{k}.png';Image.fromarray(o).save(M[k])
    return M
