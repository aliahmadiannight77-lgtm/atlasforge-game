// The arcade is deliberately network-only: no outdated application shell or executable cache.
// Increment on each release and retain user-controlled activation.
const PRISM_SW_VERSION = '1.0.4';
self.addEventListener('install',()=>{});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  // Delete only caches previously owned by this app; never unrelated site caches.
  for(const key of await caches.keys())if(key.startsWith('prism-arcade-')||key.startsWith('atlasforge-prism-'))await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('message',event=>{
  if(event.data?.type==='PRISM_ACTIVATE')event.waitUntil(self.skipWaiting());
});
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==self.location.origin||!url.pathname.startsWith(new URL('./',self.location.href).pathname))return;
  // Bypass HTTP caches as well as CacheStorage so stale assets never survive an update.
  event.respondWith(fetch(event.request,{cache:'no-store'}));
});
