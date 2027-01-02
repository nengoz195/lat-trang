const shell="lat-reader-4"
self.addEventListener("install",e=>e.waitUntil((async()=>{
 const cache=await caches.open(shell)
 const res=await fetch("/",{cache:"reload"})
 const html=await res.clone().text()
 await cache.addAll([...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(m=>m[1]))
 await cache.put("/",res)
 await self.skipWaiting()
})()))
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()))
self.addEventListener("fetch",e=>{
 const u=new URL(e.request.url)
 if(u.origin!==location.origin||e.request.method!=="GET"||!(u.pathname==="/"||u.pathname.startsWith("/assets/")))return
 e.respondWith((async()=>{
  const cache=await caches.open(shell)
  try{
   const r=await fetch(e.request)
   if(!r.ok)throw Error()
   if(u.pathname!=="/")await cache.put(e.request,r.clone())
   else {
    const html=await r.clone().text()
    await cache.addAll([...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(m=>m[1]))
    await cache.put("/",r.clone())
   }
   return r
  }catch{return await cache.match(u.pathname)||Response.error()}
 })())
})
