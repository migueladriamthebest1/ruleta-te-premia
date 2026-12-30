import subprocess,base64,re,json
b=lambda p:base64.b64encode(open('site/'+p,'rb').read()).decode()
subprocess.run('npx esbuild site/app.js --bundle --minify --format=iife --target=es2019 --legal-comments=none --outfile=app.bundle.js',shell=True,check=True)
s=open('site/index.html').read()
for f in('anton','mont','monti'):s=s.replace(f'url({f}.woff2)',f'url(data:font/woff2;base64,{b(f+".woff2")})')
js=open('app.bundle.js').read().replace('</script','<\\/script')
tag='<script type="module" src="app.js"></script>';assert tag in s
s=s.replace(tag,'<script>var LOGO="data:image/png;base64,'+b('logo.png')+'",VOZ="'+b('voz/base.mp3')+'",VOZI='+open('site/voz/indice.json').read()+';</script>\n<!-- Código fuente legible: app.js, girl.js y prizes.js, junto a esta página -->\n<script>'+js+'</script>')
import os;os.makedirs('dist',exist_ok=True);open('dist/index.html','w').write(s);print(len(s)//1024,'KB')
# ---- app instalable (GitHub Pages) ----
import shutil
from PIL import Image
A='app';shutil.rmtree(A,ignore_errors=True);os.makedirs(A)
h=re.sub(r',VOZ="[^"]*",VOZI=\{.*?\};</script>',';</script>',s,count=1,flags=re.S);assert len(h)<len(s)-90000 # la app lee la voz de voz/, así se puede cambiar
h=h.replace('</title>','</title>\n<meta name="robots" content="noindex">\n<meta name="description" content="La Ruleta Te Premia, de Droguerías Los Andes">\n<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" href="icono-192.png">\n<link rel="apple-touch-icon" href="icono-180.png">\n<meta name="theme-color" content="#0a3cad">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="Ruleta">',1)
h=re.sub(r'<meta name="claude:search"[^>]*>\n','',h).replace('</body>',"<script>if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js')</script>\n</body>")
open(A+'/index.html','w').write(h);open(A+'/.nojekyll','w').close()
im=Image.open('a.jpg').crop((0,430,1080,1510))
for n in(180,192,512):im.resize((n,n),Image.LANCZOS).save(f'{A}/icono-{n}.png')
m=Image.new('RGB',(512,512),(10,60,173));m.paste(im.resize((400,400),Image.LANCZOS),(56,56));m.save(A+'/icono-maskable.png')
json.dump({"name":"La Ruleta Te Premia","short_name":"Ruleta","lang":"es-CO","start_url":"./","scope":"./","display":"standalone","orientation":"any","background_color":"#0a3cad","theme_color":"#0a3cad","icons":[{"src":"icono-192.png","sizes":"192x192","type":"image/png"},{"src":"icono-512.png","sizes":"512x512","type":"image/png"},{"src":"icono-maskable.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]},open(A+'/manifest.webmanifest','w'),ensure_ascii=False,indent=1)
subprocess.run('npx esbuild site/video.js --bundle --minify --format=iife --target=es2020 --legal-comments=eof --outfile=app/video.js',shell=True,check=True)
shutil.copytree('site/voz',A+'/voz');shutil.copytree('site/musica',A+'/musica');shutil.copy('site/mini.bin',A);shutil.copy('site/tienda.bin',A);import gzip;[open(A+'/'+n+'.gz','wb').write(gzip.compress(open('site/'+n,'rb').read(),9,mtime=0)) for n in('mini.bin','tienda.bin')];shutil.copytree('site/tex',A+'/tex',ignore=shutil.ignore_patterns('piel.jpg','polo.jpg','jean.jpg','zapa.jpg','ojos.jpg','dien.jpg','leng.jpg','pest.webp','ceja.webp','pelo.webp'))
shutil.copytree('site',A+'/fuente',ignore=shutil.ignore_patterns('voz','*.bin','tex','musica'))
shutil.copy('build.py',A+'/fuente/build.py');os.makedirs(A+'/fuente/persona');[shutil.copy('real/'+f,A+'/fuente/persona') for f in('glb.py','malla.py','cae.py','uniforme.py','pelo_r.py','tex_r.py','construir.py','empaca.py','mira_b.py','gen.py','receta.json')]
os.makedirs(A+'/fuente/muneca');[shutil.copy('op/'+f,A+'/fuente/muneca') for f in('arma.py','sdf.py')];os.makedirs(A+'/fuente/tienda');[shutil.copy('icom/'+f,A+'/fuente/tienda') for f in('corta.py','atlas.py','deco.py','tienda.py','hornea.py','empaca_t.py','prod.json')]
v=sorted('voz/'+f for f in os.listdir('site/voz') if f.endswith('.mp3') and f!='base.mp3')
open(A+'/sw.js','w').write('''// Permite instalar la app y usarla sin internet
const C='ruleta-30',BASE=['./','video.js','mini.bin.gz','tienda.bin.gz',...['icomprod.webp','deco.webp','icom.webp','alcancia.jpg','alcancia2.jpg','electrolit.webp','sundays.webp','siegfried.webp'].map(x=>'tex/'+x),...['canciones.json','ruleta1.mp3','ruleta2.mp3','mayor.mp3'].map(x=>'musica/'+x),'manifest.webmanifest','icono-192.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(BASE)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('ruleta-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()).then(()=>caches.open(C)).then(async c=>{const r=await fetch('voz/indice.json',{cache:'no-cache'});await c.put('voz/indice.json',r.clone());const i=await r.json(),v=i._v||'';for(const p of new Set(Object.values(i).filter(Array.isArray).map(x=>x[0])))await c.add(`voz/${p}.mp3?v=${v}`).catch(()=>{})}).catch(()=>{})));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
  if(/\\/voz\\/.*\\.mp3/.test(e.request.url))e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(n=>{if(n.ok&&n.status===200){const k=n.clone();caches.open(C).then(c=>c.put(e.request,k))}return n})));
  else e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
''')
open(A+'/README.md','w').write('# La Ruleta Te Premia\n\nRuleta virtual en 3D de Droguerías Los Andes.\n\n- `index.html`: la app completa.\n- `voz/`: saludos con nombres.\n- `musica/`: pedazos de las canciones de la campaña.\n- `fuente/`: código legible.\n- La muñequita es un diseño propio, esculpido con `fuente/muneca/arma.py`.\n')
