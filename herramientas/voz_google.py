"""Crea la voz de la chica con Google AI Studio (Gemini).
Uso: voz_google.py muestras | voz_google.py poner <numero o id de la voz>
La clave llega en la variable GEMINI_API_KEY (secreto de GitHub). Nunca se escribe en archivos."""
import base64,difflib,html,io,json,os,re,subprocess,sys,time,unicodedata,urllib.error,urllib.parse,urllib.request,wave
import numpy as np
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));VOZ=RAIZ+'/voz/';PRU=RAIZ+'/pruebas/'
API=os.environ.get('GEMINI_URL','https://generativelanguage.googleapis.com/v1beta');CLAVE=os.environ.get('GEMINI_API_KEY','').strip()
ESTILO='Joven colombiana de una droguería en Neiva, alegre, cálida y cercana. Habla español de Colombia con acento colombiano natural, como en Neiva y Bogotá, con seseo y entonación colombiana; nunca acento de España ni de México. Pausa clara entre frase y frase.'
FRASES={'hola':'¡Hola!','gracias':'¡Gracias por tu pedido! Vamos a girar la ruleta.','gira':'¡Gira, gira, gira! ¿Qué será?','felic':'¡Felicitaciones!','p-muestras':'¡Te ganaste unas muestras!','p-lapicero':'¡Te ganaste un lapicero!','p-obsequio':'¡Te ganaste un obsequio sorpresa!','p-termo':'¡Te ganaste un termo!','p-caramanola':'¡Te ganaste una caramañola!','p-alcancia':'¡Te ganaste una alcancía!','p-alcancia2':'¡Te ganaste una alcancía grande!','p-mug':'¡Te ganaste un mug!','p-neceser':'¡Te ganaste un neceser!','p-paraguas':'¡Te ganaste un paraguas!','p-domicilio':'¡Tu domicilio te sale gratis!','p-mayor':'¡El premio mayor es tuyo!','fin':'¡Gracias por preferir Droguerías Los Andes!'}
# Frases extra para variar: se guardan aparte, en voz/mas.mp3
MAS={'gracias2': '¡Qué alegría que pidas con nosotros! Ahora sí, a girar la ruleta.', 'gracias3': '¡Llegó tu momento de suerte! Vamos a ver qué te ganas.', 'gracias4': 'Tu pedido trae sorpresa. ¡Hoy la ruleta gira por ti!', 'gracias5': '¡Mil gracias por tu compra! ¿Será que hoy ganas? ¡Vamos!', 'gracias6': 'Aquí en la droguería te queremos consentir. ¡Vamos a girar!', 'gracias7': '¡Hoy te toca a ti! Cruza los dedos, que ya voy a girar.', 'gracias8': 'Por tu domicilio tienes un giro en la ruleta. ¡Vamos con toda!', 'gracias9': '¡Qué bueno saludarte! Te tengo una sorpresa: ¡la ruleta te premia!', 'gracias10': 'Respira hondo, que esto se pone bueno. ¡Vamos a girar!', 'gracias11': '¡Gracias por confiar en nosotros! Déjame y giro la ruleta por ti.', 'gracias12': '¡Me encanta esta parte! Voy a girar la ruleta para ti.', 'gira2': '¡Dale, dale, dale! ¿Dónde irá a caer?', 'gira3': '¡Vamos, ruletica, pórtate bien!', 'gira4': '¡Uy, cómo gira! ¿Qué te irá a salir?', 'gira5': '¡Vueltas y más vueltas! ¡Qué emoción!', 'gira6': '¡Que sea algo bien bonito! ¡Vamos, vamos!', 'gira7': '¡Suerte, suerte, suerte! ¡Que caiga, que caiga!', 'gira8': '¡Ay, mira cómo corre! ¿Será el premio mayor?', 'gira9': '¡Eso, con fuerza! ¡Aquí viene tu premio!', 'gira10': '¡Dedos cruzados! ¿Qué será, qué será?', 'emo1': '¡Ay, qué nervios!', 'emo2': '¡Ya casi, ya casi!', 'emo3': '¡Ahí viene, ahí viene!', 'emo4': '¡No puedo ni mirar!', 'emo5': '¡Despacito, despacito!', 'emo6': '¡Uy, uy, uy!', 'emo7': '¡Está que para!', 'emo8': '¡Atención, atención!', 'felic2': '¡Eso! ¡Qué suerte tienes!', 'felic3': '¡Ganaste, ganaste!', 'felic4': '¡Qué felicidad!', 'felic5': '¡Sí, señor! ¡Mira eso!', 'felic6': '¡Ay, qué dicha!', 'felic7': '¡Bravo! ¡Te lo mereces!', 'felic8': '¡Wow, qué maravilla!', 'q-muestras': '¡Te llevas unas muestras, para que las pruebes!', 'q-lapicero': '¡Te llevas un lapicero, bien bonito!', 'q-obsequio': '¡Hay un obsequio sorpresa para ti!', 'q-termo': '¡Un termo para ti, para que lo lleves a todas partes!', 'q-alcancia': '¡Una alcancía para ti, para que empieces a ahorrar!', 'q-alcancia2': '¡Una alcancía grande para ti, para ahorrar bastante!', 'q-mug': '¡Un mug para ti, perfecto para tu tinto!', 'q-paraguas': '¡Un paraguas para ti, y que llueva tranquilo!', 'q-domicilio': '¡Domicilio gratis! ¡Este va por nuestra cuenta!', 'q-mayor': '¡No lo puedo creer! ¡Te ganaste el premio mayor!', 'fin2': '¡Gracias por elegirnos! Tu droguería, Los Andes.', 'fin3': '¡Que lo disfrutes mucho! Con cariño, Droguerías Los Andes.', 'fin4': '¡Nos vemos en tu próximo pedido!', 'fin5': 'En Droguerías Los Andes, ¡la ruleta te premia!', 'fin6': '¡Un abrazo grande de Droguerías Los Andes!', 'fin7': '¡Vuelve pronto, que aquí te esperamos!', 'fin8': '¡Cuídate mucho! Aquí siempre estamos para ti.', 'fin9': 'Pide, gira y gana, ¡con Droguerías Los Andes!', 'fin10': '¡Gracias por dejarnos cuidarte!', 'p-gorra': '¡Te ganaste una gorra de Electrolit!', 'q-gorra': '¡Una gorra para ti, para que te luzcas con ella!', 'p-subrayador': '¡Te ganaste un subrayador de Sundays!', 'q-subrayador': '¡Un subrayador para ti, para marcar lo importante!', 'p-limpiagafas': '¡Te ganaste un limpiagafas de Siegfried!', 'q-limpiagafas': '¡Un limpiagafas para ti, para que veas todo clarito!', 'p-cartuchera': '¡Te ganaste una cartuchera!', 'q-cartuchera': '¡Una cartuchera para ti, para llevar tus cositas!', 'gracias13': '¡Llegó la hora buena! Agárrate, que voy a girar la ruleta.', 'gracias14': '¡Pediste tu domicilio y ahora viene lo mejor! ¡A girar se dijo!', 'gracias15': '¡Qué emoción tenerte por acá! Vamos a ver qué dice la ruleta.', 'gracias16': 'Hoy amanecí con buena suerte, ¡y te la voy a pasar! ¡A girar!', 'gracias17': '¿Todo listo? ¡Porque yo ya no me aguanto! Vamos a girar.', 'gracias18': 'Tú pides, nosotros llevamos, ¡y la ruleta te premia! ¡Vamos!', 'gracias19': 'Un, dos, tres, ¡magia! Vamos a ver qué sorpresa te toca.', 'gracias20': '¡Uy, qué nervios tan sabrosos! Ahí va tu giro de la suerte.', 'gracias21': 'Este giro va con todo el cariño de la droguería. ¡Vamos!', 'gracias22': 'Tu droguería de confianza te trae un regalito. ¡Vamos a ver!', 'felic9': '¡Eso sí es suerte!', 'felic10': '¡Qué chévere, ganaste!', 'felic11': '¡Lo lograste!', 'felic12': '¡Ay, me encanta!', 'felic13': '¡Yo sabía, yo sabía!', 'felic14': '¡Un aplauso para ti!', 'felic15': '¡Esto hay que celebrarlo!', 'felic16': '¡Qué nota!', 'felic17': '¡Se te dio, se te dio!', 'felic18': '¡Qué alegría tan grande!', 'fin11': '¡Hoy ganaste tú! Gracias por pedir en Droguerías Los Andes.', 'fin12': '¡Te mandamos un abrazo! Droguerías Los Andes.', 'fin13': '¡Cuéntale a tu familia, que aquí la ruleta premia!', 'fin14': '¡Gracias por tu confianza! Droguerías Los Andes, siempre cerca.', 'fin15': '¡Hasta la próxima vuelta de la ruleta!', 'fin16': '¡Qué gusto atenderte! Nos vemos pronto.', 'fin17': '¡Disfruta tu premio y vuelve a girar con nosotros!', 'fin18': 'Droguerías Los Andes: ¡cuidarte también trae premio!', 'fin19': '¡Chao, chao! Y que sigas con esa buena suerte.', 'fin20': '¡Con cariño, tus amigos de Droguerías Los Andes!', 'r-muestras': '¡Mira, unas muestras! ¡A estrenar se dijo!', 'r-lapicero': '¡Mira qué belleza! ¡Un lapicero nuevo para ti!', 'r-obsequio': '¡Sorpresa! ¡Te ganaste un obsequio!', 'r-termo': '¡Mira esa belleza! ¡Te llevas un termo!', 'r-alcancia': '¡A guardar moneditas! ¡Te llevas una alcancía!', 'r-alcancia2': '¡A llenarla toda! ¡Te llevas una alcancía grande!', 'r-mug': '¡Ya tienes con qué tomarte el cafecito! ¡Te llevas un mug!', 'r-paraguas': '¡Que llueva, que llueva! ¡Te llevas un paraguas!', 'r-domicilio': '¡Hoy no pagas el domicilio! ¡Te salió gratis!', 'r-mayor': '¡Paren todo! ¡Es el premio mayor, y es tuyo!', 'r-gorra': '¡Qué pinta la que vas a tener! ¡Te llevas una gorra de Electrolit!', 'r-subrayador': '¡A ponerle color a todo! ¡Te llevas un subrayador de Sundays!', 'r-limpiagafas': '¡Adiós, manchas! ¡Te llevas un limpiagafas de Siegfried!', 'r-cartuchera': '¡Todo en su lugar! ¡Te llevas una cartuchera!', 'p-poncho': '¡Te ganaste un impermeable de bolsillo!', 'q-poncho': '¡Un impermeable de bolsillo para ti, y que llueva lo que quiera!', 'r-poncho': '¡Ni una gota te va a tocar! ¡Te llevas un impermeable de bolsillo!', 'u-termo': '¡Ahh, qué delicia!', 'u-mug': '¡Mmm, qué rico cafecito!', 'u-paraguas': '¡Uy, ya no me mojo!', 'u-poncho': '¡Mira cómo me queda!', 'u-gorra': '¿Cómo me veo?', 'u-subrayador': '¡Mira esos colores!', 'u-limpiagafas': '¡Ahora sí veo clarito!', 'u-lapicero': '¡Mira qué bonito escribe!', 'u-alcancia': '¡A ahorrar se dijo!', 'u-alcancia2': '¡Aquí sí cabe de todo!', 'u-cartuchera': '¡Ay, está divina!', 'u-muestras': '¡Uy, qué bien se siente!', 'u-obsequio': '¿Qué será, qué será?', 'u-domicilio': '¡Y allá vamos!', 'u-mayor': '¡Esto es una belleza!'}
LOTE=48
# Voces jóvenes de Google que no son colombianas de origen: se les pide el acento con ESTILO
JOVENES=[('Leda','juvenil'),('Laomedeia','animada'),('Zephyr','brillante'),('Aoede','fresca')]
NUM=['uno','dos','tres','cuatro','cinco']
class SinCupo(Exception):pass
class Rechazo(Exception):pass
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
                print('Google, límite:',t);raise SinCupo(t)
            if e.code>=500 and i<2:time.sleep(10);continue
            raise Rechazo(f'Google respondió {e.code}: {t}')
def hablar(texto,voz,modelo):
    j=pedir('/interactions',{'model':modelo,'input':[{'type':'user_input','content':[{'type':'text','text':texto,'annotations':[{'type':'speech_metadata','style':ESTILO}]}]}],'response_format':{'type':'audio'},'generation_config':{'speech_config':[{'voice':voz}]}})
    d=[c['data'] for s in j.get('steps',[]) if s.get('type')=='model_output' for c in s.get('content',[]) if c.get('type')=='audio']
    if not d:raise Rechazo('Google no devolvió audio.')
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
def oido():
    global _m
    if _m is None:
        from faster_whisper import WhisperModel
        _m=WhisperModel(os.environ.get('OIDO','small'),device='cpu',compute_type='int8')
    return _m
def oir(x,sr):
    y=np.interp(np.arange(0,len(x),sr/16000),np.arange(len(x)),x).astype(np.float32)
    return ' '.join(s.text for s in oido().transcribe(np.pad(y,4000),language='es',beam_size=2,without_timestamps=True)[0])
def cortar_palabras(x,sr,textos):
    """Corta ubicando cada palabra del texto en el audio; sirve si las pausas salieron cortas."""
    y=np.interp(np.arange(0,len(x),sr/16000),np.arange(len(x)),x).astype(np.float32)
    W=[w for s in oido().transcribe(y,language='es',beam_size=3,word_timestamps=True,condition_on_previous_text=False)[0] for w in s.words if clave(w.word)]
    E=[(clave(p),i) for i,t in enumerate(textos) for p in t.split() if clave(p)];n,m=len(E),len(W)
    if not m:return None
    D=np.zeros((n+1,m+1));D[:,0]=-.6*np.arange(n+1);D[0]=-.6*np.arange(m+1);sim=np.array([[2*difflib.SequenceMatcher(None,a,clave(w.word)).ratio()-.8 for w in W] for a,_ in E])
    for i in range(1,n+1):
        for j in range(1,m+1):D[i,j]=max(D[i-1,j-1]+sim[i-1,j-1],D[i-1,j]-.6,D[i,j-1]-.6)
    i,j=n,m;T={}
    while i and j:
        if abs(D[i,j]-D[i-1,j-1]-sim[i-1,j-1])<1e-9:
            k=E[i-1][1];a,b=T.get(k,(9e9,0));T[k]=(min(a,W[j-1].start),max(b,W[j-1].end));i-=1;j-=1
        elif abs(D[i,j]-D[i-1,j]+.6)<1e-9:i-=1
        else:j-=1
    q=int(sr*.01);e=np.convolve(np.abs(x),np.ones(q*2)/(q*2),'same')[::q]
    def valle(a,b):  # el punto más silencioso entre dos frases
        a,b=int(a*100),int(b*100)+1;a=max(0,min(a,len(e)-2));b=max(a+1,min(b,len(e)));return (a+int(e[a:b].argmin()))*q
    K=range(len(textos));c=[]
    for k in K:
        if k not in T:c.append(None);continue
        a,b=T[k];p=T[k-1][1] if k-1 in T else max(0,a-.4);s=T[k+1][0] if k+1 in T else b+.4
        u=valle(min(p,a)-.05,a+.05);v=valle(b-.05,max(s,b)+.05);z=x[u:v];on=np.where(np.abs(z)>max(.01,np.abs(z).max()*.03))[0] if len(z) else []
        c.append(z[max(0,on[0]-int(sr*.03)):on[-1]+int(sr*.08)] if len(on) and len(z)>sr*.2 else None)
    return c
lim=lambda s:re.sub('[^a-z ]','',unicodedata.normalize('NFD',s.lower())).strip()
par=lambda a,b:difflib.SequenceMatcher(None,lim(a),lim(b)).ratio()
clave=lambda s:lim(s).replace(' ','')
def lote(textos,voz,modelo,union='\n\n<short pause>\n\n'):
    """Pide todo en una sola solicitud, corta y comprueba cada frase."""
    x,sr=hablar(union.join(textos),voz,modelo);fin=[(0,None,'')]*len(textos)
    print(f'Audio de {len(x)/sr:.0f} s para {len(textos)} frases')
    for f in(cortar(x,sr,len(textos)),cortar_palabras(x,sr,textos)):
        if not f:continue
        h=[oir(y,sr) if y is not None else '' for y in f];p=[par(t,q) for t,q in zip(textos,h)];n=len(p)
        for i,q in enumerate(p):  # un nombre raro pasa si sus vecinos quedaron bien alineados
            vec=[p[j] for j in(i-1,i+1) if 0<=j<n]
            otro=max((par(t,h[i]) for j,t in enumerate(textos) if j!=i),default=0)  # que no suene más a otra frase
            if f[i] is not None and otro<=q+.04 and (q>=.72 or (q>=.5 and min(vec)>=.72)):
                if fin[i][1] is None or q>fin[i][0]+.05:fin[i]=(q,f[i],h[i])
            elif fin[i][1] is None:fin[i]=(q,None,h[i])
        if sum(z[1] is not None for z in fin)==n:break
    for t,z in zip(textos,fin):
        if z[1] is None:print('  No quedó bien:',t,'| se oyó:',z[2].strip())
    return [z[1] for z in fin],sr
def muestras():
    vis={}
    for f in({'region_code':'CO'},{'language_code':'es-CO'},{'search':'Colombia'}):
        try:r=pedir('/voices?'+urllib.parse.urlencode({**f,'gender':'female','page_size':200}))
        except Rechazo as e:print('Filtro sin resultado:',f,e);continue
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
def extras():
    """Graba las frases de MAS que falten, con la voz que ya está puesta, sin tocar nada más."""
    voz=json.load(open(VOZ+'estado.json'))['voz'];modelos=['gemini-3.8-flash-tts','gemini-3.8-flash-lite-tts'];malos=0;n_=14
    for _ in range(18):
        ix=json.load(open(VOZ+'indice.json'));falta=[k for k in MAS if '_'+k not in ix]
        if not falta or not modelos:break
        L=falta[:n_]
        if len(L)<4:L+=[k for k in MAS if k not in L][:4-len(L)]  # Google rechaza textos muy cortos
        try:y,sr=lote([MAS[k] for k in L],voz,modelos[0])
        except SinCupo:modelos.pop(0);continue
        except Rechazo as e:
            print(e);malos+=1;time.sleep(5)
            if malos>3:break
            continue
        f=VOZ+'mas.mp3';b=open(f,'rb').read() if os.path.exists(f) else b'';bien=0
        for k,c in zip(L,y):
            if c is not None and '_'+k not in ix:m=mp3(c,sr);ix['_'+k]=['mas',len(b),len(m)];b+=m;bien+=1
        open(f,'wb').write(b);ix['_v']=str(int(time.time()));json.dump(ix,open(VOZ+'indice.json','w'),separators=(',',':'))
        if bien<len(L)/2:n_=max(6,n_-4)
    ix=json.load(open(VOZ+'indice.json'));falta=[k for k in MAS if '_'+k not in ix];aviso(f'Frases extra: {len(MAS)-len(falta)} de {len(MAS)}.'+(' Faltan: '+', '.join(falta) if falta else ''))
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
            try:y,sr=lote(tx,voz,M)  # siempre todas: cuesta la misma solicitud y Google rechaza textos muy cortos
            except SinCupo:raise SystemExit('Se acabó el cupo de Google por hoy. La voz anterior sigue igual. Intenta mañana.')
            except Rechazo as e:print(e);time.sleep(5);continue
            res.update({k:mp3(c,sr) for k,c in zip(ks,y) if c is not None and k not in res})
        falta=[k for k in ks if k not in res]
        if falta:raise SystemExit(f'No se entendieron estas frases: {falta}. La voz anterior sigue igual. Vuelve a intentar.')
        for f in os.listdir(VOZ):
            if f.endswith('.mp3'):os.remove(VOZ+f)
        ix={};b=bytearray()
        for k in ks:ix['_'+k]=['base',len(b),len(res[k])];b+=res[k]
        open(VOZ+'base.mp3','wb').write(b);est={'voz':voz,'probados':{}}
    else: # premios nuevos: se graban sus frases sin tocar las que ya están
        for _ in range(3):
            nuevas=[k for k in FRASES if '_'+k not in ix]
            if not nuevas:break
            try:y,sr=lote(list(FRASES.values()),voz,M)
            except SinCupo:aviso('Se acabó el cupo de Google por hoy: faltan las frases de los premios nuevos '+', '.join(nuevas));break
            except Rechazo as e:print(e);time.sleep(5);continue
            b=open(VOZ+'base.mp3','rb').read()
            for k,c in zip(FRASES,y):
                if k in nuevas and c is not None:m=mp3(c,sr);ix['_'+k]=['base',len(b),len(m)];b+=m
            open(VOZ+'base.mp3','wb').write(b)
    nom=[n.strip() for n in open(RAIZ+'/herramientas/nombres.txt') if n.strip()];P=est['probados'];cupo=True
    modelos=[M,'gemini-3.8-flash-lite-tts'];formas=[('\n',LOTE),(' ',24),('\n\n<short pause>\n\n',14)];malos=0  # si Google rechaza una forma de pedir, prueba la siguiente
    while True:
        L=[];v=set()
        for n in nom:
            k=clave(n)
            if k and k+'1' not in ix and P.get(k,0)<2 and k not in v:L.append(n);v.add(k)
        if not L:break
        u,cuantos=formas[0];L=sorted(L,key=lambda n:P.get(clave(n),0))[:cuantos]
        try:y,sr=lote([f'¡Hola, {n}!' for n in L],voz,modelos[0],u)
        except SinCupo:
            modelos.pop(0)
            if modelos:continue
            cupo=False;break
        except Rechazo as e:
            print(e);malos+=1;formas.append(formas.pop(0))
            if malos>3:cupo=False;break
            continue
        for n,c in zip(L,y):
            k=clave(n);P[k]=P.get(k,0)+1
            if c is None:continue
            f=VOZ+k[0]+'.mp3';b=open(f,'rb').read() if os.path.exists(f) else b'';m=mp3(c,sr);ix[k+'1']=[k[0],len(b),len(m)];open(f,'wb').write(b+m)
    ix['_v']=str(int(time.time()));json.dump(ix,open(VOZ+'indice.json','w'),separators=(',',':'));json.dump(est,open(F,'w'),indent=1)
    t=sum(k.endswith('1') and k[0]!='_' for k in ix);aviso(f'Voz puesta: {voz}. Dice {t} de {len(set(map(clave,nom)))} nombres.'+('' if cupo else ' Google no aceptó más por hoy: ejecútalo mañana con la misma voz para completar los que faltan.'))
if __name__=='__main__':
    if not CLAVE:raise SystemExit('Falta la clave: crea el secreto GEMINI_API_KEY en los ajustes del repositorio.')
    try:muestras() if sys.argv[1]=='muestras' else extras() if sys.argv[1]=='extras' else poner(sys.argv[2].strip())
    except SinCupo as e:raise SystemExit(f'Se acabó el cupo de Google por hoy: {e}')
    except Rechazo as e:raise SystemExit(str(e))
