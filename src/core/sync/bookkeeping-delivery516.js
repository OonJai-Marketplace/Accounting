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
// One account-scoped automatic delivery budget, across reconnect, tab and login.
// A manual attempt is independent. No timer is left after seven automatic tries.
const MAX_RETRIES=7,modern=()=>window.offline14239?.onlineFirst?.()===true;
let autoFlight=null,autoTimer=null,autoContext=null,retryRequested=false;
const budgets=new Map();
const budgetKey=c=>'ojm-auto-delivery530:'+c.scope+':'+c.actor;
const preferences=new Map();
const preferenceKey=c=>budgetKey(c)+':enabled';
function enabled(c=context()){const k=preferenceKey(c);try{const saved=localStorage.getItem(k);if(saved!==null)return saved!=='false';}catch{}return preferences.get(k)!==false;}
function setEnabled(value){const c=context();if(!valid(c))return;value=!!value;preferences.set(preferenceKey(c),value);try{localStorage.setItem(preferenceKey(c),String(value));}catch{}if(!value)clearAuto();else void resume('enabled');window.offline14239?.changed?.();}

function count(c){const k=budgetKey(c);try{const n=Math.max(0,Math.min(MAX_RETRIES,Number(localStorage.getItem(k))||0));budgets.set(k,n);return n;}catch{return budgets.get(k)||0;}}
function setCount(c,n){const k=budgetKey(c);budgets.set(k,n);try{if(n)localStorage.setItem(k,String(n));else localStorage.removeItem(k);}catch{}window.offline14239?.changed?.();}
function clearAuto(){clearTimeout(autoTimer);autoTimer=null;autoContext=null;}
function localPending(){
 return pending()||
  (window.localFirst14333?.state?.().jobs||[]).some(j=>waiting(j.status))||
  (window.offline14239?.queue?.()||[]).some(j=>j.payload?.p_owner===actor()&&!j.payload?.p_edit_ids?.length&&(j.status==='pending'||j.status==='attention'&&j.retryable421))||
  (window.journalDurable14385?.pending()||[]).some(j=>j.status==='saved'&&j.voucher&&!j.voucherLinked)||
  window.TemplateCloud275?.hasPending?.();
}
async function hasPending(){return !!(localPending()||await window.UpcomingPlans280?.hasPending?.()||await window.vouchers14299?.hasPendingDelivery?.());}
function arm(c){
 if(!available(c)||!enabled(c)||autoTimer||count(c)>=MAX_RETRIES||window.idleSync14341?.running)return;
 autoContext=c;const delay=Math.min(120000,8000*2**Math.max(0,count(c)-1));
 autoTimer=setTimeout(()=>{autoTimer=null;autoContext=null;if(available(c))void autoResume('retry');},delay);
 window.offline14239?.changed?.();
}
function retrySoon(){
 if(!modern())return legacyRetrySoon();
 const c=context();if(!available(c)||!enabled(c))return;
 if(autoFlight){retryRequested=true;return;}
 arm(c);
}
async function autoResume(reason='event'){
 const c=context();if(!available(c)||!enabled(c)||document.hidden&&reason!=='retry'||window.idleSync14341?.running)return;
 if(autoFlight?.actor===c.actor&&autoFlight.client===c.client)return autoFlight.promise;
 if(autoTimer&&autoContext?.actor===c.actor&&autoContext?.client===c.client&&reason!=='retry')return;
 clearAuto();const task={...c};autoFlight=task;retryRequested=false;
 const execute=async()=>{
  if(!available(c)||!enabled(c)||count(c)>=MAX_RETRIES)return;
  await window.journalDurable14385?.initialize();await window.offlineAudit143174?.initialize();await window.localFirst14333?.initialize?.();
  if(!available(c))return;
  if(!await hasPending()){setCount(c,0);return;}
  if(count(c)>=MAX_RETRIES)return;
  setCount(c,count(c)+1);
  try{await offline14239.confirmConnection(true);}catch(e){if(valid(c)&&transient(e))retryRequested=true;return;}
  if(!available(c))return;
  const tasks=[
   async()=>{if((window.journalDurable14385?.pending()||[]).some(j=>waiting(j.status)||j.status==='saved'&&j.voucher&&!j.voucherLinked))await journalDurable14385.sync({delivery:true});},
   async()=>{if((window.offlineAudit143174?.pending()||[]).some(j=>waiting(j.status)))await offlineAudit143174.sync();},
   ()=>window.localFirst14333?.resumeBookkeeping(),
   ()=>window.offline14239?.resumeStaff(),
   ()=>window.localFirst14333?.resumeApproved?.(),
   ()=>window.vouchers14299?.resumePending?.(),
   ()=>window.TemplateCloud275?.resumePending?.(),
   ()=>window.UpcomingPlans280?.resumePending?.()
  ];
  for(const send of tasks){if(!available(c)||!enabled(c)||window.offline14239?.offline?.())break;try{await send();}catch(e){if(valid(c)&&transient(e))retryRequested=true;}}
  if(valid(c)&&await hasPending())retryRequested=true;else if(valid(c)&&!retryRequested)setCount(c,0);
 };
 task.promise=Promise.resolve().then(()=>navigator.locks?navigator.locks.request('ojm-auto-delivery530:'+c.scope+':'+c.actor,{ifAvailable:true},lock=>lock?execute():undefined):execute()).catch(e=>{if(valid(c)&&transient(e))retryRequested=true;}).finally(()=>{
  if(autoFlight!==task)return;autoFlight=null;
  if(valid(c)&&retryRequested)arm(c);
  window.offline14239?.changed?.();
 });
 return task.promise;
}
function resume(reason='event'){return modern()?autoResume(reason):legacyResume(reason);}
function manualStart(){if(!modern())return;clearAuto();return autoFlight?.promise;}
async function manualAdditional(){if(!modern())return;const c=context();for(const send of [()=>window.vouchers14299?.resumePending?.(),()=>window.TemplateCloud275?.resumePending?.(),()=>window.UpcomingPlans280?.resumePending?.()]){if(!available(c)||window.offline14239?.offline?.())break;await send();}}
function manualFinished(){if(!modern())return;const c=context();if(valid(c))void hasPending().then(waiting=>{if(valid(c)&&!waiting)setCount(c,0);}).catch(()=>{});}
function retryStatus(){const c=context(),attempts=c.actor?count(c):0;return {enabled:enabled(c),attempts,max:MAX_RETRIES,paused:attempts>=MAX_RETRIES&&!autoFlight,running:!!autoFlight,scheduled:!!autoTimer};}
function inBooks(){const panel=document.querySelector('.tab-content.active');return panel?.dataset.module==='transactions'||['journal','user-entry-review','period-review','transactions-recurring','transactions-budget14313','transactions-vouchers14299','transactions-closing14325','transactions-voided'].includes(panel?.id);}
window.bookkeepingDelivery516={resume,retrySoon,transient,pending,manualStart,manualAdditional,manualFinished,retryStatus,setEnabled,get running(){return !!flight||!!autoFlight;}};
window.addEventListener('online',()=>void resume('online'));
window.addEventListener('session-online14333',()=>void resume('session'));
window.addEventListener('page113',()=>{const here=inBooks();if(here&&!lastArea)void resume('return');lastArea=here;});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&(modern()||inBooks()))void resume('foreground');});
window.addEventListener('offline',()=>{clearTimeout(timer);timer=null;clearAuto();});
})();
