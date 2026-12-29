// Permite instalar la app y usarla sin internet
const C='ruleta-22',BASE=['./','video.js','mini.bin.gz','tienda.bin.gz',...['icomprod.webp','deco.webp','icom.webp','alcancia.jpg','alcancia2.jpg'].map(x=>'tex/'+x),'manifest.webmanifest','icono-192.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(BASE)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('ruleta-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()).then(()=>caches.open(C)).then(async c=>{const r=await fetch('voz/indice.json',{cache:'no-cache'});await c.put('voz/indice.json',r.clone());const i=await r.json(),v=i._v||'';for(const p of new Set(Object.values(i).filter(Array.isArray).map(x=>x[0])))await c.add(`voz/${p}.mp3?v=${v}`).catch(()=>{})}).catch(()=>{})));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
  if(/\/voz\/.*\.mp3/.test(e.request.url))e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(n=>{if(n.ok&&n.status===200){const k=n.clone();caches.open(C).then(c=>c.put(e.request,k))}return n})));
  else e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
