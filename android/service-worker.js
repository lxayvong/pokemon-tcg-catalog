/* Offline catalog shell only. Google Sheets and Apps Script are NEVER cached.
   The app requires online access before displaying or editing shared wish lists. */
const CACHE_NAME="tcg-android-shell-v11";
const SHELL=[
 "./","./index.html","./app.css?v=2","./app.js?v=5",
 "../shared/market-history.js?v=1","../shared/catalog-core.js?v=20261204-retail1","../shared/pricing-refresh.js?v=20261117-greninja-deck1","../shared/tcgplayer-market-daily.js?v=tcgcsv-20261113-123products","./manifest.webmanifest",
 "./icons/icon-192.png","./icons/icon-512.png","./icons/icon-maskable-512.png",
 "../catalog-schema.js?v=20261204-benchmark1","../catalog-additions.js?build=20261201-releases","../market-and-packs.js",
 "../product-matcher.js","../deal-advisor.js","../catalog-research-20261112.js",
 "../pokemon-center-products.js","../google-sheets-config.js","../shared/google-sheets-client.js?v=shared-price2"
];
const shellUrls=new Set(SHELL.map(path=>new URL(path,self.location.href).href));
self.addEventListener("install",event=>{
 event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",event=>{
 event.waitUntil(Promise.all([
  caches.keys().then(names=>Promise.all(names.filter(name=>name.startsWith("tcg-android-shell-")&&name!==CACHE_NAME).map(name=>caches.delete(name)))),
  self.clients.claim()
 ]));
});
self.addEventListener("fetch",event=>{
 const request=event.request;
 if(request.method!=="GET")return;
 const url=new URL(request.url);
 // Never intercept Google Sheets or Apps Script, or any other third-party request.
 if(url.origin!==self.location.origin)return;
 if(!shellUrls.has(url.href))return;
 event.respondWith(fetch(request).then(response=>{
  if(response.ok){const copy=response.clone();void caches.open(CACHE_NAME).then(cache=>cache.put(request,copy));}
  return response;
 }).catch(async()=>{
  const cached=await caches.match(request);
  return cached||Response.error();
 }));
});
