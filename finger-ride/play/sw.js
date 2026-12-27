const FILES={"club-f2f600bdfb6c67e2.png":"f2f600bdfb6c67e2e495acd88fcbf69c0ca21ecba4ed8e5a2d217d744715c2b2","club-7554ccf42c7e4849.png":"7554ccf42c7e4849922512d48c1bbbe0c06d9fd36c4e338ce18a70e01922b9ca","club-ac7015cb80cf7a8d.webmanifest":"ac7015cb80cf7a8dbcbf1c13ab2f8bdaf2985d24dcc12c0af470a0cb8a30df70","index.html":"cf59fb55f246d825f6df27eb7a600879d0609676a0a27eaa45815f237c323248"}, BUILD='0f29841d9d527e53550fbbbb1d1efe5ab0df7b11d3b7fbfc7cbe3bb9c6c084ee';
// FILES and BUILD are injected by scripts/build-beta.cjs.
const root=self.registration.scope;
const prefix='finger-ride:'+root+':';
const current=prefix+BUILD;
const url=file=>new URL(file,root).href;
async function digest(response){
  const bytes=await crypto.subtle.digest('SHA-256',await response.arrayBuffer());
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
async function verifiedAsset(file){
  const response=await fetch(url(file),{cache:'no-store',redirect:'error'});
  if(!response.ok||await digest(response.clone())!==FILES[file])throw Error('Incomplete build: '+file);
  return response;
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
  // A previous worker keeps controlling all open tabs until they close.
  const cache=await caches.open(current);
  try{
    for(const file of Object.keys(FILES)){
      await cache.put(url(file),await verifiedAsset(file));
    }
  }catch(error){
    await caches.delete(current);
    throw error;
  }
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys()){
    if(key.startsWith(prefix)&&key!==current)await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const {request}=event;
  if(request.method!=='GET')return;
  const target=new URL(request.url);
  target.search='';target.hash='';
  const file=target.href===root?'index.html':Object.keys(FILES).find(f=>url(f)===target.href);
  if(!file)return;
  event.respondWith((async()=>{
    const cached=await caches.match(url(file),{cacheName:current});
    if(cached)return cached;
    // A partially evicted cache cannot be called ready. Refill verified assets only.
    const response=await verifiedAsset(file);
    await (await caches.open(current)).put(url(file),response.clone());
    return response;
  })());
});
self.addEventListener('message',event=>{
  if(event.data!=='offline-status'||!event.ports[0])return;
  event.waitUntil((async()=>{
    let ready=false;
    try{
      const cache=await caches.open(current);
      ready=true;
      for(const [file,expected] of Object.entries(FILES)){
        const r=await cache.match(url(file));
        if(!r||await digest(r)!==expected){ready=false;break}
      }
    }catch{ready=false}
    event.ports[0].postMessage({ready,build:BUILD});
  })());
});
