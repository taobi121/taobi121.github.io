// Personal portfolio only. No query strings, PDFs, external pages or other sites.
const ROOT=self.registration.scope;
const CACHE='tizzybi-express-v1';
const valid=(res,kind)=>res?.status===200&&res.type==='basic'&&!res.redirected&&
 (res.headers.get('content-type')||'').startsWith(kind);

self.addEventListener('install',event=>{
 event.waitUntil(self.skipWaiting());
});
self.addEventListener('activate',event=>{
 event.waitUntil(self.clients.claim());
});
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||req.headers.has('range')||!req.url.startsWith(ROOT))return;
 const path=req.url.slice(ROOT.length).split('#')[0];
 const page=req.mode==='navigate'&&(path===''||path==='index.html');
 const image=req.destination==='image'&&/^assets\/[\w-]+\.(avif|webp)$/.test(path);
 if(!page&&!image)return;
 const key=page?ROOT:req.url;
 const kind=page?'text/html':'image/';
 const saved=caches.open(CACHE).then(c=>c.match(key)).catch(()=>null);
 // Revalidate the document on visits. Reuse immutable art for one day.
 const refresh=saved.then(async hit=>{
  if(image&&hit&&Date.now()-Date.parse(hit.headers.get('date'))<86400000)return hit;
  const res=await fetch(req);
  if(!valid(res,kind))return hit||res;
  const copy=res.clone();
  event.waitUntil(caches.open(CACHE).then(c=>c.put(key,copy)).catch(()=>{}));
  return res;
 });
 event.waitUntil(refresh.catch(()=>{}));
 event.respondWith(saved.then(hit=>{
  if(!hit)return refresh;
  if(page&&req.cache==='reload'){
   return Promise.race([refresh.catch(()=>hit),new Promise(resolve=>setTimeout(()=>resolve(hit),600))]);
  }
  return hit;
 }));
});
