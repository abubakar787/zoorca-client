// Cache only a single generic public offline document. No runtime API,
// account, product, checkout, payment, or Next.js route responses are cached.
const CACHE="zoorca-offline-v12-1";
const OFFLINE="/offline.html";
self.addEventListener("install",event=>{
 event.waitUntil((async()=>{
  const response=await fetch(new Request(OFFLINE,{cache:"reload",credentials:"omit",redirect:"error"}));
  if(!response.ok||!response.headers.get("content-type")?.includes("text/html"))throw Error("Offline page unavailable");
  const cache=await caches.open(CACHE);
  await cache.put(OFFLINE,response);
  await self.skipWaiting();
 })());
});
self.addEventListener("activate",event=>{
 event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith("zoorca-offline-")&&key!==CACHE)await caches.delete(key);
  await self.clients.claim();
 })());
});
self.addEventListener("fetch",event=>{
 const request=event.request;
 const url=new URL(request.url);
 if(request.method!=="GET"||request.mode!=="navigate"||url.origin!==self.location.origin||url.pathname==="/api"||url.pathname.startsWith("/api/"))return;
 // All navigations stay network-first. Only a generic, non-sensitive fallback
 // is used when the browser cannot connect; non-navigation APIs bypass the SW.
 event.respondWith(fetch(request).catch(async()=>{
  return (await caches.match(OFFLINE,{cacheName:CACHE}))??new Response("Connection unavailable. Please reconnect.",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});
 }));
});
