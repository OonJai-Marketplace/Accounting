/* Keep rendered workspaces for this authenticated session. Data and form changes invalidate only their dependants. */
(()=>{'use strict';
const prepared=new Map(),shelves=new Map(),versions={journal:0,payroll:0,reference:0,review:0,settings:0};
let preparingTarget='',owner='',ownerClient=null,navigation=0,rendering=false,building=false,pendingBuild=null,queued=false;
const current=()=>document.querySelector('.tab-content.active')?.id||'';
const client=()=>typeof ojmDb==='undefined'?null:ojmDb;
const actor=()=>typeof liveProfile==='undefined'?'':liveProfile?.id||'';
const allowed=id=>!!actor()&&!!document.getElementById(id)&&(typeof canAccessAppTarget!=='function'||canAccessAppTarget(id));
function groups(id){if(id==='dashboard')return ['journal','payroll','review','reference','settings'];if(/^payroll-|^hr-|^tax-/.test(id))return ['payroll','reference','journal','settings'];if(/^report-|^transactions-|^journal$|^period-review$|^accounts-|^trial-balance$|^account-balances$/.test(id))return ['journal','reference','review','payroll','settings'];if(/sub-users|user-entry|entry-submissions/.test(id))return ['review','journal','reference','settings'];if(/chart|sub-account|currency/.test(id))return ['reference'];return ['settings','reference'];}
function signature(id){const keys=groups(id),out=[actor(),client(),window.workspaceRequest138?.target||'',...keys.map(k=>versions[k])];
 if(keys.includes('reference'))out.push(AccountingStore.accounts,AccountingStore.subAccounts,CurrencyStore.currencies);
 if(keys.includes('journal'))out.push(JournalModule.entries,PeriodReview.periods,window.preparedViews14340?.revision?.());
 if(keys.includes('payroll'))out.push(Work82.employees,Work82.leaves,Work82.runs,Work82.reports,JSON.stringify(window.hrCalendar14306?.config()?.employeeOrder143154||[]));
 if(['payroll-entries','payroll-deductions','hr-attendance'].includes(id))out.push(Work82.run,Work82.employee,Work82.runRecord?.id,Work82.run?.month,Work82.run?.status);
 if(id==='payroll-overview')out.push(Work82.run?.status==='finalized'?Work82.run:JSON.stringify(Work82.run),typeof appLocalDate==='function'?appLocalDate().slice(0,7):'');
 if(keys.includes('review'))out.push(typeof reviewStaffJournals==='undefined'?null:reviewStaffJournals,typeof liveProfiles==='undefined'?null:liveProfiles,typeof activeSubUserId==='undefined'?'':activeSubUserId,DemoAccess.submissions);
 if(id==='transactions-voided')out.push(typeof LiveTransactionAudit==='undefined'?null:LiveTransactionAudit);
 if(/accounts-|trial-balance|account-balances/.test(id))out.push(JSON.stringify(Accounts69));
 if(id.startsWith('report-'))out.push(JSON.stringify(PeriodReview.periods),window.reportWindow143195?.revision(),Reports79.allMonths14331,Reports79.basis,JSON.stringify(Reports79.cash),JSON.stringify(Reports79.payroll),Reports79.from,Reports79.to,Reports79.mode,Reports79.currency,Reports79.account,Reports79.query,JSON.stringify(Reports79.selectedMonths14331||[]));
 return out;
}
const equal=(a,b)=>a?.length===b.length&&a.every((v,i)=>v===b[i]);
function remember(id){const node=id&&document.getElementById(id);if(!node||!allowed(id)||window.startup14257?.requirements(id).some(name=>!startup14257.isPrepared(name))||node.querySelector('.r79[aria-busy="true"]'))prepared.delete(id);else prepared.set(id,signature(id));}
function valid(id){if(id==='sub-users-workspace'&&String(document.querySelector('#subUserWorkspacePanel [data-workspace-owner252]')?.dataset.workspaceOwner252||'')!==String(activeSubUserTab()?.userId||''))return false;return owner===actor()&&ownerClient===client()&&prepared.has(id)&&equal(prepared.get(id),signature(id));}
function holdPayroll(except=''){for(const id of ['payroll-entries','payroll-deductions']){if(id===except)continue;const node=document.querySelector('#'+id+' .desktop82');if(node){node.remove();shelves.set(id,node)}}}
function restore(id){if(owner!==actor()||ownerClient!==client()){shelves.clear();return}if(!['payroll-entries','payroll-deductions'].includes(id))return;holdPayroll(id);const node=shelves.get(id);if(node&&!document.querySelector('#'+id+' .desktop82')){document.getElementById(id)?.append(node);shelves.delete(id)}}
function invalidate(group,prepare=true){if(group)versions[group]=(versions[group]||0)+1;else prepared.clear();window.activity477?.changed(group);if(prepare)schedule();}
function schedule(){if(window.idleSync14341&&!idleSync14341.allowed())return;if(queued||building||!window.startup14257?.prepared||!actor())return;queued=true;setTimeout(()=>{queued=false;if(!building)void build(false).catch(e=>window.localFirst14333?.setNotice('Screen preparation needs retry: '+e.message))},0)}
function renderer(id){
 if(id==='dashboard')return ()=>window.dashboardWarm112?.render();
 if(id==='entry-submissions')return ()=>window.renderEntrySubmissions?.();
 if(id==='transactions-vouchers14299')return ()=>window.vouchers14299?.open();
 if(id==='journal')return ()=>{renderJournalHistoryTable();renderReopened67()};
 if(id==='transactions-all')return ()=>{window.budgetWorkflow14316?.prepareHistory?.();renderAllTransactionsTable()};
 if(id==='transactions-voided')return ()=>renderVoidedTransactionsTable();
 if(id==='transactions-new')return ()=>renderNewTransactionsTable();
 if(id==='period-review')return ()=>renderPeriodReview();
 if(id==='user-entry-review')return ()=>{renderUserEntryReview();window.budgetWorkflow14316?.prepareFinalization?.()};
 if(id==='sub-users-workspace')return ()=>renderSubUserWorkspace();
 if(id==='sub-users-home14229')return ()=>window.TeamHome14227?.prepare?.();
 if(id==='accounts-modular-container'||id==='trial-balance'||id==='account-balances')return ()=>renderAccounts69();
 if(id==='chart-of-accounts')return ()=>renderChartOfAccountsTable();
 if(id==='sub-accounts')return ()=>renderSubAccountsTable();
 if(id==='transactions-recurring')return ()=>{window.renderSchedules14364?.();window.renderRecurringWarnings?.()};
 if(id.startsWith('tax-'))return ()=>window.taxReports102?.render();
 if(id==='hr-calendar')return ()=>window.hrCalendar14306?.render();
 if(id.startsWith('hr-'))return ()=>window.renderHr99?.();
 if(id.startsWith('payroll-')||['transactions-budget14313','report-subusers82','report-financing82','report-payroll'].includes(id))return ()=>window.renderWork82?.();
 if(id.startsWith('report-')&&typeof reportNames79!=='undefined'&&reportNames79[id.replace(/^report-(open-)?/,'')])return ()=>renderReports79();
 if(id==='report-reconciliation')return ()=>window.workspace14337?.summary();
 if(id==='local-events'||id==='local-events-account')return ()=>window.localEvents14364?.render();
 return null;
}
async function build(initial=true,all=initial&&!window.startup14257?.restoring&&!window.startup14257?.onDemand?.()){if(pendingBuild){if(initial&&!all){const who=actor(),db=client();return pendingBuild.then(()=>actor()===who&&client()===db?build(initial,all):undefined);}return pendingBuild;}const who=actor(),db=client();if(!who)return;if(owner!==who||ownerClient!==db){prepared.clear();shelves.clear();owner=who;ownerClient=db}
 pendingBuild=Promise.resolve().then(async()=>{building=true;const reportKind=typeof Reports79==='undefined'?null:Reports79.kind;
 try{
  if(initial&&current()==='local-events'&&liveProfile?.role==='admin'&&allowed('local-events'))await window.localEvents14364?.load();
  if(actor()!==who||client()!==db)throw Error('Account changed while preparing screens.');
  if(all&&allowed('report-bs'))window.prepareReportDefaults14364?.();
  const initialView=current();
  const ids=all&&!window.startup14257?.interactive?[...document.querySelectorAll('.tab-content[id]')].map(node=>node.id):[initialView];
  // Build the visible screen last so shared controls and report selections end on it.
  const targets=[...new Set([...ids.filter(id=>id!==initialView),initialView])].filter(allowed).filter(id=>!window.startup14257?.requirements||startup14257.requirements(id==='accounts-modular-container'?Location69.view:id).every(name=>startup14257.isPrepared(name)));
  for(const id of targets){if(!initial&&window.idleSync14341&&!idleSync14341.allowed())break;if(actor()!==who||client()!==db)throw Error('Account changed while preparing screens.');if(!initial&&valid(id))continue;
   const fn=renderer(id);if(!fn)continue;
   preparingTarget=id;const node=document.getElementById(id),prior=[...document.querySelectorAll('.tab-content.active')];const swapped=!node.classList.contains('active');if(swapped&&window.startup14257?.onDemand?.())continue;if(swapped){prior.forEach(n=>n.classList.remove('active'));node.classList.add('active');}restore(id);
   let result;try{rendering=true;result=window.preparedViews14340?.withPreparation?preparedViews14340.withPreparation(fn):fn();if(result?.then)result=await result;if(initial&&result!==false)window.tableResize143117?.prepare?.(node);}
   catch(error){prepared.delete(id);console.warn('Screen will load on opening:',id,error.message);continue;}
   finally{rendering=false;if(swapped&&current()===id&&actor()===who&&client()===db){node.classList.remove('active');prior.forEach(n=>n.classList.add('active'));}holdPayroll(current());}
   if(result===false){prepared.delete(id);continue;}if(actor()!==who||client()!==db)throw Error('Account changed while preparing screens.');prepared.set(id,signature(id));
   await new Promise(resolve=>setTimeout(resolve,0));if(actor()!==who||client()!==db)throw Error('Account changed while preparing screens.');
  }
 }finally{if(reportKind!==null)Reports79.kind=reportKind;building=false;pendingBuild=null;preparingTarget='';restore(current());window.shell113?.sync();}
 });return pendingBuild;
}
async function finish(){
 const who=actor(),db=client();window.startup14257.preparing=true;
 // The navigation shell is visible during preparation. Build only its chosen
 // screen here; rendering other tabs would briefly expose them while switching.
 try{
  for(let attempt=0;attempt<3;attempt++){
   const selected=current();await build(true,false);
   if(current()===selected||actor()!==who||client()!==db)break;
  }
  if(actor()!==who||client()!==db)return;window.startup14257.prepared=true;
 }
 finally{window.startup14257.preparing=false;}
 // Resume ordinary saved work only after cached screens are usable.
 if(actor()!==who||client()!==db)return;
 window.startup14257.interactive=true;document.body.classList.remove('startup-pending1443');
 const box=document.getElementById('startup1443');if(box)box.hidden=true;window.idleSync14341?.preparation('');window.dispatchEvent(new Event('workspace-opened421'));
}
function ready(){
 const original=window.preparedViews14340;original.build=()=>build(true);
 const hydrate=window.hydrateSupabaseSession;window.hydrateSupabaseSession=async function(session,...args){const result=await hydrate.call(this,session,...args);if(actor()===session?.user?.id&&window.startup14257?.dataReady&&!window.startup14257.prepared)await finish();return result};
 const names=['renderJournalHistoryTable','renderReopened67','renderNewTransactionsTable','renderAllTransactionsTable','renderVoidedTransactionsTable','renderAccounts69','renderReports79','renderWork82','renderHr99','renderChartOfAccountsTable','renderSubAccountsTable','renderUserEntryReview','renderSubUserWorkspace','renderPeriodReview','renderEntrySubmissions'];
 for(const name of names){const fn=window[name];if(typeof fn!=='function')continue;window[name]=function(...args){const id=current();// Financial reports validate their own rendered host and journal revision.
 if(name==='renderReports79')return fn.apply(this,args);
 if(navigation&&!building&&valid(id)){restore(id);return}const result=fn.apply(this,args);return result};}
 const switchTab=window.switchTab;window.switchTab=function(id,...args){if(['payroll-entries','payroll-deductions'].includes(id)&&allowed(id))restore(id);if(id==='payroll-overview'&&current()!==id&&window.payrollOverview269?.enter())prepared.delete(id);navigation++;try{return switchTab.call(this,id,...args)}finally{navigation--;const actual=current();restore(actual);remember(actual);holdPayroll(actual)}};
 const scroll=window.scrollToAccountModule;window.scrollToAccountModule=function(...args){navigation++;try{return scroll.apply(this,args)}finally{navigation--;const id=current();remember(id)}};
 for(const [name,group]of Object.entries({loadJournalFromSupabase:'journal',loadReferenceDataFromSupabase:'reference',loadWork82:'payroll',loadStaffJournalsForReview:'review',loadSubmissionsFromSupabase:'review',loadBusinessSettingsFromSupabase:'settings',loadTransactionAudit:'journal'})){const fn=window[name];if(typeof fn!=='function')continue;window[name]=async function(...args){const before=signature(group==='payroll'?'payroll-overview':group==='reference'?'chart-of-accounts':group==='review'?'user-entry-review':'journal');const result=await fn.apply(this,args);const after=signature(group==='payroll'?'payroll-overview':group==='reference'?'chart-of-accounts':group==='review'?'user-entry-review':'journal');if(!equal(before,after))invalidate(group);return result};}
 document.addEventListener('input',e=>{if(!e.isTrusted)return;const id=e.target.closest('.tab-content')?.id;if(!id)return;if(['payroll-entries','payroll-deductions','hr-attendance'].includes(id))versions.payroll++;},true);
 document.addEventListener('change',e=>{if(!e.isTrusted)return;const id=e.target.closest('.tab-content')?.id;if(id?.startsWith('settings-'))invalidate('settings',false);else if(id)prepared.delete(id);},true);
 window.addEventListener('idle-sync14341',schedule);
 window.addEventListener('pagehide',event=>{if(!event.persisted){prepared.clear();shelves.clear()}});
}
window.workspaceViews14364={build,finish,remember,invalidate,restore,retainPayroll:holdPayroll,reuseView:id=>navigation>0&&!building&&valid(id),get rendering(){return rendering},get preparing(){return building},get navigating(){return navigation>0},state:()=>({owner,preparingTarget,differences:Object.fromEntries([...prepared].filter(([id,s])=>!valid(id)).map(([id,s])=>[id,signature(id).map((v,i)=>v!==s[i]?i:null).filter(v=>v!==null)])),prepared:[...prepared.keys()],stale:[...prepared.keys()].filter(id=>!valid(id)),shelved:[...shelves.keys()]})};
if(document.readyState==='loading')window.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();
