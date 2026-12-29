"""Calcula qué forma hace la boca en cada instante de cada frase grabada (voz/labios.json).
espeak-ng dice la misma frase con el tiempo exacto de cada sonido; DTW la estira hasta calzar con la grabación real.
Requiere: pip install espeakng-loader numpy, y ffmpeg."""
import ctypes as C,json,os,re,subprocess,sys,unicodedata,numpy as np
import espeakng_loader as L
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';sys.path.insert(0,R+'herramientas')
FR=json.loads(json.dumps(__import__('ast').literal_eval(re.search(r'^FRASES=(\{.*\})',open(R+'herramientas/voz_google.py').read(),re.M)[1])))
FR.update(__import__('ast').literal_eval(re.search(r'^MAS=(\{.*\})',open(R+'herramientas/voz_google.py').read(),re.M)[1]))
E=C.CDLL(L.get_library_path())
class Id(C.Union):_fields_=[('number',C.c_int),('name',C.c_char_p),('string',C.c_char*8)]
class Ev(C.Structure):_fields_=[('type',C.c_int),('uid',C.c_uint),('text_position',C.c_int),('length',C.c_int),('audio_position',C.c_int),('sample',C.c_int),('user',C.c_void_p),('id',Id)]
SR=E.espeak_Initialize(2,0,os.fsencode(os.path.dirname(L.get_data_path())),1|2) # sonidos en IPA
if SR<=0:SR=E.espeak_Initialize(2,0,os.fsencode(L.get_data_path()),1|2)
buf=[];evs=[]
@C.CFUNCTYPE(C.c_int,C.POINTER(C.c_short),C.c_int,C.POINTER(Ev))
def cb(w,n,e):
    if w and n>0:buf.append(np.ctypeslib.as_array(w,(n,)).copy())
    i=0
    while e[i].type!=0:
        if e[i].type==7:evs.append((e[i].audio_position/1000,e[i].id.string.decode('utf8','ignore')))
        i+=1
    return 0
E.espeak_SetSynthCallback(cb);assert E.espeak_SetVoiceByName(b'es-419')==0;E.espeak_SetParameter(1,150,0);E.espeak_SetParameter(3,65,0)
def guia(t):
    buf.clear();evs.clear();b=t.encode()+b'\0';E.espeak_Synth(b,C.c_size_t(len(b)),0,0,0,1,None,None);E.espeak_Synchronize();return np.concatenate(buf)/32768,list(evs)
def audio(b,i,n):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','-','-ac','1','-ar',str(SR),'-f','f32le','-'],input=b[i:i+n],capture_output=True,check=True).stdout,np.float32)
HOP=SR//100
def rasgos(x):
    n=512 if SR<=24000 else 1024;f=np.pad(x,n//2);k=1+(len(f)-n)//HOP;f=np.stack([f[i*HOP:i*HOP+n] for i in range(k)])*np.hanning(n);P=np.abs(np.fft.rfft(f))**2;mel=lambda h:2595*np.log10(1+h/700);q=np.linspace(mel(80),mel(7600),28);fr=mel(np.fft.rfftfreq(n,1/SR));B=np.stack([np.clip(np.minimum((fr-q[i])/(q[i+1]-q[i]),(q[i+2]-fr)/(q[i+2]-q[i+1])),0,None) for i in range(26)]);M=np.log(P@B.T+1e-7)
    en=np.log(P.sum(1)+1e-6);D=np.cos(np.pi*np.arange(1,13)[:,None]*(np.arange(26)+.5)/26);c=M@D.T;act=en>en.max()-7.5;c=(c-c[act].mean(0))/(c[act].std(0)+1e-6);e=np.clip((en-en.max())/3,-3,0);d=np.gradient(c,axis=0);return np.c_[c,e*2.2,d*1.2],act
def dtw(a,b):
    D=np.sqrt(((a[:,None]-b[None])**2).sum(2));n,m=D.shape;A=np.full((n+1,m+1),np.inf);A[0,0]=0;W=np.zeros((n+1,m+1),np.int8)
    for i in range(1,n+1):
        for j in range(1,m+1):
            o=(A[i-1,j-1]+D[i-1,j-1],A[i-1,j]+D[i-1,j-1]*1.15,A[i,j-1]+D[i-1,j-1]*1.15);k=int(np.argmin(o));A[i,j]=o[k];W[i,j]=k
    i,j=n,m;p=[]
    while i>0 and j>0:p.append((i-1,j-1));k=W[i,j];i-=k in(0,1);j-=k in(0,2)
    p=np.array(p[::-1]);return np.array([p[p[:,0]==q,1].mean() for q in range(n)])
def forma(f):
    f=''.join(c for c in unicodedata.normalize('NFD',f) if not unicodedata.combining(c)).replace('ˈ','').replace('ˌ','').replace('ː','')
    if not f or f[0] in ' _|':return None
    for s,k in(('tʃ','c'),('dʒ','c'),('eɪ','e'),('w','u'),('a','a'),('ɑ','a'),('ʌ','a'),('e','e'),('ɛ','e'),('i','i'),('ɪ','i'),('j','i'),('o','o'),('ɔ','o'),('u','u'),('ʊ','u'),('m','m'),('b','m'),('p','m'),('β','m'),('f','f'),('v','f'),('ʝ','c'),('ʎ','c'),('ʃ','c'),('s','s'),('z','s'),('θ','s'),('k','k'),('ɡ','k'),('g','k'),('ɣ','k'),('x','k'),('h','k'),('ŋ','k')):
        if f.startswith(s):return k
    return 't'
def main():
    ix=json.load(open(R+'voz/indice.json'));nom={}
    cl=lambda s:re.sub('[^a-z]','',''.join(c for c in unicodedata.normalize('NFD',s.lower())))
    for n in open(R+'herramientas/nombres.txt').read().split('\n'):
        if n.strip():nom[cl(n)]=n.strip()
    B={};S={};pu=[]
    for k,v in ix.items():
        if k=='_v':continue
        t=FR[k[1:]] if k[0]=='_' else ('¡Hola, %s!' if k[-1]=='1' else '¡Felicitaciones, %s!')%nom.get(k[:-1],k[:-1]);b=B.setdefault(v[0],open(R+f'voz/{v[0]}.mp3','rb').read());x=audio(b,v[1],v[2]);g,ev=guia(t)
        ra,aa=rasgos(g);rb,ab=rasgos(x);ia,ib=np.where(aa)[0],np.where(ab)[0];a0,a1,b0,b1=ia[0],ia[-1]+1,ib[0],ib[-1]+1;m=dtw(ra[a0:a1],rb[b0:b1])+b0;mp=lambda s:float(np.interp(s*100,np.arange(a0,a1),m))
        pu.append(np.sqrt(((ra[a0:a1]-rb[np.clip(np.round(m).astype(int),0,len(rb)-1)])**2).sum(1)).mean())
        o=[];T=[e[0] for e in ev]+[len(g)/SR];en=np.sqrt(np.convolve(x**2,np.ones(HOP)/HOP,'same')[::HOP])
        for (s,f),fin in zip(ev,T[1:]):
            q=forma(f)
            if q is None:continue
            u,w=round(mp(s)),round(mp(fin))
            if q=='m': # el cierre de labios cae en el punto más callado que haya cerca
                z=np.arange(max(0,u-4),min(len(en),w+4));c=(u+w)/2;c=z[np.argmin(en[z]+abs(z-c)*en.max()*.015)] if len(z) else c;h=max(3,(w-u)/2);u,w=round(c-h),round(c+h)
            o.append([q,u,max(w,u+2)])
        S[k]=o
    json.dump(S,open(R+'voz/labios.json','w'),separators=(',',':'));print(len(S),'frases','distancia',np.round(np.percentile(pu,[5,50,95]),2),os.path.getsize(R+'voz/labios.json')//1024,'KB');print(S['_gracias'],ix['_gracias']);print(S.get('carolina1'))
main()
