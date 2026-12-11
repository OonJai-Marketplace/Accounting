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
function retrySoon(){
 if(timer||retrySpent||!available(context()))return;
 retrySpent=true;const c=context();
 timer=setTimeout(()=>{timer=null;if(available(c))void resume('retry');},8000+Math.random()*2000);
}
async function resume(reason='event'){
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
function inBooks(){const panel=document.querySelector('.tab-content.active');return panel?.dataset.module==='transactions'||['journal','user-entry-review','period-review','transactions-recurring','transactions-budget14313','transactions-vouchers14299','transactions-closing14325','transactions-voided'].includes(panel?.id);}
window.bookkeepingDelivery516={resume,retrySoon,transient,pending,get running(){return !!flight;}};
window.addEventListener('online',()=>void resume('online'));
window.addEventListener('session-online14333',()=>void resume('session'));
window.addEventListener('page113',()=>{const here=inBooks();if(here&&!lastArea)void resume('return');lastArea=here;});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&inBooks())void resume('foreground');});
window.addEventListener('offline',()=>{clearTimeout(timer);timer=null;});
})();
