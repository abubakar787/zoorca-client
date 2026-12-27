// Zoorca online-only PWA. Keep the worker and install manifest, but let the
// browser handle every navigation, redirect, API request and asset directly.
// In particular, a payment return must never be replaced by an offline page.
self.addEventListener("install",event=>{
 event.waitUntil(self.skipWaiting());
});
self.addEventListener("activate",event=>{
 event.waitUntil((async()=>{
  // Remove only the retired generic Zoorca offline caches. Do not touch
  // cookies, localStorage (cart), account data, or other apps' caches.
  try{
   const keys=await caches.keys();
   await Promise.allSettled(keys.filter(key=>key.startsWith("zoorca-offline-")).map(key=>caches.delete(key)));
  }catch{/* Cache cleanup is best effort; activate even if storage is unavailable. */}
  await self.clients.claim();
 })());
});
// Intentionally no fetch handler and no runtime cache.
