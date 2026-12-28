/* Durable device work. Server permissions, version checks and posting receipts remain authoritative. */
(()=>{'use strict';
const actor=()=>typeof liveProfile==='undefined'?'':liveProfile?.id||'';
function assertActor(id){if(actor()!==id)throw Error('Account changed while completing device work. Reopen the workspace.')}
const scope=()=>String(window.OJM_SUPABASE_URL||location.origin);
const key=(id,name)=>scope()+((name.startsWith('snapshot:')||name==='journal-outbox14385')?(window.accountingReset143108?.suffix()||''):'')+':'+id+':'+name;
const canonical=v=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort(([a],[b])=>a.localeCompare(b))):x);
let database,owner='',jobs=[],error='',errorKind='',notice='',running=false,refreshTimer,readyJob,workWindow='',syncChain=null;
const tableNames={employees:'payroll_employees',leaves:'payroll_leave_records',runs:'payroll_runs',reports:'operational_reports',documents:'company_documents105'};
const budgetFlights=new Map(),sendingBudget=new Set();
const isBookkeeping=(kind,data)=>kind==='reports'&&data?.kind==='finance';
const isBudget=(kind,data)=>kind==='reports'&&data?.kind==='finance'&&data.mode==='utilization';
function budgetSave(recordId){
 const job=[...jobs].reverse().find(j=>j.actor===actor()&&j.row.id===recordId&&isBudget(j.kind,j.row.data)&&j.status!=='resolved');
 if(!job)return null;
 const confirmed=job.status==='synced'&&matchesSaveReceipt(job,job.receipt),finalizing=job.row.data.status==='finalized';
 const sending=sendingBudget.has(job.actor+':'+job.id),failed=['uncertain','blocked','conflict'].includes(job.status);
 const status=confirmed?(finalizing?'Finalized':'Saved'):sending?(finalizing?'Finalizing…':'Saving…'):failed?(finalizing?'Finalization needs retry':'Save needs retry'):navigator.onLine===false?'Waiting for connection':'Waiting to send';
 return {job:structuredClone(job),confirmed,finalizing,sending,failed,status,
  detail:confirmed?'Confirmed by the database.':sending?'Your copy is saved on this device. You can continue working.':job.message||'Your copy is saved on this device. It will send automatically when connected; rejected changes need review.'};
}
function budgetNotices(){
 const ids=[...new Set(jobs.filter(j=>j.actor===actor()&&isBudget(j.kind,j.row.data)&&!j.retired14333&&j.status!=='resolved'&&(j.status!=='synced'||j.budgetNotify472)).map(j=>j.row.id))];
 return ids.map(id=>{
  const s=budgetSave(id),d=s.job.row.data,month=window.syncRecords284?.month(d.budgetMonth290||d.date)||d.budgetMonth290||d.date||'';
  return {noticeId:'budget-save:'+id,groupKey:'budget-save:'+id,type:'Fund utilization',title:[month,d.purpose,s.status].filter(Boolean).join(' · '),detail:s.detail,
   target:'transactions-budget14313',budgetReportId:id,actionLabel:s.confirmed?'Open report':'Open report / Retry',critical:s.failed,persistent:!s.confirmed};
 });
}
// One delivery per explicit action; Bookkeeping owns event-driven recovery.
function deliverBudget(jobId,{retrySave=false}={}){
 const id=actor(),client=ojmDb,k=id+':'+jobId;
 if(budgetFlights.has(k))return budgetFlights.get(k);
 sendingBudget.add(k);changed();
 const task=Promise.resolve().then(()=>{assertActor(id);if(client!==ojmDb)throw Error('Connection changed before saving.');return retrySave?retry(jobId):sync({targetId:jobId});}).then(async()=>{
  if(actor()!==id||client!==ojmDb)return;
  const job=jobs.find(j=>j.id===jobId);
  if(job?.status==='pending')await updateJob(id,jobId,{status:'uncertain',message:'This save is waiting for an earlier saved request or connection. Retry it, or review the related request in Data Check.'});
 }).catch(async e=>{
  if(actor()!==id||client!==ojmDb)return;
  const job=jobs.find(j=>j.id===jobId);
  if(job&&!['synced','resolved','blocked','conflict'].includes(job.status))await updateJob(id,jobId,{status:transient(e)?'uncertain':'blocked',message:e.message||'Save interrupted. Retry this saved request.'});
 }).catch(()=>{}).finally(()=>{budgetFlights.delete(k);sendingBudget.delete(k);if(actor()===id)changed();});
 budgetFlights.set(k,task);return task;
}
async function retryBudget(recordId){
 const id=actor();await initialize();assertActor(id);
 if(liveProfile?.role!=='admin'||window.workspaceRequest138?.target)throw Error('Return to your own administrator workspace before retrying.');
 const s=budgetSave(recordId);if(!s)throw Error('This saved request is no longer available.');
 if(s.confirmed||s.sending)return;
 if(navigator.onLine===false)throw Error('Reconnect before retrying. Your saved copy is retained.');
 return deliverBudget(s.job.id,{retrySave:true});
}
async function sendBudget(client,job){
 const controller=new AbortController();let timer;
 try{
  const send=async()=>{
   // Preserve the existing duplicate-linked-report check, but outside the editor's wait.
   if(job.baseVersion===null&&job.row.data.requestId14316){
    let lookup=client.from('operational_reports').select('id').eq('budget_request_id14316',job.row.data.requestId14316)
     .eq('data->>kind','finance').eq('data->>mode','utilization').neq('id',job.row.id).limit(1);
    if(lookup.setHeader)lookup=lookup.setHeader('x-ojm-database-only','1');
    if(lookup.abortSignal)lookup=lookup.abortSignal(controller.signal);
    const found=await lookup;if(found.error)throw found.error;
    if(found.data?.length)throw Object.assign(Error('This budget request already has a utilization report. Open Budget Requests to review the existing report.'),{code:'LOCAL_CONFLICT'});
   }
   if(controller.signal.aborted)throw Object.assign(Error('Save interrupted. Retry the retained request.'),{code:'TIMEOUT_BUDGET'});
   assertActor(job.actor);if(client!==ojmDb||window.workspaceRequest138?.target)throw Error('Workspace or connection changed before saving.');
   let request=client.rpc('save_budget_utilization',{p_report:job.row.id,p_base_version:job.baseVersion,p_data:job.row.data});
   if(request.setHeader)request=request.setHeader('x-ojm-database-only','1');
   if(request.abortSignal)request=request.abortSignal(controller.signal);
   return await request;
  };
  return await Promise.race([send(),new Promise((_,reject)=>{timer=setTimeout(()=>{
   reject(Object.assign(Error('Database confirmation timed out. Retry this saved request; its original reference is retained.'),{code:'TIMEOUT_BUDGET'}));controller.abort();
  },30000);})]);
 }finally{clearTimeout(timer);}
}
function db(){return database??=new Promise((resolve,reject)=>{let done=false;const r=indexedDB.open('ojm-local14333',1),fail=e=>{if(done)return;done=true;clearTimeout(timer);reject(e)},timer=setTimeout(()=>fail(Error('Device storage could not open within 8 seconds.')),8000);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('state'))r.result.createObjectStore('state')};r.onsuccess=()=>{if(done){r.result.close();return}done=true;clearTimeout(timer);r.result.onversionchange=()=>{r.result.close();database=null};resolve(r.result)};r.onerror=r.onblocked=()=>fail(r.error||Error('Device storage blocked.'))}).catch(e=>{database=null;throw e})}
async function edit(id,name,update){
 const storageKey=key(id,name),d=await db();
 return new Promise((resolve,reject)=>{
  const tx=d.transaction('state',update?'readwrite':'readonly'),store=tx.objectStore('state'),request=store.get(storageKey);
  const notify=update&&(name==='outbox'||name==='journal-outbox14385');
  let value,didChange=false;
  const timer=setTimeout(()=>{try{tx.abort()}catch{}reject(Error('Device storage did not finish. Your editor is retained.'))},10000);
  request.onsuccess=()=>{
   try{
    const label='ojm-local14333:'+storageKey;
    value=window.deviceVault14334?deviceVault14334.unpack(request.result,label):request.result;
    if(name==='outbox'&&Array.isArray(value))value=value.filter(j=>window.accountingReset143108?.keepJob(j)!==false);
    if(!update)return;
    const before=notify?JSON.stringify(value):null;
    value=update(value);
    didChange=notify&&JSON.stringify(value)!==before;
    store.put(window.deviceVault14334?deviceVault14334.pack(value,label):value,storageKey);
   }catch(e){tx.abort();reject(e)}
  };
  tx.oncomplete=()=>{
   clearTimeout(timer);
   if(didChange&&actor()===id){
    // Other tabs reread committed device work. Never put journal data in the signal.
    try{localStorage.setItem(storageKey+':changed',crypto.randomUUID())}catch{}
   }
   resolve(value);
  };
  tx.onabort=tx.onerror=()=>{clearTimeout(timer);reject(tx.error||Error('Device storage could not save.'))};
 });
}
const mainPrefix=id=>'ojm-main14333:'+scope()+(window.accountingReset143108?.suffix()||'')+':'+id+':';
function mainSave(job,id=actor()){const k=mainPrefix(id)+job.id,prior=JSON.parse(localStorage.getItem(k)||'null');if(prior?.done14333)return prior;if(prior?.payload&&canonical(prior.payload)!==canonical(job.payload))throw Error('This posting reference already belongs to different data.');const saved={...job,...(prior?.receipt&&!job.receipt?{receipt:prior.receipt}: {})};localStorage.setItem(k,JSON.stringify(saved));return saved}
function mainFinish(id,ref){const k=mainPrefix(id)+ref,prior=JSON.parse(localStorage.getItem(k)||'null');if(prior)localStorage.setItem(k,JSON.stringify({...prior,done14333:true}));}
function mainLoad(id=actor()){const legacy='ojm_pending_posts99_'+id;const old=window.accountingReset143108?.enabled()?[]:JSON.parse(localStorage.getItem(legacy)||'[]');for(const j of old)mainSave(j,id);if(old.length)localStorage.removeItem(legacy);const list=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k.startsWith(mainPrefix(id)))continue;const row=JSON.parse(localStorage.getItem(k));if(!row.done14333)list.push(row)}return list}
function changed(){window.dispatchEvent(new Event('local-work14333'));window.offline14239?.changed();window.refreshNotices1443?.()}
async function initialize(){const id=actor();if(!id)return;if(owner===id&&readyJob)return readyJob;if(owner!==id){error='';errorKind='';}owner=id;jobs=[];readyJob=edit(id,'outbox').then(async rows=>{if(rows&&!Array.isArray(rows))throw Error('The device save queue is unreadable. Keep the browser data for recovery.');if(actor()===id){jobs=rows||[];await verifyConfirmedCopies(id);assertActor(id);changed()}}).catch(e=>{if(actor()===id){readyJob=null;error=e.message;errorKind='read';changed();}throw e});return readyJob}
async function updateJob(id,op,patch){const list=await edit(id,'outbox',rows=>(rows||[]).map(j=>j.id===op?{...j,...patch}:j));if(actor()===id){jobs=list;changed()}return list}
// A matching Supabase response is the server confirmation. Read its durable local
// copy back before marking verification complete; keep it as the offline overlay
// until a later refreshed snapshot includes this version. No full sync is needed.
function matchesSaveReceipt(job,receipt){
 return !!receipt&&receipt.id===job.row.id&&Number(receipt.version)===Number(job.row.version)
  &&canonical(receipt.data)===canonical(job.row.data)
  &&(job.kind!=='runs'||['period_start','period_end','status'].every(k=>receipt[k]===job.row[k]));
}
async function verifyConfirmedCopies(id){
 if(!jobs.some(j=>j.status==='synced'&&!j.retired14333&&!j.deviceVerified143464))return;
 const client=ojmDb;
 const current=()=>{assertActor(id);if(client!==ojmDb)throw Error('Connection changed while verifying the saved device copy.');};
 const stored=await edit(id,'outbox');current();
 const confirmed=new Map((stored||[]).filter(j=>j.actor===id&&j.status==='synced'&&!j.retired14333&&!j.deviceVerified143464&&matchesSaveReceipt(j,j.receipt)).map(j=>[j.id,j]));
 if(!confirmed.size)return;
 const verified=await edit(id,'outbox',rows=>{
  current();return (rows||[]).map(j=>{
   const prior=confirmed.get(j.id);
   return prior&&j.status==='synced'&&canonical(j.row)===canonical(prior.row)&&canonical(j.receipt)===canonical(prior.receipt)
    ?{...j,deviceVerified143464:true}:j;
  });
 });
 current();jobs=verified;if(errorKind==='verification'){error='';errorKind='';}
}
const unresolved=()=>jobs.filter(j=>!['synced','resolved'].includes(j.status));
function latestRows(kind,rows){const map=new Map((rows||[]).map(r=>[r.id,r]));for(const j of jobs.filter(j=>j.kind===kind&&j.status!=='resolved'&&!j.retired14333)){const existing=map.get(j.row.id);if(j.status==='synced'){if(!existing||Number(existing.version)<j.row.version||existing._pending14333&&Number(existing.version)===j.row.version)map.set(j.row.id,j.receipt||j.row)}else map.set(j.row.id,{...j.row,_pending14333:true})}return [...map.values()]}
function applyWork(){if(typeof Work82==='undefined'||Work82.owner!==actor())return;for(const kind of Object.keys(tableNames))Work82[kind]=latestRows(kind,Work82[kind]);if(Work82.runRecord){const row=Work82.runs.find(r=>r.id===Work82.runRecord.id);if(row&&row.version===Work82.runRecord.version)Work82.runRecord=row}}
function backgroundRecord(kind,data){
 if(kind==='reports'&&data.kind==='finance'&&data.mode==='utilization')return false;
 if(kind==='runs')return data.status==='draft';
 if(kind==='leaves')return !['approved','cancelled','rejected'].includes(data.status);
 if(kind==='reports')return !data.sharedSnapshot14313&&!['finalized','approved','submitted'].includes(data.status);
 return kind==='employees'||kind==='documents';
}
async function saveWork(kind,data,record,payload,{createId}={}){const id=actor(),client=ojmDb;const current=()=>{assertActor(id);if(ojmDb!==client)throw Error('Connection changed while saving. Reopen the workspace.')};await initialize();current();if(!id||liveProfile.role!=='admin'||window.workspaceRequest138?.target)throw Error('Return to your own administrator workspace before saving.');const rowId=record?.id||createId||crypto.randomUUID(),at=new Date().toISOString();
 let job={id:crypto.randomUUID(),actor:id,kind,table:tableNames[kind],row:{...(record||{}),...structuredClone(payload),id:rowId,created_at:record?.created_at||at,updated_at:at,updated_by:id},baseVersion:record?Number(record.version):null,status:'pending',created:at,...(isBudget(kind,data)?{budgetNotify472:true}:{})};
 if(!job.table||!Number.isInteger(job.row.version)||job.row.version<1)throw Error('The record version is invalid. Reload before saving.');
 let saved;
 try{const list=await edit(id,'outbox',rows=>{rows||=[];
  // A retry of unconfirmed identical intent must keep its original UUID/version.
  const retry=[...rows].reverse().find(j=>j.kind===kind&&!['synced','resolved'].includes(j.status)&&j.baseVersion===job.baseVersion&&(record||createId?j.row.id===rowId:kind==='runs'&&payload.status==='finalized')&&Object.keys(payload).every(k=>canonical(j.row[k])===canonical(payload[k])));
  if(retry){job=retry;return rows;}
  if(!record&&kind==='runs'&&payload.status==='finalized'&&rows.some(j=>j.kind==='runs'&&j.baseVersion===null&&j.row.data?.month===data.month&&!['synced','resolved'].includes(j.status)))throw Error('This payroll has an earlier unconfirmed save. Confirm or resolve it in Data Checking before saving changed figures. Your editor is retained.');
  const previous=[...rows].reverse().find(j=>j.row.id===rowId&&!['synced','resolved'].includes(j.status));if(previous&&previous.row.version!==job.baseVersion)throw Error('Another tab changed this device record. Reload before saving.');if(previous&&isBudget(kind,data)&&previous.row.data.status==='finalized')throw Error('Finalization is awaiting confirmation. Open the report notification to retry the saved request.');return [...rows,job]});current();jobs=list;saved={...structuredClone(job.row),_pending14333:true};Work82[kind]=[saved,...(Work82[kind]||[]).filter(r=>r.id!==job.row.id)];error='';errorKind='';changed();if(!isBookkeeping(kind,data))schedule();
 }catch(e){if(actor()===id){error=e.message;errorKind='write';changed()}throw e}
 // Explicit saves attempt their own upload now; offline recovery keeps the existing contract.
 if(isBookkeeping(kind,data)){
  if(navigator.onLine!==false&&window.offline14239?.canRefresh?.()!==false){
   try{await window.offline14239?.confirmConnection();current();await (isBudget(kind,data)?deliverBudget(job.id):sync({targetId:job.id}));current();}catch(e){current();window.bookkeepingDelivery516?.retrySoon();}
  }
  const confirmed=jobs.find(j=>j.id===job.id);
  if(confirmed?.status==='synced'&&confirmed.receipt)return confirmed.receipt;
  if(['blocked','conflict'].includes(confirmed?.status))return saved;
  window.bookkeepingDelivery516?.retrySoon();return saved;
 }
 if(navigator.onLine!==false&&(window.offline14239?.onlineFirst?.()?window.offline14239.canRefresh():!window.offline14239?.offline())){const upload=sync({targetId:job.id,draftsOnly:backgroundRecord(kind,data)});if(backgroundRecord(kind,data)&&!window.offline14239?.onlineFirst?.()){void upload.catch(()=>{});return saved;}await upload;current();const confirmed=jobs.find(j=>j.id===job.id);if(confirmed?.status==='synced'&&confirmed.receipt)return confirmed.receipt;if(window.offline14239?.onlineFirst?.()&&['pending','uncertain'].includes(confirmed?.status))window.bookkeepingDelivery516?.retrySoon();}
 return saved;
}
function transient(e){return !e.code||/^(NETWORK|TIMEOUT|OFFLINE|DATABASE_REQUIRED)/.test(e.code)||/fetch|network|timeout|connection/i.test(e.message||'')||Number(e.status)>=500}
function depends283(earlier,later){return earlier.row.id===later.row.id||later.kind==='reports'&&later.row.data.requestId14316===earlier.row.id||later.kind==='runs'&&['employees','leaves'].includes(earlier.kind)}
function selected283(rows,targetId){if(!targetId)return new Set(rows.map(j=>j.id));const selected=new Set([targetId]);for(let i=rows.length-1;i>=0;i--){if(!selected.has(rows[i].id))continue;for(let k=0;k<i;k++)if(!['synced','resolved'].includes(rows[k].status)&&depends283(rows[k],rows[i]))selected.add(rows[k].id)}return selected}
function sync(options={}){const id=actor(),client=ojmDb;if(options.automatic&&syncChain)return syncChain;const next=(syncChain||Promise.resolve()).catch(()=>{}).then(()=>{assertActor(id);if(ojmDb!==client)throw Error('Connection changed before synchronization.');return syncOnce283(options)});syncChain=next;next.finally(()=>{if(syncChain===next)syncChain=null}).catch(()=>{});return next}
async function syncOnce283({automatic=false,targetId=null,draftsOnly=false,bookkeepingOnly=false,nonBookkeepingOnly=false,dataGroup=null}={}){const id=actor(),client=ojmDb,current=()=>{assertActor(id);if(ojmDb!==client)throw Error('Connection changed during synchronization.')};await initialize();current();if(!id||navigator.onLine===false||window.workspaceRequest138?.target)return;if(automatic&&!jobs.some(j=>['pending','uncertain'].includes(j.status)))return;const execute=async()=>{current();running=true;changed();try{const rows=await edit(id,'outbox');current();jobs=rows||[];
 const selected=selected283(jobs,targetId);
 const group=j=>j.kind==='reports'?(isBookkeeping(j.kind,j.row.data)?'finance':'reports'):j.kind==='documents'?'documents':['employees','leaves','runs'].includes(j.kind)?'workforce':null;
 for(const j of jobs.filter(j=>selected.has(j.id)&&(!dataGroup||group(j)===dataGroup)&&(!draftsOnly||!isBookkeeping(j.kind,j.row.data)&&backgroundRecord(j.kind,j.row.data))&&(!bookkeepingOnly||isBookkeeping(j.kind,j.row.data))&&(!nonBookkeepingOnly||!isBookkeeping(j.kind,j.row.data))&&['pending','uncertain'].includes(j.status))){if(actor()!==id||ojmDb!==client||window.workspaceRequest138?.target||navigator.onLine===false||automatic&&window.idleSync14341&&!idleSync14341.allowed())break;
 // Saved queue order is authoritative: timestamps can tie or move backwards.
 // A failed parent or earlier employee/leave must be reviewed before dependent payroll.
 const position=jobs.findIndex(p=>p.id===j.id);
 if(jobs.slice(0,position).some(p=>!['synced','resolved'].includes(p.status)&&depends283(p,j)))continue;
 try{
 const same=r=>matchesSaveReceipt(j,r);let saved;
 if(j.kind==='reports'&&j.row.data.kind==='finance'&&j.row.data.mode==='utilization'){
  const result=await sendBudget(client,j);current();
  if(result.error)throw Object.assign(Error(result.error.message),result.error,{code:['40001','23505'].includes(result.error.code)?'LOCAL_CONFLICT':result.error.code});
  saved=result.data;
  if(!same(saved))throw Object.assign(Error('The save receipt was not confirmed. The original reference is retained.'),{code:'NETWORK_RECEIPT'});
 }else{
 const read=client.from(j.table).select('*').eq('id',j.row.id);
 const lookup=await (read.setHeader?read.setHeader('x-ojm-database-only','1'):read).maybeSingle();current();if(lookup.error)throw lookup.error;const remote=lookup.data;
 saved=remote;
 if(!same(remote)){
  if(j.baseVersion===null&&remote||j.baseVersion!==null&&(!remote||Number(remote.version)!==j.baseVersion))throw Object.assign(Error('This record changed in another session. Both versions are retained; review before retrying.'),{code:'LOCAL_CONFLICT'});
  const payload={data:j.row.data,version:j.row.version};if(j.kind==='runs')Object.assign(payload,{period_start:j.row.period_start,period_end:j.row.period_end,status:j.row.status});
  const req=j.baseVersion===null?client.from(j.table).insert({...payload,id:j.row.id}):client.from(j.table).update(payload).eq('id',j.row.id).eq('version',j.baseVersion);
  const response=await req.select('*');current();if(response.error)throw response.error;saved=response.data?.[0];if(!same(saved))throw Object.assign(Error('The save receipt was not confirmed. The original reference is retained.'),{code:'NETWORK_RECEIPT'});
 }
 }
 await updateJob(id,j.id,{status:'synced',receipt:saved,syncedAt:new Date().toISOString(),deviceVerified143464:false});if(actor()!==id)break;
 window.dispatchEvent(Object.assign(new Event('record-confirmed421'),{detail:{actor:id,kind:j.kind,id:saved.id,version:saved.version}}));
 const currentRecord=Work82[j.kind]?.find(r=>r.id===saved.id);if(currentRecord&&currentRecord.version===saved.version){Work82[j.kind]=Work82[j.kind].map(r=>r.id===saved.id?saved:r);for(const name of ['runRecord','reportRecord','employee'])if(Work82[name]?.id===saved.id&&Work82[name].version===saved.version)Work82[name]=saved;}
 }catch(e){current();await updateJob(id,j.id,{status:e.code==='LOCAL_CONFLICT'?'conflict':transient(e)?'uncertain':'blocked',message:e.message||'Save was interrupted.'});if(transient(e)){if(isBookkeeping(j.kind,j.row.data))window.bookkeepingDelivery516?.retrySoon();else if(window.offline14239?.onlineFirst?.())window.bookkeepingDelivery516?.retrySoon();else if(draftsOnly)window.startup14257?.retryDelivery?.();if(window.offline14239?.offline())break;}}
 }
 try{await verifyConfirmedCopies(id);current();}catch(e){current();error='The database save is confirmed, but device verification needs attention: '+e.message;errorKind='verification';}
 }finally{running=false;changed()}};
 if(navigator.locks)await navigator.locks.request('ojm-local-sync:'+key(id,''),automatic?{ifAvailable:true}:{},lock=>lock?execute():undefined);else await execute();
}
function schedule(){window.idleSync14341?.request?.();}
async function confirmJournalReceipts(){if(window.offline14239?.offline()||!actor())return;const id=actor();for(const j of window.pendingPosts99?.values()||[]){if(!j.payload||j.receipt)continue;const r=await ojmDb.rpc('journal_receipt14228',{p_request_key:j.id});if(r.error)continue;if(actor()!==id)return;const {p_request_key,...single}=j.payload,expected=j.payload.p_entries||[single];if(r.data&&canonical(r.data.payload)===canonical(expected)&&Array.isArray(r.data.result)&&r.data.result.length===expected.length){j.receipt=r.data.result;mainSave(j,id)}}projectJournal();}
function projectJournal(){if(typeof JournalModule==='undefined'||!actor())return;const base=JournalModule.entries.filter(r=>!r.local14333),ids=new Set(base.map(r=>r.dbEntryId));for(const j of window.pendingPosts99?.values()||[]){if(!j.payload||!['saving','uncertain','failed','saved'].includes(j.status))continue;const entries=j.payload.p_entries||[j.payload];entries.forEach((p,index)=>{const receipt=j.receipt?.[index];if(receipt?.entry_id&&(ids.has(receipt.entry_id)||j.voidedEntryIds?.includes(receipt.entry_id)))return;for(const line of p.p_lines){const a=AccountingStore.accounts.find(a=>a.id===line.account_id);base.push({local14333:true,pendingSync:!receipt?.entry_id,requestKey:j.id,id:receipt?.entry_no||'Device-'+j.id+(entries.length>1?'-'+(index+1):''),dbEntryId:receipt?.entry_id||null,date:p.p_transaction_date,created_at:j.created||'',source:'device-pending',account:a?.name||'Unknown Account',accountId:line.account_id,accountCode:a?.code,currency:line.currency_code,memo:line.description||p.p_memo,generalMemo:p.p_memo,debit:Number(line.debit||0),credit:Number(line.credit||0),fx_rate_lak:line.fx_rate_lak,book_rate_lak:line.book_rate_lak,archived:false})}})}if(base.length!==JournalModule.entries.length||base.some((row,index)=>row!==JournalModule.entries[index]))JournalModule.entries=base;window.journalDurable14385?.project();
}
function staffFunds(id,rows){if(!rows)return rows;const known=(typeof reviewStaffJournals==='undefined'?[]:reviewStaffJournals).filter(j=>j.owner_id===id).flatMap(j=>j.lines||[]);const queued=(window.offline14239?.queue?.()||[]).filter(j=>j.payload.p_owner===id&&j.status!=='synced'&&!known.some(l=>String(l.editor_group1437||'').startsWith(j.payload.p_key+':')));return rows.map(f=>({...f,closing:Number(f.closing||0)+queued.flatMap(j=>j.payload.p_items||[]).filter(l=>String(l.fund)===String(f.account_id||f.id)).reduce((n,l)=>n+(l.direction==='in'?1:-1)*Number(l.amount||0),0),pendingSync14333:queued.length>0}))}
function findings(){const list=unresolved().map(j=>({id:j.id,kind:'record',periods:[j.row.data?.month||j.row.data?.from?.slice(0,7)||j.row.period_start?.slice(0,7)].filter(Boolean),critical:['conflict','blocked','uncertain'].includes(j.status),title:(j.kind==='runs'?'Payroll':j.kind==='employees'?'Employee':j.kind==='leaves'?'Leave':j.kind==='documents'?'Document':'Report')+' · '+(j.row.data?.reference||j.row.data?.name||j.row.data?.month||j.row.id),detail:j.message||'Saved on this device. Database confirmation is pending.',status:j.status,job:j}));for(const j of jobs.filter(j=>j.status==='synced'&&!j.retired14333&&!j.deviceVerified143464&&!running))list.push({id:j.id,kind:'cleanup',periods:[],critical:false,title:({reports:'Report',documents:'Document',runs:'Payroll',employees:'Employee',leaves:'Leave'}[j.kind]||'Record')+' · '+(j.row.data?.reference||j.row.data?.purpose||j.row.data?.title||j.row.data?.name||j.row.id),status:'Saved · device check pending',detail:'The server confirmed this save. Verify the device copy to finish cleanup.',job:j});if(notice)list.push({id:'year-loading14333',kind:'setup',periods:[],critical:false,title:'Loading preparation',detail:notice});if(error)list.push({id:'local-storage14333',kind:'storage',periods:[],critical:true,title:'Saved work on this device needs attention',detail:error+(errorKind==='write'?' The editor was retained. Retry Save after checking device storage.':errorKind==='verification'?' The confirmed recovery copy is retained; retry Verify device copy.':' Use Check device storage in Connection & sync to recheck the saved queue.'),status:'attention'});return list}
async function retireConfirmed(id,name,started,value){
 if(!started)return;
 const documents=name==='documents'||name==='documents-index143198';
 if(!documents&&!name.startsWith('payroll:'))return;
 const versions=new Map();
 for(const kind of documents?['documents']:['employees','leaves','runs','reports']){
  const records=documents?value:value?.[kind];
  if(Array.isArray(records))versions.set(kind,new Map(records.map(row=>[row.id,Number(row.version)])));
 }
 const rows=await edit(id,'outbox',items=>(items||[]).map(j=>
  !j.retired14333&&j.status==='synced'&&j.syncedAt<=started&&versions.get(j.kind)?.get(j.row.id)>=j.row.version
   ?{...j,retired14333:true}:j));
 if(actor()===id)jobs=rows;
}
async function verifyCleanup(jobId){
 const who=actor(),client=ojmDb;
 await initialize();assertActor(who);await verifyConfirmedCopies(who);assertActor(who);changed();
 const job=jobs.find(j=>j.id===jobId&&j.status==='synced'&&!j.retired14333&&!j.deviceVerified143464);
 if(!job)return;
 if(window.offline14239?.offline())throw Error('Reconnect to verify the device copy.');
 const refresh=()=>job.kind==='documents'?loadDocuments(true):window.loadWork82(true);
 if(window.offline14239?.freshReads)await window.offline14239.freshReads(refresh);else await refresh();
 assertActor(who);if(client!==ojmDb)throw Error('Connection changed. Reopen Data Check.');
 changed();
 if(jobs.some(j=>j.id===jobId&&!j.retired14333))throw Error('The refreshed records did not confirm this version. Your saved copy is still on this device.');
}
async function snapshot(name,loader,{force=false}={}){
 const id=actor(),client=ojmDb,workspace=window.workspaceRequest138?.target||'',current=()=>{assertActor(id);if(ojmDb!==client||(window.workspaceRequest138?.target||'')!==workspace)throw Error('Workspace changed while loading.');};
 await initialize();current();if(!id)return loader();
 const cached=await edit(id,'snapshot:'+name);current();
 const onlineFirst=window.offline14239?.onlineFirst?.()??false;
 if(cached&&name.startsWith('payroll:'))window.payrollWindow14334?.restore?.(cached.value);
 const fallback=async()=>{if(!cached)throw Error('This complete dataset has not been downloaded yet. Reconnect to load it.');window.offline14239?.markFallback?.(cached.at);current();return structuredClone(cached.value);};
 if(cached&&!force&&!onlineFirst){await retireConfirmed(id,name,cached.started,cached.value);current();return structuredClone(cached.value);}
 if(onlineFirst&&window.offline14239?.canRefresh?.()===false)return fallback();
 const started=new Date().toISOString(),cacheRevision=window.offline14239?.cacheRevision;
 let value;
 try{value=await loader();current();}
 catch(e){current();if(onlineFirst?window.offline14239.connectionFailure(e):cached&&(window.offline14239?.offline()||/fetch|network|timeout|connection|temporarily unavailable/i.test(e.message||'')))return fallback();throw e;}
 const verifiedStarted=(!window.offline14239?.offline()&&cacheRevision===window.offline14239?.cacheRevision)?started:null;
 if(onlineFirst&&!verifiedStarted)return fallback();
 try{await edit(id,'snapshot:'+name,()=>({value,started:verifiedStarted,at:new Date().toISOString()}));current();await retireConfirmed(id,name,verifiedStarted,value);current();}
 catch(e){current();error='Downloaded records could not be saved for offline use: '+e.message;errorKind='write';changed();if(!onlineFirst)throw e;}
 return value;
}
async function refreshWork(canPresent=()=>true){
 const id=actor(),client=ojmDb,period=window.payrollWindow14334?.period();
 if(!id||liveProfile.role!=='admin'||Work82.owner!==id||!period)return;
 const name='payroll:'+period.from+':'+period.to;
 const check=()=>{assertActor(id);if(client!==ojmDb||window.workspaceRequest138?.target||payrollWindow14334.period().from!==period.from||payrollWindow14334.period().to!==period.to)throw Error('Workspace or selected year changed.');};
 const prior=await edit(id,'snapshot:'+name);check();if(!prior?.value)return;
 const value={...prior.value},started=new Date().toISOString();let modified=false;
 for(const kind of ['employees','leaves','reports']){
  const table=tableNames[kind],known=new Map((value[kind]||[]).map(row=>[row.id,row])),index=[];
  for(let offset=0;;offset+=500){
   const r=await client.from(table).select('id,version').order('id').range(offset,offset+499).setHeader('x-ojm-database-only','1');
   check();if(r.error)throw r.error;if(!Array.isArray(r.data))throw Error('Incomplete record index.');
   index.push(...r.data);if(r.data.length<500)break;
  }
  if(!canPresent())return;
  const missing=index.filter(row=>known.get(row.id)?.version!==row.version).map(row=>row.id);
  if(!missing.length&&known.size===index.length)continue;
  for(let i=0;i<missing.length;i+=40){
   const ids=missing.slice(i,i+40),r=await client.from(table).select('*').in('id',ids).setHeader('x-ojm-database-only','1');
   check();if(r.error)throw r.error;for(const row of r.data||[])known.set(row.id,row);
  }
  if(index.some(row=>!known.get(row.id)?.data||known.get(row.id).version!==row.version))throw Error('Records changed during download. The previous copy is retained.');
  value[kind]=index.map(row=>known.get(row.id)).sort((a,b)=>String(b.updated_at).localeCompare(String(a.updated_at)));
  modified=true;
 }
 // Payroll revisions also cover historical leave carry and the payroll index.
 const runs=await window.payrollWindow14334.read(period.from,period.to);check();
 if(runs&&window.payrollWindow14334.checkpoint()?.revision!==value.payrollRevision14351?.revision){
  Object.assign(value,{runs,payrollRevision14351:window.payrollWindow14334.checkpoint(),leaveCarry14334:structuredClone(Work82.leaveCarry14334),payrollIndex14334:structuredClone(Work82.payrollIndex14334)});modified=true;
 }
 if(!modified||!canPresent())return;
 const committed=await edit(id,'snapshot:'+name,current=>{check();return current?.at===prior.at?{value,started,at:started}:current});
 check();if(committed?.at!==started)return;
 await retireConfirmed(id,name,started,value);check();
 for(const kind of ['employees','leaves','reports','runs'])Work82[kind]=latestRows(kind,value[kind]);
 window.workspaceViews14364?.invalidate('payroll',false);
}
async function loadDocuments(force=false){const who=actor(),client=ojmDb;const rows=await snapshot('documents-index143198',async()=>{const all=[];for(let offset=0;;offset+=200){const r=await client.from('company_documents105').select('id,version,updated_at,created_at,title:data->>title,kind:data->>documentKind14297,employee:data->>employeeId').order('updated_at',{ascending:false}).order('id').range(offset,offset+199);if(r.error)throw r.error;if(actor()!==who||ojmDb!==client)throw Error('Account changed while loading documents.');all.push(...(r.data||[]).map(x=>({...x,summary143198:true,data:{title:x.title,documentKind14297:x.kind,employeeId:x.employee}})));if((r.data||[]).length<200)return all;}},{force});return {data:latestRows('documents',rows),error:null};}
async function loadDocument(row){if(!row?.summary143198)return row;const who=actor(),client=ojmDb;const full=await snapshot('document143198:'+row.id+':'+row.version,async()=>{const r=await client.from('company_documents105').select('*').eq('id',row.id).single();if(r.error)throw r.error;if(!r.data?.data)throw Error('Saved document is no longer available. Refresh the document list.');return r.data;});if(actor()!==who||ojmDb!==client)throw Error('Account changed while opening document.');return full;}

async function invalidateConfirmed(){workWindow='';const id=actor(),d=await db();await new Promise((resolve,reject)=>{const tx=d.transaction('state','readwrite'),r=tx.objectStore('state').openCursor();r.onsuccess=()=>{const c=r.result;if(!c)return;if(String(c.key).startsWith(key(id,'snapshot:')))c.delete();c.continue()};tx.oncomplete=resolve;tx.onerror=tx.onabort=()=>reject(tx.error||Error('Cached records need a reload.'))});const remaining=await edit(id,'outbox',items=>(items||[]).filter(j=>!['synced','resolved'].includes(j.status)));assertActor(id);jobs=remaining;window.yearWindow14333?.reset();window.payrollWindow14334?.reset();changed();}

async function pruneYears14341(from,to){const id=actor();if(!id)return;const current=new Date().getFullYear(),prefix=key(id,'snapshot:payroll:');const d=await db();await new Promise((resolve,reject)=>{const tx=d.transaction('state','readwrite'),r=tx.objectStore('state').openCursor();r.onsuccess=()=>{const c=r.result;if(!c)return;if(String(c.key).startsWith(prefix)){const period=String(c.key).slice(prefix.length);if(period!==from+':'+to&&period!==current+'-01-01:'+current+'-12-31')c.delete()}c.continue()};tx.oncomplete=resolve;tx.onerror=tx.onabort=()=>reject(tx.error||Error('Temporary payroll cache could not be released.'))});}
async function retry(id){const who=actor(),client=ojmDb;await initialize();assertActor(who);if(ojmDb!==client)throw Error('Connection changed. Reopen Synchronization.');const j=jobs.find(j=>j.id===id);if(!j)throw Error('Saved entry not found.');if(['synced','resolved'].includes(j.status))return;if(!['pending','uncertain'].includes(j.status))await updateJob(who,id,{status:'pending',message:''});assertActor(who);if(ojmDb!==client)throw Error('Connection changed. Reopen Synchronization.');return sync({targetId:id})}
async function assess(id){const j=jobs.find(j=>j.id===id);if(!j)return;const r=await ojmDb.from(j.table).select('*').eq('id',j.row.id).maybeSingle();if(r.error)throw r.error;return {device:j,server:r.data}}
async function checkStorage(){const id=actor();if(!id)return;try{const rows=await edit(id,'outbox');if(rows&&!Array.isArray(rows))throw Error('The device save queue is unreadable. Keep browser data for recovery.');mainLoad(id);const probe=mainPrefix(id)+'check14335',value=crypto.randomUUID();localStorage.setItem(probe,value);if(localStorage.getItem(probe)!==value)throw Error('Device write verification did not match.');localStorage.removeItem(probe);if(actor()!==id)return;jobs=rows||[];if(errorKind!=='write'){error='';errorKind='';}readyJob=Promise.resolve();owner=id;applyWork();changed();if(error)throw Error(error+' Retry Save in the retained editor.');}catch(e){if(actor()===id){error=e.message;changed();}throw e}}
function ready(){
 const refresh=window.refreshAllTables;window.refreshAllTables=function(...args){projectJournal();return refresh.apply(this,args)};
 const loadWork=window.loadWork82;let workJob,workOwner,workPeriod;window.loadWork82=function(force=false){const id=actor(),period=window.payrollWindow14334?.period();if(workJob){if(workOwner===id&&workPeriod===period?.from+':'+period?.to)return workJob;return workJob.then(()=>actor()===id?window.loadWork82(force):undefined)}workOwner=id;workPeriod=period?.from+':'+period?.to;const from=period?.from||new Date().getFullYear()+'-01-01',to=period?.to||new Date().getFullYear()+'-12-31',memoryKey=id+':'+from+':'+to;if(!force&&id&&Work82.owner===id&&Work82.loaded&&!Work82.error&&workWindow===memoryKey)return Promise.resolve();return workJob=(async()=>{await initialize();assertActor(id);Work82.queryFrom14333=from;Work82.queryTo14333=to;const saved=await snapshot('payroll:'+Work82.queryFrom14333+':'+Work82.queryTo14333,async()=>{await loadWork(true);if(Work82.error)throw Error(Work82.error);return {...Object.fromEntries(Object.keys(tableNames).map(k=>[k,structuredClone(Work82[k])])),payrollRevision14351:window.payrollWindow14334?.checkpoint?.(),leaveCarry14334:structuredClone(Work82.leaveCarry14334||[]),payrollIndex14334:structuredClone(Work82.payrollIndex14334||[])}},{force});if(actor()!==id)return;Object.assign(Work82,{leaveCarry14334:[],payrollIndex14334:[]},saved,{owner:id,loaded:true,loading:false,error:''});applyWork();await window.hrCalendar14306?.load();assertActor(id);workWindow=memoryKey;if(!window.startup14257?.background||!window.idleSync14341||idleSync14341.allowed())renderWork82();else window.addEventListener('idle-sync14341',()=>{if(actor()===id)renderWork82()},{once:true})})().catch(e=>{if(actor()===id){Work82.error=e.message;Work82.loading=false;renderWork82();changed()}}).finally(()=>workJob=null)};
 const before=window.openDocumentEditor105;window.openDocumentEditor105=function(options={}){if(options.printPreview&&window.yearWindow14333?.loading){showCenterStatus('Wait for the requested reporting period to finish loading.',true);return;}const count=(window.offline14239?.state().pending||0);if(options.html&&options.printPreview&&count)options={...options,reportNotices270:[...(options.reportNotices270||[]),'Device copy — '+count+' save(s) awaiting database confirmation.']};return before.call(this,options)};
 const profile=window.loadLiveProfile;window.loadLiveProfile=async function(...args){const r=await profile.apply(this,args);await initialize();return r};
 window.addEventListener('storage',event=>{
  const id=actor(),k=event.key;
  if(!id)return;
  if(window.pendingPosts99&&(k===null||k.startsWith(mainPrefix(id))||k==='ojm_pending_posts99_'+id)){
   try{const entries=mainLoad(id);pendingPosts99.clear();entries.forEach(j=>pendingPosts99.set(j.id,j));projectJournal();refreshAllTables()}catch(e){error=e.message;changed()}
  }
  if(k===null||k===key(id,'outbox')+':changed')edit(id,'outbox').then(rows=>{
   if(actor()!==id)return;
   jobs=rows||[];applyWork();changed();
  }).catch(()=>{});
 });
 window.addEventListener('save-state14234',()=>{projectJournal()});
}
window.localFirst14333={resumeDataGroup:group=>sync({dataGroup:group}),resumeBookkeeping:()=>sync({bookkeepingOnly:true}),budgetSave,budgetNotices,retryBudget,refreshWork,resumeDrafts:()=>sync({draftsOnly:true}),resumeApproved:()=>sync({nonBookkeepingOnly:true}),queueSignal:name=>key(actor(),name)+':changed',verifyCleanup,async storageBytes(){const id=actor(),normal=key(id,''),reset=key(id,'snapshot:').slice(0,-9);if(!id)throw Error('Sign in to measure saved data');return window.offline14239.measureStore(await db(),'state',k=>k.startsWith(normal)||k.startsWith(reset));},pruneYears:pruneYears14341,checkStorage,storageError(message){error=message;errorKind='write';changed()},mainLoad,mainSave,mainFinish,signature:()=>[error,notice,jobs.map(j=>[j.id,j.status,j.message])],get syncing(){return running},documents:rows=>latestRows('documents',rows),saveDocument:async(data,record)=>({data:[await saveWork('documents',data,record,{data,version:record?record.version+1:1})],error:null}),setNotice(value){notice=value;changed()},initialize,invalidateConfirmed,loadDocuments,loadDocument,saveWork,sync:(options={})=>!options.coordinated&&window.idleSync14341?.run?idleSync14341.run(!!options.automatic):sync(options),snapshot,staffFunds,confirmJournalReceipts,projectJournal,findings,retry,assess,state:()=>({jobs:structuredClone(jobs),error,running}),edit,canonical};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
})();

;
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
