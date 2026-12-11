/* Durable offline audit intents. UUID targets and immutable receipts survive ID reuse. */
(()=>{'use strict';
const NAME='audit-offline143174',clone=v=>structuredClone(v);let state={audit:[],ids:{},jobs:[]},loaded='';
const context=()=>({actor:typeof liveProfile==='undefined'?'':liveProfile?.id||'',db:typeof ojmDb==='undefined'?null:ojmDb,scope:String(window.OJM_SUPABASE_URL||location.origin)});
const key=c=>c.scope+':'+c.actor,valid=c=>c.actor&&key(c)===key(context())&&c.db===context().db;
function assert(c){if(!valid(c))throw Error('Account changed. Pending work remains with its original account.');}
const offline=()=>navigator.onLine===false||window.offline14239?.offline?.()||window.sessionCache14333?.localMode||window.deviceVault14334?.offline;
async function read(c){assert(c);const value=await localFirst14333.edit(c.actor,NAME);assert(c);return value||{audit:[],ids:{},jobs:[]};}
async function initialize(){const c=context();if(!c.actor){state={audit:[],ids:{},jobs:[]};loaded='';return;}if(loaded!==key(c)){state={audit:[],ids:{},jobs:[]};state=await read(c);loaded=key(c);}}
async function update(fn){const c=context();await initialize();assert(c);const value=await localFirst14333.edit(c.actor,NAME,s=>{assert(c);return fn(s||{audit:[],ids:{},jobs:[]});});assert(c);state=value;loaded=key(c);window.dispatchEvent(new Event('local-work14333'));return value;}
const own=()=>loaded===key(context())?state:{audit:[],ids:{},jobs:[]};
function idKey(date,prefix,digits){return date.slice(0,4)+':'+String(prefix).toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8)+':'+digits;}
async function rememberIds(date,prefix,digits,value){if(!Array.isArray(value?.issued)||value.issued.some(r=>!Number.isSafeInteger(Number(r.number))))throw Error('Incomplete ID availability snapshot.');await update(s=>{s.ids[idKey(date,prefix,digits)]=value;return s;});}
async function rememberAudit(rows){await update(s=>{s.audit=clone(rows);return s;});}
function remaining(snapshot){const removed=new Set(own().jobs.filter(j=>j.release&&!['conflict','blocked'].includes(j.status)).map(j=>j.entry));return snapshot.issued.filter(r=>!removed.has(r.id));}
function latest(entry){for(const snapshot of Object.values(own().ids)){const records=remaining(snapshot),target=records.find(r=>r.id===entry);if(target&&target.source==='manual'&&Number(target.number)===Math.max(...records.map(r=>Number(r.number))))return true;}return false;}
function snapshot(date,prefix,digits){return own().ids[idKey(date,prefix,digits)];}
function provisional(date,prefix,digits,jobs=window.journalDurable14385?.pending()||[]){
 if(!context().actor||!date)return null;
 const series=idKey(date,prefix,digits),stem=series.split(':')[1];
 const saved=snapshot(date,prefix,digits);
 const snapshots=Object.entries(own().ids).filter(([k])=>k.split(':')[1]===stem).map(([,v])=>v);
 const latest=snapshots.sort((a,b)=>String(b.checked_at||'').localeCompare(a.checked_at||''))[0];
 const removed=new Set(own().jobs.filter(j=>j.release&&!['conflict','blocked'].includes(j.status)).map(j=>j.entry));
 const occupied=new Set(),outbox=new Set(),released=new Set(),reserved=new Set();
 const serial=label=>{
  if(typeof label!=='string'||!label.startsWith(stem))return 0;
  const tail=label.slice(stem.length);
  return /^\d{3,18}$/.test(tail)?Number(tail.slice(2)):0;
 };
 function add(set,label){const n=serial(label);if(n>0&&Number.isSafeInteger(n))set.add(n);}
 const issued=saved?.issued||[],removedLabels=new Set(issued.filter(r=>removed.has(r.id)).map(r=>r.entry_no));
 for(const label of latest?.retained||[])if(!removedLabels.has(label))add(occupied,label);
 for(const label of saved?.available||[]){add(released,label);occupied.delete(serial(label));}
 for(const row of issued)if(!removed.has(row.id))occupied.add(Number(row.number));
 for(const row of window.entryNumber14257?.history?.()||[])if(!row.localJournal14385&&!removed.has(row.dbEntryId))add(occupied,row.id);
 for(const label of saved?.reserved||[])add(reserved,label);
 for(const r of saved?.reviews||[])add(reserved,r.to);
 let legacy=0;
 for(const job of jobs){
  if(job.retired)continue;
  const entries=job.payload?.p_entries||(job.payload?[job.payload]:[]);
  for(let i=0;i<Math.max(entries.length,job.receipt?.length||0,job.localNumbers335?.length||0);i++){
   const r=job.receipt?.[i],proposal=job.localNumbers335?.[i],p=entries[i];
   if(r){if(!removed.has(r.entry_id))add(outbox,r.entry_no);}
   else if(proposal)add(outbox,proposal);
   else if(p?.p_transaction_date&&idKey(p.p_transaction_date,p.p_prefix,p.p_digits).split(':')[1]===stem)legacy++;
  }
 }
 let high=0;for(const n of occupied)high=Math.max(high,n);for(const n of outbox)high=Math.max(high,n);
 for(const row of issued)if(removed.has(row.id)&&Number(row.number)>high)released.add(Number(row.number));
 const choices=[...released].filter(n=>!occupied.has(n)&&!outbox.has(n)&&!reserved.has(n)).sort((a,b)=>a-b);
 let next=choices.shift()||high+1;
 while(reserved.has(next)||legacy>0){if(!reserved.has(next))legacy--;next=choices.shift()||Math.max(high+1,next+1);}
 return next;
}
function pending(){return own().jobs.filter(j=>j.status!=='saved');}
function projectAudit(){const s=own(),deleting=new Set(s.jobs.filter(j=>j.release&&!['conflict','blocked'].includes(j.status)).map(j=>j.entry)),single=new Set(s.jobs.filter(j=>!j.release&&!['conflict','blocked'].includes(j.status)).map(j=>j.item.id));let rows=clone(s.audit).filter(r=>['R1','R2','R3','R4','R5','R6','R7','R8','O1','O2','O3','O4','O5','O9'].includes(r.category143324)&&!deleting.has(r.record_id)&&!single.has(r.id));if(offline())for(const row of rows)if(row.voidedJournal143122)row.deletePolicy143124=latest(row.record_id)?'latest':'protected';
 for(const job of window.journalDurable14385?.pending()||[])for(const op of job.changes||[]){if(op.kind!=='void'||op.status==='saved'||['conflict','blocked'].includes(job.status))continue;const ref=job.receipt?.[op.index];if(!ref||deleting.has(ref.entry_id))continue;rows=rows.filter(r=>r.record_id!==ref.entry_id);rows.push({id:'device:'+op.id,category143324:'O4',group143198:'orange',table_name:'journal_entries',record_id:ref.entry_id,action:'VOID_PENDING',reason:op.reason+' · Saved on this device; sync pending',old_data:{...op.expected,entry_no:ref.entry_no},new_data:{entry_no:ref.entry_no,status:'voided'},actor_id:context().actor,created_at:op.created,voidedJournal143122:true,voidRequest143174:op.id,deletePolicy143124:latest(ref.entry_id)?'latest':'protected'});}
 for(const j of pending())rows.push({...j.item,id:'pending-delete:'+j.id,action:['conflict','blocked'].includes(j.status)?'DELETE_CONFLICT':'DELETE_PENDING',reason:j.message||'Deletion saved on this device. Database confirmation pending.',deletePolicy143124:'protected'});
 return rows;
}
async function queueDelete(item){if(!item||!String(item.category143324||'').startsWith('O'))throw Error('Red audit evidence cannot be deleted. Connect to review Orange logs.');await initialize();if(liveProfile?.role!=='admin'||window.workspaceRequest138?.target)throw Error('Administrator access in your own workspace required.');const source=item.auditSource1434==='record_deletions108'?'record_deletions108':'audit_log',release=!!item.voidedJournal143122||!!item.voidRequest143174;
 if(release?!latest(item.record_id):!['green','latest_active'].includes(item.deletePolicy143124))throw Error('This record is not eligible in the downloaded history. Older voided IDs remain protected.');
 const c=context();const approved=await ui108.confirm(release?'Delete latest journal audit':'Delete audit record',release?'Delete the latest voided entry and its audit history on this device? Its ID will be locally available. Sync confirms the void and deletion before any new posting.':'Delete this audit record on this device? The database will verify it when you reconnect.');assert(c);if(!approved)return false;
 const expected=Object.fromEntries(['id','table_name','record_id','action','reason','old_data','new_data','actor_id','created_at'].filter(k=>Object.hasOwn(item,k)).map(k=>[k,item[k]]));
 const id=crypto.randomUUID(),args={p_request_key:id,p_source:source,p_id:String(item.id),p_expected:item.voidRequest143174?null:expected,p_void_request:item.voidRequest143174||null,p_entry_id:release?item.record_id:null};
 await update(s=>{if(s.jobs.some(j=>j.item.id===item.id))return s;s.jobs.push({id,item:clone(item),entry:item.record_id,release,args,status:'pending',created:new Date().toISOString()});return s;});
 LiveTransactionAudit=projectAudit();window.renderVoidedTransactionsTable?.();window.entryNumber14257?.paint();await deliver(id);assert(c);showCenterStatus(own().jobs.find(j=>j.id===id)?.status==='saved'?'Deletion saved to Supabase.':'Deletion retained · Pending connection.');return true;
}
async function queuePermanent(entry){
 await initialize();if(liveProfile?.role!=='admin'||window.workspaceRequest138?.target)throw Error('Administrator access in your own workspace required.');
 if(!entry?.id||!entry?.entry_no||entry.status!=='voided'||entry.source!=='manual')throw Error('Choose a confirmed voided manual journal.');
 const c=context(),approved=await ui108.confirm('Permanently delete voided journal',
  'Permanently delete '+entry.entry_no+' and its linked Orange audit logs? The complete entry will remain in the protected deletion archive. A closed book or linked report will block deletion.');
 assert(c);if(!approved)return false;
 const id=crypto.randomUUID(),args={p_entry_id:entry.id,p_entry_no:entry.entry_no,p_request_key:id};
 await update(s=>{if(s.jobs.some(j=>j.kind==='permanent-journal'&&j.entry===entry.id&&j.status!=='saved'))throw Error('This journal already has a saved deletion request. Review it in Data Check.');
  // ID availability is refreshed from the server afterward; older deleted
  // numbers must remain gaps and never become provisional offline numbers.
  s.jobs.push({id,kind:'permanent-journal',entry:entry.id,release:false,
   item:{id:entry.id,record_id:entry.id,old_data:{entry_no:entry.entry_no},action:'DELETE_PENDING'},
   args,status:'pending',created:new Date().toISOString()});return s;});
 await deliver(id);assert(c);showCenterStatus(own().jobs.find(j=>j.id===id)?.status==='saved'?'Permanent deletion saved to Supabase.':'Permanent deletion retained · Pending connection.');return true;
}
let deliveryFlight516=Promise.resolve();
function sync(targetId=null){const c=context(),run=deliveryFlight516.catch(()=>{}).then(()=>{assert(c);const send=()=>send516(targetId);return navigator.locks?navigator.locks.request('ojm-audit516:'+key(c),{},send):send();});deliveryFlight516=run;return run;}
async function send516(targetId=null){await initialize();const c=context();if(offline())return;state=await read(c);
 for(const job of pending().filter(j=>(!targetId||j.id===targetId)&&(!['conflict','blocked'].includes(j.status)||targetId===j.id))){try{if(job.args.p_void_request){const queued=window.journalDurable14385?.pending().flatMap(j=>j.changes).find(o=>o.id===job.args.p_void_request);if(queued&&queued.status!=='saved')throw Object.assign(Error('Waiting for the original void to be confirmed.'),{code:'DEPENDENCY'});}
 const permanent=job.kind==='permanent-journal',result=await offline14239.request(c.db.rpc(permanent?'permanent_voided_journal143174':'delete_audit_offline143174',job.args));assert(c);if(result.error)throw result.error;if(result.data?.request_key!==job.id||result.data?.kind!==(permanent?'permanent-voided-journal':'audit-delete')||permanent&&(!result.data.deleted_journal||!result.data.archived||result.data.entry_id!==job.entry))throw Error('Deletion receipt is incomplete. The same request will be retried.');
 await update(s=>{const j=s.jobs.find(j=>j.id===job.id);j.status='saved';j.receipt=result.data;delete j.message;return s;});
 if(result.data.deleted_journal===true&&job.entry)await window.journalDurable14385?.acknowledgeFinalDeletion(job.entry,result.data);
 }catch(e){assert(c);await update(s=>{const j=s.jobs.find(j=>j.id===job.id);j.status=e.code==='40001'?'conflict':e.code==='DEPENDENCY'?'pending':window.bookkeepingDelivery516?.transient(e)!==false?'uncertain':'blocked';j.message=e.message;return s;});if(offline())break;}}
 LiveTransactionAudit=projectAudit();window.renderVoidedTransactionsTable?.();}
async function deliver(id){
 const c=context();if(navigator.onLine===false||window.offline14239?.canRefresh?.()===false)return;
 try{await offline14239.confirmConnection();assert(c);await sync(id);assert(c);}catch(e){assert(c);window.bookkeepingDelivery516?.retrySoon();}
 const job=own().jobs.find(j=>j.id===id);
 if(['blocked','conflict'].includes(job?.status))throw Error(job.message);
 if(job?.status==='uncertain')window.bookkeepingDelivery516?.retrySoon();
}
async function beforePost(journal){
 // Only a request reusing this deleted number depends on its deletion receipt.
 const numbers=new Set(journal?.acceptAvailable335?[]:journal?.localNumbers335||[]);
 const dependencies=pending().filter(j=>j.release&&numbers.has(j.item?.old_data?.entry_no||j.item?.new_data?.entry_no));
 for(const j of dependencies)if(!['blocked','conflict'].includes(j.status))await sync(j.id);
 if(dependencies.some(j=>pending().some(p=>p.id===j.id)))throw Object.assign(Error('This journal number is waiting for its prior deletion to be confirmed. Review that deletion in Data Check.'),{code:'DEPENDENCY'});
}

function findings(){return pending().map(j=>({id:j.id,kind:'journal',periods:[],critical:j.status!=='pending',title:'Audit deletion · '+(j.item.new_data?.entry_no||j.item.old_data?.entry_no||j.item.record_id),detail:j.message||'Saved on this device; sync will verify the original record and ID eligibility.',status:j.status,job:j}));}
function validateRecovery(j){const a=j?.args;if(j?.kind==='permanent-journal'){if(!j.id||a?.p_request_key!==j.id||!a.p_entry_id||!a.p_entry_no||j.entry!==a.p_entry_id||!j.item)throw Error('Incomplete permanent journal deletion recovery.');return j;}if(!j?.id||a?.p_request_key!==j.id||!['audit_log','record_deletions108'].includes(a.p_source)||typeof a.p_id!=='string'||!j.item||(!a.p_void_request&&(!a.p_expected||String(a.p_expected.id)!==a.p_id))||a.p_void_request&&(!a.p_entry_id||a.p_source!=='audit_log'))throw Error('Incomplete audit deletion recovery.');return j;}
async function verifyRecovery(j){validateRecovery(j);const c=context();assert(c);if(offline())throw Error('Connect to verify deletion recovery.');const r=await c.db.rpc('audit_delete_receipt143174',{p_request_key:j.id});assert(c);if(r.error)throw r.error;const a=j.args,payload=j.kind==='permanent-journal'?{entry_id:a.p_entry_id,entry_no:a.p_entry_no}:{source:a.p_source,id:a.p_id,expected:a.p_expected,void_request:a.p_void_request,entry_id:a.p_entry_id};return !!r.data&&localFirst14333.canonical(r.data.payload)===localFirst14333.canonical(payload)&&r.data.result?.request_key===j.id;}
async function restoreRecovery(j){validateRecovery(j);await update(s=>{if(!s.jobs.some(x=>x.id===j.id))s.jobs.push({...clone(j),status:'pending',receipt:null});return s;});}
window.offlineAudit143174={validateRecovery,verifyRecovery,restoreRecovery,initialize,rememberIds,rememberAudit,projectAudit,queueDelete,queuePermanent,sync,beforePost,pending,snapshot,provisional,latest,findings,offline};
window.addEventListener('storage',()=>{loaded='';});
})();
