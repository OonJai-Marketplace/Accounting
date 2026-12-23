const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('src/bridges/subusers-bookkeeping/budget-workflow14316.js','utf8');
const fn=(a,b)=>source.slice(source.indexOf('function '+a+'('),source.indexOf('function '+b+'('));
(async()=>{
 let bound=0,lookups=0,applied=0,captured=0,prepared=0,selector='';
 const button={}; const root={querySelector:s=>s==='[data-prepare-budget]'?button:null};
 const field={isConnected:true,closest(s){selector=s;return s.includes('dialog')&&s.startsWith('dialog')?root:null;}};
 const host={querySelector:s=>s==='[data-journal-ref]'?field:null,applySpending:()=>applied++};
 const ctx=vm.createContext({guard(){},captureFund(){captured++},fundPopup:{querySelector:()=>host},context:()=>()=>{},journal:{lookup:async()=>{lookups++;return null},reference:()=>'',localJob:()=>null},prepareSummary:()=>prepared++});
 vm.runInContext(fn('showJournalReference','prepareSummary').replace(/async $/, '')+fn('applySpending','closeActivity'),ctx);
 ctx.showJournalReference(host,{id:'report'});await Promise.resolve();assert(selector.startsWith('dialog'));assert.equal(lookups,1);button.onclick();assert.equal(prepared,1);
 ctx.applySpending();assert.equal(applied,1);assert.equal(captured,1);
 host.applySpending=null;assert.throws(()=>ctx.applySpending(),/did not finish loading/);assert.equal(applied,1);
 assert.doesNotThrow(()=>ctx.showJournalReference({querySelector:()=>null},{id:'report'}));
 const root2={querySelector:s=>s==='[data-prepare-budget]'?button:null};
 field.closest=()=>null;assert.doesNotThrow(()=>ctx.showJournalReference({querySelector:s=>s==='[data-journal-ref]'?field:root2.querySelector(s)},null));
 console.log('PASS native dialog and legacy fallback, missing journal reference, and incomplete worksheet save guard');
})().catch(e=>{console.error(e);process.exitCode=1});
