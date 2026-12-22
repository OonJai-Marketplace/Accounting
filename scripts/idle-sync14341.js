/* Readable, account-scoped descriptions of retained save requests. No new queue or polling. */
(()=>{'use strict';
const actor=()=>typeof liveProfile==='undefined'?'':liveProfile?.id||'';
const bytes=value=>value===undefined?null:new TextEncoder().encode(JSON.stringify(value)).length;
const compact=value=>String(value||'').replace(/\s+/g,' ').trim();
const short=value=>{const text=compact(value);return text.length>90?text.slice(0,87)+'…':text};
const names={employees:'Employees',leaves:'Leave',runs:'Payroll',reports:'Reports',documents:'Documents'};
const ref=id=>'request '+String(id).slice(0,12);
function month(value){const match=/^(\d{4})-(\d{2})(?:-|$)/.exec(value||'');return match&&Number(match[2])>=1&&Number(match[2])<=12?['January','February','March','April','May','June','July','August','September','October','November','December'][Number(match[2])-1]+' '+match[1]:compact(value);}
function workLabel(kind,row){const d=row?.data||{},name=compact(d.name||d.employeeName),reference=compact(d.reference||d.payrollId||d.payrollID);
 if(kind==='runs')return [month(d.month||row.period_start),reference,d.status==='finalized'||row.status==='finalized'?'closing payroll':'draft'].filter(Boolean).join(' · ');
 if(kind==='leaves'){const employee=typeof Work82!=='undefined'?Work82.employees?.find(e=>e.id===d.employeeId):null;return [name||employee?.data?.name||'Employee '+String(d.employeeId||'').slice(0,8),d.from===d.to?d.from:[d.from,d.to].filter(Boolean).join(' to '),d.type||d.leaveType].filter(Boolean).join(' · ');}
 if(kind==='documents')return (d.documentKind14297==='template'?'Template: ':'')+(compact(d.title)||'Untitled document');
 return [name||compact(d.title||d.purpose)||reference||'Record '+String(row?.id||'').slice(0,8),name?d.code:reference!==d.title&&reference!==d.purpose?reference:''].filter(Boolean).join(' · ');
}
function advice(status){if(['conflict','blocked','failed','attention'].includes(status))return {state:status==='conflict'?'Version conflict — needs review':'Save needs review',action:'Open Data Check to review the saved request and the error. Keep this copy; do not enter it again.',retry:false};if(['saving','syncing','sending'].includes(status))return {state:'Sending — awaiting confirmation',action:'Wait for database confirmation. Do not enter this record again.',retry:false};return {state:status==='uncertain'?'Confirmation not received':status==='server-confirmed'?'Database confirmed':'Waiting for synchronization',action:status==='server-confirmed'?'The record is saved; only refreshing or checking the device copy remains.':'Reconnect and retry this saved request. The original reference is reused; do not enter it again.',retry:status!=='server-confirmed'};}
function pending({measureBytes=true}={}){if(!actor())return [];const rows=new Map();
 const add=(job,source,items,payload,kind,status=job.status)=>{if(!job.id||rows.has(job.id)||job.actor&&job.actor!==actor()||job.owner&&job.owner!==actor())return;const guidance=advice(status);rows.set(job.id,{id:job.id,status:status||'pending',source,records:Math.max(1,items.length),payloadBytes:measureBytes?bytes(payload):null,items,message:compact(job.message),created:job.created||'',kind,...guidance,recheck:['record','journal','audit'].includes(kind)&&['blocked','conflict','failed','attention'].includes(status)});};
 for(const j of window.offlineAudit143174?.pending()||[]){const no=j.item?.new_data?.entry_no||j.item?.old_data?.entry_no;add(j,'Audit deletion',[{label:(no?'Journal '+no:'Audit record '+(j.item?.id||j.id))+' · deletion',officialId:no||''}],j.args,'audit');}
 for(const j of window.journalDurable14385?.pending()||[]){const ops=(j.changes||[]).filter(op=>op.status!=='saved'),confirmed=!!j.receipt&&j.status==='saved'&&!ops.length&&(!j.voucher||j.voucherLinked),items=[];
  for(const [i,e] of (j.entries||[]).entries()){const receipt=j.receipt?.[i],changes=ops.filter(op=>op.index===i),link=i===0&&j.voucher&&!j.voucherLinked;if(receipt&&!changes.length&&!link&&!confirmed)continue;const operation=changes.length?changes.some(op=>op.kind==='void')?'void pending':'edit pending':link?'voucher link pending':receipt?'saved':'new entry';const number=receipt?.entry_no||j.localNumbers335?.[i];const label=number?'Journal '+number+' · '+operation:[e.date,short(e.memo)||'No description',ref(j.id),operation].filter(Boolean).join(' · ');items.push({label,officialId:receipt?.entry_no||'',operation,detail:compact(e.memo)});}
  add(j,'Journal',items,{payload:j.payload,changes:ops},'journal',confirmed?'server-confirmed':j.status==='saved'?'pending':j.status);
 }
 for(const j of window.localFirst14333?.state().jobs||[])if(!['synced','resolved'].includes(j.status))add(j,names[j.kind]||'Saved records',[{label:workLabel(j.kind,j.row),detail:'Record '+j.row.id+' · version '+j.row.version}],j.row,'record');
 const staff=j=>{const p=j.payload||{},edit=!!p.p_edit_ids?.length;add({...j,id:p.p_key},'Sub-user entries',(p.p_items||[]).map((e,i)=>({label:[e.entry_no||e.entryNo||'',e.date||e.transaction_date,short(e.memo||e.description)||'Line '+(i+1)].filter(Boolean).join(' · ')})),p,'staff',edit?'attention':j.status==='attention'?'uncertain':j.status||'uncertain')};
 for(const j of window.offline14239?.queue()||[])if(j.status!=='synced')staff(j);
 for(const j of window.pendingPosts99?.values()||[]){const es=j.payload?.p_entries||[j.payload||{}];add(j,'Journal',es.map((e,i)=>({label:j.receipt?.[i]?.entry_no?'Journal '+j.receipt[i].entry_no:[e.p_transaction_date||e.date,short(e.p_memo||e.memo),ref(j.id)].filter(Boolean).join(' · '),officialId:j.receipt?.[i]?.entry_no||''})),j.payload,'legacy',j.receipt?'server-confirmed':j.status);}
 for(const j of window.saveNotices14234?.staffPending()||[])staff(j);
 const b=window.journalBatch1440?.getJob();if(b&&!b.completed){const waiting=(b.dates||[]).filter(d=>d.status!=='saved'),es=waiting.length?waiting:b.dates||[];add({...b,message:b.message||waiting.map(d=>d.message).filter(Boolean).join('; ')},'Journal batch',es.map(d=>({label:[d.date,ref(b.id)].filter(Boolean).join(' · ')})),b.payloads,'batch',!waiting.length?'server-confirmed':!b.protocol14228?'attention':waiting.some(d=>d.status==='uncertain')?'uncertain':'pending');}
 for(const j of window.saveNotices14234?.entries()||[])add(j,'Saved request',[{label:j.title||ref(j.id)}],undefined,'legacy','attention');
 return [...rows.values()];
}
// Compress only consecutive, same-format official numbers, preserving gaps and years.
function summarize(items,limit=3){const parts=[];for(let i=0;i<items.length;){const item=items[i],m=/^(.*?)(\d{4})$/.exec(item.officialId||'');let end=i;if(m)while(end+1<items.length){const next=items[end+1],n=/^(.*?)(\d{4})$/.exec(next.officialId||'');if(!n||n[1]!==m[1]||Number(n[2])!==Number(m[2])+end+1-i||next.operation!==item.operation)break;end++;}parts.push(end>i?'Journal '+item.officialId+' to '+items[end].officialId+(item.operation?' · '+item.operation:''):short(item.label));i=end+1;}return parts.slice(0,limit).join('; ')+(parts.length>limit?'; and '+(parts.length-limit)+' more (see details)':'');}
function groups(rows=pending()){const result=new Map();for(const row of rows.filter(r=>r.status!=='server-confirmed')){const key=row.source+':'+row.status;if(!result.has(key))result.set(key,{id:key,source:row.source,state:row.state,action:row.action,rows:[],items:[],records:0});const g=result.get(key);g.rows.push(row);g.items.push(...row.items);g.records+=row.records;}return [...result.values()].map(g=>({...g,summary:summarize(g.items)}));}
const flights=new Map();
function retry(id,{reviewed=false}={}){const who=actor(),client=typeof ojmDb==='undefined'?null:ojmDb,key=who+':'+id;if(flights.has(key))return flights.get(key);const task=Promise.resolve().then(async()=>{if(!who||actor()!==who||ojmDb!==client)throw Error('Account or connection changed. Reopen Synchronization.');const row=pending().find(r=>r.id===id);if(!row)return;if(!row.retry&&!(reviewed&&row.recheck))throw Error(row.action);if(navigator.onLine===false)throw Error('Reconnect before retrying. Your saved request is retained.');if(row.kind==='record')await window.localFirst14333.retry(id);else {
 await window.offline14239.confirmConnection();
 if(actor()!==who||ojmDb!==client)throw Error('Account changed. Reopen Synchronization.');
 if(row.kind==='journal')await window.journalDurable14385.sync({explicit:true,targetId:id});
 else if(row.kind==='audit')await window.offlineAudit143174.sync(id);
 else await window.offline14239.retryEntry(id);
 }
 if(actor()!==who||ojmDb!==client)return;
 const remaining=pending().find(r=>r.id===id&&r.status!=='server-confirmed');
 if(remaining)throw Error(remaining.message||remaining.action||'This request is still waiting for confirmation.');if(actor()!==who||ojmDb!==client)return;window.idleSync14341?.afterRepair?.();window.bookkeepingDelivery516?.manualFinished?.();window.offline14239?.refreshDialog();}).finally(()=>flights.delete(key));flights.set(key,task);return task;}
async function retryGroup(ids,source){
 const who=actor(),client=ojmDb;
 async function send(){
  const failures=[];
  for(const id of ids){
   if(!who||actor()!==who||ojmDb!==client)throw Error('Account changed. Reopen Data Check.');
   const row=pending().find(item=>item.id===id);
   if(!row||row.status==='server-confirmed')continue;
   if(row.source!==source||!row.retry){failures.push(id);continue;}
   try{await retry(id)}catch(e){if(actor()!==who||ojmDb!==client)throw e;failures.push(id);}
  }
  if(failures.length)throw Error(failures.length+' save(s) still need review in Data Check. Other independent saves were processed.');
 }
 if(!navigator.locks)return send();
 const key='ojm-sync14351:'+String(window.OJM_SUPABASE_URL||location.origin)+':'+who;
 return navigator.locks.request(key,{ifAvailable:true},lock=>{
  if(!lock)throw Error('Another synchronization is running. Wait for it to finish.');
  return send();
 });
}
function render(host,{busy=false,online=true,opened=new Set(),onReview=()=>{},rows=pending()}={}){const who=actor(),doc=host.ownerDocument,add=(tag,text,parent)=>{const n=doc.createElement(tag);n.textContent=text;parent.append(n);return n},list=groups(rows),section=add('section','',host);section.className='sync-records284';add('h3','Pending saves',section);
 if(!list.length&&!rows.length)add('p','No pending saves.',section);
 for(const g of list){
  const group=add('div','',section);group.className='sync-request-group';
  add('strong',g.source+' · '+g.state,group);add('p',g.summary,group);
  const toggle=add('button',g.rows.length+' saved request'+(g.rows.length===1?'':'s'),group);
  const key='records:'+g.id,details=add('div','',group);
  details.id='sync-requests-'+encodeURIComponent(g.id);
  toggle.type='button';toggle.dataset.section=key;toggle.dataset.action=key;
  toggle.setAttribute('aria-controls',details.id);
  const expand=show=>{details.hidden=!show;toggle.setAttribute('aria-expanded',String(show))};
  expand(opened.has(key));toggle.onclick=()=>expand(details.hidden);
  for(const r of g.rows){const article=add('article','',details);article.dataset.request284=r.id;const entries=add('ul','',article);for(const item of r.items){const line=add('li',item.label,entries);if(item.detail&&item.detail!==item.label)add('small',item.detail,line);}add('small','Reference · '+r.id,article);if(r.created)add('small','Saved on this device · '+r.created,article);if(r.message)add('p','Last result: '+r.message,article);const button=add('button',r.retry?'Retry this save':'Open Data Check',article);button.type='button';button.dataset.action='request-'+r.id;button.disabled=busy||r.retry&&!online;button.onclick=async()=>{if(actor()!==who)return;if(!r.retry){onReview(r.id);return}button.disabled=true;try{await retry(r.id)}catch(e){if(actor()===who&&article.isConnected){const alert=add('p',e.message,article);alert.setAttribute('role','alert')}}finally{if(article.isConnected)button.disabled=busy||!online}};}
 }
 const confirmed=rows.filter(r=>r.status==='server-confirmed');if(confirmed.length)add('p',confirmed.length+' request'+(confirmed.length===1?' is':'s are')+' already database-confirmed; checking or refreshing the saved copies remains.',section);
 return section;
}
window.syncRecords284={pending,groups,summarize,workLabel,month,retry,retryGroup,render};
})();

;
/* Desktop and tablet outbox synchronization requires a user action. */
(()=>{'use strict';
let manual=false,preparation='',problem='',retry,flight,session,summaryOwner='',dirty=true;
const actor=()=>typeof liveProfile==='undefined'?'':liveProfile?.id||'';
const scope=()=>String(window.OJM_SUPABASE_URL||location.origin);
const storageKey=()=> 'ojm-sync14351:'+scope()+':'+actor();
const allowed=()=>false;
const bytes=n=>n<1000?n+' bytes':n<1000000?(n/1000).toFixed(2)+' KB':(n/1000000).toFixed(2)+' MB';
function pending(options){return window.syncRecords284?.pending(options)||[];}
function needsAttention(value){return !!value&&!value.running&&(value.remaining>0||value.failed>0||value.unresolved?.length>0||/needs attention|needs review|Partial synchronization/i.test(value.result||''));}
function persist(){if(!session||session.actor!==actor())return;try{const old=JSON.parse(localStorage.getItem(storageKey())||'{"history":[]}');const history=session.running?(old.history||[]).filter(needsAttention):needsAttention(session)?[{...session}]:[];const latest=session;if(!latest&&!history.length)localStorage.removeItem(storageKey());else localStorage.setItem(storageKey(),JSON.stringify({latest,history}));}catch(e){problem='Sync result could not be saved: '+e.message;}}
function restore(){if(summaryOwner===actor())return;summaryOwner=actor();session=null;if(!summaryOwner)return;try{const saved=JSON.parse(localStorage.getItem(storageKey())||'null');session=saved?.latest;if(session?.running){session.running=false;session.stage='Previous session has no saved completion result. Requests are retained; another tab may still be working.';session.result='Synchronization status needs review';session.acknowledged=false;}if(session?.automatic&&!session.total&&!needsAttention(session))session.acknowledged=true;if(session)persist();else if(saved)localStorage.removeItem(storageKey());}catch{problem='Saved sync history could not be read.';}}
// Progress, completion and history share the connection dialog. Background work
// never opens it, and closing it never cancels saved work or creates another notice.
function show(force=false){restore();if(force)window.offline14239?.open();else window.offline14239?.refreshDialog?.();}
function acknowledge(){if(session&&!session.running){session.acknowledged=true;persist();}}
const areaNames={employees:'Employees',leaves:'Leave',runs:'Payroll',reports:'Reports',documents:'Documents',reference:'Accounts & currencies',business:'Company settings',profiles:'People & permissions',opening:'Opening balances',workflow:'Approvals & reminders',legal:'Legal documents',schedules:'Schedules',audit:'Audit history',submissions:'Submissions',review:'Sub-user journals',home:'Team overview',journal:'Journal',payroll:'Payroll',document:'Documents'};
function overview(options){restore();const rows=pending(options),waiting=rows.filter(j=>j.status!=='server-confirmed'),ids=new Set(waiting.map(j=>j.id)),groups=new Map();
 const group=source=>{const name=areaNames[source]||source||'Saved work';if(!groups.has(name))groups.set(name,{name,synced:0,pending:0,updated:false});return groups.get(name)};
 for(const j of session?.initialRecords||[])if(!ids.has(j.id))group(j.source).synced+=j.records;
 for(const j of waiting)group(j.source).pending+=j.records;
 for(const name of session?.updatedAreas||[])group(name).updated=true;
 for(const [name,status] of Object.entries(session?.refreshAreas||{}))group(name).refresh=status;
 return {requests:rows,problem,session:session?structuredClone(session):null,groups:[...groups.values()],synced:session?.confirmedRecords||0,pending:waiting.reduce((n,j)=>n+j.records,0),pendingBytes:waiting.reduce((n,j)=>n+(j.payloadBytes||0),0),unmeasured:waiting.some(j=>j.payloadBytes==null),checking:rows.filter(j=>j.status==='server-confirmed').length};
}
function outcome(remaining){if(remaining)return 'Partial synchronization';const findings=window.syncAssessment14332?.findings()||[...(window.localFirst14333?.findings()||[]),...(window.syncRecovery14351?.findings()||[])];if(findings.some(f=>f.kind!=='recovery'&&(f.critical||f.kind==='setup')))return 'Synchronization needs attention';return findings.some(f=>['cleanup','recovery'].includes(f.kind)||f.status==='Synced — Cleanup Pending')?'Uploads confirmed — recovery cleanup pending':'Synchronization complete';}
function stage(text,current=session){if(current){current.stage=text;if(current.actor===actor()){paint();show();}}}
async function run(automatic=false,{trigger='manual'}={}){if(automatic||!['manual','pull-refresh'].includes(trigger))return;if(trigger==='pull-refresh'&&window.startup14257?.onDemand?.())return window.startup14257.refreshVisible?.();if(flight)return flight;if(!actor()||!window.offline14239||window.startup14257?.preparing||window.workspaceRequest138?.target||automatic&&!allowed())return;
 const id=actor();const execute=async()=>{if(actor()!==id||automatic&&!allowed())return;restore();manual=!automatic;problem='';const before=pending();
 const current={id:crypto.randomUUID(),actor:id,started:new Date().toISOString(),running:true,automatic:false,trigger,updatedAreas:[],refreshAreas:{},acknowledged:trigger!=='manual',total:before.length,initial:before.map(j=>j.id),initialRecords:before.map(j=>({id:j.id,records:j.records,source:j.source})),totalRecords:before.reduce((n,j)=>n+j.records,0),confirmed:0,remaining:before.length,failed:0,uploaded:0,downloaded:0,stage:'Checking saved operations',unresolved:before};session=current;persist();show();paint();
 const proceed=()=>actor()===id&&(!automatic||allowed());
 try{await window.bookkeepingDelivery516?.manualStart?.();if(navigator.onLine===false)throw Error('Offline — saved operations remain on this device.');
  if(proceed()){stage('Uploading saved records',current);await window.localFirst14333?.sync({automatic,coordinated:true});}
  if(proceed()){stage('Confirming journal entries',current);await window.offline14239?.sync({automatic,coordinated:true});await window.bookkeepingDelivery516?.manualAdditional?.();}
  if(proceed()){stage('Refreshing workspace data',current);const refreshed=await window.startup14257?.revalidate?.(!automatic,{includeInboxes:trigger==='manual'&&!automatic});if(refreshed===false&&proceed())current.refreshProblem=window.startup14257?.refreshError||'Some records could not refresh. Open details to review.';}
  if(proceed()){await window.entryNumber14257?.refresh(true);stage('Refreshing assigned ledgers',current);await window.AssignedLedger14281?.refresh?.(automatic);}
  if(proceed()){stage('Checking saved copies',current);const cleanup=await window.syncRecovery14351?.cleanup({automatic:true});if(cleanup)current.cleanup=cleanup.message;}
  if(current.refreshProblem)throw Error(current.refreshProblem);
  const after=pending(),waiting=after.filter(j=>j.status!=='server-confirmed'),remaining=new Set(waiting.map(j=>j.id));current.confirmed=before.filter(j=>!remaining.has(j.id)).length;current.remaining=waiting.length;current.unresolved=waiting;current.failed=after.filter(j=>['conflict','blocked','failed','attention','uncertain'].includes(j.status)).length;
  countRecords(after,current);current.stage=proceed()?'Finished checking eligible operations':'Paused after the current operation; remaining work retained';current.result=outcome(current.remaining);dirty=!proceed();
 }catch(e){problem=e.message;current.stage=e.message;current.result='Synchronization needs attention';current.unresolved=pending().filter(j=>j.status!=='server-confirmed');current.remaining=current.unresolved.length;current.failed=current.unresolved.filter(j=>['conflict','blocked','failed','attention','uncertain'].includes(j.status)).length;countRecords(current.unresolved,current);dirty=true;
 }finally{window.bookkeepingDelivery516?.manualFinished?.();current.running=false;current.finished=new Date().toISOString();manual=false;if(actor()===id){persist();paint();show();window.dispatchEvent(new Event('sync-assessment14332'));}}
 };
 flight=Promise.resolve().then(()=>navigator.locks?navigator.locks.request('ojm-sync14351:'+scope()+':'+id,{ifAvailable:true},lock=>{if(lock)return execute();problem='Another tab is synchronizing this account. No duplicate session was started.';paint();}):execute()).finally(()=>{flight=null;paint();});return flight;
}
function countRecords(rows,session){if(!session)return;const pendingIds=new Set(rows.filter(j=>j.status!=='server-confirmed').map(j=>j.id));session.confirmedRecords=(session.initialRecords||[]).filter(j=>!pendingIds.has(j.id)).reduce((n,j)=>n+j.records,0);session.remainingRecords=rows.filter(j=>j.status!=='server-confirmed').reduce((n,j)=>n+j.records,0);session.failedRecords=rows.filter(j=>['conflict','blocked','failed','attention','uncertain'].includes(j.status)).reduce((n,j)=>n+j.records,0);}
function syncNow(){show(true);return run(false)}
function request(){dirty=true;}
function feedback(){
 restore();const state=window.offline14239?.state()||{},busy=!!(manual||session?.running||state.syncing||window.localFirst14333?.syncing||window.startup14257?.preparing);
 const completed=!!session?.finished&&!needsAttention(session)&&session.result==='Synchronization complete'&&!problem&&!state.pending&&!state.attention;
 const synced=completed&&!busy&&!dirty,when=completed?formatAppDate(session.finished,true):'';
 const auto=window.offline14239?.onlineFirst?.()&&window.bookkeepingDelivery516?.retryStatus?.();
 const message=preparation||problem||(busy?'Syncing…':!state.online?(state.deviceOnline?'Waiting for database · saved on this device':'Offline · saved on this device'):state.attention?'Saved work needs attention':state.pending?auto?.paused?'Retry limit reached · Reconnect or Sync now':state.pending+' waiting for database confirmation':synced?'Synced · '+when:completed?'Last synced · '+when:'Ready to sync');
 return {busy,synced,completed,message,label:retry?'Retry download':busy?'Syncing…':synced?'Synced':completed?'Sync again':'Sync now',disabled:!!busy&&!retry||!window.offline14239?.canRefresh()||synced};
}
function paint(){
 const status=feedback(),{message}=status;
 document.getElementById('syncStatus14341')?.remove();
 for(const node of document.querySelectorAll('[data-sync-status14343]'))if(node.textContent!==message)node.textContent=message;
 for(const button of document.querySelectorAll('[data-sync-now14343]')){if(button.textContent!==status.label)button.textContent=status.label;button.disabled=status.disabled;button.onclick=retry||syncNow;}
}

function updateRecovery(){if(!session||session.actor!==actor()||session.running)return;const rows=window.syncRecovery14351?.findings()||[];session.cleanup=rows.length?rows.length+' recovery backup(s) require verification or manual cleanup.':'Managed recovery cleanup verified; no known downloaded backups awaiting cleanup.';if(!session.remaining&&/Synchronization complete|Uploads confirmed/.test(session.result||''))session.result=outcome(0);persist();show();}
function refreshFindings(){
 restore();return Object.entries(session?.refreshAreas||{}).filter(([,status])=>status==='failed').map(([area])=>({id:'refresh:'+area,area,kind:'refresh',periods:[],critical:true,status:'Refresh needed',title:(areaNames[area]||area)+' · downloaded records',detail:'The last download did not finish. Refresh this area to get the latest records.'}));
}
async function retryArea(area){
 const owner=actor(),original=session;
 await window.startup14257.retryArea(area);
 if(actor()!==owner||session!==original)return;
 session.refreshAreas[area]='updated';
 if(!refreshFindings().length&&session.refreshProblem){if(problem===session.refreshProblem)problem='';delete session.refreshProblem;window.localFirst14333?.setNotice('');}
}
function afterRepair(){
 restore();if(!session||session.running)return;
 const rows=pending(),waiting=rows.filter(r=>r.status!=='server-confirmed');
 session.remaining=waiting.length;session.unresolved=waiting;session.failed=waiting.filter(r=>['conflict','blocked','failed','attention','uncertain'].includes(r.status)).length;
 countRecords(rows,session);
 if(!problem&&!session.refreshProblem){session.result=outcome(waiting.length);session.stage=session.result;}
 persist();paint();show();
}
window.idleSync14341={refreshFindings,retryArea,afterRepair,feedback,progress(message){stage(message);const box=document.getElementById('startup1443');if(box&&!box.hidden){const copy=box.querySelector('p');if(copy)copy.textContent=message;}},overview,acknowledge,planAreas(names){if(session?.running&&session.actor===actor()){for(const name of names)session.refreshAreas[name]||='waiting';show();}},areaStatus(name,status){if(session?.running&&session.actor===actor()){session.refreshAreas[name]=status;show();}},areaUpdated(name){if(session?.running&&session.actor===actor()&&!session.updatedAreas.includes(name)){session.updatedAreas.push(name);session.refreshAreas[name]='updated';show();}},updateRecovery,allowed,remaining:()=>0,syncNow,run,request,paint,show,bytes,pending,history:()=>{restore();try{return JSON.parse(localStorage.getItem(storageKey())||'null')?.history?.filter(needsAttention)||[]}catch{return[]}},measure(uploaded,downloaded){if(session?.running&&session.actor===actor()){session.uploaded+=uploaded;session.downloaded+=downloaded;show();}},preparation(message,again){preparation=message;retry=again;paint()},get automatic(){return !manual},get running(){return !!flight},get session(){return session&&session.actor===actor()?structuredClone(session):null}};
for(const name of ['connection14239','local-work14333','save-state14234','page113'])window.addEventListener(name,()=>{paint();if(session?.running){const rows=pending().filter(j=>j.status!=='server-confirmed'),ids=new Set(rows.map(j=>j.id));session.confirmed=(session.initial||[]).filter(id=>!ids.has(id)).length;session.remaining=rows.length;session.unresolved=rows;session.failed=rows.filter(j=>['conflict','blocked','failed','attention','uncertain'].includes(j.status)).length;countRecords(rows,session);}show();});
window.addEventListener('session-online14333',request);
})();

;
/* One event-driven delivery owner for Bookkeeping. No polling or full-workspace sync. */
(()=>{'use strict';
const actor=()=>typeof liveProfile==='undefined'?'':liveProfile?.id||'';
const context=()=>({actor:actor(),client:typeof ojmDb==='undefined'?null:ojmDb,scope:String(window.OJM_SUPABASE_URL||location.origin)});
const valid=c=>!!c.actor&&actor()===c.actor&&ojmDb===c.client&&String(window.OJM_SUPABASE_URL||location.origin)===c.scope&&!window.workspaceRequest138?.target;
const available=c=>valid(c)&&navigator.onLine!==false&&window.offline14239?.canRefresh?.()!==false;
const waiting=s=>['pending','uncertain','saving'].includes(s);
let flight=null,timer=null,retrySpent=false,lastArea=false;
function transient(error){
 const code=String(error?.code||''),status=Number(error?.status||error?.statusCode);
 if(status===429||status>=500||/^(NETWORK|TIMEOUT|OFFLINE|DATABASE_REQUIRED)/.test(code)||/^5\d\d$/.test(code))return true;
 if(code&&/^(22|23|28|40|42|P0|PGRST)/.test(code))return false;
 return !code||/fetch|network|timeout|connection/i.test(error?.message||'');
}
function pending(){
 return (window.journalDurable14385?.pending()||[]).some(j=>waiting(j.status))||
  (window.offlineAudit143174?.pending()||[]).some(j=>waiting(j.status))||
  (window.localFirst14333?.state().jobs||[]).some(j=>j.kind==='reports'&&j.row?.data?.kind==='finance'&&waiting(j.status));
}
function legacyRetrySoon(){
 if(timer||retrySpent||!available(context()))return;
 retrySpent=true;const c=context();
 timer=setTimeout(()=>{timer=null;if(available(c))void resume('retry');},8000+Math.random()*2000);
}
async function legacyResume(reason='event'){
 const c=context();if(!available(c))return;
 if(flight?.actor===c.actor&&flight.client===c.client)return flight.promise;
 if(reason!=='retry'){clearTimeout(timer);timer=null;retrySpent=false;}
 const job={...c};flight=job;
 const tasks=[
  async()=>{await window.journalDurable14385?.initialize();if(!valid(c))return;if((window.journalDurable14385?.pending()||[]).some(j=>waiting(j.status)))await journalDurable14385.sync({delivery:true});},
  async()=>{await window.offlineAudit143174?.initialize();if(!valid(c))return;if((window.offlineAudit143174?.pending()||[]).some(j=>waiting(j.status)))await offlineAudit143174.sync();},
  async()=>{await window.localFirst14333?.resumeBookkeeping();},
  async()=>{await window.vouchers14299?.resumePending?.();},
  async()=>{await window.TemplateCloud275?.resumePending?.();},
  async()=>{await window.UpcomingPlans280?.resumePending?.();}
 ];
 job.promise=(async()=>{
  try{await window.offline14239?.confirmConnection();}catch(e){if(valid(c)&&transient(e))retrySoon();return;}
  if(!valid(c))return;
  // Each source continues independently; only a real connectivity loss stops sending.
  for(const task of tasks){if(!available(c))break;try{await task();}catch(e){if(valid(c)&&transient(e))retrySoon();}}
  if(valid(c)&&pending())retrySoon();
 })().finally(()=>{if(flight===job)flight=null;});
 return job.promise;
}
// Independent delivery allowances for entered data. One coordinator/timer and one
// connection probe per batch; settings writes and workspace reads never use it.
const MAX_RETRIES=7,modern=()=>window.offline14239?.onlineFirst?.()===true;
let autoFlight=null,autoTimer=null,autoContext=null,autoDue=0;
const budgets=new Map(),storageFailed=new Set(),preferences=new Map(),recoveryStates=new Map();
const scopeKey=c=>'ojm-auto-delivery531:'+c.scope+':'+c.actor;
const preferenceKey=c=>'ojm-auto-delivery530:'+c.scope+':'+c.actor+':enabled';
const budgetKey=(c,g)=>scopeKey(c)+':'+g;
const jobs=()=>window.localFirst14333?.state?.().jobs||[];
const jobGroup=j=>j.kind==='reports'?(j.row?.data?.kind==='finance'?'finance':'reports'):j.kind==='documents'?'documents':['employees','leaves','runs'].includes(j.kind)?'workforce':null;
const work=g=>jobs().some(j=>jobGroup(j)===g&&waiting(j.status));
const groups=[
 {id:'journal',label:'Journal',pending:()=> (window.journalDurable14385?.pending()||[]).some(j=>waiting(j.status)||j.status==='saved'&&j.voucher&&!j.voucherLinked)||(window.offlineAudit143174?.pending()||[]).some(j=>waiting(j.status)),send:async()=>{if((window.journalDurable14385?.pending()||[]).some(j=>waiting(j.status)||j.status==='saved'&&j.voucher&&!j.voucherLinked))await journalDurable14385.sync({delivery:true});if((window.offlineAudit143174?.pending()||[]).some(j=>waiting(j.status)))await offlineAudit143174.sync();}},
 {id:'staff',label:'Staff entries',pending:()=> (window.offline14239?.queue?.()||[]).some(j=>j.payload?.p_owner===actor()&&!j.payload?.p_edit_ids?.length&&(j.status==='pending'||j.status==='attention'&&j.retryable421)),send:()=>window.offline14239?.resumeStaff()},
 ...[['finance','Budget and finance'],['workforce','HR and payroll'],['documents','Documents'],['reports','Other reports']].map(([id,label])=>({id,label,pending:()=>work(id),send:()=>window.localFirst14333?.resumeDataGroup?.(id)})),
 {id:'vouchers',label:'Vouchers',pending:()=>window.vouchers14299?.hasPendingDelivery?.(),send:()=>window.vouchers14299?.resumePending?.()},
 {id:'templates',label:'Journal templates',pending:()=>window.TemplateCloud275?.hasPending?.(),send:()=>window.TemplateCloud275?.resumePending?.()},
 {id:'plans',label:'Approved recurring plans',pending:()=>window.UpcomingPlans280?.hasPending?.(),send:()=>window.UpcomingPlans280?.resumePending?.()}
];
function enabled(c=context()){const k=preferenceKey(c);try{const saved=localStorage.getItem(k);if(saved!==null)return saved!=='false';}catch{}return preferences.get(k)!==false;}
function setEnabled(value){const c=context();if(!valid(c))return;value=!!value;preferences.set(preferenceKey(c),value);try{localStorage.setItem(preferenceKey(c),String(value));}catch{}if(!value)clearAuto();else void resume('enabled');window.offline14239?.changed?.();}
const empty=()=>({attempts:0,next:0});
function budget(c,g){const k=budgetKey(c,g);try{if(storageFailed.has(k))return budgets.get(k)||empty();const raw=JSON.parse(localStorage.getItem(k)||'null'),v={attempts:Math.max(0,Math.min(MAX_RETRIES,Number(raw?.attempts)||0)),next:Number(raw?.next)||0};budgets.set(k,v);return v;}catch{return budgets.get(k)||empty();}}
function saveBudget(c,g,v){const k=budgetKey(c,g);budgets.set(k,v);try{if(v.attempts)localStorage.setItem(k,JSON.stringify(v));else localStorage.removeItem(k);storageFailed.delete(k);}catch{storageFailed.add(k);}window.offline14239?.changed?.();}
// One durable observed-loss marker per account. Repeated failures do not create
// extra allowances. Only a real successful database operation outside automated
// delivery can confirm the restoration; no timer or polling checks for it.
const recoveryKey=c=>scopeKey(c)+':recovery';
function recoveryState(c){const k=recoveryKey(c);try{if(storageFailed.has(k))return recoveryStates.get(k)||'';const v=localStorage.getItem(k)||'';recoveryStates.set(k,v);return v;}catch{return recoveryStates.get(k)||'';}}
function saveRecovery(c,value){const k=recoveryKey(c);recoveryStates.set(k,value);try{if(value)localStorage.setItem(k,value);else localStorage.removeItem(k);storageFailed.delete(k);}catch{storageFailed.add(k);}}
function markDisconnected(){const c=context();if(modern()&&valid(c)&&recoveryState(c)!=='lost')saveRecovery(c,'lost');}
function confirmedConnection(external=false){
 const c=context();if(!modern()||!available(c)||recoveryState(c)!=='lost')return;
 // A deliverer's own successful probe is not a new connection episode.
 if(autoFlight&&!external)return;
 saveRecovery(c,'confirmed');
 if(!enabled(c))return;
 if(autoFlight){autoFlight.recheck=true;return;}
 void autoResume('recovered');
}
function clearAuto(){clearTimeout(autoTimer);autoTimer=null;autoContext=null;autoDue=0;}
let activeGroups=new Map();
async function collect(c){const list=[];for(const g of groups){if(!valid(c))return [];try{if(await g.pending())list.push(g);else if(budget(c,g.id).attempts)saveBudget(c,g.id,empty());}catch(e){/* A local queue read failure must not block other groups or reset its allowance. */console.warn('Cannot inspect pending '+g.label,e.message);}}if(valid(c))activeGroups.set(scopeKey(c),list.map(g=>g.id));return list;}
function arm(c,delay=8000){
 if(!available(c)||!enabled(c)||window.idleSync14341?.running)return;
 const due=Date.now()+Math.max(0,delay);
 if(autoTimer&&autoContext?.actor===c.actor&&autoContext?.client===c.client&&autoDue<=due)return;
 clearAuto();autoContext=c;autoDue=due;
 autoTimer=setTimeout(()=>{autoTimer=null;autoContext=null;autoDue=0;if(available(c))void autoResume('retry');},Math.max(0,delay));
 window.offline14239?.changed?.();
}
function retrySoon(){
 if(!modern())return legacyRetrySoon();
 const c=context();if(navigator.onLine===false)markDisconnected();if(!available(c)||!enabled(c))return;
 // New save may belong to an unrelated group with a fresh allowance.
 if(autoFlight){autoFlight.recheck=true;return;}arm(c);
}
async function autoResume(reason='event'){
 const c=context();if(navigator.onLine===false)markDisconnected();if(!available(c)||!enabled(c)||document.hidden&&!['retry','recovered'].includes(reason)||window.idleSync14341?.running)return;
 if(autoFlight?.actor===c.actor&&autoFlight.client===c.client)return autoFlight.promise;
 if(autoTimer&&reason==='return'&&recoveryState(c)!=='confirmed')return;
 clearAuto();const task={...c,recheck:false};autoFlight=task;
 const execute=async()=>{
  if(!available(c)||!enabled(c))return;
  await window.journalDurable14385?.initialize();await window.offlineAudit143174?.initialize();await window.localFirst14333?.initialize?.();
  if(!available(c))return;
  const list=await collect(c);
  if(!available(c)||!enabled(c))return;
  // Consume confirmed restoration once, while holding the account's delivery
  // lock. A second tab/duplicate event cannot renew the same allowance again.
  const restored=recoveryState(c)==='confirmed';
  if(restored){for(const g of list)saveBudget(c,g.id,empty());saveRecovery(c,'');}
  const now=Date.now(),eligible=list.filter(g=>{const v=budget(c,g.id);return v.attempts<MAX_RETRIES&&v.next<=now;});
  if(eligible.length){
   let connected=false;
   try{if(!restored||window.offline14239?.offline?.())await offline14239.confirmConnection(true);connected=available(c);}catch(e){if(!valid(c))return;if(!transient(e))return;markDisconnected();}
   // A failed connection probe is charged only to groups that actually had
   // eligible pending saves. Each group keeps its own backoff and cap.
   for(const g of eligible){
    if(!available(c)||!enabled(c))break;
    try{if(!await g.pending()){saveBudget(c,g.id,empty());continue;}}catch(e){continue;}
    const n=budget(c,g.id).attempts+1;
    saveBudget(c,g.id,{attempts:n,next:Date.now()+Math.min(120000,8000*2**(n-1))});
    if(connected&&!window.offline14239?.offline?.()){try{await g.send();}catch(e){if(!valid(c))return;}}
   }
  }
  if(!valid(c))return;
  const remaining=await collect(c),retry=remaining.map(g=>budget(c,g.id)).filter(v=>v.attempts<MAX_RETRIES);
  if(recoveryState(c)==='confirmed')task.recheck=true;else if(retry.length)arm(c,Math.max(0,Math.min(...retry.map(v=>v.next||Date.now()))-Date.now()));
 };
 task.promise=Promise.resolve().then(()=>navigator.locks?navigator.locks.request(scopeKey(c),recoveryState(c)==='confirmed'?{}:{ifAvailable:true},lock=>lock?execute():undefined):execute()).catch(e=>{if(valid(c))console.warn('Saved-data delivery could not start',e.message);}).finally(()=>{
  if(autoFlight!==task)return;autoFlight=null;
  if(valid(c)&&enabled(c)&&recoveryState(c)==='confirmed'&&task.recheck){void autoResume('recovered');}
  else if(valid(c)&&task.recheck&&!autoTimer){void collect(c).then(list=>{if(valid(c)&&list.some(g=>budget(c,g.id).attempts<MAX_RETRIES))arm(c);}).catch(()=>{});}
  window.offline14239?.changed?.();
 });
 return task.promise;
}
function resume(reason='event'){return modern()?autoResume(reason):legacyResume(reason);}
function manualStart(){if(!modern())return;clearAuto();return autoFlight?.promise;}
async function manualAdditional(){if(!modern())return;const c=context();for(const send of [()=>window.vouchers14299?.resumePending?.(),()=>window.TemplateCloud275?.resumePending?.(),()=>window.UpcomingPlans280?.resumePending?.()]){if(!available(c)||window.offline14239?.offline?.())break;await send();}}
function manualFinished(){if(!modern())return;const c=context();if(valid(c))void collect(c).catch(()=>{});}
function retryStatus(){const c=context(),rows=c.actor?groups.map(g=>({id:g.id,label:g.label,attempts:budget(c,g.id).attempts,pending:(activeGroups.get(scopeKey(c))||[]).includes(g.id)})).filter(g=>g.pending||g.attempts):[];const pausedGroups=rows.filter(g=>g.attempts>=MAX_RETRIES);return {enabled:enabled(c),attempts:Math.max(0,...rows.map(g=>g.attempts)),max:MAX_RETRIES,paused:pausedGroups.length>0,running:!!autoFlight,scheduled:!!autoTimer,groups:rows,pausedGroups:pausedGroups.map(g=>g.label)};}
function inBooks(){const panel=document.querySelector('.tab-content.active');return panel?.dataset.module==='transactions'||['journal','user-entry-review','period-review','transactions-recurring','transactions-budget14313','transactions-vouchers14299','transactions-closing14325','transactions-voided'].includes(panel?.id);}
window.bookkeepingDelivery516={markDisconnected,confirmedConnection,resume,retrySoon,transient,pending,manualStart,manualAdditional,manualFinished,retryStatus,setEnabled,get running(){return !!flight||!!autoFlight;}};
// Modern recovery waits for the existing event-driven connection check to confirm the database.
window.addEventListener('online',()=>{if(!modern())void resume('online');});
window.addEventListener('session-online14333',()=>void resume('session'));
window.addEventListener('page113',()=>{const here=inBooks();if(here&&!lastArea)void resume('return');lastArea=here;});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&(modern()||inBooks()))void resume('foreground');});
window.addEventListener('offline',()=>{markDisconnected();clearTimeout(timer);timer=null;clearAuto();});
})();
