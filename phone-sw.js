/* Only the independent phone workspace is downloaded in this browser. */
const VERSION='143.543', CACHE='ojm-phone-shell-'+VERSION;
const FILES=[
 "docs/protocols/index.html?v=143.413",
 "docs/protocols/Oon-Jai-Accounting-Protocols.pdf?v=143.387",
 "docs/protocols/topics/C01.pdf?v=143.316",
 "docs/protocols/topics/C02.pdf?v=143.316",
 "docs/protocols/topics/C03.pdf?v=143.316",
 "docs/protocols/topics/C04.pdf?v=143.387",
 "docs/protocols/topics/C05.pdf?v=143.316",
 "docs/protocols/topics/F01.pdf?v=143.316",
 "docs/protocols/topics/F02.pdf?v=143.387",
 "docs/protocols/topics/J01.pdf?v=143.316",
 "docs/protocols/topics/J02.pdf?v=143.387",
 "docs/protocols/topics/J03.pdf?v=143.316",
 "docs/protocols/topics/J04.pdf?v=143.316",
 "docs/protocols/topics/O01.pdf?v=143.316",
 "docs/protocols/topics/O02.pdf?v=143.316",
 "docs/protocols/topics/O03.pdf?v=143.387",
 "docs/protocols/topics/O04.pdf?v=143.316",
 "docs/protocols/topics/O05.pdf?v=143.316",
 "docs/protocols/topics/O06.pdf?v=143.316",
 "docs/protocols/topics/O07.pdf?v=143.316",
 "docs/protocols/topics/P01.pdf?v=143.316",
 "docs/protocols/topics/P02.pdf?v=143.316",
 "docs/protocols/topics/P03.pdf?v=143.316",
 "docs/protocols/topics/P04.pdf?v=143.316",
 "docs/protocols/topics/P05.pdf?v=143.387",
 "docs/protocols/topics/P06.pdf?v=143.316",
 "docs/protocols/topics/P07.pdf?v=143.316",
 "docs/protocols/topics/P08.pdf?v=143.387",
 "docs/protocols/topics/P09.pdf?v=143.316",
 "docs/protocols/topics/P10.pdf?v=143.316",
 "docs/protocols/topics/P11.pdf?v=143.316",
 "docs/protocols/topics/S01.pdf?v=143.387",
 "docs/protocols/topics/S02.pdf?v=143.316",
 "scripts/receipt-workflow245.js?v=143.426",
 "scripts/receipt-phone245.js?v=143.426",
 "scripts/receipt-detector-worker213.js?v=143.213",
 "styles/phone-login210.css?v=143.210",
 "scripts/receipt-camera209.js?v=143.213",
 "scripts/receipt-links208.js?v=143.497",
 "scripts/scan-viewer208.js?v=143.499",
 "styles/scan-viewer208.css?v=143.500",
 "manifest.webmanifest",
 "scripts/app-install205.js?v=143.208",
 "styles/app-install205.css?v=143.208",
 "assets/app-icons/accounting-192-v1.png",
 "assets/app-icons/accounting-180-v1.png",
 "assets/app-icons/accounting-512-v1.png",
 "assets/app-icons/accounting-maskable-v1.png",
 "assets/app-icons/accounting-48-v1.png",
 "scan.html",
 "scripts/receipt-core202.js?v=143.479",
 "scripts/receipt-pdf202.js?v=143.366",
 "scripts/receipt-scanner202.js?v=143.479",
 "styles/receipt-scanner202.css?v=143.479",
 "assets/vendor/document14285/jspdf.umd.min.js",
 "scripts/operational-reset143108.js?v=143.184",
 "assets/vendor/noble-gcm14334.js?v=143.34",
 "scripts/device-vault14334.js?v=143.490",
 "styles/controls14305.css?v=143.265",
 "scripts/action-feedback14296.js?v=143.323",
 "scripts/feedback-viewport14295.js?v=143.20",
 "styles/feedback-viewport14295.css?v=143.361",
 "assets/brand/oonjai-logo.png",
 "styles/password-help14278.css?v=142.94",
 "styles/loading1444.css?v=143.241",
 "scripts/login-notifications14293.js?v=142.94",
 "styles/login-notifications14293.css?v=142.94",
 "scripts/loading1444.js?v=143.241",
 "styles/functional-corrections14292.css?v=143.128",
 "recovery.html",
 "scripts/recovery14257.js?v=143.70",
 "scripts/phone-reset-gate14257.js?v=142.57",
 "scripts/numeric-caret14257.js?v=142.57",
 "scripts/password-policy14257.js?v=143.67",
 "index.html",
 "phone.html",
 "styles/phone14242.css?v=143.456",
 "scripts/reconciliation14345.js?v=143.376",
 "styles/final-review14345.css?v=143.301",
 "scripts/phone-runtime14242.js?v=143.543",
 "assets/vendor/supabase.js?v=142.47",
 "scripts/supabase-config.js?v=143.109",
 "deployment-config.js?v=143.109",
 "scripts/staff-entry14225.js?v=143.479",
 "styles/loading1444.css?v=143.241",
 "scripts/loading1444.js?v=143.241",
 "scripts/password-service14264.js?v=142.84",
 "styles/feedback-viewport14295.css?v=143.361"
];
const OPTIONAL=["assets/vendor/document-detector213/ort-api.js","assets/vendor/document-detector213/ort-wasm-simd-threaded.mjs","assets/vendor/document-detector213/ort-wasm-simd-threaded.wasm","assets/vendor/document-detector213/doccornernet_lean.ort",'scripts/phone-tools14242.js?v='+VERSION,'assets/logo.png'];
const scopeURL=new URL(self.registration.scope);
let downloaded=0,installing=false,lastProgressAt=0,delivery=null;
let detail={phase:'checking',file:'',bytes:0,retry:0};
const progress=()=>({type:'ojm-shell-progress',version:VERSION,completed:downloaded,total:FILES.length,...detail});
function reportProgress(next={}){
 detail={...detail,...next};const now=Date.now();
 if(downloaded<FILES.length&&detail.type!=='ojm-shell-error'&&(now-lastProgressAt<200||delivery))return;
 lastProgressAt=now;
 if(!delivery)delivery=self.clients.matchAll({includeUncontrolled:true}).then(clients=>{
  for(const client of clients)if(new URL(client.url).pathname===new URL('update.html',scopeURL).pathname)client.postMessage(progress());
 }).catch(()=>{}).finally(()=>{delivery=null});
}
async function storageStep(operation,limit=12000){
 let timer;try{return await Promise.race([operation,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Browser storage is not responding')),limit)})]);}finally{clearTimeout(timer);}
}
async function previousPhoneFile(url,names){
 if(!url.searchParams.has('v')||url.searchParams.get('v')===VERSION)return;
 let expired=false;
 const find=async()=>{for(const name of names){if(expired)return;try{const saved=await storageStep((await storageStep(caches.open(name))).match(url.href));if(saved?.ok&&saved.type!=='opaque')return saved;}catch{}}};
 try{return await storageStep(find(),6000);}catch{expired=true;}
}
async function preparePhoneFile(cache,file,previous){
 const url=new URL(file,scopeURL);
 for(let retry=0;retry<3;retry++){
  const controller=new AbortController();let timer,deadline,lastReport=0;
  const arm=()=>{clearTimeout(timer);timer=setTimeout(()=>controller.abort(),20000)};
  try{
   reportProgress({phase:'checking',file:file.split('?')[0],bytes:0,retry});
   if((await storageStep(cache.match(url.href)))?.ok)return;
   let response=await previousPhoneFile(url,previous);
   if(!response){
    reportProgress({phase:'downloading',file:file.split('?')[0],bytes:0,retry});
    arm();deadline=setTimeout(()=>controller.abort(),90000);
    response=await fetch(url.href,{cache:'no-cache',signal:controller.signal});
    if(!response.ok||response.type==='opaque')throw Error('Phone file did not finish downloading');
    if(response.body){
     const reader=response.body.getReader(),chunks=[];let bytes=0;
     try{while(true){const part=await reader.read();if(part.done)break;chunks.push(part.value);bytes+=part.value.byteLength;arm();if(Date.now()-lastReport>500){lastReport=Date.now();reportProgress({phase:'downloading',file:file.split('?')[0],bytes,retry});}}}finally{reader.releaseLock();}
     response=new Response(new Blob(chunks),{status:response.status,statusText:response.statusText,headers:response.headers});
    }else response=new Response(await response.arrayBuffer(),{status:response.status,headers:response.headers});
    clearTimeout(timer);clearTimeout(deadline);
   }
   reportProgress({phase:'saving',file:file.split('?')[0],bytes:0,retry});
   await storageStep(cache.put(url.href,response));return;
  }catch(error){
   if(error.name==='QuotaExceededError'||retry===2){error.downloadFile=file.split('?')[0];throw error;}
   reportProgress({phase:'retrying',file:file.split('?')[0],bytes:0,retry:retry+1});
   await new Promise(resolve=>setTimeout(resolve,500*(retry+1)));
  }finally{clearTimeout(timer);clearTimeout(deadline);}
 }
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 installing=true;
 try{
  const cache=await storageStep(caches.open(CACHE)),previous=(await storageStep(caches.keys())).filter(name=>name.startsWith('ojm-phone-shell-')&&name!==CACHE).reverse();
  let next=0,failure;
  async function prepare(){while(!failure&&next<FILES.length){const file=FILES[next++];try{await preparePhoneFile(cache,file,previous);downloaded++;reportProgress();}catch(error){failure??=error;}}}
  await Promise.all(Array.from({length:3},prepare));if(failure)throw failure;await self.skipWaiting();
 }catch(error){
  reportProgress({type:'ojm-shell-error',file:error.downloadFile||'',message:error.name==='QuotaExceededError'?'This device has insufficient browser storage for the update.':'A file could not finish downloading. Completed files are saved for retry.'});throw error;
 }
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{installing=false;await self.clients.claim();for(const client of await self.clients.matchAll()){client.postMessage({type:'ojm-phone-ready',version:VERSION});client.postMessage({type:'ojm-shell-ready',version:VERSION});}})()));
self.addEventListener('message',event=>{if(event.data?.type==='ojm-phone-status')event.source?.postMessage({type:'ojm-phone-ready',version:VERSION});
 if(event.data?.type==='ojm-shell-status')event.ports[0]?.postMessage({version:VERSION,ready:!installing,progress:installing?progress():null});
});
// A deliberate online reload can discover a new complete shell. Ordinary
// navigation and offline reopening continue to use the installed release.
async function phoneUpdateOnReload(request) {
 if(!['reload','no-cache'].includes(request.cache)||self.navigator.onLine===false)return null;
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),1800);
 try{
  const response=await fetch(new URL('release-version.json?check='+Date.now(),scopeURL),{cache:'no-store',signal:controller.signal});
  if(response.ok){
   const release=await response.json();
   if(/^\d+\.\d+$/.test(release.version)&&release.version.localeCompare(VERSION,undefined,{numeric:true})>0)
    return Response.redirect(new URL('update.html?v='+release.version,scopeURL).href);
  }
 }catch{}finally{clearTimeout(timer);}
 return null;
}
self.addEventListener('fetch',event=>{
 const request=event.request,u=new URL(request.url);if(request.method!=='GET'||u.origin!==scopeURL.origin||!u.pathname.startsWith(scopeURL.pathname))return;
 let path=u.pathname.slice(scopeURL.pathname.length)||'index.html';
 if(![...FILES,...OPTIONAL].some(f=>f.split('?')[0]===path))return;
 const candidates=[...FILES,...OPTIONAL],requested=path+(u.searchParams.has('v')?'?v='+u.searchParams.get('v'):'');
 const file=candidates.includes(requested)?requested:candidates.find(f=>f.split('?')[0]===path),cachedURL=new URL(file,scopeURL).href;
 if(/\.(js|css)$/.test(path)&&u.searchParams.get('v')!==new URL(cachedURL).searchParams.get('v'))return;
 event.respondWith((async()=>{
  if(path==='phone.html'&&request.mode==='navigate'&&!u.searchParams.has('type')&&!u.searchParams.has('error_description')){
   const update=await phoneUpdateOnReload(request);if(update)return update;
  }
  const cache=await caches.open(CACHE),saved=await cache.match(cachedURL);if(saved)return saved;if(file.startsWith('assets/vendor/document-detector213/')){const previous=await caches.match(cachedURL);if(previous?.ok)return previous;}const response=await fetch(request);if(OPTIONAL.includes(file)&&response.ok){const body=await response.arrayBuffer(),complete=new Response(body,{status:response.status,headers:response.headers});await cache.put(cachedURL,complete.clone());return complete;}return response;})());
});

