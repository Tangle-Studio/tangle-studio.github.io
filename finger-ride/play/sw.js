const FILES={"club-35940c8ba38d8629.png":"35940c8ba38d862988259a9a2db591909134ab544890528be845eeef9b68a150","club-9a82bc8c563b185d.png":"9a82bc8c563b185dacbd0c92a102201ed9f3ba74d6d9220e6e41e94c1f952f86","club-74a700ed2b4b8e9b.webmanifest":"74a700ed2b4b8e9b58a269ae9739cde243a824eda37af209e061725ca0658855","index.html":"0d66da6efcc3d582b000f72ed3126b9637d132a59a794ec7ebfd5ad55cdc9760"}, BUILD='331f4b5fbe0ea0426e3879ee7765fd20a5bbab7601e6cbf96001a1bdc055cbda';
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
