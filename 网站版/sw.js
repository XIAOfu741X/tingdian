// 仅缓存本应用的固定资源。上传的音频、歌词和工程不会经过此处。
const root = self.registration.scope;
const prefix = 'tingdian-static:' + root + ':';
const cacheName = prefix + '1';
const files = ['index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable.png','apple-touch-icon.png'];
const urls = files.map(file => new URL(file,root).href);
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(urls)));
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys = await caches.keys();
    await Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url = new URL(event.request.url);
  url.search='';url.hash='';
  const key = url.href===root ? urls[0] : url.href;
  if(!urls.includes(key))return;
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    try{
      const res=await fetch(event.request);
      if(res.ok&&!res.redirected)await cache.put(key,res.clone()).catch(()=>{});
      if(res.ok||res.status<500)return res;
      return (await cache.match(key))||res;
    }catch{
      return (await cache.match(key))||Response.error();
    }
  })());
});
