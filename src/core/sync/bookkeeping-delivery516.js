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
