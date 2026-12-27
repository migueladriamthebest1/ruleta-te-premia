// Permite instalar la app y usarla sin internet
const C='ruleta-1',BASE=['./','manifest.webmanifest','icono-192.png'],VOZ=["voz/a.mp3", "voz/b.mp3", "voz/c.mp3", "voz/d.mp3", "voz/e.mp3", "voz/f.mp3", "voz/g.mp3", "voz/h.mp3", "voz/i.mp3", "voz/j.mp3", "voz/k.mp3", "voz/l.mp3", "voz/m.mp3", "voz/n.mp3", "voz/o.mp3", "voz/p.mp3", "voz/r.mp3", "voz/s.mp3", "voz/t.mp3", "voz/u.mp3", "voz/v.mp3", "voz/w.mp3", "voz/x.mp3", "voz/y.mp3", "voz/z.mp3"];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(BASE)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('ruleta-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()).then(()=>caches.open(C)).then(c=>Promise.all(VOZ.map(f=>c.add(f).catch(()=>{}))))));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
  if(e.request.url.includes('/voz/'))e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
  else e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
