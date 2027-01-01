const CACHE='ml-personal-v100-__BUILD_ID__', COVERS='ml-public-covers-8';
const ASSETS=['./',/*extra*/'./rank-rc5.js','./plates-rc5.webp','./manifest.webmanifest?v=v100','./icon-192.png?v=v100','./icon-512.png?v=v100'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(CACHE);
 const save=async a=>{
  const r=await fetch(a,{credentials:'include',cache:'reload',redirect:'error'});
  const type=a==='./'?'text/html':a.endsWith('.json')?'application/json':a.endsWith('.jpeg')?'image/jpeg':a.endsWith('.webp')?'image/webp':a.endsWith('.css')?'text/css':a.endsWith('.js')?'text/javascript':a.includes('.png')?'image/png':'application/manifest+json';
  if(!r.ok||r.redirected||!r.headers.get('content-type')?.includes(type)) throw Error('Ressource indisponible');
  await c.put(a,r);
 }
 for(let i=0;i<ASSETS.length;i+=3)await Promise.all(ASSETS.slice(i,i+3).map(save));
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('ml-personal-')&&key!==CACHE)await caches.delete(key);
 await self.clients.claim();
})()));
function knownCover(u){
 return u.protocol==='https:'&&['openapi.bnf.fr','covers.openlibrary.org','books.google.com','books.google.fr','books.googleusercontent.com'].includes(u.hostname)
}
self.addEventListener('message',e=>{
 const message=e.data;
 if(message?.type==='cover-failed'){
  try{
   const url=new URL(message.url);
   if(knownCover(url))e.waitUntil(caches.open(COVERS).then(c=>c.delete(url.href)))
  }catch{}
 }
 if(message?.type==='check-shell'&&e.ports?.[0]){
  e.waitUntil((async()=>{
   try{
    const c=await caches.open(CACHE);
    for(const a of ASSETS)if(!await c.match(a)){e.ports[0].postMessage(false);return}
    e.ports[0].postMessage(true)
   }catch{e.ports[0].postMessage(false)}
  })())
 }
});
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.pathname.startsWith('/api/'))return;
 if(u.origin!==self.location.origin){
  if(r.destination==='image'&&knownCover(u))e.respondWith((async()=>{
   const c=await caches.open(COVERS),old=await c.match(r);if(old)return old;
   const res=await fetch(r);
   if(res.ok||res.type==='opaque'){
    try{await c.put(r,res.clone());const keys=await c.keys();if(keys.length>180)await Promise.all(keys.slice(0,keys.length-180).map(k=>c.delete(k)))}catch{}
   }
   return res
  })());
  return;
 }
 if(r.mode==='navigate'&&(u.pathname===new URL('./',self.location.href).pathname||u.pathname===new URL('index.html',self.location.href).pathname)){
   e.respondWith((async()=>{
    // Preserve account challenges. Only the static shell can be used offline.
    let response;
    try{response=await fetch(r);if(response.status<500)return response}catch{}
    return await (await caches.open(CACHE)).match('./')||response||Response.error()
   })());return;
 }
 if(r.destination==='image'&&/^\/cover-large-[a-f0-9]{16}\.webp$/.test(u.pathname)&&!u.search){
  e.respondWith((async()=>{
   const cache=await caches.open(CACHE),hit=await cache.match(r);
   if(hit)return hit;
   const res=await fetch(r);
   if(res.ok&&!res.redirected&&res.headers.get('content-type')==='image/webp'){
    try{await cache.put(r,res.clone())}catch{}
   }
   return res
  })());return
 }
 const asset=ASSETS.slice(1).find(a=>new URL(a,self.location.href).pathname===u.pathname);
 if(asset)e.respondWith(caches.open(CACHE).then(async c=>{
  if(r.cache!=='no-store'){const hit=await c.match(asset);if(hit)return hit}
  return fetch(new URL(asset,self.location.href),{credentials:'include',cache:r.cache==='no-store'?'no-store':'default',redirect:'error'})
 }));
});
