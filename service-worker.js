const CACHE='famcal-shell-v29';
const ASSETS=['./Caveat.ttf','./designs.js?v=29','./designs.css?v=29','./aurora.js?v=29','./aurora.css?v=29','./layout.css','./bergsee.jpg','./berge.svg','./abend.svg','./vacation.css?v=28','./vacation-core.js?v=28','./vacation.js?v=28','./','./index.html','./push.js?v=28','./config.js','./manifest.webmanifest','./icon.svg','./ui-modern.css?v=26','./ui-modern.js?v=26'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)))});
self.addEventListener('activate',e=>e.waitUntil(Promise.all([self.clients.claim(),caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k))))])));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;e.respondWith(fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy))}return r}).catch(()=>caches.match(e.request)))});
self.addEventListener('push',e=>{
 let data={};try{data=e.data?e.data.json():{}}catch(_){data={body:e.data?.text()||''}}
 const title=String(data.title||'Familienkalender').slice(0,120);
 const options={body:String(data.body||'Neue Erinnerung').slice(0,240),icon:'./icon.svg',badge:'./icon.svg',tag:String(data.tag||'family-reminder'),data:{url:'./'}};
 e.waitUntil(self.registration.showNotification(title,options));
});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(w=>{const existing=w.find(c=>c.url.startsWith(self.registration.scope));if(existing)return existing.focus();return clients.openWindow('./')}))});



self.addEventListener('pushsubscriptionchange',event=>event.waitUntil((async()=>{
 const windows=await clients.matchAll({type:'window',includeUncontrolled:true});
 for(const client of windows)client.postMessage({type:'push-subscription-changed'});
 // The worker has no user's session. Reconcile under that user's rights on reopen.
 if(!windows.length && event.oldSubscription && Notification.permission==='granted'){
   await self.registration.showNotification('Familienkalender',{
     body:'Das Push-Abo hat sich geändert. Öffne den Kalender, um es abzugleichen.',
     tag:'family-push-refresh',icon:'./icon.svg'
   });
 }
})()));
