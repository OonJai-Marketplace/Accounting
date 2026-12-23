const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const updater=fs.readFileSync('src/core/sync/update14390.js','utf8').replace("retry.addEventListener('click',start);start();","window.fixture={showProgress,watchForStall};");
function page(percent,{responding=false,resumed=false}={}){
 let now=100000,timer,redirects=[];
 const version=updater.match(/let VERSION='([^']+)'/)[1],retry={hidden:true},status={},progress={};
 const ctx={URL,Date:{now:()=>now},window:{},document:{getElementById:id=>({updateRetry:retry,updateStatus:status,updateProgress:progress})[id]},navigator:{onLine:true,userAgent:'Desktop'},location:{href:'https://fixture.test/update.html'+(resumed?'?resumeUpdate='+version:''),replace:url=>redirects.push(url)},setTimeout:(fn,ms)=>{timer={fn,ms};return 1},clearTimeout(){},clearInterval(){}};
 vm.createContext(ctx);vm.runInContext(updater,ctx);
 const event={type:'ojm-shell-progress',version,total:100,completed:percent,file:'scripts/bundle.js',phase:'downloading'};
 ctx.window.fixture.showProgress(event,0);assert.equal(progress.value,percent/100);
 now+=30000;if(responding)ctx.window.fixture.showProgress(event,0);timer.fn();
 return {redirects,retry,status};
}
for(const percent of [10,26]){
 const stalled=page(percent);assert.equal(stalled.redirects.length,1);assert.match(stalled.redirects[0],/resumeUpdate=/);
 const resumed=page(percent,{resumed:true});assert.equal(resumed.redirects.length,0);assert.equal(resumed.retry.hidden,false);
 const healthy=page(percent,{responding:true});assert.equal(healthy.redirects.length,0);assert.equal(healthy.retry.hidden,false);
}
async function phoneResume(){
 const source=fs.readFileSync('phone-sw.js','utf8').replace(/const FILES=\[[\s\S]*?\n\];/,"const FILES=['ready.js?v=1','blocked.js?v=1'];");
 const scope='https://fixture.test/Accounting/',events={},stored=new Map(),requests=[];let broken=true,activated=false;
 const cache={match:async u=>stored.get(u)?.clone(),put:async(u,r)=>stored.set(u,r.clone())};
 const ctx={URL,Response,Blob,AbortController,Date,Error,Promise,setTimeout:(f,ms)=>setTimeout(f,ms>10000?30:1),clearTimeout,caches:{open:async()=>cache,keys:async()=>[],delete:()=>{throw Error('Do not delete completed files')}},self:{registration:{scope},clients:{matchAll:async()=>[]},addEventListener:(k,f)=>events[k]=f,skipWaiting:async()=>{activated=true}},fetch:async u=>{requests.push(u);if(broken&&u.includes('blocked'))return new Response('busy',{status:503});return new Response('ok')}};
 vm.createContext(ctx);vm.runInContext(source,ctx);let p;events.install({waitUntil:x=>p=x});await assert.rejects(p);assert.equal(activated,false);assert.equal(stored.size,1);assert.equal(requests.filter(x=>x.includes('blocked')).length,3);
 broken=false;vm.runInContext(source,vm.createContext({...ctx}));events.install({waitUntil:x=>p=x});await p;assert.equal(activated,true);assert.equal(requests.filter(x=>x.includes('ready')).length,1);assert.equal(stored.size,2);
}
phoneResume().then(()=>console.log('PASS recovery at 10% and 26%, one reconnect only, healthy-worker retry and phone interrupted-download resume')).catch(e=>{console.error(e);process.exitCode=1});
