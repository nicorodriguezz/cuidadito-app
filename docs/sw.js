const C='gastos-96e24faa',F=['./','index.html','inter.woff2','xlsx.js','pdf.js','pdf.worker.js','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png','badge.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('gastos-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data==='version')e.source.postMessage(C.slice(7))});
// Avisos de vencimientos: llegan aunque la app esté cerrada, y al tocarlos se abre Alertas
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch{}e.waitUntil(Promise.all([self.registration.showNotification(d.t||'Cuidadito',{body:d.b||'Tenés algo por pagar',icon:'icon-192.png',badge:'badge.png',lang:'es',tag:d.n?'pesito-noche':d.r?'pesito-llego':'pesito',data:{n:d.n,m:d.m,r:d.r},renotify:true}),d.n||d.r?0:Promise.resolve(self.navigator.setAppBadge?.()).catch(()=>{})]))});
self.addEventListener('notificationclick',e=>{const{n,m,r}=e.notification.data||{};e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(async l=>{const c=l.find(x=>x.url.startsWith(self.registration.scope));if(c)try{await c.focus();return c.postMessage({ir:n?'mas':r?'llego':m?'mp':'ale'})}catch{}return self.clients.openWindow(n?'./?gasto':r?'./?llego':m?'./?mp':'./?alertas')}))});
self.addEventListener('fetch',e=>{
  // "Compartir" desde otra app (Android): guarda el archivo un momento y abre Cuidadito
  if(e.request.method==='POST'&&new URL(e.request.url).pathname.endsWith('/compartir')){e.respondWith((async()=>{const f=(await e.request.formData()).get('archivo');if(f)await(await caches.open('compartido')).put('archivo',new Response(f));return Response.redirect('./?compartido',303)})());return}
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  // La página que presenta la app y la vuelta de Mercado Pago van siempre por la red: no son parte de lo instalado
  if(['./web/','./mercadopago.html'].some(p=>new URL(e.request.url).pathname.startsWith(new URL(p,location).pathname)))return;
  if(e.request.mode!=='navigate')return e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
  // Abre al toque con lo guardado, sin esperar a la red, y mientras tanto trae la última versión para la próxima vez
  const red=fetch(new URL('./',location),{cache:'no-cache'}).then(async r=>{if(r.ok&&await caches.has(C)){const k=r.clone();await(await caches.open(C)).put('./',k)}return r});
  red.catch(()=>{});
  e.respondWith(caches.match('./').then(r=>r||red));
});
