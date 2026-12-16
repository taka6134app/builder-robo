const CACHE='builder-robo-skinned-v19';
const ROOT=new URL('./',self.registration.scope).href;
const ASSETS=['manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','assets/street-heroes.gltf','assets/alerts.webp'].map(p=>new URL(p,ROOT).href);
// Pages canonicalizes /index.html to /. Safari rejects redirect-marked
// responses to navigations. Cache only canonical HTML, and reconstruct
// navigation responses to remove redirect and URL metadata.
async function cleanHTML(response){
 if(!response||!response.ok||!((response.headers.get('content-type')||'').includes('text/html')))throw Error('Invalid game HTML');
 return new Response(await response.text(),{status:200,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
}
async function refresh(cache){
 const response=await fetch(ROOT,{cache:'no-store',redirect:'follow'});
 const html=await cleanHTML(response);
 try{await cache.put(ROOT,html.clone());}catch(e){}
 return html;
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await refresh(cache);
 await Promise.allSettled(ASSETS.map(async url=>{
  const response=await fetch(url,{cache:'reload',redirect:'follow'});
  if(response.ok&&!response.redirected)await cache.put(url,response);
 }));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('builder-robo-')&&key!==CACHE)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url),root=new URL(ROOT);
 if(req.method!=='GET'||url.origin!==root.origin)return;
 if(req.mode==='navigate'){
  // Let the browser load other pages (including /recover) directly.
  if(url.pathname!==root.pathname&&url.pathname!==root.pathname+'index.html')return;
  event.respondWith((async()=>{
   let cache;
   try{cache=await caches.open(CACHE);return await refresh(cache);}catch(e){}
   try{const saved=await cache?.match(ROOT);if(saved)return await cleanHTML(saved);}catch(e){}
   return new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><p>ゲームを読み込めませんでした。インターネット接続を確認して、もう一度開いてください。</p><a href="./">再試行</a> ／ <a href="./recover">復旧ページ</a>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8'}});
  })());return;
 }
 if(ASSETS.includes(url.href))event.respondWith((async()=>{
  try{const cached=await (await caches.open(CACHE)).match(req);if(cached&&!cached.redirected)return cached;}catch(e){}
  return fetch(req);
 })());
});
