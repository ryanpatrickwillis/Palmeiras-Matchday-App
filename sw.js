const CACHE='palmeiras-matchday-v8';
const FILES=['./','./index.html','./app.js','./manifest.webmanifest','./palmeiras-badge.jpg','./anton.ttf','./icon-192.png','./icon-512.png'];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)));
  self.skipWaiting();
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(key=>key.startsWith('palmeiras-matchday-')&&key!==CACHE).map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin)return;
  const isAppFile=url.pathname.endsWith('/app.js')||url.pathname.endsWith('/index.html')||url.pathname.endsWith('/sw.js')||url.pathname.endsWith('/');
  if(isAppFile){
    event.respondWith((async()=>{
      try{
        const fresh=await fetch(request,{cache:'no-store'});
        if(fresh&&fresh.ok){const cache=await caches.open(CACHE);cache.put(request,fresh.clone());}
        return fresh;
      }catch(err){return (await caches.match(request))||caches.match('./index.html');}
    })());
  }else{
    event.respondWith((async()=>{
      const cached=await caches.match(request);
      if(cached)return cached;
      try{
        const response=await fetch(request);
        if(response&&response.ok){const cache=await caches.open(CACHE);cache.put(request,response.clone());}
        return response;
      }catch(err){return caches.match('./index.html');}
    })());
  }
});
