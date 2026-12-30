const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const root=require('node:path').resolve(__dirname,'..');
const read=p=>fs.readFileSync(root+'/'+p,'utf8');
const row=(id,extra={})=>({id,staff_journal_id:'dec',...extra});
const dec={id:'dec',owner_id:'ryan',period_start:'2026-12-01',status:'draft'};
const nov={id:'nov',owner_id:'ryan',period_start:'2026-11-01',status:'posted'};
const oct={id:'oct',owner_id:'ryan',period_start:'2026-10-01',status:'draft'};
const foreign={...dec,id:'other',owner_id:'other'};
const rows=Array.from({length:46},(_,i)=>row('l'+i));
const months={'2026-12':{lines:[...rows,row('void',{status:'voided'}),row('linked',{journal_entry_id:'posted'})]},'2026-11':{lines:[row('posted',{staff_journal_id:'nov'})]},'2026-10':{lines:[row('older',{staff_journal_id:'oct'})]}};
(async()=>{
 let chosen='dec',calls=[],messages=[],reopens=new Set(),queued=[],unfinished=false,allowed=true,confirm=true,selectionResolve;
 const S={owner:'ryan',actor:'ryan',epoch:1,month:'2026-11',online:true,data:{headers:[dec,nov,oct,foreign],months}};
 const ctx={shouldConfirm:()=>confirm,S,navigator:{onLine:true},window:{},render(){},permission:()=>allowed,queue:()=>queued,draftFilled:()=>unfinished,notice:m=>messages.push(m),current:(o,e)=>o===S.owner&&e===S.epoch,refresh:async()=>{},headers:()=>S.data.headers.filter(j=>j.owner_id===S.owner),editable14348:j=>j.status==='draft'||j.status==='returned'&&reopens.has(j.id),record:async(o,fn)=>fn?fn(S.data):{...S.data,queue:queued},persist:async(o,patch)=>({...S.data,...patch}),http:async()=>({data:[{id:'type'}]}),chooseReportTypes14294:async(types,batches)=>{assert(!batches.some(j=>j.id==='other'||j.id==='nov'));if(batches.some(j=>j.id==='dec'))assert.equal(batches.find(j=>j.id==='dec').lineCount,46);if(selectionResolve)await new Promise(r=>selectionResolve=r);return chosen?{id:chosen,types:['type']}:false},access:async()=>{},rpc:async(name,p)=>{assert.equal(name,'submit_reconciled14345');calls.push(p.p_journal);assert.equal(p.p_fingerprint,'fresh');return {id:p.p_journal,status:'submitted'}},reopened14348:reopens,correctionKey14348:j=>j.id,denied:()=>false,ambiguous:()=>false};
 const script=read('src/subusers/phone/runtime/submission-and-reconciliation.js')+'\nchooseReconciliation14345=async()=>shouldConfirm()?{context:{asOf:"2026-12-30",fingerprint:"fresh"},actuals:[]}:false;globalThis.run=submit;';
 vm.createContext(ctx);vm.runInContext(script,ctx);
 // Wrong viewing month, two draft periods, one explicit selection. Reconciliation cancellation makes no write.
 confirm=false;await ctx.run();assert.deepEqual(calls,[]);
 confirm=true;selectionResolve=true;const pending=ctx.run();await new Promise(r=>setImmediate(r));await ctx.run();selectionResolve();selectionResolve=null;await pending;
 assert.deepEqual(calls,['dec']);assert.equal(S.data.headers.find(j=>j.id==='dec').status,'submitted');assert.equal(S.data.headers.find(j=>j.id==='oct').status,'draft');
 chosen='dec';await ctx.run().catch(e=>{throw e}); // stale selection must not send another request
 assert.deepEqual(calls,['dec']);
 chosen='oct';queued=[{}];await ctx.run();assert.deepEqual(calls,['dec']);
 queued=[];allowed=false;await ctx.run();assert.deepEqual(calls,['dec']);
 allowed=true;await ctx.run();assert.deepEqual(calls,['dec','oct']);
 chosen=null;await ctx.run();assert(messages.some(m=>m.includes('no unsubmitted saved entries')));
 assert.equal(rows.length,46);
 console.log('PASS phone: wrong month, 46 eligible lines, explicit period, cancellation, concurrent/repeated click, pending queue and permissions, other owner excluded');
 // Execute the actual desktop handler against a stale UI and a fresh authorized inbox.
 let serverRows=[{...dec,lines:rows}, {...nov,lines:[row('posted')]},{...foreign,lines:[row('foreign')]}], desktopCalls=[],freshReads=0,hold;
 const state={};const client={rpc:async name=>{assert.equal(name,'review_inbox14229');freshReads++;return {data:serverRows}}};
 const win={offline14239:{pendingOwner:()=>false,freshReads:f=>f()}};
 const desk={window:win,offline14239:win.offline14239,liveProfile:{id:'ryan'},ojmDb:client,access113:{can:()=>true},key:id=>id,busy:false,scope:'',readDraft:()=>null,state:()=>state,showCenterStatus:m=>messages.push(m),Reports14253:{submit:async batches=>{desktopCalls.push(batches.map(j=>j.id));assert.equal(batches[0].lines.length,46);await new Promise(r=>hold=r);serverRows=serverRows.map(j=>j.id==='dec'?{...j,status:'submitted'}:j);return true}},loadStaffJournalsForReview:async()=>{}};
 const src=read('src/subusers/entries/personal-journal1437.js');vm.createContext(desk);vm.runInContext(src.slice(src.indexOf(' const submissions=new Set();'),src.indexOf(' const logout=window.logoutDemoUser;')),desk);
 const task=win.submitWorkspaceForReview('ryan');await new Promise(r=>setImmediate(r));await win.submitWorkspaceForReview('ryan');hold();await task;await win.submitWorkspaceForReview('ryan');
 assert.equal(freshReads,2);assert.deepEqual(JSON.parse(JSON.stringify(desktopCalls)),[['dec']]);
 console.log('PASS desktop: fresh authorized inbox, excludes posted/other-owner reports, concurrent/repeated click blocked');
})().catch(e=>{console.error(e);process.exitCode=1});
