/* Phase 1: committed device requests, immutable retries and ordered journal changes. */
(()=>{'use strict';
const actor=()=>typeof liveProfile==='undefined'?'':liveProfile?.id||'';
const scope=()=>String(window.OJM_SUPABASE_URL||location.origin);
const context=()=>({actor:actor(),scope:scope(),client:ojmDb,workspace:window.workspaceRequest138?.target||''});
const valid=c=>c.actor&&actor()===c.actor&&scope()===c.scope&&ojmDb===c.client&&(window.workspaceRequest138?.target||'')===c.workspace;
const assert=c=>{if(!valid(c))throw Error('Account or database changed. Work remains with the original account.')};
const clone=v=>structuredClone(v),canonical=v=>localFirst14333.canonical(v);
let rows=[],loaded='',loading=null,error='',flight=null,submitting=false,editing=null;
const foreground=new Set();
const name='journal-outbox14385';
const identity=c=>c.scope+':'+c.actor;
const active=j=>!j.retired;
function storedRate(value){
 if(value==null||value==='')return null;
 const text=String(value),match=/^(\d+)(?:\.(\d+))?$/.exec(text);
 if(!match||!match[2]||match[2].length<=10)return Number(value);
 const fraction=match[2],scaled=BigInt(match[1])*10000000000n+BigInt(fraction.slice(0,10))+(fraction[10]>='5'?1n:0n);
 return Number(scaled)/1e10;
}
function content(p){return {...(p.p_cash_slip_ref?{cashSlipRef:p.p_cash_slip_ref}:{}),date:p.p_transaction_date,memo:String(p.p_memo||'').trim(),lines:(p.p_lines||[]).map(l=>({...(l.line_date&&l.line_date!==p.p_transaction_date?{line_date:l.line_date}:{}),account_id:l.account_id,description:l.description||String(p.p_memo||'').trim(),currency_code:l.currency_code,debit:Number(l.debit||0),credit:Number(l.credit||0),fx_rate_lak:l.currency_code==='LAK'?1:storedRate(l.fx_rate_lak),book_rate_lak:storedRate(l.book_rate_lak)}))}}
function storedContent(value){return value&&{...value,lines:value.lines.map(l=>({...l,fx_rate_lak:l.currency_code==='LAK'?1:storedRate(l.fx_rate_lak),book_rate_lak:storedRate(l.book_rate_lak)}))};}
function fromLines(lines){return content({p_cash_slip_ref:lines[0]?.cashSlipRef,p_transaction_date:lines[0]?.postingDate||lines.map(l=>l.date).sort()[0],p_memo:lines[0]?.generalMemo??lines[0]?.memo,p_lines:lines.map(l=>({line_date:l.date,account_id:l.accountId||l.account?.id,description:l.memo,currency_code:l.currency,debit:l.debit,credit:l.credit,fx_rate_lak:l.fx_rate_lak,book_rate_lak:l.book_rate_lak}))})}
function desired(j,index){let value=j.entries[index];for(const op of j.changes||[])if(op.index===index)value=op.kind==='void'?null:op.value;return value}
function changed(){window.dispatchEvent(new Event('local-work14333'));}
async function read(c){assert(c);const value=await localFirst14333.edit(c.actor,name);assert(c);if(value&&!Array.isArray(value))throw Error('Journal device queue is unreadable. Keep browser data for recovery.');return value||[]}
async function mutate(c,fn){assert(c);const value=await localFirst14333.edit(c.actor,name,list=>{assert(c);return fn(list||[])});assert(c);rows=value;loaded=identity(c);error='';changed();return value}
function missingNumbers(j){
 return active(j)&&!j.receipt&&!j.live516&&j.payload&&(j.payload.p_entries||[j.payload]).some((p,i)=>p.p_transaction_date&&!j.localNumbers335?.[i]);
}
// Allocate while holding the device queue transaction, including numbers already issued in another tab.
function assignNumbers(list){
 const jobs=list.filter(missingNumbers);
 if(!jobs.length)return list;
 for(const job of jobs)job.localNumbers335||=[];
 const reservations=list.filter(active).map(j=>({receipt:j.receipt,localNumbers335:j.localNumbers335}));
 for(const job of jobs){
  for(const [i,p] of (job.payload.p_entries||[job.payload]).entries()){
   if(job.localNumbers335[i]||!p.p_transaction_date)continue;
   const prefix=String(p.p_prefix||ApplicationSettings.accounting?.journalPrefix||'OJM').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);
   const digits=Math.max(3,Math.min(9,Number(p.p_digits||ApplicationSettings.accounting?.journalDigits)||4));
   const number=offlineAudit143174.provisional(p.p_transaction_date,prefix,digits,reservations);
   if(number)job.localNumbers335[i]=formatEntryId143114(prefix,number,p.p_transaction_date,digits);
  }
 }
 return list;
}
async function initialize(){const c=context();if(!c.actor){rows=[];loaded='';return}if(loading?.key===identity(c))return loading.promise;if(loaded===identity(c))return;rows=[];
 const promise=(async()=>{try{await Promise.all([window.offlineAudit143174.initialize(),window.entryNumber14257.prepareLocalHistory()]);rows=await read(c);loaded=identity(c);
 // Import old durable requests without changing their idempotency references.
 const legacy=localFirst14333.mainLoad(c.actor);const batch=window.journalBatch1440?.getJob();
 const imports=legacy.filter(j=>j.payload).map(j=>({id:j.id,payload:clone(j.payload),entries:(j.payload.p_entries||[j.payload]).map(content),receipt:j.receipt||null,changes:(j.receipt||[]).flatMap((r,index)=>j.voidedEntryIds?.includes(r.entry_id)?[{id:'legacy-void:'+r.entry_id,index,kind:'void',value:null,status:'saved',expected:content((j.payload.p_entries||[j.payload])[index]),reason:'Previously confirmed void'}]:[]),status:j.receipt?'saved':'pending',created:j.created||new Date().toISOString()}));
 if(batch&&!batch.completed&&batch.protocol14228)imports.push({id:batch.id,payload:{p_request_key:batch.id,p_entries:clone(batch.payloads)},entries:batch.payloads.map(content),receipt:batch.result||null,changes:[],status:batch.result?'saved':'pending',created:batch.created});
 if(imports.length||rows.some(missingNumbers))await mutate(c,list=>{for(const j of imports)if(!list.some(x=>x.id===j.id))list.push(j);return assignNumbers(list)});
 for(const j of imports){localFirst14333.mainFinish(c.actor,j.id);window.pendingPosts99?.delete(j.id)}
 if(batch&&imports.some(j=>j.id===batch.id))window.journalBatch1440?.retire14385?.(batch.id);
 error='';changed();}catch(e){if(valid(c)){error=e.message;loaded='';changed()}throw e}})();loading={key:identity(c),promise};try{await promise}finally{if(loading?.promise===promise)loading=null}}
function ownRows(){return loaded===identity(context())?rows:[]}
function pending(){return ownRows().filter(active)}
// A later server receipt can confirm an older save. Its synchronization time
// must not move the entry above journals the user saved after it.
function creationTimesByReceipt(){
 const times=new Map();
 for(const job of ownRows()){
  if(!job.payload||!job.created)continue;
  for(const receipt of job.receipt||[])times.set(receipt.entry_id,job.created);
 }
 return times;
}
async function create(payload,options={}){if(window.workspaceRequest138?.target)throw Error('Return to your own accounting workspace before posting.');const c=context();await initialize();assert(c);if(window.journalBatch1440?.hasPending())throw Error('An older unfinished batch requires review before another posting.');const j={live516:!!options.live,acceptAvailable335:!!options.live,voucher:options.voucher||null,id:payload.p_request_key,payload:clone(payload),entries:(payload.p_entries||[payload]).map(content),receipt:null,changes:[],status:'pending',created:new Date().toISOString()};
 await window.offlineAudit143174?.initialize();
 await mutate(c,list=>{const old=list.find(x=>x.id===j.id);if(old){if(canonical(old.payload)!==canonical(j.payload))throw Error('Posting reference already belongs to different data.');return list}if(j.voucher&&list.some(other=>active(other)&&other.voucher===j.voucher&&!other.voucherSkipped))throw Error('This voucher already belongs to a saved journal on this device. Open Data Check to review its sync status.');list.push(j);return assignNumbers(list)});return j.id}
function locate(lines){const first=lines[0];if(!first)return null;const j=pending().find(j=>j.id===first.journalJob14385||j.receipt?.some(r=>r.entry_id===first.dbEntryId));if(j){const index=first.journalIndex14385??j.receipt.findIndex(r=>r.entry_id===first.dbEntryId);return {id:j.id,index}}return null}
async function change(lines,kind,value,reason,expected){if(window.workspaceRequest138?.target)throw Error('Return to your own accounting workspace before editing.');const c=context();await initialize();assert(c);if(!reason.trim())throw Error('A reason is required.');if(!lines.length)throw Error('Entry is no longer available.');if(kind==='void'&&!canVoidTransactions()||kind==='revise'&&!access113.can('journal','post'))throw Error('Current journal permission required.');
 const target=locate(lines),first=lines[0],id=target?.id||'remote:'+first.dbEntryId,index=target?.index||0;if(!target&&!first.dbEntryId)throw Error('The original journal reference is missing.');
 const op={id:crypto.randomUUID(),index,kind,value:value&&clone(value),expected:clone(expected||fromLines(lines)),reason:reason.trim(),status:'pending',created:new Date().toISOString()};

 await mutate(c,list=>{let j=list.find(x=>x.id===id);if(!j){j={id,entries:[fromLines(lines)],receipt:[{entry_id:first.dbEntryId,entry_no:first.id}],changes:[],status:'saved',entryCreated:first.created_at||first.createdAt||first.postingDate||first.date,created:new Date().toISOString()};list.push(j)}
 if(j.retired){j.retired=false;j.entries=[fromLines(lines)];j.changes=[];j.receipt=[{entry_id:first.dbEntryId,entry_no:first.id}]}
 const now=desired(j,index);if(!now||canonical(storedContent(now))!==canonical(storedContent(op.expected)))throw Error('This entry changed in another tab or while editing. Your editor is retained; reopen the latest entry.');
 j.changes.push(op);j.status='pending';delete j.message;return list});return op.id}
async function patch(c,id,fn){return mutate(c,list=>{const j=list.find(j=>j.id===id);if(j)fn(j);return list})}
async function acknowledgeFinalDeletion(entryId,deleteReceipt){
 if(!entryId||deleteReceipt?.deleted_journal!==true||deleteReceipt?.entry_id!==entryId)return;
 const c=context();await initialize();assert(c);
 await mutate(c,list=>{for(const j of list){
  // A verified permanent deletion is the final state of this one entry. Keep
  // every earlier device edit in the retained history without claiming it was posted.
  if(!j.retired&&j.receipt?.length===1&&j.receipt[0].entry_id===entryId){
   j.retired=true;j.retirementReason143195='Superseded by confirmed permanent deletion';
   j.finalDeletionReceipt143174=deleteReceipt;
  }
 }return list;});project();
}
// Cancel only rejected changes, never a new post or a request with an unknown outcome.
function canCancel(id){const j=ownRows().find(j=>j.id===id);return !!(j&&active(j)&&['blocked','conflict'].includes(j.status)&&j.receipt&&(!j.voucher||j.voucherLinked)&&j.changes.some(op=>op.status!=='saved'));}
function cancelRejected(id){
 const c=context(),preceding=flight;
 const next=(preceding||Promise.resolve()).catch(()=>{}).then(async()=>{
  assert(c);await initialize();assert(c);await offline14239.confirmConnection();assert(c);
  const execute=async()=>{
   rows=await read(c);if(!canCancel(id))throw Error('This edit is no longer rejected. Refresh Data Check before cancelling.');
   const job=clone(rows.find(j=>j.id===id)),fingerprint=canonical(job),restored=[];
   // Read only the affected saved entries, bypassing the offline cache. A missing
   // or inaccessible entry is not evidence that it was deleted.
   for(const ref of job.receipt){
    const result=await offline14239.request(c.client.from('journal_entries').select('id,entry_no,status,created_at,transaction_date,memo,cash_slip_ref,journal_lines(account_id,line_no,line_date,description,currency_code,debit,credit,fx_rate_lak,book_rate_lak)').eq('id',ref.entry_id).single().setHeader('x-ojm-database-only','1'));
    assert(c);if(result.error)throw result.error;
    const entry=result.data;
    if(!entry||entry.id!==ref.entry_id||entry.status!=='posted'||!Array.isArray(entry.journal_lines)||entry.journal_lines.length<2)throw Error('The saved entry is unavailable or no longer posted. Your edit is retained for review.');
    restored.push({entry, value:content({p_cash_slip_ref:entry.cash_slip_ref,p_transaction_date:entry.transaction_date,p_memo:entry.memo,p_lines:entry.journal_lines.slice().sort((a,b)=>a.line_no-b.line_no)})});
   }
   await mutate(c,list=>{
    const j=list.find(j=>j.id===id);
    if(!j||canonical(j)!==fingerprint)throw Error('This edit changed in another tab. Refresh Data Check before cancelling.');
    // Keep the original request, payload, and receipts as local history. The
    // saved server version becomes the durable overlay until a fresh download.
    j.cancelledHistory515||=[];j.cancelledHistory515.push({at:new Date().toISOString(),entries:j.entries,changes:j.changes,payload:j.payload||null});
    j.entries=restored.map(r=>r.value);j.receipt=restored.map(r=>({entry_id:r.entry.id,entry_no:r.entry.entry_no}));
    delete j.payload;j.changes=[];j.status='saved';j.restored515=true;
    j.entryCreated=restored[0].entry.created_at;j.message='Edit cancelled. Saved database version restored.';
    return list;
   });
   paintJournal();refreshAllTables();window.idleSync14341?.afterRepair?.();
  };
  if(navigator.locks)return navigator.locks.request('ojm-journal14385:'+identity(c),{},execute);
  return execute();
 });
 flight=next;next.finally(()=>{if(flight===next)flight=null;if(valid(c))changed()}).catch(()=>{});return next;
}
function receipt(data,count){if(!Array.isArray(data)||data.length!==count||data.some(r=>!r.entry_id||!r.entry_no)||new Set(data.map(r=>r.entry_id)).size!==count)throw Error('Complete database receipt not received. The saved reference will be retried.');return data}
async function call(c,rpc,args){assert(c);const query=c.client.rpc(rpc,args);const r=await offline14239.request(query.setHeader?query.setHeader('x-ojm-database-only','1'):query);assert(c);if(r.error)throw r.error;return r.data}
function sync(options={}){
 const c=context(),preceding=flight;
 const next=(preceding||Promise.resolve()).catch(()=>{}).then(async()=>{
  assert(c);await initialize();assert(c);
  if(options.explicit)await offline14239.confirmConnection();
  if(offline14239.offline()||window.workspaceRequest138?.target)return;
  const execute=()=>send(c,options);
  if(navigator.locks)return navigator.locks.request('ojm-journal14385:'+identity(c),{},execute);
  return execute();
 });
 flight=next;
 next.finally(()=>{if(flight===next)flight=null;if(valid(c))changed()}).catch(()=>{});
 return next;
}
async function send(c,{targetId=null,delivery=false}){
 assert(c);if(offline14239.offline()||window.workspaceRequest138?.target)return;await window.offlineAudit143174?.initialize();rows=await read(c);

 // A rejected server version is a review task, not a transport failure. Even a
 // full manual sync must not resend it until the owner reviews that exact item.
 for(const original of rows.filter(j=>active(j)&&(!targetId||j.id===targetId)&&(!['conflict','blocked'].includes(j.status)||targetId===j.id)).sort((a,b)=>Number(!!b.receipt)-Number(!!a.receipt))){
 if(!valid(c)||offline14239.offline())break;const id=original.id;
 try{let j=(await read(c)).find(j=>j.id===id);if(!j||j.retired)continue;
 if(delivery&&!['pending','uncertain','saving'].includes(j.status)&&!(j.voucher&&!j.voucherLinked))continue;
 if(!j.receipt){if(j.numberConflict335&&!j.acceptAvailable335)continue;// Independent entries do not depend on another journal's rejected edit.


 await window.offlineAudit143174?.beforePost(j);if(!access113.can('journal','post'))throw Object.assign(Error('Current journal posting permission required.'),{code:'42501'});
 await patch(c,id,j=>{j.status='saving';j.message='Saved on this device. Synchronizing…'});
 updateStatus(id);
 const {p_request_key,...single}=j.payload;
 const constrained=j.localNumbers335?.some(Boolean)&&!j.acceptAvailable335;
 const device=constrained||!!j.voucher||j.entries.some(entry=>entry.cashSlipRef);
 const rpc=device?'post_device_journal335':j.payload.p_entries?'post_journal_batch14228':'post_manual_journal14228';
 const args=device?{p_request_key,p_entries:j.payload.p_entries||[single],p_numbers:constrained?j.localNumbers335:j.entries.map(()=>null),p_voucher:j.voucher||null}:j.payload;
 const data=receipt(await call(c,rpc,args),j.entries.length);
 await patch(c,id,j=>{j.receipt=data;j.status=j.voucher&&!j.voucherLinked||j.changes.some(op=>op.status!=='saved')?'pending':'saved';delete j.message});}
 // Re-read each time: an edit/void may have been saved while a request was in flight.
 for(;;){j=(await read(c)).find(j=>j.id===id);const op=j.changes.find(op=>op.status!=='saved');if(!op)break;
 const r=j.receipt[op.index];const result=await call(c,'change_journal14385',{p_request_key:op.id,p_entry_id:r.entry_id,p_kind:op.kind,p_reason:op.reason,p_expected:op.expected,p_value:op.value});
 if(result?.entry_id!==r.entry_id||result?.request_key!==op.id||result?.kind!==op.kind)throw Error('The change receipt was not confirmed. The same change will be retried.');
 await patch(c,id,j=>{const x=j.changes.find(x=>x.id===op.id);x.status='saved';x.receipt=result;if(result.entry_no)j.receipt[op.index].entry_no=result.entry_no;delete j.message});}
 j=(await read(c)).find(j=>j.id===id);if(j.voucher&&!j.voucherLinked){if(desired(j,0)){const linked=await call(c,'voucher_link14299',{p_id:j.voucher,p_entry_id:j.receipt[0].entry_id});assert(c);window.vouchers14299?.acceptLinked?.(linked);}await patch(c,id,j=>{j.voucherLinked=true;j.voucherSkipped=!desired(j,0)});}
 await patch(c,id,j=>{j.status=j.changes.some(op=>op.status!=='saved')?'pending':'saved';j.message='Database confirmed.'});
 if(valid(c))window.dispatchEvent(new Event('journal-confirmed143523'));
 if(delivery&&valid(c))paintJournal();
 }catch(e){if(!valid(c))return;await patch(c,id,j=>{if(e.code==='P0335'){j.numberConflict335=true;j.status='conflict';j.message=e.message;return;}j.status=['40001','PT409'].includes(e.code)?'conflict':e.code==='DEPENDENCY'?'pending':window.bookkeepingDelivery516?bookkeepingDelivery516.transient(e)?'uncertain':'blocked':e.code&&!/NETWORK|TIMEOUT|OFFLINE|DATABASE_REQUIRED|^5\d\d$/.test(e.code)&&!/(fetch|network|timeout)/i.test(e.message||'')?'blocked':'uncertain';j.message=j.status==='conflict'?'Another session changed this entry. Your saved change is retained for review.':j.status==='blocked'?'Saved on this device; database rejected synchronization: '+e.message:'Saved on this device; database confirmation is pending. Retry uses the same reference.'});if(ownRows().find(j=>j.id===id)?.status==='uncertain')window.bookkeepingDelivery516?.retrySoon();if(offline14239.offline())break;}
 }
 if(targetId||delivery){if(valid(c))paintJournal();return;}
 if(valid(c)){await window.offlineAudit143174?.sync();project();refreshAllTables();try{window.yearWindow14333?.invalidateMemory?.();await loadJournalFromSupabase({cacheFirst:false});if(valid(c))await loadTransactionAudit()}catch(e){/* Confirmed operations remain available in the durable device overlay. */}}
 }
function paintJournal(){
 project();
 window.preparedViews14340?.invalidate?.();
 window.workspaceViews14364?.invalidate('journal',false);
 if(document.getElementById('journal')?.classList.contains('active')){
  window.renderJournalHistoryTable?.();window.renderReopened67?.();
 }
}
function statusText(job,collision){
 if(collision||job?.numberConflict335)return 'ID conflict · review in Post Entry';
 if(job?.status==='blocked'||job?.status==='conflict')return 'Needs review · Data Check';
 if(job?.status==='saving'&&flight&&!offline14239.offline())return 'Syncing…';
 return 'Saved on device · pending sync';
}
function updateStatus(id){
 const job=ownRows().find(j=>j.id===id);
 document.querySelectorAll('[data-sync-job] .journal-sync-note').forEach(note=>{
  if(note.parentElement.dataset.syncJob===id)note.textContent=statusText(job,job?.numberConflict335);
 });
}
function project(){if(typeof JournalModule==='undefined')return;
 const jobs=pending();
 if(!jobs.length&&!JournalModule.entries.some(row=>row.localJournal14385))return;
 let base=JournalModule.entries.filter(r=>!r.localJournal14385);
 // Projection replaces the original line objects. Recover that entry's last
 // confirmed baseline before a rejected/foreground edit removes the overlay.
 const savedRows=JournalModule.confirmedSnapshot14385||[];
 const affected=new Set(jobs.flatMap(j=>(j.receipt||[]).map(r=>r.entry_id)));
 for(const entryId of affected)if(!base.some(l=>l.dbEntryId===entryId))base.push(...savedRows.filter(l=>l.dbEntryId===entryId));
 const confirmedNumbers=new Set(base.map(line=>line.id));
 for(const job of jobs)for(const receipt of job.receipt||[])confirmedNumbers.add(receipt.entry_no);
 for(const j of jobs)for(let i=0;i<j.entries.length;i++){const r=j.receipt?.[i],value=desired(j,i),dirty=j.restored515||j.changes.some(op=>op.index===i);
 if(foreground.has(j.id)&&j.status!=='saved')continue;
 // Keep the server entry authoritative after a rejected change. The proposed
 // edit stays in Data Check and the encrypted recovery copy for human review.
 if(r&&['conflict','blocked'].includes(j.status)){
  if(!base.some(l=>l.dbEntryId===r.entry_id)){
   const last=(j.changes||[]).filter(o=>o.index===i&&o.status==='saved').at(-1);
   if(last?.verifiedRows548?.length)base.push(...last.verifiedRows548);
   else if(last?.kind!=='void'){const old=last?.value||j.entries[i];for(const l of old.lines){const a=AccountingStore.accounts.find(a=>a.id===l.account_id);base.push({id:r.entry_no,dbEntryId:r.entry_id,postingDate:old.date,date:l.line_date||old.date,created_at:j.entryCreated||j.created,account:a?.name||'Unknown Account',accountId:l.account_id,accountCode:a?.code,currency:l.currency_code,memo:l.description,generalMemo:old.memo,debit:l.debit,credit:l.credit,fx_rate_lak:l.fx_rate_lak,book_rate_lak:l.book_rate_lak,archived:false});}}
  }continue;
 }
 const original=r&&dirty?base.find(line=>line.dbEntryId===r.entry_id):null;
 if(original)base=base.filter(l=>l.dbEntryId!==r.entry_id);
 if(!value||r&&!dirty&&base.some(l=>l.dbEntryId===r.entry_id))continue;
 const lastOp=(j.changes||[]).filter(op=>op.index===i).at(-1);
 if(r&&j.status==='saved'&&lastOp?.status==='saved'&&lastOp.verifiedRows548?.length){
  base.push(...lastOp.verifiedRows548.map(l=>({...l,created_at:j.payload?j.created:j.entryCreated||l.created_at,localJournal14385:true,local14333:false,pendingSync:false,journalJob14385:j.id,journalIndex14385:i,entryNumber:l.id})));continue;
 }
 const proposed=j.localNumbers335?.[i];
 const collision=!r&&proposed&&(confirmedNumbers.has(proposed)||base.some(line=>line.id===proposed));
 const created=j.payload?j.created:(j.entryCreated||original?.created_at||original?.createdAt||j.entries[i].date);
 const shown=r?.entry_no||(!collision&&proposed)||'Device-'+j.id+(j.entries.length>1?'-'+(i+1):'');
 for(const [lineIndex,line] of value.lines.entries()){const a=AccountingStore.accounts.find(a=>a.id===line.account_id);const rateKind=!dirty?(j.payload?.p_entries||[j.payload])[i]?.p_lines?.[lineIndex]?.fx_rate_kind:null;base.push({fxRateKind288:rateKind||null,cashSlipRef:value.cashSlipRef,localJournal14385:true,local14333:!r||j.status!=='saved',syncLabel:statusText(j,collision&&!r),journalJob14385:j.id,journalIndex14385:i,pendingSync:j.status!=='saved',requestKey:j.id,id:shown,entryNumber:r?.entry_no||proposed,numberConflict:!!(collision||j.numberConflict335)&&!r,dbEntryId:r?.entry_id||null,postingDate:value.date,date:line.line_date||value.date,created_at:created,account:a?.name||'Unknown Account',accountId:line.account_id,accountCode:a?.code,currency:line.currency_code,memo:line.description,generalMemo:value.memo,debit:line.debit,credit:line.credit,fx_rate_lak:line.fx_rate_lak,book_rate_lak:line.book_rate_lak,archived:false})}}
 if(base.length!==JournalModule.entries.length||base.some((row,i)=>row!==JournalModule.entries[i]))JournalModule.entries=base}
function retirementCheckpoint(){return new Map(pending().filter(j=>j.status==='saved'&&j.receipt&&!j.changes.some(op=>op.status!=='saved')).map(j=>[j.id,canonical(j)]))}
async function reconcile(remote,checkpoint=new Map()){const c=context();if(loaded!==identity(c))return;const ids=new Set(remote.map(l=>l.dbEntryId));await mutate(c,list=>{for(const j of list.filter(active)){if(j.status!=='saved'||!j.receipt||j.voucher&&!j.voucherLinked||j.changes.some(op=>op.status!=='saved'))continue;
 // A fresh complete cloud snapshot supersedes already-confirmed device copies.
 // Keep the receipt for recovery, but never resurrect a removed or subsequently edited
 // entry. The checkpoint prevents retiring work confirmed during this download.
 const period=window.yearWindow14333?.state();const matches=j.entries.every((_,i)=>{const value=desired(j,i),r=j.receipt[i],date=value?.date||j.entries[i].date;if(period&&(date<period.from||date>period.to))return false;const lines=remote.filter(l=>l.dbEntryId===r.entry_id);return value?lines.length&&canonical(fromLines(lines))===canonical(storedContent(value)):!ids.has(r.entry_id)});const covered=j.entries.every((v,i)=>{const date=desired(j,i)?.date||v.date;return !period||date>=period.from&&date<=period.to});if(matches||covered&&checkpoint.get(j.id)===canonical(j)){j.retired=true;j.retirementReason143195=matches?'Confirmed in journal':'Superseded by fresh company journal';}}return list});}
function findings(){const result=pending().map(j=>({id:j.id,kind:'journal',periods:[...new Set([...j.entries,...j.changes.map(o=>o.value).filter(Boolean)].map(v=>v.date.slice(0,7)))],critical:['blocked','conflict','uncertain'].includes(j.status),title:j.entries[0]?.memo||'Journal entry',detail:j.message||'Saved on this device. Waiting to synchronize.',status:j.status,job:j}));if(error)result.push({id:'journal-storage14385',kind:'storage',periods:[],critical:true,title:'Journal device storage',detail:error,status:'blocked'});return result}
async function acceptNextNumber(id){
 const c=context();await initialize();assert(c);
 await mutate(c,list=>{const j=list.find(x=>x.id===id&&x.numberConflict335&&!x.receipt);
  if(!j)throw Error('Refresh the journal to review its current status.');
  j.acceptAvailable335=true;j.numberConflict335=false;j.status='pending';delete j.message;return list;});
 requestSync();if(!offline14239.offline())await sync();
}
async function deliver(id){
 const c=context();
 if(navigator.onLine===false||window.offline14239?.canRefresh?.()===false)return;
 try{showCenterStatus('Saving to Supabase…');await offline14239.confirmConnection();assert(c);await sync({targetId:id,delivery:true});assert(c);}
 catch(e){assert(c);window.bookkeepingDelivery516?.retrySoon();}
 const job=ownRows().find(j=>j.id===id);
 if(['blocked','conflict'].includes(job?.status))throw Error(job.message+' Review or cancel this change in Data Check.');
}
async function retryReviewed(id){
 const c=context();await initialize();assert(c);
 if(!canCancel(id))throw Error('Only a rejected journal edit can be retried after review.');
 await offline14239.confirmConnection();assert(c);
 await sync({targetId:id});assert(c);
 const job=ownRows().find(j=>j.id===id);
 if(job&&['blocked','conflict'].includes(job.status))throw Error(job.message||'The database still needs this edit reviewed.');
 if(job?.changes.some(op=>op.status!=='saved'))throw Error('The journal edit is still waiting for database confirmation.');
}
// An edit receipt confirms the write, not the currently displayed journal. Read
// just that entry from the database; never substitute a cached response.
async function readConfirmedEdit548(c,jobId,opId){
 const job=ownRows().find(j=>j.id===jobId),op=job?.changes.find(o=>o.id===opId),ref=op&&job.receipt?.[op.index];
 if(op?.status!=='saved'||!ref?.entry_id)return null;
 const query=c.client.from('journal_entries').select('id,entry_no,created_at,updated_at,transaction_date,memo,cash_slip_ref,status,source,journal_fx_evidence288(entry_updated_at,display_memo,line_kinds),journal_lines(account_id,line_no,line_date,description,currency_code,debit,credit,fx_rate_lak,book_rate_lak,base_debit,base_credit,accounts(id,name,code))').eq('id',ref.entry_id).single().setHeader('x-ojm-database-only','1');
 const result=await offline14239.request(query);assert(c);if(result.error)throw result.error;
 const e=result.data;if(!e||e.id!==ref.entry_id||e.status!=='posted'||!Array.isArray(e.journal_lines)||e.journal_lines.length<2)throw Error('The latest database journal could not be read.');
 const evidence=e.journal_fx_evidence288?.entry_updated_at===e.updated_at?e.journal_fx_evidence288:null;
 const actualRows=e.journal_lines.slice().sort((a,b)=>a.line_no-b.line_no).map(l=>({cashSlipRef:e.cash_slip_ref,fxEvidenceMemo288:evidence?.display_memo||null,fxRateKind288:evidence?.line_kinds?.[l.line_no]||null,created_at:e.created_at,source:e.source,scheduleId:String(e.source||'').startsWith('scheduled:')?String(e.source).slice(10):null,dbEntryId:e.id,id:e.entry_no||ref.entry_no,postingDate:e.transaction_date,date:l.line_date||e.transaction_date,account:l.accounts?.name||AccountingStore.accounts.find(a=>a.id===l.account_id)?.name||'Unknown Account',accountId:l.account_id,accountCode:l.accounts?.code,currency:l.currency_code,memo:l.description||e.memo||'',generalMemo:e.memo||'',debit:Number(l.debit),credit:Number(l.credit),fx_rate_lak:l.fx_rate_lak,book_rate_lak:l.book_rate_lak,base_debit:l.base_debit,base_credit:l.base_credit,editReason:'',archived:false}));
 // The actual server row is authoritative, even where rates were normalized.
 // Keep this row in the durable overlay until a complete fresh download.
 await patch(c,jobId,j=>{const x=j.changes.find(o=>o.id===opId);if(x?.status==='saved')x.verifiedRows548=actualRows;});
 assert(c);window.yearWindow14333?.invalidateMemory?.();
 // Do not let the next rendering pass restore the pre-edit baseline.
 const snapshot=JournalModule.confirmedSnapshot14385||JournalModule.entries.filter(l=>!l.localJournal14385);
 const period=window.yearWindow14333?.state?.();
 if(snapshot.some(l=>l.dbEntryId===e.id)||!period||actualRows.some(l=>l.date>=period.from&&l.date<=period.to))JournalModule.confirmedSnapshot14385=[...snapshot.filter(l=>l.dbEntryId!==e.id),...actualRows];
 return {rows:actualRows,number:e.entry_no||ref.entry_no,matches:canonical(storedContent(fromLines(actualRows)))===canonical(storedContent(op.value))};
}
function deliveryMessage(id,label){const j=ownRows().find(j=>j.id===id);return j?.status==='saved'?label+' saved to Supabase.':label+' retained on this device · Pending connection. It will send automatically when connected.';}
function requestSync(){window.idleSync14341?.request();}
// Compare the fields the person actually entered. A successful post can refresh
// balances or validation state before payloads() is called again; those derived
// changes must not leave an already posted journal in the editor.
function entryFields(){const editor=document.getElementById('journalEntry98');return JSON.stringify({
 date:document.getElementById('jeTransDate')?.value,memo:document.getElementById('jeGeneralMemo')?.value,
 rateKind:window.JournalFX14383?.rateKind?.(),multiple:document.getElementById('jeMultipleDates')?.checked,mode:window.entry1430?.mode,
 rates:[...editor.querySelectorAll('input[data-fx-rate14383]')].map(input=>[input.dataset.fxRate14383,input.value]),
 rows:[...editor.querySelectorAll('#jeLinesBody tr')].map(row=>({account:row.querySelector('.je-line-acc')?.value,
  memo:row.querySelector('.je-line-memo')?.value,debit:row.querySelector('.je-line-dr')?.value,
  date:row.querySelector('.je-line-date')?.value,rate:row.dataset.explicitFx291?row.dataset.fxRate14383:null,
  credits:[...row.querySelectorAll('.je-line-cr')].map(input=>[input.dataset.currency,input.value])}))});}
// Historical slip references are immutable during ordinary journal edits.
function existingSlip(){const id=JournalModule.editingEntryId;if(!id)return '';return editing?.id===id?editing.expected?.cashSlipRef:JournalModule.entries.find(l=>l.id===id)?.cashSlipRef}
function payloads(){const slip=existingSlip();const invalid=document.querySelector('#journalEntry98 .account-search1428:invalid');if(invalid)throw Error('Choose a valid account before posting.');if(window.entry1430?.mode==='single'){entry1430.sync();const error=document.getElementById('simpleRows1430')?.parentElement?.dataset.error;if(error)throw Error(error);}const state=collectLiveJournalGroups();if(state.errors.length)throw Error(state.errors[0]);if(state.differences.length)throw Error('Each currency must balance before posting.');const memo=document.getElementById('jeGeneralMemo').value.trim();if(!memo)throw Error('Enter a general description.');const groups=Object.entries(state.grouped).filter(([,g])=>g.lines.length);if(!groups.length||groups.length>100)throw Error('Provide 1 to 100 posting dates.');return groups.map(([date,g])=>{if(g.lines.length<2||g.lines.some(l=>!l.account?.id))throw Error('Every date needs at least two valid balanced lines.');if(PeriodReview.status(date.slice(0,7))!=='open')throw Error('Only open periods can be saved here.');return {...(slip?{p_cash_slip_ref:slip}:{}),p_transaction_date:date,p_memo:memo,p_prefix:String(ApplicationSettings.accounting?.journalPrefix||businessInitials()||'OJM').trim(),p_digits:Math.max(3,Math.min(9,Number(ApplicationSettings.accounting?.journalDigits)||6)),p_lines:g.lines.map(l=>({line_date:l.line_date||date,account_id:l.account.id,description:l.memo,currency_code:l.currency,debit:Number(l.debit||0),credit:Number(l.credit||0),fx_rate_lak:l.fx_rate_lak,book_rate_lak:l.book_rate_lak,...(l.fx_rate_kind?{fx_rate_kind:l.fx_rate_kind}:{})}))}})}
async function completedPayloads518(entries,exclude=null){
 const chart=AccountingStore.accounts||[],byId=new Map(chart.map(a=>[String(a.id),a]));
 for(const entry of entries){
  const lines=entry.p_lines.map(l=>({account:byId.get(String(l.account_id)),currency:l.currency_code,memo:l.description,debit:l.debit,credit:l.credit,line_date:l.line_date||entry.p_transaction_date,fx_rate_lak:l.fx_rate_lak,book_rate_lak:l.book_rate_lak,fx_rate_kind:l.fx_rate_kind}));
  if(lines.some(l=>!l.account))throw Error('Reselect the journal account and try again.');
  const complete=window.completeDirectForeignJournal518;
  if(complete){const completed=await complete({lines},entry.p_transaction_date,exclude);
   entry.p_lines=completed.map(l=>({line_date:l.line_date||entry.p_transaction_date,account_id:l.account.id,description:l.memo,currency_code:l.currency,debit:l.debit,credit:l.credit,fx_rate_lak:l.fx_rate_lak,book_rate_lak:l.book_rate_lak,...(l.fx_rate_kind?{fx_rate_kind:l.fx_rate_kind}:{})}));}
 }
 return entries;
}

function validateRecovery(j){
 if(!j||typeof j.id!=='string'||!Array.isArray(j.entries)||!j.entries.length||j.entries.length>100||!Array.isArray(j.changes)||j.changes.length>10000)throw Error('Incomplete durable journal recovery.');
 const validShape=v=>v&&/^\d{4}-\d{2}-\d{2}$/.test(v.date)&&typeof v.memo==='string'&&Array.isArray(v.lines)&&v.lines.length>=2&&v.lines.length<=500&&v.lines.every(l=>l.account_id&&l.currency_code&&Number.isFinite(l.debit)&&Number.isFinite(l.credit)&&l.debit>=0&&l.credit>=0&&(l.fx_rate_lak==null||Number.isFinite(l.fx_rate_lak)&&l.fx_rate_lak>0)&&(l.book_rate_lak==null||Number.isFinite(l.book_rate_lak)&&l.book_rate_lak>0));
 if(j.entries.some(v=>!validShape(v)))throw Error('Invalid journal content in recovery file.');
 if(j.payload){if(j.payload.p_request_key!==j.id||canonical((j.payload.p_entries||[j.payload]).map(content))!==canonical(j.entries.map(storedContent)))throw Error('Journal recovery payload does not match its original content.');}
 else if(!Array.isArray(j.receipt)||j.receipt.length!==j.entries.length||j.receipt.some(r=>!r.entry_id||!r.entry_no))throw Error('Original database entry reference required.');
 const ids=new Set();for(const op of j.changes){if(!op.id||ids.has(op.id)||!Number.isInteger(op.index)||op.index<0||op.index>=j.entries.length||!['revise','void'].includes(op.kind)||!validShape(op.expected)||op.kind==='revise'&&!validShape(op.value)||!op.reason)throw Error('Invalid journal change in recovery file.');ids.add(op.id);}return j;
}
async function verifyRecovery(j){validateRecovery(j);const c=context();assert(c);if(offline14239.offline())throw Error('Connect to verify journal recovery.');let receipts=j.receipt;
 if(j.payload){const data=await call(c,'journal_receipt14228',{p_request_key:j.id});const {p_request_key,...single}=j.payload;if(!data||canonical(data.payload)!==canonical(j.payload.p_entries||[single]))return false;receipts=receipt(data.result,j.entries.length);}
 for(const op of j.changes){
  const r=receipts?.[op.index];if(!r)return false;
  const data=await call(c,'journal_change_receipt14385',{p_request_key:op.id});
  if(!data?.payload)return false;
  const expected={entry_id:r.entry_id,kind:op.kind,reason:op.reason,expected:op.expected,value:op.value};
  if(data.payload.reason_hash377){
   const bytes=new TextEncoder().encode(op.id+':'+op.reason);
   const hash=await crypto.subtle.digest('SHA-256',bytes);
   expected.reason_hash377=Array.from(new Uint8Array(hash),byte=>byte.toString(16).padStart(2,'0')).join('');
   delete expected.reason;
  }
  if(canonical(data.payload)!==canonical(expected))return false;
 }
 if(j.voucher&&!j.voucherLinked)return false;return true;
}
async function restoreRecovery(job){validateRecovery(job);const c=context();await initialize();assert(c);await mutate(c,list=>{const old=list.find(j=>j.id===job.id);if(old)return list;const j=clone(job);j.retired=false;j.status='pending';j.changes.forEach(op=>{op.status='pending';delete op.receipt});if(j.payload){if(j.receipt)j.localNumbers335=j.receipt.map(r=>r.entry_no);j.receipt=null;}j.voucherLinked=false;list.push(j);return assignNumbers(list)});project();}

function ready(){
 // Bookkeeping delivery owns reconnection and bounded retries.
 const oldSubmit=window.submitJournalEntry;
 window.submitJournalEntry=async function(){if(liveProfile?.role!=='admin'&&!livePermission?.can_post_directly||JournalModule.editingEntryId||pendingWorkspacePostJournalId||pendingWorkspacePostOwnerId||PeriodReview.pendingAdjustment||window.personalJournal1437?.active||window.workflow136?.state.adjustmentReview||document.getElementById('btnPostJournal')?.dataset.payroll1429)return oldSubmit();if(submitting)return;const c=context();submitting=true;try{if(!access113.can('journal','post'))throw Error('Journal posting permission required.');const entries=payloads();
 const budgetKey=window.BudgetUtilizationJournal?.postingKey(entries);
 if(window.workflow136?.state.sessions.some(s=>entries.some(p=>p.p_transaction_date.slice(0,7)===String(s.month).slice(0,7)))){
  if(budgetKey)throw Error('Choose an open posting date for the utilization summary.');
  return await oldSubmit();
 }
 await completedPayloads518(entries);assert(c);
 const saved=canonical(entries),payload={p_request_key:budgetKey||crypto.randomUUID(),...(entries.length===1?entries[0]:{p_entries:entries})};
 const editor=document.getElementById('journalEntry98'),originalFields=entryFields();
 let edited=false;
 const onEdit=event=>{if(event.isTrusted)edited=true;};
 editor.addEventListener('input',onEdit,true);
 editor.addEventListener('change',onEdit,true);
 try{
  foreground.add(payload.p_request_key);
  await create(payload,{live:window.offline14239?.canRefresh?.()!==false&&navigator.onLine!==false});assert(c);
  await deliver(payload.p_request_key);assert(c);
  // The queue refresh can recalculate suggested book rates while an unchanged report is saving.
  let same=false;
  try{
   const current=payloads();
   {
    same=canonical(current)===saved;
    if(!same&&!edited&&(!budgetKey||window.BudgetUtilizationJournal?.postingKey(current)===budgetKey)){
     // A device save changes the carrying balance. Automatic account book rates
     // may be recalculated before the original editor is cleared; that does not
     // represent a new transaction. Keep real input edits and all entered FX
     // rates in the comparison so an altered draft is never discarded.
     const reviewed=e=>e.map(p=>({...p,p_lines:p.p_lines.filter(l=>!window.JournalCompletion258?.technical(AccountingStore.accounts.find(a=>String(a.id)===String(l.account_id)))).map(({book_rate_lak,...l})=>l)}));
     same=canonical(reviewed(current))===canonical(reviewed(entries));
    }
   }
  }catch{}
  // The payload comparison can fail after a confirmed post because refreshed
  // rates or period validation changed. Clear if the entered fields still match
  // and no actual input occurred while the request was in flight.
  if(!edited&&editor.isConnected&&(same||entryFields()===originalFields))clearJournalEntry();
 }finally{foreground.delete(payload.p_request_key);editor.removeEventListener('input',onEdit,true);editor.removeEventListener('change',onEdit,true);}
 window.JournalUndo143103?.reset();paintJournal();
 showCenterStatus(deliveryMessage(payload.p_request_key,'Entry'));
 }catch(e){if(valid(c))showAppNotification('Journal save needs attention',e.message+' Your editor is retained.',true)}finally{submitting=false}};
 const oldEdit=window.loadEntryForEdit;window.loadEntryForEdit=async function(id){const c=context(),lines=JournalModule.entries.filter(l=>l.id===id),expected=lines.length?fromLines(lines):null;const result=await oldEdit(id);if(valid(c)&&JournalModule.editingEntryId===id){editing={id,expected,lines:clone(lines),context:c};}return result};
 const oldConfirm=window.confirmEntryOverride;
 window.confirmEntryOverride=async function(){
  const id=JournalModule.editingEntryId,lines=JournalModule.entries.filter(l=>l.id===id);
  if(!lines.length){showAppNotification('Edit not saved','The original journal is no longer visible. Reopen the entry before editing.',true);return;}
  if(window.workflow136?.state.sessions.some(s=>String(s.month).slice(0,7)===lines[0].date.slice(0,7)))return oldConfirm();
  if(submitting){showCenterStatus('This journal save is already in progress.');return;}
  const c=context(),opened=editing,editor=document.getElementById('journalEntry98');
  let edited=false,jobId,opId,confirmed=false,readback=null,readError=false;
  // Record user input before async validation or delivery. Automatically
  // recalculated BRs and derived validation results must not retain a saved form.
  const onEdit=e=>{if(e.isTrusted)edited=true;};
  const sameEditor=()=>valid(c)&&editor.isConnected&&editing===opened&&JournalModule.editingEntryId===id;
  const amountField=value=>value==null||value.trim()===''?'':Number(value.replace(/,/g,''));
  const userFields=()=>JSON.stringify({date:document.getElementById('jeTransDate')?.value,memo:document.getElementById('jeGeneralMemo')?.value,multiple:document.getElementById('jeMultipleDates')?.checked,mode:window.entry1430?.mode,
   rows:[...editor.querySelectorAll('#jeLinesBody tr')].map(r=>[r.querySelector('.je-line-acc')?.value,r.querySelector('.je-line-memo')?.value,amountField(r.querySelector('.je-line-dr')?.value),r.querySelector('.je-line-date')?.value,[...r.querySelectorAll('.je-line-cr')].map(n=>[n.dataset.currency,amountField(n.value)])])});
  submitting=true;editor.addEventListener('input',onEdit,true);editor.addEventListener('change',onEdit,true);
  try{
   if(!opened||opened.id!==id||!valid(opened.context))throw Error('Reopen the entry before saving this edit.');
   const entries=payloads();if(entries.length!==1)throw Error('An edit must have one transaction date.');
   const original=userFields();
   await completedPayloads518(entries,lines[0].dbEntryId);assert(c);
   if(!sameEditor()||edited||userFields()!==original)throw Error('The editor changed while checking the entry. Review and update again.');
   const target=locate(opened.lines);jobId=target?.id||'remote:'+opened.lines[0].dbEntryId;
   foreground.add(jobId);
   try{
    opId=await change(opened.lines,'revise',content(entries[0]),journalEditReason(),opened.expected);assert(c);
    await deliver(jobId);assert(c);
    confirmed=ownRows().find(j=>j.id===jobId)?.changes.find(o=>o.id===opId)?.status==='saved';
    if(confirmed){try{readback=await readConfirmedEdit548(c,jobId,opId);assert(c);}catch(e){assert(c);readError=true;}}
   }finally{foreground.delete(jobId);}
   assert(c);project();
   // Never compare newly calculated financial payloads with the saved payload.
   // The raw entry fields and original editor identity determine whether it is
   // safe to clear. Keep genuine newer edits or a different open journal.
   const editorStillOpen=sameEditor(),clear=editorStillOpen&&!edited&&userFields()===original;
   if(clear){clearJournalEntry();editing=null;window.JournalUndo143103?.reset();window.drafts1427?.flush?.();}
   else if(editorStillOpen){
    const latest=JournalModule.entries.filter(l=>l.id===id||l.dbEntryId===opened.lines[0].dbEntryId&&opened.lines[0].dbEntryId);
    if(latest.length)editing={id,expected:fromLines(latest),lines:clone(latest),context:c};
   }
   window.preparedViews14340?.invalidate?.();paintJournal();refreshAllTables();
   const label=readback?.number||id;
   if(confirmed)showCenterStatus('Entry '+label+' updated in Supabase.'+(readError?' Latest database read failed; the confirmed revision is displayed.':readback&&!readback.matches?' The latest database version is displayed.':'')+(!clear&&editorStillOpen?' Newer editor changes are retained.':!clear?' The open editor was left unchanged.':''));
   else showCenterStatus('Edit to '+label+' saved on this device; pending database confirmation.'+(!clear?' Current editor retained.':''));
  }catch(e){
   if(valid(c)){if(confirmed)showAppNotification('Edit saved in Supabase','The refresh or editor reset could not finish: '+(e.message||e)+'. Your confirmed update has not been lost; use Sync Now to refresh.',true);
   else showAppNotification('Edit retained',e.message||String(e),true);}
  }finally{editor.removeEventListener('input',onEdit,true);editor.removeEventListener('change',onEdit,true);submitting=false;}
 };

 const oldVoid=window.voidLiveJournalEntry;window.voidLiveJournalEntry=function(dbId,id){const lines=JournalModule.entries.filter(l=>l.id===id);if(!lines.some(l=>l.localJournal14385))return oldVoid(dbId,id);pendingVoidTransaction={dbId,entryNo:id,actor:actor(),client:ojmDb};document.getElementById('voidTransactionCaption').textContent='The void is sent directly to Supabase. If the connection is unavailable, it is retained for automatic delivery.';document.getElementById('voidTransactionReason').value='';document.getElementById('voidTransactionError').textContent='';openModal('modalVoidTransaction')};
 const oldVoidConfirm=window.confirmVoidTransaction;window.confirmVoidTransaction=async function(){const p=pendingVoidTransaction;if(!p||p.busy)return;const lines=JournalModule.entries.filter(l=>l.id===p.entryNo);if(!lines.length)return oldVoidConfirm();if(window.workflow136?.state.sessions.some(s=>String(s.month).slice(0,7)===lines[0].date.slice(0,7)))return oldVoidConfirm();const c=context();if(p.actor!==c.actor||p.client!==c.client)return; p.busy=true;try{if(PeriodReview.status(lines[0].date.slice(0,7))!=='open')throw Error('Reopen the period before voiding.');const target=locate(lines),jobId=target?.id||'remote:'+lines[0].dbEntryId;foreground.add(jobId);try{await change(lines,'void',null,document.getElementById('voidTransactionReason').value);assert(c);await deliver(jobId);assert(c);}finally{foreground.delete(jobId);}closeVoidTransactionModal();project();refreshAllTables();showCenterStatus(deliveryMessage(jobId,'Void'));if(ownRows().find(j=>j.id===jobId)?.status==='saved'){await loadTransactionAudit();await window.entryNumber14257?.refresh(true);}}catch(e){if(valid(c))document.getElementById('voidTransactionError').textContent=e.message}finally{p.busy=false}};
 const oldProfile=window.loadLiveProfile;window.loadLiveProfile=async function(...args){const r=await oldProfile.apply(this,args);await initialize();await window.offlineAudit143174?.initialize();project();return r};
 const oldRefresh=window.refreshAllTables;window.refreshAllTables=function(...args){project();return oldRefresh.apply(this,args)};
 window.addEventListener('storage',event=>{
  if(actor()&&(event.key===null||event.key===localFirst14333.queueSignal(name)))refreshDevice(true).catch(()=>{});
 });
 // Earlier releases broadcast local work. Honor genuine changes from an older open tab.
 try{const channel=new BroadcastChannel('ojm-journal14385');channel.onmessage=e=>{
  if(e.data===identity(context()))refreshDevice(true).catch(()=>{});
 };}catch{}

}
async function refreshDevice(onlyChanges=false){
 const c=context();if(!c.actor)return;
 const previous=ownRows();await initialize();
 const latest=await read(c);
 if(onlyChanges&&JSON.stringify(previous)===JSON.stringify(latest))return;
 rows=latest;loaded=identity(c);paintJournal();
}
window.journalDurable14385={deliver,retryReviewed,deliveryMessage,canCancel,cancelRejected,creationTimesByReceipt,acceptNextNumber,payloads,validateRecovery,verifyRecovery,restoreRecovery,acknowledgeFinalDeletion,initialize,create,change,sync,project,reconcile,retirementCheckpoint,findings,pending,content,fromLines,refreshDevice,get running(){return !!flight}};
if(document.readyState==='loading')window.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();
