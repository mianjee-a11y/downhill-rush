// Cache only this game's public bundle. Never cache score API responses.
const cacheName='mng-downhill-v12-1'
const base=new URL('./',self.location.href)
const home=base.href
const assets=['manifest.webmanifest','mng192.png','mng512.png'].map(name=>home+name)
function checked(response){
 if(!response.ok||response.redirected||!response.headers.get('Content-Type')?.includes('text/html'))throw Error('Not a game page')
 return response
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName)
 const page=checked(await fetch(home,{cache:'reload'}))
 await cache.put(home,page)
 await cache.addAll(assets)
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('mng-downhill-')&&k!==cacheName)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url)
 if(req.method!=='GET'||url.origin!==base.origin)return
 if(assets.includes(req.url)){
  event.respondWith(caches.open(cacheName).then(async c=>(await c.match(req))||fetch(req)))
 }else if(req.mode==='navigate'&&(url.pathname===base.pathname||url.pathname===base.pathname+'index.html')){
  event.respondWith((async()=>{
   const cache=await caches.open(cacheName)
   try{
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),4500)
    let res
    try{res=checked(await fetch(home,{signal:controller.signal,cache:'no-cache'}))}finally{clearTimeout(timer)}
    await cache.put(home,res.clone()).catch(()=>{})
    return res
   }catch{return (await cache.match(home))||Response.error()}
  })())
 }
})
