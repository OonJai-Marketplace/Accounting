const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const storage=new Map(),handlers={};
const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k),length:0};
const c={console,Map,Set,Date,Math,Promise,URL,Request,Response,Headers,AbortController,structuredClone,TextEncoder,localStorage,location:{origin:'fixture'},navigator:{onLine:true},
 liveProfile:{id:'owner'},ojmDb:{},fetch:async()=>new Response('{}'),setTimeout,clearTimeout,requestAnimationFrame(){},addEventListener(n,f){handlers[n]=f},document:{readyState:'loading',documentElement:{dataset:{device132:'desktop'}},addEventListener(){}},crypto:require('node:crypto').webcrypto};
c.window=c;vm.createContext(c);
// Replace only the IndexedDB boundary with a deterministic storage adapter; exercise
// the actual snapshot, identity, cache policy, and connection-error implementation.
let source=fs.readFileSync('src/core/sync/offline14239.js','utf8');
const a=source.indexOf('async function stored('),b=source.indexOf('function storageGroups()',a);
source=source.slice(0,a)+'async function stored(mode,key,value){if(mode==="readonly")return window.testStore.get(key);window.testStore.set(key,structuredClone(value));return value;}\n'+source.slice(b);
c.testStore=new Map();vm.runInContext(source,c);
(async()=>{
 const api=c.offline14239;let loads=0,version=1;
 const loader=async()=>{loads++;return {version}};
 assert.equal((await api.snapshot('journal',loader,{cacheFirst:true})).version,1);
 version=2;assert.equal((await api.cachedReads(()=>api.snapshot('journal',loader,{cacheFirst:true}))).version,2,'desktop must read online even when legacy caller asks for cache first');assert.equal(loads,2);
 const rev=api.cacheRevision;c.navigator.onLine=false;
 assert.equal((await api.snapshot('journal',loader)).version,2);assert.equal(loads,2);assert.equal(api.cacheRevision,rev+1);
 await assert.rejects(()=>api.snapshot('never-downloaded',loader),/not been downloaded/);
 c.navigator.onLine=true;
 assert.equal((await api.snapshot('journal',async()=>{throw Object.assign(Error('Connection interrupted'),{code:'NETWORK'})})).version,2);
 await assert.rejects(()=>api.snapshot('journal',async()=>{throw Object.assign(Error('Permission denied'),{code:'42501'})}),/Permission denied/);
 assert.equal((await api.snapshot('journal',async()=>{api.markFallback();return {version:999}})).version,2,'mixed read must not replace complete copy');
 c.liveProfile.id='different';c.navigator.onLine=false;await assert.rejects(()=>api.snapshot('journal',loader),/not been downloaded/);
 c.liveProfile.id='owner';c.navigator.onLine=true;assert.equal((await api.snapshot('journal',loader)).version,2);
 c.document.documentElement.dataset.device132='phone';version=3;assert.equal((await api.snapshot('journal',loader,{cacheFirst:true})).version,2,'phone policy unchanged');
 console.log('PASS online-first snapshots, offline-only backup, weak network fallback, permission and identity guards, rejection of mixed downloads, phone compatibility');
})().catch(e=>{console.error(e);process.exitCode=1});
