const FILES={"club-c18837fdad66996c.png":"c18837fdad66996ccc3513bb375a17584c973a60d1204b01c1597870ba2f0871","club-e653a45afa8b92a2.png":"e653a45afa8b92a296e9af209767baa9299ce47dd4accf57f4d6d69116d9fa76","club-5a5fa9da9a0e044b.webmanifest":"5a5fa9da9a0e044bfb1481fafa1815963fd1a728c10c16193127cc5a4bf2e7e4","index.html":"fa9a914566036964bf45664f39da3a40b9131158bc9e3b1088ce5ac61686d0be"}, BUILD='762741e7ce45b337826b47c27f0ce43bdaec494f3f7fa9d8aec4b21f9a29af7d';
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
