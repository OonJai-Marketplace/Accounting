/* Load the selected workspace and its shared dependencies; full preparation is explicit. */
(()=>{'use strict';let job,retryTimer14338,shellStatus;
const onDemand=()=>document.documentElement.dataset.device132!=='phone';
function requirements(view){
 if(view==='dashboard'){
  if(!onDemand())return ['reference','journal','business','profiles','payroll','review','home','schedules','workflow'];
  const tab=window.dashboardWarm112?.state.tab||'Home';
  return ['reference','journal','business',...(['Home','Overview','Operation'].includes(tab)&&window.access113?.can('transactions-recurring')?['workflow','schedules']:[]),...(tab==='People'&&window.access113?.can('user-entry-review')?['profiles','review','submissions']:[])];
 }
 if(view==='report-payroll'||view==='report-financing82'||view==='report-subusers82'||view==='transactions-budget14313')return ['reference','business','profiles','payroll'];
 if(view==='report-reconciliation')return ['reference','journal','business'];
 if(view.startsWith('report-'))return ['reference','journal','reports','business'];
 if(view==='settings-users'||view==='users-permissions')return ['reference','profiles'];
 if(view==='sub-users-home14229')return ['reference','profiles','home'];
 if(view==='transactions-recurring')return ['reference','business','journal','schedules','workflow'];
 if(view==='transactions-voided')return ['reference','audit'];
 if(['journal','period-review','transactions-all','transactions-new'].includes(view))return ['reference','journal','business','workflow',...(liveProfile?.role==='admin'?['opening']:[])];
 if(['entry-submissions','submissions','user-entry-review'].includes(view))return ['reference','business','profiles','submissions','review'];
 if(view==='document-editor105')return ['business','documents'];
 if(view.startsWith('tax-'))return ['reference','business','journal','payroll'];
 if(/^(payroll|hr)-/.test(view)||['employee-accounts','settings-payroll','settings-tax','settings-integration82'].includes(view))return ['reference','business','payroll'];
 if(view==='settings-organization14229')return ['reference','profiles','home'];
 if(view==='sec-other-accounts'||view==='sec-general-ledger')return ['reference','journal','business'];
 if(view==='settings-legal')return ['business','legal'];
 if(view==='sub-users-workspace')return ['reference','profiles','business','review'];
 if(/chart|sub-account|currency/.test(view))return ['reference'];
 if(view.startsWith('settings-'))return ['business'];
 return ['reference','journal','business'];
}
async function prepareSchedules(force){
 if(liveProfile.role!=='admin'||!access113.can('transactions-recurring'))return;
 if(await window.loadSchedules91(force)===false)throw Error('Schedules could not be loaded');
 if(!window.UpcomingPlans280||await window.UpcomingPlans280.load(force))return;
 // Devices upgraded offline can lack their first plan list. Upcoming displays
 // the download error locally and can retry without locking unrelated screens.
 if(!force&&window.offline14239?.offline())return;
 throw Error('Prepared journal plans could not be loaded');
}
function pending(show,message='Loading this area…',retry){
 const shell=onDemand()&&document.getElementById('loginGate')?.classList.contains('is-authenticated');
 document.body.classList.toggle('startup-pending1443',show&&!shell);
 let box=document.getElementById('startup1443');
 if(!box){box=document.createElement('section');box.id='startup1443';box.setAttribute('role','status');box.innerHTML=(window.loading1444?.markup()||'')+'<p></p><button type="button" class="je-btn" hidden>Retry loading</button>';document.body.append(box)}
 window.idleSync14341?.preparation(show?message:'',retry);
 box.hidden=!show||shell;
 if(shell){shellStatus?.(show,message,retry);return;}
 box.setAttribute('aria-label',message);const copy=box.querySelector('p');copy.textContent=message;copy.hidden=false;
 const motion=box.querySelector('.loading-orbit1444');if(motion)motion.hidden=!!retry;
 const b=box.querySelector('button');b.hidden=!retry;b.onclick=retry||null;budgetShortcut(box,retry);
}
// Offer the existing budget dialogs only after this account's own budget data is ready.
function budgetAvailable(){
 const id=typeof liveProfile==='undefined'?null:liveProfile?.id;
 return !!id && liveProfile.role==='admin' && Work82.loaded && !Work82.error && !Work82.loading &&
  Work82.owner===id && !window.workspaceRequest138?.target &&
  window.access113?.can('transactions-budget14313') &&
  ['reference','business','profiles','payroll'].every(name=>window.startup14257?.isPrepared(name));
}
function budgetShortcut(box,retry){
 let button=box.querySelector('[data-open-budget]');
 if(!retry||!budgetAvailable()){button?.remove();return;}
 if(!button){button=document.createElement('button');button.type='button';button.className='je-btn';
  button.dataset.openBudget='';button.textContent='Open Budget Requests';box.append(button);}
 const owner=liveProfile.id,client=ojmDb;
 button.onclick=()=>{
  if(owner===liveProfile?.id&&client===ojmDb&&budgetAvailable())window.budgetWorkflow14316.chooseRequest(true);
 };
}
function ready(){window.startupData1443=async function(check){clearTimeout(retryTimer14338);const actor=liveProfile.id,fresh=typeof freshLoginRequested!=='undefined'&&freshLoginRequested;const current={actor,loaded:new Map(),done:new Set(),readyViews:new Set(),stale:new Set(),generation:0,refreshNeeded:!onDemand()&&fresh};job=current;window.yearWindow14333?.reset();window.payrollWindow14334?.reset();document.getElementById('areaLoading541')?.remove();document.querySelectorAll('[data-area-loading]').forEach(n=>{n.removeAttribute('data-area-loading');n.querySelector(':scope > .area-loading-status')?.remove()});window.startup14257.dataReady=false;window.startup14257.interactive=false;window.startup14257.preparing=false;window.startup14257.background=false;window.startup14257.restoring=!fresh;
 const valid=()=>{check();if(job!==current||liveProfile?.id!==actor)throw Error('Session changed')};
 const tasks={opening:()=>window.openingBalances14234?.check(true),reference:async force=>{
  await Promise.all([loadReferenceDataFromSupabase(),window.AccountGroups143180?.prepare(force)]);
  valid();await window.TemplateCloud275?.sync();
 },journal:(force,options)=>loadJournalFromSupabase({cacheFirst:!force&&(!onDemand()||window.offline14239?.offline?.()),...options}),reports:force=>window.reportWindow143195?.preload(force),business:()=>loadBusinessSettingsFromSupabase(),profiles:()=>loadProfilesFromSupabase(),legal:()=>loadLegalDocumentsFromSupabase(),submissions:()=>loadSubmissionsFromSupabase(),review:()=>loadStaffJournalsForReview(),home:async force=>{const result=await window.Organization14229.loadHome(force);valid();window.TeamHome14227?.usePrepared(result)},audit:async force=>{await loadTransactionAudit(force);await window.workspace138?.prepareAudit(force)},workflow:async force=>{if(force)await window.workflow136?.reload({skipJournal:true});else if(window.workflowReady1443)await window.workflowReady1443;else await window.workflow136?.reload({skipJournal:true});if(!onDemand()&&window.workflow136?.state.todoError)throw Error(workflow136.state.todoError)},schedules:prepareSchedules,payroll:async force=>{if(liveProfile.role!=='admin')return;await loadWork82(force);if(Work82.error)throw Error(Work82.error);if(!force)try{await payrollTaxSettings.load()}catch(e){valid();showAppNotification('Payroll Settings',e.message,true)}},documents:async force=>{if(!access113.can('document-editor105'))return;await window.documentWorkspace105?.prepare();const r=await window.localFirst14333.loadDocuments(force);if(r.error)throw r.error}};
 const run=(name,force=false,options)=>{if(force&&current.loaded.has(name)&&!current.done.has(name))return current.loaded.get(name);const retain=!!options?.retainReady&&current.done.has(name);if(force){current.loaded.delete(name);if(!retain)current.done.delete(name);}if(!current.loaded.has(name)){const promise=Promise.resolve().then(()=>{valid();if(name==='payroll')return Promise.all([run('reference'),run('business')]);if(name==='reports')return run('journal');if(name==='journal'||name==='schedules')return run('reference')}).then(async()=>{if(force)window.idleSync14341?.areaStatus(name,'refreshing');const before=window.offline14239?.cacheRevision,load=()=>tasks[name](force,options);const result=force&&window.offline14239?.freshReads?await offline14239.freshReads(load):await load();const fallback=before!==window.offline14239?.cacheRevision||onDemand()&&window.offline14239?.offline?.();if(fallback)current.stale.add(name);else current.stale.delete(name);if(force&&fallback&&!options?.allowBackup)throw Error('Showing downloaded '+name+' records; the latest server copy is still pending.');return result}).then(v=>{valid();current.done.add(name);if(force&&!current.stale.has(name))window.idleSync14341?.areaUpdated(name);return v}).catch(e=>{current.loaded.delete(name);if(retain){current.done.add(name);current.stale.add(name);current.loaded.set(name,Promise.resolve());}if(force)window.idleSync14341?.areaStatus(name,'failed');throw e});current.loaded.set(name,promise)}return current.loaded.get(name)};
 const daily=()=>['reference','business','profiles','workflow',...(liveProfile.role==='admin'?['opening']:[]),...(access113.can('settings-legal')&&liveProfile.role==='admin'?['legal']:[]),...(access113.can('transactions-recurring')&&liveProfile.role==='admin'?['schedules']:[]),...(access113.can('transactions-voided')?['audit']:[]),...(access113.can('user-entry-review')?['submissions']:[]),...(access113.can('user-entry-review')||access113.can('sub-users-workspace')?['review']:[]),...(access113.can('sub-users-home14229')?['home']:[]),...(access113.can('journal')||access113.can('sec-general-ledger')?['journal']:[]),...(Object.keys(reportNames79).some(kind=>access113.can('report-'+kind))?['reports']:[]),...(liveProfile.role==='admin'?['payroll']:[]),...(access113.can('document-editor105')?['documents']:[])];
 async function prepare(force,manual=false){
  const failures=[],names=force?daily():[...new Set([...daily(),...requirements(Location69.view),'workflow'])];
  const stages=[['reference','business','profiles'],['opening','workflow','legal','schedules'],['audit','submissions','review','home'],['journal','reports'],['payroll'],['documents']];
  const labels=['Accounts, currencies & settings','Approvals & schedules','Audit & submissions','Journal, ledger & reports','HR & payroll','Documents'];
  if(force)window.idleSync14341?.planAreas(names);
  for(let i=0;i<stages.length;i++){
   const selected=stages[i].filter(name=>names.includes(name));if(!force&&!selected.length)continue;
   const message=(force?'Refreshing ':'Preparing ')+labels[i]+' · '+(i+1)+' / 6…';
   if(force)window.idleSync14341?.progress(message);else pending(true,message);
   for(const name of selected){
    valid();if(force&&!manual&&window.idleSync14341&&!idleSync14341.allowed())return false;
    if(force&&current.refreshDone?.has(name))continue;
    if(navigator.onLine===false&&force)throw Error('Connection lost. Downloaded records and pending work remain on this device.');
    try{await run(name,force);if(force)current.refreshDone.add(name)}catch(e){valid();failures.push(name+': '+e.message)}
    await new Promise(resolve=>setTimeout(resolve,0));
   }
  }
  if(failures.length)throw Error(failures.join(' · '));return true;
 }
 function journalPeriod(view){
  if(!onDemand()||!window.yearWindow14333)return null;const recent=yearWindow14333.defaultRange(),range=month=>month?yearWindow14333.monthRange(month,month):recent;
  if(view==='dashboard'){const month=window.dashboardWarm112?.state.month;return month&&month<recent.from.slice(0,7)||month&&month>recent.to.slice(0,7)?range(month):recent;}
  if(view==='journal'||view==='transactions-new'){
   const months=typeof PeriodReview!=='undefined'&&typeof isReopened67==='function'?Object.keys(PeriodReview.periods||{}).filter(isReopened67):[];
   const editing=typeof JournalModule!=='undefined'&&JournalModule.editingEntryId?JournalModule.entries.find(l=>l.id===JournalModule.editingEntryId)?.date:null;
   if(editing)months.push(editing.slice(0,7));
   const dates=[recent.from.slice(0,7),recent.to.slice(0,7),...months].sort();
   return yearWindow14333.monthRange(dates[0],dates.at(-1));
  }
  if(view==='transactions-recurring')return recent;
  if(view==='period-review')return range(typeof PeriodReview==='undefined'?null:PeriodReview.selectedMonth);
  if(view.startsWith('tax-'))return range(window.taxReports102?.month);
  if(['sec-general-ledger','sec-other-accounts','trial-balance','account-balances','accounts-modular-container'].includes(view)&&typeof Accounts69!=='undefined')return {from:Accounts69.from,to:Accounts69.to};
  return null;
 }
 const loadArea=view=>{
  const load=()=>Promise.all(requirements(view).map(name=>{const refreshBackup=onDemand()&&current.stale.has(name)&&!current.done.has(name)&&window.offline14239?.canRefresh?.()&&!window.offline14239?.offline?.();return run(name,!!refreshBackup,refreshBackup?{allowBackup:true}:undefined)}));
  return !onDemand()&&window.offline14239?.cachedReads?offline14239.cachedReads(load):load();
 };
 current.loadFor=view=>{valid();return loadArea(view)};
 let loadingPanel=null;
 function areaStatus(panel,message,retry){
  loadingPanel?.removeAttribute('data-area-loading');document.getElementById('areaLoading541')?.remove();
  loadingPanel=null;if(!panel)return;
  loadingPanel=panel;panel.setAttribute('data-area-loading','');
  const status=document.createElement('div');status.id='areaLoading541';status.className='area-loading-status'+(retry?' area-loading-error541':'');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const motion=document.createElement('span');motion.className='area-loading-motion541';motion.setAttribute('aria-hidden','true');if(retry)motion.textContent='!';else motion.innerHTML=window.loading1444?.markup()||'';
  const copy=document.createElement('span');copy.textContent=message;status.append(motion,copy);
  if(retry){const button=document.createElement('button');button.type='button';button.className='je-btn';button.textContent='Retry';button.onclick=retry;status.append(' ',button);}
  document.body.append(status);
 }
 shellStatus=(show,message,retry)=>areaStatus(show?document.querySelector('.tab-content.active'):null,message,retry);
 window.addEventListener('workspace-opened421',()=>{if(job===current)areaStatus(null)},{once:true});
 current.activate=async()=>{
  try{valid()}catch{return;}
  if(current.initializing||window.startup14257.preparing){if(onDemand())areaStatus(document.querySelector('.tab-content.active'),'Opening this area…');return;}
  const view=Location69.view,revision=++current.generation,needed=requirements(view),panel=document.querySelector('.tab-content.active'),period=journalPeriod(view),periodMissing=period&&!yearWindow14333.covers(period.from,period.to);
  // Keep a successfully downloaded area usable; stale copies revalidate in the background.
  const payrollMissing=()=>{const p=window.payrollWindow14334?.period();return onDemand()&&needed.includes('payroll')&&p&&liveProfile.role==='admin'&&(Work82.queryFrom14333!==p.from||Work82.queryTo14333!==p.to||view.startsWith('tax-')&&period&&(period.from<p.from||period.to>p.to));};
  if(!periodMissing&&!payrollMissing()&&needed.every(n=>current.done.has(n))&&(window.startup14257.interactive||current.readyViews.has(view))){window.startup14257.interactive=true;areaStatus(null);pending(false);current.visit?.(view);return;}
  window.startup14257.interactive=false;current.failedView=null;
  const desktop=panel&&onDemand();
  if(desktop)areaStatus(panel,'Loading this area…');else pending(true,'Opening your saved workspace…');
  try{
   const before=window.offline14239?.cacheRevision;await loadArea(view);valid();
   if(current.generation!==revision)return;
   const targetPeriod=journalPeriod(view);
   if(targetPeriod&&!yearWindow14333.covers(targetPeriod.from,targetPeriod.to)){await yearWindow14333.ensure(targetPeriod.from,targetPeriod.to);valid();if(current.generation!==revision)return;}
   if(payrollMissing()){if(view.startsWith('tax-')&&targetPeriod)payrollWindow14334.select(targetPeriod.from,targetPeriod.to);await loadWork82();valid();if(Work82.error)throw Error(Work82.error);if(current.generation!==revision)return;}
   if(before!==window.offline14239?.cacheRevision&&onDemand()){for(const name of needed)current.stale.add(name);window.localFirst14333?.setNotice('Showing previously downloaded records while the database connection is weak. Saved work is retained.');}
   await window.workspaceViews14364?.build(true,false);valid();
   if(current.generation===revision){areaStatus(null);pending(false);window.startup14257.interactive=true;
    if(onDemand()&&!window.startup14257.prepared){window.startup14257.dataReady=true;window.startup14257.prepared=true;window.dispatchEvent(new Event('workspace-opened421'));}
    current.readyViews.add(view);current.loadedNow?.(view);window.offline14239?.changed?.();current.connected?.();}
  }catch(e){if(job===current&&current.generation===revision&&Location69.view===view){current.failedView=view;const message='This area could not load: '+(window.offline14239?.describeLoadError(e)||e.message);
   if(desktop)areaStatus(panel,message,()=>current.activate());else pending(true,message,()=>current.activate());}}
 };
 window.releaseLogin1443?.();
 current.refreshDone=new Set();
 current.initializing=true;
 const initial=async()=>{
  if(onDemand()){
   current.initializing=true;window.startup14257.prepared=false;
   pending(true,'Opening this area…');
   try{await window.localFirst14333?.initialize();valid();current.initializing=false;await current.activate();}
   catch(e){if(job===current)pending(true,'Could not open your saved workspace: '+(window.offline14239?.describeLoadError(e)||e.message),initial);}
   return;
  }
  const before=window.offline14239?.cacheRevision;
  window.startup14257.preparing=true;
  window.startup14257.prepared=false;
  pending(true,fresh?'Preparing your saved workspace…':'Opening your saved workspace…');
  try{
   await window.localFirst14333?.initialize();valid();
   if(fresh){
    await (window.offline14239?.cachedReads?offline14239.cachedReads(()=>prepare(false)):prepare(false));
    await window.workflowReady1443;
   }else await loadArea(Location69.view);
   valid();
   if(fresh)pending(true,'Building your saved screens…');
   if(!window.workspaceViews14364)await window.preparedViews14340?.build();
   valid();
   current.initializing=false;
   window.startup14257.dataReady=true;
   window.startup14257.interactive=!window.workspaceViews14364;
   window.startup14257.prepared=!window.workspaceViews14364;
   current.refreshNeeded=fresh&&(daily().some(name=>!current.done.has(name))||before!==window.offline14239?.cacheRevision);
   if(!window.workspaceViews14364)pending(false);
  }catch(e){
   if(job===current)pending(true,'Preparation paused: '+(window.offline14239?.describeLoadError(e)||e.message),async()=>{await initial();if(window.startup14257.dataReady)await window.workspaceViews14364?.finish()});
  }finally{if(job===current){window.startup14257.preparing=false;window.offline14239?.changed()}}
 };
 let backgroundJob;const background=(manual=false)=>{if(!manual&&(onDemand()||!current.refreshNeeded))return Promise.resolve();if(current.initializing||!manual&&window.idleSync14341&&!idleSync14341.allowed())return Promise.resolve();if(job!==current||liveProfile?.id!==actor||navigator.onLine===false)return Promise.resolve();if(backgroundJob)return backgroundJob;if(manual)current.refreshDone.clear();clearTimeout(retryTimer14338);window.startup14257.preparing=true;window.startup14257.background=!manual;window.startup14257.refreshError='';window.offline14239?.changed();backgroundJob=(async()=>{try{const complete=await prepare(true,manual);valid();if(!complete)return;current.refreshDone.clear();if(!onDemand())window.startup14257.prepared=true;current.refreshedAt=Date.now();current.refreshNeeded=false;window.sessionCache14333?.remember();window.localFirst14333?.setNotice('');return true}catch(e){if(job===current&&liveProfile?.id===actor){window.startup14257.refreshError=e.message;window.localFirst14333?.setNotice('Refreshing saved records is waiting: '+e.message);window.idleSync14341?.request?.()}return false}finally{if(job===current){window.startup14257.preparing=false;window.startup14257.background=false;window.offline14239?.changed();if(onDemand())void current.activate()}backgroundJob=null}})();return backgroundJob};
 window.idleSync14341?.request?.();
 window.startup14257.retryArea=async name=>{
  valid();
  if(!daily().includes(name))throw Error('This area is unavailable with your current access.');
  await run(name,true);valid();current.refreshDone.add(name);
 };
 // Check only the visible area's revision. Pending saves keep their existing reconnect path.
 const client=ojmDb;
 const available=()=>job===current&&liveProfile?.id===actor&&ojmDb===client&&!window.workspaceRequest138?.target&&window.offline14239?.canRefresh();
 const guard=()=>{valid();if(!available())throw Error('Workspace or connection changed.');};
 let checkFlight,sessionFlight,lastCheck=0,lastView='',opened=false,disconnected=false;
 const unsafeToRedraw=()=>document.activeElement?.matches('input,select,textarea,[contenteditable]:not([contenteditable="false"])')||
  !!document.querySelector('dialog[open],.modal-backdrop.active,.submission-compare-overlay');
 let editRevision=0;
 current.noteEdit=()=>{editRevision++;};
 const checkArea=(view,{booksOnly=false,force=false}={})=>{
  if(!available()||!window.startup14257.interactive||window.startup14257.preparing||document.hidden)return;
  if(checkFlight)return checkFlight;
  if(!force&&lastView===view&&Date.now()-lastCheck<60000)return;
  const needed=requirements(view),editing=editRevision;
  const canPresent=()=>available()&&Location69.view===view&&!document.hidden&&!unsafeToRedraw()&&editRevision===editing;
  if(!canPresent())return;
  checkFlight=(async()=>{
   const period=yearWindow14333.state(),checked=new Map();
   async function revision(to){
    if(!checked.has(to)){
     const r=await client.rpc('journal_window14333',{p_from:to,p_to:to,p_offset:1}).setHeader('x-ojm-database-only','1');
     guard();if(r.error)throw r.error;if(!r.data?.revision)throw Error('Missing journal revision.');
     checked.set(to,r.data.revision);
    }
    return checked.get(to);
   }
   const report=view.startsWith('report-')&&needed.includes('reports');
   if(!report&&needed.includes('journal')&&current.done.has('journal')&&await revision(period.to)!==period.revision14341&&canPresent()){
    const selected=yearWindow14333.state();
    if(selected.from===period.from&&selected.to===period.to)await run('journal',true,{canPresent,retainReady:true});
   }
   if(report&&current.done.has('reports')&&canPresent()&&reportWindow143195.revisionEnd?.()&&await revision(reportWindow143195.revisionEnd())!==reportWindow143195.savedRevision()&&canPresent()){
    await run('reports',true,{retainReady:true});guard();
    if(canPresent())window.renderReports79?.();
   }
   if(booksOnly||!canPresent())return;
   // Only stale dependencies for the visible screen; preserve existing records on failure.
   for(const name of needed){if(!canPresent())return;if(current.stale.has(name)&&current.done.has(name)&&!['journal','reports'].includes(name))await run(name,true,{retainReady:true,canPresent});}
   if(needed.includes('payroll')&&current.done.has('payroll'))await offline14239.freshReads(()=>localFirst14333.refreshWork(canPresent));
   if(view==='document-editor105'&&canPresent())await localFirst14333.loadDocuments(true);
   if(needed.length===1&&needed[0]==='reference'&&canPresent())await loadReferenceDataFromSupabase({databaseOnly:true,onlyIfChanged:true,canPresent});
   if(view==='settings-business'&&canPresent())await offline14239.freshReads(()=>loadBusinessSettingsFromSupabase({onlyIfChanged:true,canPresent}));
  })().then(()=>{if(canPresent()){lastView=view;lastCheck=Date.now();}}).catch(()=>{
   if(available())window.idleSync14341?.areaStatus('journal','failed');
  }).finally(()=>{checkFlight=null;});
  return checkFlight;
 };
 current.loadedNow=view=>{lastView=view;lastCheck=Date.now();};
 current.resume=()=>{
  if(!available()||(!onDemand()&&!window.startup14257.interactive)||sessionFlight)return sessionFlight;
  sessionFlight=(async()=>{
   await offline14239.confirmConnection();guard();
   await window.bookkeepingDelivery516?.resume('startup');guard();
   if(!onDemand()){guard();await offline14239.resumeStaff();guard();await localFirst14333.resumeDrafts();}
  })().catch(()=>{}).finally(()=>{sessionFlight=null;});
  return sessionFlight;
 };
 current.visit=(view,force=false)=>{
  if(!opened)return;
  requestAnimationFrame(()=>setTimeout(()=>{
   if(Location69.view!==view)return;
   if(checkFlight&&lastView!==view)void checkFlight.then(()=>{if(Location69.view===view)void checkArea(view,{force:false});});
   else void checkArea(view,{force});
  },0));
 };
 let retryTimer=null,retrying=false;
 // One delayed retry covers a dropped acknowledgment while Wi-Fi still appears online.
 // A persistent failure waits for the next save, reconnect, or sign-in.
 window.startup14257.retryDelivery=()=>{
  if(onDemand()){window.bookkeepingDelivery516?.retrySoon();return;}
  if(retryTimer||retrying||!available())return;
  retryTimer=setTimeout(async()=>{
   retryTimer=null;if(!available())return;retrying=true;
   try{
    await offline14239.confirmConnection();guard();
    // Bookkeeping has its own bounded, event-driven delivery owner.
    guard();await offline14239.resumeStaff();guard();await localFirst14333.resumeDrafts();
   }catch(e){window.localFirst14333?.setNotice('Saved entries are waiting: '+e.message);}finally{retrying=false;}
  },8000+Math.random()*2000);
 };
 current.connected=()=>{
  if(current.initializing||!onDemand()&&!window.startup14257.interactive)return;
  if(!available()||offline14239.offline()){disconnected=true;return;}
  if(opened&&!disconnected)return;
  if(sessionFlight)return;
  const recovered=disconnected;opened=true;disconnected=false;
  if(onDemand()){
   // Reconnect only loads the failed/backup-backed visible area, never all tabs.
   if(recovered&&current.failedView===Location69.view&&!unsafeToRedraw())void current.activate();
   else if(recovered)current.visit(Location69.view,true);
   void current.resume();return;
  }
  if(!window.startup14257.interactive)return;
  current.visit(Location69.view,true);void current.resume();
 };
 window.startup14257.refreshVisible=async()=>{
  valid();const view=Location69.view,needed=requirements(view);
  if(!available())throw Error('Reconnect to refresh this area.');
  // A refresh cannot race a changing journal window or rebuild a different screen.
  const period=journalPeriod(view);
  if(period&&!yearWindow14333.covers(period.from,period.to)){await yearWindow14333.ensure(period.from,period.to);valid();if(Location69.view!==view)return;}
  for(const name of needed){if(Location69.view!==view)return;await run(name,true);valid();}
  if(Location69.view===view)await current.activate();
 };
 window.startup14257.checkBooks=()=>checkArea(Location69.view,{booksOnly:true,force:true})||Promise.resolve();
 current.revalidate=background;window.startup14257.revalidate=background;await initial();return current.done.size>0;
 };
 const change=window.switchTab;window.switchTab=function(...args){const r=change.apply(this,args);void job?.activate?.();return r};const accountChange=window.scrollToAccountModule;window.scrollToAccountModule=function(...args){const r=accountChange.apply(this,args);void job?.activate?.();return r};
 for(const event of ['workspace-opened421','online','offline','connection14239','session-online14333'])window.addEventListener(event,()=>job?.connected?.());
 window.addEventListener('idle-sync14341',()=>{if(job&&!onDemand())job.refreshNeeded=true;});
 window.addEventListener('online',()=>{if(job&&!onDemand())job.refreshNeeded=true;window.idleSync14341?.request?.()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)job?.visit?.(Location69.view)});
 window.addEventListener('pageshow',event=>{if(event.persisted)job?.visit?.(Location69.view);});
 for(const type of ['input','change'])document.addEventListener(type,event=>{if(event.isTrusted)job?.noteEdit?.()},true);
}
window.startup14257={requirements,onDemand,activate:()=>job?.activate?.(),loadFor:async view=>{if(!job||job.actor!==liveProfile?.id||!window.canAccessAppTarget?.(view))throw Error('Area unavailable');return job.loadFor(view)},isPrepared:name=>!!job&&job.actor===liveProfile?.id&&job.done.has(name),needsRefresh:()=>!!job?.refreshNeeded};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();
