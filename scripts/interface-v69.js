/* INTERFACE 69 — session continuity, header controls, currencies and compact tables. */
const Location69={hydrating:false,ready:false,view:'dashboard',lastWrite:0,userNavigated:false};
function locationKey69(id=liveProfile?.id){return `ojm_location_69_${id||'local'}`}
function readLocation69(id){try{return JSON.parse(localStorage.getItem(locationKey69(id))||'null')}catch{return null}}

// Persist the real authorized panel, not an old requested alias or temporary
// preparation target. Refreshing data must never overwrite the chosen route.
function visibleLocation69(){
 const panel=document.querySelector('.tab-content.active');
 if(!panel)return '';
 return panel.id==='accounts-modular-container'?(panel.dataset.accountView14231||Location69.view):panel.id;
}
function saveLocation69(scroll){
 if(!Location69.ready||!liveProfile||window.workspaceViews14364?.rendering)return;
 const view=visibleLocation69();if(!view||!canAccessAppTarget(view))return;
 Location69.view=view;
 try{localStorage.setItem(locationKey69(),JSON.stringify({view,scroll:typeof scroll==='number'?scroll:appWorkspaceScroller()?.scrollTop||0,lastActivity:SessionTimeoutManager.lastActivity,openTabs:openSubUserTabs,activeSubUserId,journalSearch:document.getElementById('jeSearchInput')?.value||'',dashboardTab:window.dashboardWarm112?.state.owner===liveProfile.id?window.dashboardWarm112.state.tab:undefined}));}catch{}
}
function recentLocation69(record){return !!record}
const hydrateBefore69=hydrateSupabaseSession;
let hydration69=null,hydratedUser69='',startup88=null;
function restoreStartup88(){
 if(!startup88||Location69.userNavigated)return;
 const personal=liveProfile?.role!=='admin'&&canAccessAppTarget('sub-users-workspace');
 const saved=startup88.saved,restore=startup88.restore&&!startup88.fresh;
 const preferred=({reports:'report-pl','entry-submissions':'user-entry-review'})[ApplicationSettings.system.defaultLandingPage]||ApplicationSettings.system.defaultLandingPage||'dashboard';
 if(restore&&Array.isArray(saved.openTabs)){openSubUserTabs=saved.openTabs;activeSubUserId=saved.activeSubUserId;}
 window.phoneLanding14225={id:liveProfile?.id,fresh:!!startup88.fresh};
 const savedTarget=window.normalizeReportTarget14262?.(saved?.view)||saved?.view;
 const target=document.documentElement.dataset.device132==='phone'?(personal?'sub-users-workspace':'sub-users-home14229'):restore&&document.getElementById(savedTarget)&&canAccessAppTarget(savedTarget)?savedTarget:(personal?'sub-users-workspace':canAccessAppTarget('dashboard')?'dashboard':canAccessAppTarget(preferred)&&document.getElementById(preferred)?preferred:firstPermittedAppTarget());
 if(personal&&!restore){openSubUserTabs=[{key:'self',userId:liveProfile.id,permanent:!livePermission?.can_approve}];activeSubUserId='self';window.v49SetView?.(liveProfile.id,'home');}
 if(restore&&savedTarget==='journal'&&target==='journal'){
  const search=document.getElementById('jeSearchInput');
  if(search&&typeof saved.journalSearch==='string')search.value=saved.journalSearch;
 }
 if(target?.startsWith('sec-'))scrollToAccountModule(target);else switchTab(target||'dashboard');
 Location69.view=visibleLocation69()||window.normalizeReportTarget14262?.(target)||target;
 if(restore&&target==='dashboard'&&window.dashboardWarm112?.tabs.includes(saved.dashboardTab))window.dashboardWarm112.restoreTab?.(saved.dashboardTab);
 if(personal&&!restore)window.personalJournal1437?.show(String(liveProfile.id),'home');
 Location69.ready=true;saveLocation69();window.access113?.enforce();
 requestAnimationFrame(()=>{if(!Location69.userNavigated&&restore&&appWorkspaceScroller())appWorkspaceScroller().scrollTop=saved.scroll||0});
}
hydrateSupabaseSession=async function(session){
 if(hydration69)return hydration69;
 if(hydratedUser69===session?.user?.id&&document.getElementById('loginGate')?.classList.contains('is-authenticated'))return;
 ApplicationSettings=loadApplicationSettings();
 const saved=readLocation69(session?.user?.id),fresh=freshLoginRequested;
 startup88={saved,fresh,restore:!!saved&&recentLocation69(saved)};Location69.hydrating=true;Location69.userNavigated=false;
 SessionTimeoutManager.lastActivity=!fresh&&startup88.restore?saved.lastActivity:Date.now();
 hydration69=(async()=>{try{await hydrateBefore69(session);if(!liveProfile||liveProfile.id!==session?.user?.id||!document.getElementById('loginGate')?.classList.contains('is-authenticated'))return;
  // The user directory loads after the shell. Reopen the saved workspace only
  // when its owner is available, so the empty early render cannot send it Home.
  const selected=startup88?.saved?.openTabs?.find(tab=>tab.key===startup88.saved.activeSubUserId);
  if(startup88?.restore&&!Location69.userNavigated&&startup88.saved.view==='sub-users-workspace'&&selected?.userId&&canAccessAppTarget('sub-users-workspace')&&availableSubUsers().some(user=>String(user.id)===String(selected.userId)))window.openWorkspaceUser(selected.userId);
  hydratedUser69=liveProfile.id;Location69.ready=true;saveLocation69();
 if(fresh)requestAnimationFrame(()=>requestAnimationFrame(()=>showRecurringWarningsOnLogin()));
 }finally{Location69.hydrating=false;startup88=null;hydration69=null;SessionTimeoutManager.arm()}})();return hydration69;
};
document.addEventListener('input',event=>{if(event.isTrusted&&event.target.id==='jeSearchInput')saveLocation69()});
const logoutBefore69=logoutDemoUser;
logoutDemoUser=async function(){const id=liveProfile?.id;hydratedUser69='';Location69.ready=false;Location69.hydrating=false;startup88=null;clearTimeout(SessionTimeoutManager.logoutTimer);clearTimeout(SessionTimeoutManager.warningTimer);if(id)localStorage.removeItem(locationKey69(id));return logoutBefore69()};

const journalTemplateFields69=['generatorTemplate','generatorRole','generatorCurrency','generatorStage','generatorReceipt','generatorCalculated','generatorFundMemo','generatorFundMemoBase','templateSide274'];
function templateFields69(data){
 return Object.fromEntries(journalTemplateFields69.filter(k=>data[k]).map(k=>[k,data[k]]));
}
function snapshotJournal69(){return {budgetUtilization:window.BudgetUtilizationJournal?.snapshot(),payrollDraft:window.payrollJournal1429?.snapshot?.()||null,fxKind:window.JournalFX14383?.rateKind?.(),fxRates:window.JournalFX14383?.capture()||{},rows:[...document.querySelectorAll('#jeLinesBody tr')].map(r=>({sourceIds:r.dataset.sourceIds14253||'',manualDate:r.querySelector('.je-line-date')?.dataset.manualDate||'',bookRate:r.dataset.bookRate14383||'',savedRate:!!r.dataset.savedRate291,...(r.dataset.averageBookRate?{averageBookRate:true}:{}),...(r.dataset.generatorOutput?{generatorOutput:r.dataset.generatorOutput}:{}),...(r.dataset.generatorTemplate||r.dataset.generatorFundMemo?{templateFields:templateFields69(r.dataset)}:{}),fxRate:r.dataset.fxRate14383||'',account:r.querySelector('.je-line-acc')?.value||'',memo:r.querySelector('.je-line-memo')?.value||'',dr:r.querySelector('.je-line-dr')?.value||'',date:r.querySelector('.je-line-date')?.value||'',credits:Object.fromEntries([...r.querySelectorAll('.je-line-cr')].map(n=>[n.dataset.currency,n.value]))})),owner:pendingWorkspacePostOwnerId,journal:pendingWorkspacePostJournalId,local:pendingWorkspacePostIsLocal};}
function restoreJournal69(s){const body=document.getElementById('jeLinesBody');if(!body||!s.rows.length)return;const fill=()=>{window.BudgetUtilizationJournal?.restore(s.budgetUtilization);window.payrollJournal1429?.restore?.(s.payrollDraft);body.innerHTML='';s.rows.forEach(r=>{addJournalLineRow(r.account,r.memo,r.dr,r.credits);body.lastElementChild.dataset.sourceIds14253=r.sourceIds||'';const row=body.lastElementChild;
 // Older payroll drafts may contain an automatically suggested average. Preserve explicit edits.
 const savedRate=r.savedRate??Boolean(s.payrollDraft&&r.fxRate);
 if(savedRate)row.dataset.savedRate291='1';
 row.dataset.bookRate14383=savedRate&&r.averageBookRate?'':r.bookRate||'';
 if(r.averageBookRate&&!savedRate)row.dataset.averageBookRate='1';if(r.generatorOutput)body.lastElementChild.dataset.generatorOutput=r.generatorOutput;if(r.templateFields){Object.assign(body.lastElementChild.dataset,templateFields69(r.templateFields));restoreJournalTemplateHints(body.lastElementChild);}body.lastElementChild.dataset.fxRate14383=r.fxRate||'';const date=body.lastElementChild.querySelector('.je-line-date');if(date){date.value=r.date;if(r.manualDate)date.dataset.manualDate=r.manualDate;else delete date.dataset.manualDate;window.datePicker104?.refresh(date)}});pendingWorkspacePostOwnerId=s.owner;pendingWorkspacePostJournalId=s.journal;pendingWorkspacePostIsLocal=s.local;window.JournalFX14383?.setKind?.(s.fxKind);window.JournalFX14383?.restore(s.fxRates||{});calculateJournalBalance()};if(window.JournalRendering261)JournalRendering261.batch(fill);else fill();}
function applyCurrencyOrder69(){const order=ApplicationSettings.accounting.currencyOrder||[];CurrencyStore.currencies.sort((a,b)=>(order.includes(a.code)?order.indexOf(a.code):999)-(order.includes(b.code)?order.indexOf(b.code):999))}
const renderCurrencyBefore69=CurrencyStore.render;
CurrencyStore.render=function(){applyCurrencyOrder69();renderCurrencyBefore69.call(this);const host=document.getElementById('currencyTableBody');if(!host)return;[...host.rows].forEach((row,i)=>{row.draggable=true;row.dataset.currency=this.currencies[i].code;const handle=document.createElement('span');handle.className='currency-handle69';handle.textContent='⠿ ';handle.title='Drag to reorder';row.cells[0].prepend(handle);row.ondragstart=e=>e.dataTransfer.setData('text/plain',row.dataset.currency);row.ondragover=e=>e.preventDefault();row.ondrop=e=>{e.preventDefault();moveCurrency69(e.dataTransfer.getData('text/plain'),i)}})};
function moveCurrency69(code,index){const list=CurrencyStore.currencies,from=list.findIndex(c=>c.code===code);if(from<0||index<0||index>=list.length)return;const snapshot=snapshotJournal69();list.splice(index,0,list.splice(from,1)[0]);ApplicationSettings.accounting.currencyOrder=list.map(c=>c.code);localStorage.setItem(APP_SETTINGS_KEY,JSON.stringify(ApplicationSettings));CurrencyStore.render();setupJournalColumns();restoreJournal69(snapshot);sizeCurrencyTables69();const active=document.querySelector('.tab-content.active')?.id;if(active==='transactions-all')renderAllTransactionsTable();else if(active==='transactions-new')renderNewTransactionsTable();else if(active==='transactions-voided')renderVoidedTransactionsTable()}
function sizeCurrencyTables69(all=false,root=document){
 [...(root.matches?.('table')?[root]:[]),...root.querySelectorAll(all?'table':root===document?'.tab-content.active table':'table')].forEach(table=>{
 if(table.querySelector('#jeHeaderRow'))return; // Journal-entry widths are fixed by the v97 desktop specification.
 const row=table.tHead?.rows[0];if(!row)return;
 [...row.cells].forEach((th,i)=>{const m=th.textContent.trim().match(/^(?:CR|DR)[\s-]+([A-Z]{3})$/);if(!m)return;const code=m[1],values=[...table.querySelectorAll('tbody tr')].map(tr=>tr.cells.length===row.cells.length?(tr.cells[i]?.textContent||tr.cells[i]?.querySelector('input')?.value||'').trim():'');const length=Math.max(code==='LAK'?16:12,...values.map(v=>v.length));const width=Math.min(240,Math.max(180,length*8+24));th.style.setProperty('width',width+'px','important');th.style.setProperty('min-width',width+'px','important');th.dataset.currency=code;});
 });
}
function editHighlight69(){const editing=!!JournalModule.editingEntryId;document.querySelector('#journal > .je-card')?.classList.toggle('editing69',editing);if(editing){const banner=document.getElementById('journalContext67');if(banner)banner.hidden=true}}
const editHighlightBefore69=loadEntryForEdit;loadEntryForEdit=function(...args){editHighlightBefore69(...args);editHighlight69()};
const clearHighlightBefore69=clearJournalEntry;clearJournalEntry=function(...args){clearHighlightBefore69(...args);editHighlight69()};
const finalHighlightBefore69=finalizePostSuccess;finalizePostSuccess=function(...args){finalHighlightBefore69(...args);editHighlight69()};
function inlineControl69(node,header){if(node&&header&&!header.contains(node)){node.classList.add('inline-control69');header.append(node)}}
function polish69(root=document){
 const within=selector=>[...(root.matches?.(selector)?[root]:[]),...root.querySelectorAll(selector)];
 const search=document.getElementById('jeSearchInput'),card=search?.closest('.je-card');inlineControl69(search?.closest('.je-field-group'),card?.querySelector('.je-card-header'));card?.querySelector('.je-filter-toolbar')?.remove();
 const year=document.querySelector('.archive-year');inlineControl69(year,document.querySelector('#transactions-all .je-card-header'));year?.querySelector('select')?.classList.add('je-select');
 within('#reminderUnit, #recurringReminderRows select, .recurring-reminder-row select, .reminder-row select').forEach(n=>{n.style.width=`${Math.max(12,(n.selectedOptions[0]?.textContent.length||10)+4)}ch`});
 within('.v49-adjust-body input[id^="v49Adj-"]').forEach(n=>{n.classList.add('adjustment-input69');n.placeholder='Enter corrected amount';n.setAttribute('aria-label','New actual amount');});
 within('.v56-balance-formula>strong').forEach(n=>{if(!n.dataset.labeled){n.textContent='Tracked balance: '+n.textContent.replace(/^=\s*/,'');n.dataset.labeled='1'}});
 // Table alignment belongs to each view; do not overwrite attendance or numeric columns.
 sizeCurrencyTables69(false,root);editHighlight69();
}
function setupHeaders69(){
 const period=document.getElementById('periodReviewMonthSelect');const controls=period?.closest('.period-selector')||period?.parentElement?.parentElement;if(controls)controls.classList.add('inline-period69');
 const currency=document.getElementById('currencyTableBody')?.closest('.table-container');if(currency&&!document.getElementById('currencyHelp69')){const note=document.createElement('p');note.id='currencyHelp69';note.className='settings-compact-note';note.textContent='Drag currencies using the six-dot handles. The first currency appears nearest Debit. This display order is saved in this browser.';currency.before(note)}
}
document.addEventListener('toggle',e=>{const detail=e.target;if(detail.tagName!=='DETAILS'||!detail.open||detail.matches('.settings-stack-section143176,.settings-stack-prefix143176'))return;detail.parentElement.querySelectorAll(':scope > details[open]').forEach(other=>{if(other!==detail)other.open=false})},true);
document.addEventListener('DOMContentLoaded',()=>{
 const previousSwitch=window.switchTab;window.switchTab=function(target,...args){saveLocation69();const result=previousSwitch.call(this,target,...args);const actual=visibleLocation69();if(actual&&canAccessAppTarget(actual)){Location69.view=actual;saveLocation69(0)}polish69();return result};
 const previousAccount=window.scrollToAccountModule;window.scrollToAccountModule=function(target){saveLocation69();const result=previousAccount(target);if(document.getElementById(target)&&!document.getElementById(target).hidden){Location69.view=visibleLocation69()||target;saveLocation69(0);requestAnimationFrame(()=>{const scroller=appWorkspaceScroller();if(scroller)scroller.scrollTop=0;saveLocation69()})}return result};
 setupHeaders69();CurrencyStore.render();polish69();
 let scheduled=false;const pending=new Set();new MutationObserver(records=>{for(const r of records){const target=r.target.nodeType===1?r.target:r.target.parentElement;if(!target)continue;const context=target.closest('table,#reminderUnit,#recurringReminderRows select,.recurring-reminder-row select,.reminder-row select,.v56-balance-formula>strong');if(context)pending.add(context);for(const node of r.addedNodes)if(node.nodeType===1)pending.add(node)}if(scheduled||!pending.size)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;const roots=new Set(pending);pending.clear();for(const root of roots){let parent=root.parentElement;while(parent&&!roots.has(parent))parent=parent.parentElement;if(root.isConnected&&!parent)polish69(root)}})}).observe(document.body,{childList:true,subtree:true});
 for(const name of ['pointerdown','keydown','scroll'])document.addEventListener(name,()=>{if(Date.now()-Location69.lastWrite<1000)return;Location69.lastWrite=Date.now();saveLocation69()},true);
 document.addEventListener('change',()=>polish69());window.addEventListener('pagehide',()=>saveLocation69());window.addEventListener('beforeprint',()=>sizeCurrencyTables69(true));
});

// A navigation choice made while sign-in data is loading wins over the saved route.
document.addEventListener('click',event=>{if(Location69.hydrating&&event.isTrusted&&event.target.closest('.category-tab,.tab-btn,.nav-category,.nav-subitem,.nav-item,.sub-user-browser-tab,[onclick*="switchTab"],[onclick*="scrollToAccountModule"]'))Location69.userNavigated=true},true);
const switchBeforeLoadingGuard86=window.switchTab;
window.switchTab=function(...args){if(Location69.hydrating&&window.event?.isTrusted&&/^(click|touchend|pointerup|keydown)$/.test(window.event.type))Location69.userNavigated=true;return switchBeforeLoadingGuard86(...args)}
;
