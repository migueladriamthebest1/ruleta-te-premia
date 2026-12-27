"""Crea la voz de la chica con Google AI Studio (Gemini).
Uso: voz_google.py muestras | voz_google.py poner <numero o id de la voz>
La clave llega en la variable GEMINI_API_KEY (secreto de GitHub). Nunca se escribe en archivos."""
import base64,difflib,html,io,json,os,re,subprocess,sys,time,unicodedata,urllib.error,urllib.parse,urllib.request,wave
import numpy as np
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));VOZ=RAIZ+'/voz/';PRU=RAIZ+'/pruebas/'
API=os.environ.get('GEMINI_URL','https://generativelanguage.googleapis.com/v1beta');CLAVE=os.environ.get('GEMINI_API_KEY','').strip()
ESTILO='Joven colombiana de una droguería en Neiva, alegre, cálida y cercana. Habla español de Colombia con acento colombiano natural, como en Neiva y Bogotá, con seseo y entonación colombiana; nunca acento de España ni de México. Pausa clara entre frase y frase.'
FRASES={'hola':'¡Hola!','gracias':'¡Gracias por tu pedido! Vamos a girar la ruleta.','gira':'¡Gira, gira, gira! ¿Qué será?','felic':'¡Felicitaciones!','p-muestras':'¡Te ganaste unas muestras!','p-lapicero':'¡Te ganaste un lapicero!','p-obsequio':'¡Te ganaste un obsequio sorpresa!','p-termo':'¡Te ganaste un termo!','p-caramanola':'¡Te ganaste una caramañola!','p-mug':'¡Te ganaste un mug!','p-neceser':'¡Te ganaste un neceser!','p-paraguas':'¡Te ganaste un paraguas!','p-domicilio':'¡Tu domicilio te sale gratis!','p-mayor':'¡El premio mayor es tuyo!','fin':'¡Gracias por preferir Droguerías Los Andes!'}
LOTE=48
# Voces jóvenes de Google que no son colombianas de origen: se les pide el acento con ESTILO
JOVENES=[('Leda','juvenil'),('Laomedeia','animada'),('Zephyr','brillante'),('Aoede','fresca')]
NUM=['uno','dos','tres','cuatro','cinco']
class SinCupo(Exception):pass
def aviso(t):
    print(t,flush=True);p=os.environ.get('GITHUB_STEP_SUMMARY')
    if p:open(p,'a').write(t+'\n\n')
def pedir(ruta,cuerpo=None):
    for i in range(3):
        try:
            r=urllib.request.Request(API+ruta,json.dumps(cuerpo).encode() if cuerpo else None,{'x-goog-api-key':CLAVE,'Content-Type':'application/json'})
            return json.load(urllib.request.urlopen(r,timeout=300))
        except urllib.error.HTTPError as e:
            t=e.read().decode(errors='replace')[:400]
            if e.code==429:
                if i<1 and not re.search('day|daily',t,re.I):time.sleep(float(os.environ.get('ESPERA','65')));continue
                raise SinCupo(t)
            if e.code>=500 and i<2:time.sleep(10);continue
            raise SystemExit(f'Google respondió {e.code}: {t}')
def hablar(texto,voz,modelo):
    j=pedir('/interactions',{'model':modelo,'input':[{'type':'user_input','content':[{'type':'text','text':texto,'annotations':[{'type':'speech_metadata','style':ESTILO}]}]}],'response_format':{'type':'audio'},'generation_config':{'speech_config':[{'voice':voz}]}})
    d=[c['data'] for s in j.get('steps',[]) if s.get('type')=='model_output' for c in s.get('content',[]) if c.get('type')=='audio']
    if not d:raise SystemExit('Google no devolvió audio.')
    b=base64.b64decode(d[-1]);sr=24000
    if b[:4]==b'RIFF':
        w=wave.open(io.BytesIO(b));sr=w.getframerate();b=w.readframes(w.getnframes())
    return np.frombuffer(b[:len(b)//2*2],'<i2').astype(np.float32)/32768,sr
def mp3(x,sr):
    v=x[np.abs(x)>.02];x=x*min(.9/max(np.abs(x).max(),1e-4),.2/max(np.sqrt((v**2).mean()) if len(v) else 1,1e-4))
    return subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(sr),'-ac','1','-i','-','-ar','32000','-b:a','56k','-write_xing','0','-id3v2_version','0','-f','mp3','-'],input=x.astype(np.float32).tobytes(),capture_output=True,check=True).stdout
def cortar(x,sr,n):
    """Corta por los n-1 silencios más largos."""
    k=int(sr*.01);e=np.array([np.sqrt((x[i:i+k]**2).mean()) for i in range(0,len(x)-k,k)]);on=e>max(.006,e.max()*.03);i=np.where(on)[0]
    if not len(i):return None
    a,b=i[0],i[-1]+1;g=[];s=None
    for t in range(a,b):
        if not on[t] and s is None:s=t
        if on[t] and s is not None:g.append((t-s,s,t));s=None
    g=sorted(sorted(g,reverse=True)[:n-1],key=lambda q:q[1])
    if len(g)<n-1:return None
    ini=[a]+[q[2] for q in g];fin=[q[1] for q in g]+[b]
    return [x[max(0,(p-4)*k):(q+9)*k] for p,q in zip(ini,fin)]
_m=None
def oir(x,sr):
    global _m
    if _m is None:
        from faster_whisper import WhisperModel
        _m=WhisperModel(os.environ.get('OIDO','small'),device='cpu',compute_type='int8')
    y=np.interp(np.arange(0,len(x),sr/16000),np.arange(len(x)),x).astype(np.float32)
    return ' '.join(s.text for s in _m.transcribe(np.pad(y,4000),language='es',beam_size=2,without_timestamps=True)[0])
lim=lambda s:re.sub('[^a-z ]','',unicodedata.normalize('NFD',s.lower())).strip()
par=lambda a,b:difflib.SequenceMatcher(None,lim(a),lim(b)).ratio()
clave=lambda s:lim(s).replace(' ','')
def lote(textos,voz,modelo):
    """Pide todo en una sola solicitud, corta y comprueba cada frase."""
    x,sr=hablar('\n\n<short pause>\n\n'.join(textos),voz,modelo);c=cortar(x,sr,len(textos))
    if not c:return [None]*len(textos),sr
    p=[par(t,oir(y,sr)) for t,y in zip(textos,c)];ok=[]
    for i,q in enumerate(p):  # un nombre raro pasa si sus vecinos quedaron bien alineados
        vec=[p[j] for j in(i-1,i+1) if 0<=j<len(p)];ok.append(q>=.72 or (q>=.5 and min(vec)>=.72))
    return [y if o else None for y,o in zip(c,ok)],sr
def muestras():
    vis={}
    for f in({'region_code':'CO'},{'language_code':'es-CO'},{'search':'Colombia'}):
        try:r=pedir('/voices?'+urllib.parse.urlencode({**f,'gender':'female','page_size':200}))
        except SystemExit as e:print('Filtro sin resultado:',f,e);continue
        for v in r.get('voices',[]):
            if v.get('region_code')=='CO' or 'colomb' in json.dumps(v).lower() or v.get('language_code','').lower()=='es-co':vis[v['id']]=v
    print(len(vis),'voces colombianas de mujer:',*vis)
    L=sorted(vis.values(),key=lambda v:(not re.search('young|youth|joven|cheer|energ|friend|assistant|promo|advert',json.dumps(v).lower()),v.get('pitch')=='low'))[:5]
    L=(L+[{'id':n,'accent':'Acento colombiano pedido','description':'Voz '+d} for n,d in JOVENES])[:5];os.makedirs(PRU,exist_ok=True);hechas=[];todo=[]
    for v in L:
        try:x,sr=hablar(f'Voz {NUM[len(hechas)]}. ¡Hola, Paola! ¡Gracias por tu pedido! Vamos a girar la ruleta. ¡Felicitaciones! ¡Te ganaste un termo!',v['id'],'gemini-3.8-flash-lite-tts')
        except SinCupo:
            aviso('Se acabó el cupo de hoy para muestras.');break
        hechas.append({'id':v['id'],'acento':v.get('accent',''),'detalle':v.get('description','')});open(f'{PRU}{len(hechas)}.mp3','wb').write(mp3(x,sr));todo+=[x*min(.9/max(np.abs(x).max(),1e-4),4),np.zeros(int(sr*.9),np.float32)]
    if not hechas:raise SystemExit('No se pudo crear ninguna muestra hoy. Intenta mañana.')
    open(PRU+'todas.mp3','wb').write(mp3(np.concatenate(todo),sr))
    json.dump(hechas,open(PRU+'voces.json','w'),ensure_ascii=False,indent=1);t=int(time.time())
    open(PRU+'index.html','w').write('<!DOCTYPE html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Escoge la voz</title><style>body{margin:0;padding:20px;background:#0a3cad;color:#fff;font:18px/1.4 system-ui}div{background:#06256f;border-radius:16px;padding:16px;margin:14px 0}audio{width:100%;margin-top:10px}</style><h1>Escoge la voz</h1><div><b>Todas seguidas</b><audio controls src="todas.mp3?'+str(t)+'"></audio></div>'+''.join(f'<div><b>Voz {i+1}</b> {html.escape(v["acento"].replace("Colombia Spanish","Colombiana de origen"))}<audio controls preload="none" src="{i+1}.mp3?{t}"></audio></div>' for i,v in enumerate(hechas)))
    aviso(f'Listo: {len(hechas)} muestras. Escúchalas en la dirección de la app agregando /pruebas/ al final.')
def poner(cual):
    if re.fullmatch(r'\d',cual):
        try:voz=json.load(open(PRU+'voces.json'))[int(cual)-1]['id']
        except(OSError,IndexError):raise SystemExit(f'No existe la muestra {cual}. Primero crea las muestras.')
    else:voz=cual
    if not re.fullmatch(r'[\w.-]{2,120}',voz):raise SystemExit('Ese nombre de voz no es válido.')
    M='gemini-3.8-flash-tts';F=VOZ+'estado.json'
    est=json.load(open(F)) if os.path.exists(F) else {}
    ix=json.load(open(VOZ+'indice.json'));pk={}
    if est.get('voz')!=voz:
        ks=list(FRASES);tx=list(FRASES.values());res={}
        for _ in range(3):  # la voz anterior no se toca hasta tener las 15 frases
            falta=[k for k in ks if k not in res]
            if not falta:break
            try:y,sr=lote([FRASES[k] for k in falta],voz,M)
            except SinCupo:raise SystemExit('Se acabó el cupo de Google por hoy. La voz anterior sigue igual. Intenta mañana.')
            res.update({k:mp3(c,sr) for k,c in zip(falta,y) if c is not None})
        falta=[k for k in ks if k not in res]
        if falta:raise SystemExit(f'No se entendieron estas frases: {falta}. La voz anterior sigue igual. Vuelve a intentar.')
        for f in os.listdir(VOZ):
            if f.endswith('.mp3'):os.remove(VOZ+f)
        ix={};b=bytearray()
        for k in ks:ix['_'+k]=['base',len(b),len(res[k])];b+=res[k]
        open(VOZ+'base.mp3','wb').write(b);est={'voz':voz,'probados':{}}
    nom=[n.strip() for n in open(RAIZ+'/herramientas/nombres.txt') if n.strip()];P=est['probados'];cupo=True
    while cupo:
        L=[];v=set()
        for n in nom:
            k=clave(n)
            if k and k+'1' not in ix and P.get(k,0)<2 and k not in v:L.append(n);v.add(k)
        if not L:break
        L=sorted(L,key=lambda n:P.get(clave(n),0))[:LOTE]
        try:y,sr=lote([f'¡Hola, {n}!' for n in L],voz,M)
        except SinCupo:cupo=False;break
        for n,c in zip(L,y):
            k=clave(n);P[k]=P.get(k,0)+1
            if c is None:continue
            f=VOZ+k[0]+'.mp3';b=open(f,'rb').read() if os.path.exists(f) else b'';m=mp3(c,sr);ix[k+'1']=[k[0],len(b),len(m)];open(f,'wb').write(b+m)
    ix['_v']=str(int(time.time()));json.dump(ix,open(VOZ+'indice.json','w'),separators=(',',':'));json.dump(est,open(F,'w'),indent=1)
    t=sum(k.endswith('1') and k[0]!='_' for k in ix);aviso(f'Voz puesta: {voz}. Dice {t} de {len(set(map(clave,nom)))} nombres.'+('' if cupo else ' Se acabó el cupo de Google por hoy: ejecútalo mañana con la misma voz para completar los que faltan.'))
if __name__=='__main__':
    if not CLAVE:raise SystemExit('Falta la clave: crea el secreto GEMINI_API_KEY en los ajustes del repositorio.')
    try:muestras() if sys.argv[1]=='muestras' else poner(sys.argv[2].strip())
    except SinCupo as e:raise SystemExit(f'Se acabó el cupo de Google por hoy: {e}')
