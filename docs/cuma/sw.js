const AD='cuma-4d69e40f', DOSYALAR=["./", "uygulama.webmanifest", "simge-192.png", "simge-512.png", "gorsel/2027-01-01-5ab9ca.jpg", "gorsel/2027-01-08-6de2c2.jpg", "gorsel/2027-01-15-2eb158.jpg", "gorsel/2027-01-22-4b6edc.jpg", "gorsel/2027-01-29-6a4f2e.jpg", "gorsel/2027-02-05-a911e8.jpg", "gorsel/2027-02-12-35b06a.jpg", "gorsel/2027-02-19-f5e485.jpg", "gorsel/2027-02-26-b48355.jpg", "gorsel/2027-03-05-4a958f.jpg", "gorsel/2027-03-12-4b2687.jpg", "gorsel/2027-03-19-716152.jpg", "gorsel/2027-03-26-513425.jpg"];
self.addEventListener('install',e=>e.waitUntil(caches.open(AD).then(c=>c.addAll(DOSYALAR.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('cuma-')&&x!==AD).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.match('./')));return}
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
});
