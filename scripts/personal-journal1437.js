/* Desktop personal workspaces share the live journal editor and its calculator.
   The existing staff review pipeline remains the only route to ledger posting. */
(()=>{'use strict';
const $=id=>document.getElementById(id),esc=v=>escapeHtml(String(v??'')),desktop=()=>document.documentElement.dataset.device132!=='phone';
const completed=j=>['posted','reviewed','approved','approved_applied','approved_posted'].includes(j.status);
const editable=j=>['draft','returned'].includes(j.status);
const states=new Map(),drafts=new Map(),historyExtra=new Map();
let card,anchor,scope='',scopeActor='',scopeClient=null,mainSnapshot=null,restoring=false,busy=false,rendering=false;
const user=id=>availableSubUsers().find(u=>String(u.id)===String(id))||(liveProfile?.id===id?liveProfile:null);
let memoryClient=null;
const key=id=>{if(memoryClient!==ojmDb){states.clear();drafts.clear();historyExtra.clear();memoryClient=ojmDb}return String(liveProfile?.id||'')+':'+id;};
const tabs=['home','review','journal','summary','history','reports','ledger'];
const tabKey=id=>'ojm-personal-tab1437:'+key(id);
const state=id=>{const k=key(id);if(!states.has(k)){let tab='home';try{const saved=localStorage.getItem(tabKey(id));if(tabs.includes(saved))tab=saved}catch{}states.set(k,{tab,month:wsPeriod[id]||appLocalDate().slice(0,7),year:String(new Date().getFullYear()),historyMonth:'',search:''})}return states.get(k)};
const entrySetting=id=>subUserPermission(user(id)).workspace_entry_mode240;
const preferredMode=id=>{try{const saved=localStorage.getItem('ojm-entry-mode243:'+key(id));if(['single','double'].includes(saved))return saved}catch{}return entrySetting(id)==='cashbook'?'single':'double'};
const cashbook=id=>preferredMode(id)==='single';
function chooseMode(mode){if(!scope||!['single','double'].includes(mode))return;try{localStorage.setItem('ojm-entry-mode243:'+key(scope),mode)}catch{}remember();updatePanels(scope);label();}
const journals=id=>(reviewStaffJournals||[]).filter(j=>String(j.owner_id)===String(id));
function allowed(a,id=scope){const u=user(id);if(!a||!u||a.isPosting===false||a.active===false||a.is_active===false)return false;const r=workspaceRules(u);return [...r.fundIds,...r.entryIds,r.counterpart].includes(String(a.id));}
function readDraft(id){
 const k=key(id);if(drafts.has(k))return drafts.get(k);
 try{const d=JSON.parse(localStorage.getItem('ojm-personal-journal1437:'+(window.accountingReset143108?.suffix()||'')+k));if(d){drafts.set(k,d);return d}}catch{}
 if(window.accountingReset143108?.enabled())return null;
 const edits=Object.values(workspaceRowEdits[id]||{}),pending=workspacePendingRows[id]||[],old=[...edits,...pending];
 if(!old.length)return null;
 const rules=workspaceRules(user(id));
 const d={mode:'single',multiple:true,date:old[0].transaction_date,memo:old[0].memo||'',rows:[],single:old.map(r=>({date:r.transaction_date,direction:r.direction||'out',source:r.fund_account_id||rules.fundIds[0]||'',affected:r.direction==='in'&&r.account_id===r.fund_account_id?rules.counterpart:(r.selected_account_id||r.account_id||''),amount:String(r.amount||''),memo:r.memo||''})),editIds:edits.map(r=>r.id||r.key),requestKey:'pj-'+crypto.randomUUID()};
 try{localStorage.setItem('ojm-personal-journal1437:'+(window.accountingReset143108?.suffix()||'')+k,JSON.stringify(d));drafts.set(k,d);workspacePendingRows[id]=[];workspaceRowEdits[id]={};window.drafts1427?.flush()}catch{showCenterStatus('Your earlier unfinished rows could not be migrated to the device draft. Free some storage before continuing.',true)}
 return d;
}
function remember(){if(!scope||restoring||scopeActor!==liveProfile?.id||scopeClient!==ojmDb)return;const d=capture(),draftKey=scopeActor+':'+scope;drafts.set(draftKey,d);try{localStorage.setItem('ojm-personal-journal1437:'+(window.accountingReset143108?.suffix()||'')+draftKey,JSON.stringify(d))}catch{showCenterStatus('The device draft could not be stored. Save your entry before leaving.',true)}}
function capture(){return {...snapshotJournal69(),memo:$('jeGeneralMemo').value,date:$('jeTransDate').value,multiple:$('jeMultipleDates').checked,mode:entry1430.mode,single:entry1430.read(),retained14232:entry1430.retained,editing:JournalModule.editingEntryId,pendingLines:JournalModule.pendingLines,editIds:card._editIds1437||[],requestKey:card._requestKey1437||'pj-'+crypto.randomUUID()}}
function restore(d){restoring=true;try{
 const today=appLocalDate();
 entry1430.restore('double',[]);$('jeLinesBody').replaceChildren();
 $('jeGeneralMemo').value=d?.memo||'';$('jeTransDate').value=d?.date||today;$('jeMultipleDates').checked=!!d?.multiple;
 document.body.classList.toggle('je-multi-date',!!d?.multiple);
 restoreJournal69(d?.rows?.length?d:{rows:[{},{}],owner:'',journal:'',local:false});
 // The legacy row restorer defaults to today; retain the saved receipt date.
 $('jeTransDate').value=d?.date||today;window.datePicker104?.refresh($('jeTransDate'));
 JournalModule.editingEntryId=d?.editing||null;JournalModule.pendingLines=d?.pendingLines||[];
 card._editIds1437=d?.editIds||[];card._requestKey1437=d?.requestKey||'pj-'+crypto.randomUUID();
 entry1430.restore(d?.mode||(scope?preferredMode(scope):'single'),d?.single||[],d?.retained14232);window.JournalFX14383?.restore(d?.fxRates||{});calculateJournalBalance();
 window.dropdown1434?.enhance(card);if(!d)window.JournalUndo143103?.reset();
}finally{restoring=false;if(busy)card.querySelectorAll('input,select,textarea,button').forEach(n=>{if(!n.disabled){n.dataset.pendingSaveDisabled1437='1';n.disabled=true}})}}
function detach(){if(!scope)return;remember();const sameActor=scopeActor===liveProfile?.id&&scopeClient===ojmDb;scope='';scopeActor='';scopeClient=null;card.removeAttribute('data-personal-owner1437');anchor.after(card);card.querySelectorAll('[data-personal-disabled1437]').forEach(n=>{n.disabled=false;delete n.dataset.personalDisabled1437});restore(sameActor?mainSnapshot:null);mainSnapshot=null;window.JournalFX14383?.refreshKind?.();label();}
function mount(id){const host=$('personalEditor1437');if(!host)return;if(scope===id&&scopeActor===liveProfile?.id&&scopeClient===ojmDb){if(card.parentElement!==host)host.append(card);return}
 detach();mainSnapshot=capture();scope=id;scopeActor=liveProfile?.id||'';scopeClient=ojmDb;card.dataset.personalOwner1437=id;host.append(card);window.JournalFX14383?.refreshKind?.();document.getElementById('journalIdAction335')?.remove();restore(readDraft(id));card.hidden=false;card.querySelectorAll('input,select,textarea').forEach(n=>{if(!access113.can('sub-users-workspace','edit')&&!n.disabled){n.dataset.personalDisabled1437='1';n.disabled=true}});label();}
function label(){if(!card)return;const button=$('btnPostJournal'),sub=card.querySelector('.je-subtitle');
 refreshJournalPostAccess();
 if(scope){button.textContent=card._editIds1437?.length?'Save Changes':'Post Entry';sub.textContent='Save to this personal journal, then submit for review.';$('jeNextIdDisplay').textContent=localWorkspaceEntryPreview(user(scope));}
 else{sub.textContent='Currency follows the selected account.';button.textContent=JournalModule.editingEntryId?'Update Entry':'Post Entry';updateNextEntryIdDisplay()}
}
function rowsFor(id){const s=state(id);return journals(id).filter(j=>(j.status==='draft'||j.status==='returned'&&j.id===s.correction)).flatMap(j=>(j.lines||[]).filter(l=>!l.voided_at&&l.status!=='voided').map(l=>({...l,batch_status:j.status})));}
function groupsFor(id){return StaffJournalView.activeGroups(rowsFor(id),state(id).entryAscending);}
function entryColumn(id){
 const asc=state(id).entryAscending;
 return `<th aria-sort="${asc?'ascending':'descending'}"><button type="button" data-entry-sort aria-label="Sort by Entry ID, ${asc?'highest':'lowest'} first">Entry ID ${asc?'↑':'↓'}</button></th>`;
}
function amount(v){return formatAppNumber(Number(v)||0)}
function journalDisplay(group){
 const first=group[0],snapshot=StaffJournalView.validSnapshot(group);
 if(snapshot&&Array.isArray(snapshot.rows)&&snapshot.rows.some(r=>r.account)&&!group.some(wsIsCollection)){
  const rows=(snapshot.rows||[]).filter(r=>snapshot.allocatedReceipt||!snapshot.multiple||r.date===first.transaction_date);
  return rows.filter(r=>r.account).map(r=>{const a=getSelectedAccountInfo(r.account),dr=parseAppNumber(r.dr||'0'),cr=parseAppNumber(Object.values(r.credits||{}).find(v=>parseAppNumber(v)>0)||'0');return {displayAccount:a?.name||r.account,currency_code:a?.currency,amount:dr||cr,side:dr?'debit':'credit',memo:r.memo||(snapshot.receiptEditor341 || snapshot.mode==='single'?'':snapshot.memo)}});
 }
 return [...doubleEntryLines({lines:group}),...group.filter(wsIsCollection).map(l=>({...l,side:'collection',displayAccount:workspaceAccountName(l.fund_account_id)}))];
}
function activeHtml(id){if(cashbook(id))return cashbookHtml240(id);const groups=groupsFor(id),can=access113.can('sub-users-workspace','edit');
 return `<section class="personal-active1437 je-card"><header><h3>Active Journal</h3></header>${state(id).correction?`<div class="personal-correction14349" role="status"><div><strong>Returned report — correction in progress</strong><p>Save your changes, then finish to submit this report again.</p></div><div class="transaction-review-actions"><button type="button" class="je-btn je-btn-secondary" onclick="personalJournal1437.endCorrection(${esc(JSON.stringify(id))})">Cancel</button><button type="button" class="je-btn je-btn-danger" onclick="submitWorkspaceForReview(${esc(JSON.stringify(id))})">Finish</button></div></div>`:''}<div class="table-container"><table class="je-table clustered-journal-table"><thead><tr><th>Date</th>${entryColumn(id)}<th>Account</th><th>Line memo</th><th>Debit</th><th>Credit</th></tr></thead><tbody>${groups.map(group=>{
 const first=group[0],display=journalDisplay(group),saved=first.editor_snapshot1437,span=display.length;
 const receipt=saved?.receiptEditor341 || saved?.mode==='single', batchMemo=String(saved?.memo||'').trim();
 const heading=receipt && group.some(l=>l.memo?.trim() && l.memo.trim()!==batchMemo) ? '' : batchMemo;
 const memos=display.map(l=>({memo:receipt ? (heading && String(l.memo||'').trim()===heading?'':l.memo||'') : l.memo||first.memo}));
 const entryDescription=window.JournalDescription225?.plan(memos,heading),general=entryDescription?.shared??heading;
 const actions=`<div class="transaction-review-actions" hidden><button class="je-btn je-btn-secondary" data-edit-personal="${esc(first.id)}" ${can?'':'disabled'}>Edit</button><button class="je-btn je-btn-danger" data-void-personal="${esc(first.id)}" ${can?'':'disabled'}>Void</button></div>`;
 return (general?`<tr data-entry-id="${esc(first.id)}" class="journal-description14281 cluster-row-start"><td colspan="6" class="general-description14281">${journalMemoHtml143187(general)}</td></tr>`:'')+display.map((l,i)=>`<tr data-entry-id="${esc(first.id)}" data-created-at="${esc(first.created_at||first.transaction_date)}" class="${i===0&&!general?'cluster-row-start':'cluster-row-cont'} ${i===display.length-1?'cluster-row-end':''}">${i===0?`<td rowspan="${span}">${esc(formatAppDate(first.transaction_date))}</td><td rowspan="${span}"><div class="entry-id-stack"><span>${esc(first.workspace_entry_no||'Entry')}</span>${actions}</div></td>`:''}<td><span class="currency-symbol-badge" title="${esc(l.currency_code)}">${esc(currencySymbolV6(l.currency_code))}</span> ${esc(l.displayAccount)}</td><td class="personal-memo267">${journalMemoHtml143187(entryDescription?entryDescription.lines[i]:memos[i].memo)}${l.side==='collection'?'<small>Reported collection: '+esc(amount(l.amount))+'</small>':''}</td><td class="num">${l.side==='debit'?esc(amount(l.amount)):'—'}</td><td class="num">${l.side==='credit'?esc(amount(l.amount)):'—'}</td></tr>`).join('');
 }).join('')||'<tr><td colspan="6" class="period-empty">No editable entries.</td></tr>'}</tbody></table></div></section>`;
}
// Filter fund movements after identifying the full receipt and its action target.
function cashbookHtml240(id){
 const rules=workspaceRules(user(id)),funds=rules.fundIds,s=state(id),can=access113.can('sub-users-workspace','edit');
 if(!funds.includes(s.cashbookFund240))s.cashbookFund240=funds[0]||'';
 const selected=s.cashbookFund240,groups=groupsFor(id),a=workspaceAccount(selected),currency=a?.currency||a?.currency_code||'';
 const picker=funds.length>1?`<select class="je-select" data-cashbook-fund240 aria-label="Active cashbook account">${funds.map(f=>`<option value="${esc(f)}" ${f===selected?'selected':''}>${esc(workspaceAccountName(f))}</option>`).join('')}</select>`:`<span>${esc(workspaceAccountName(selected))}</span>`;
 const movement=l=>{const value=Number(l.amount)||0,incoming=l.direction==='in';return l.fund_account_id===selected?{in:incoming?value:0,out:incoming?0:value,related:l.account_id}:{in:incoming?0:value,out:incoming?value:0,related:l.fund_account_id}};
 const visible=groups.map(group=>({first:group[0],lines:group.filter(l=>l.fund_account_id===selected||l.account_id===selected)})).filter(g=>g.lines.length);
 const totals=visible.flatMap(g=>g.lines).reduce((t,l)=>{const m=movement(l);t.in+=m.in;t.out+=m.out;return t},{in:0,out:0});
 return `<section class="personal-active1437 je-card cashbook240" data-currency-code="${esc(currency)}"><header><h3>Active Cashbook</h3>${picker}</header><div class="table-container"><table class="je-table clustered-journal-table"><thead><tr><th style="width:110px!important;min-width:110px!important;white-space:nowrap!important">Date</th>${entryColumn(id)}<th>Related account</th><th>Description / reference</th><th>Money In</th><th>Money Out</th></tr></thead><tbody>${visible.map(({first,lines})=>lines.map((l,i)=>{const m=movement(l);return `<tr data-entry-id="${esc(first.id)}" data-created-at="${esc(l.created_at||l.transaction_date)}" class="${i===0?'cluster-row-start':'cluster-row-cont'} ${i===lines.length-1?'cluster-row-end':''}">${i===0?`<td rowspan="${lines.length}" style="width:110px!important;min-width:110px!important;white-space:nowrap!important">${esc(formatAppDate(l.transaction_date))}</td><td rowspan="${lines.length}"><div class="entry-id-stack"><span>${esc(first.workspace_entry_no||'Entry')}</span><div class="transaction-review-actions" hidden><button class="je-btn je-btn-secondary" data-edit-personal="${esc(first.id)}" ${can?'':'disabled'}>Edit</button><button class="je-btn je-btn-danger" data-void-personal="${esc(first.id)}" ${can?'':'disabled'}>Void</button></div></div></td>`:''}<td>${esc(workspaceAccountName(m.related))}</td><td class="personal-memo267">${journalMemoHtml143187(l.memo||'')}${l.reference?'<small>'+journalMemoHtml143187(l.reference)+'</small>':''}</td><td class="num">${m.in?esc(amount(m.in)):'—'}</td><td class="num">${m.out?esc(amount(m.out)):'—'}</td></tr>`}).join('')).join('')||'<tr><td colspan="6" class="period-empty">No editable entries for this account.</td></tr>'}</tbody><tfoot><tr><th colspan="4">Total · ${esc(currency)}</th><td class="num">${esc(amount(totals.in))}</td><td class="num">${esc(amount(totals.out))}</td></tr></tfoot></table></div>${s.correction?`<div class="transaction-review-actions"><button class="je-btn je-btn-secondary" onclick="personalJournal1437.endCorrection(${esc(JSON.stringify(id))})">Cancel correction</button><button class="je-btn je-btn-emerald" onclick="submitWorkspaceForReview(${esc(JSON.stringify(id))})">Finish correction</button></div>`:''}</section>`;
}
function startStanding(id){
 const actor=liveProfile?.id,client=ojmDb,root=$('personalWorkspace1437');
 const current=()=>actor===liveProfile?.id&&client===ojmDb&&root===$('personalWorkspace1437')&&root?.dataset.owner===id&&state(id).tab==='home'&&$('sub-users-workspace')?.classList.contains('active');
 if(!current()||document.hidden)return;
 WorkingStanding379.open({actor,owner:id,client,current,cashier:String(subUserPermission(user(id))?.job_title||'').trim().toLowerCase()==='cashier',
  host:()=>root.querySelector('[data-standing379]'),date:formatAppDate,money:(n,c)=>amount(n)+' '+c,
  queue:()=>[...(window.offline14239?.queue()||[]).filter(j=>j.status!=='synced'),...(window.saveNotices14234?.staffPending(id)||[])].filter(j=>j.payload?.p_owner===id).map(j=>({...j.payload,savedAt:j.created||'',deviceStatus:j.status})),
  read:async()=>{const read=async()=>{const r=await client.rpc('workspace_standing379',{p_owner:id});if(r.error)throw r.error;return r.data};return window.offline14239?.freshReads?offline14239.freshReads(read):read()}
 });
}
window.addEventListener('standing-visible379',()=>{const root=$('personalWorkspace1437');if(root)startStanding(root.dataset.owner)});
window.addEventListener('save-state14234',()=>window.WorkingStanding379?.paint());
function homeHtml(id){
 return `<section class="personal-home1437"><div data-standing379></div><div class="personal-shortcuts1437">${[['journal','Post Entry','Record a transaction'],['summary','Summary','Funds and account totals'],['history','History','Completed reports']].map(([t,n,d])=>`<button data-personal-tab="${t}"><b>${n}</b><span>${d}</span></button>`).join('')}</div><h3>Recent entries</h3>${journals(id).flatMap(j=>(j.lines||[]).map(l=>({...l,status:j.status}))).sort(StaffJournalView.newestLine).slice(0,5).map(l=>`<div class="personal-recent1437"><span>${esc(formatAppDate(l.transaction_date))} · ${esc(l.memo)}<small>${esc(l.status)}</small></span><b>${esc(amount(l.amount))} ${esc(l.currency_code)}</b></div>`).join('')||'<p>No saved entries yet.</p>'}</section>`;
}
function historyCard(j){
 if(Object.hasOwn(j,'request_no'))return window.workspaceRecords1437.card(j);
 const rows=[...(j.lines||[])].sort(StaffJournalView.newestLine);
 return `<details class="final-record-card" data-record-key="journal:${esc(j.id)}" name="personal-history1437"><summary><span><strong>${esc(window.submissionHistoryIds.report(j)||'REPORT-'+String(j.id).slice(-8))}</strong><small>${esc(String(j.period_start).slice(0,7))} · ${esc(j.status)}</small></span><span class="personal-record-count143105">${rows.length} entries</span><button class="je-btn je-btn-secondary" onclick="v56ToggleRecord(event)">View Book</button></summary><div class="final-record-content"><div class="table-container"><table class="je-table"><thead><tr><th>Entry ID</th><th>Date</th><th>Account</th><th>Description</th><th>Currency</th><th>Amount</th></tr></thead><tbody>${rows.map(l=>`<tr><td>${esc(window.submissionHistoryIds.entry(l)||'—')}</td><td>${esc(formatAppDate(l.transaction_date))}</td><td>${esc(lineAccountName(l))}</td><td>${esc(l.memo)}</td><td>${esc(l.currency_code)}</td><td class="num">${esc(amount(l.amount))}</td></tr>`).join('')}</tbody></table></div>${workspaceAccountSummary(rows)}${editable(j)?'':window.submissionReconciliation14345?.summary(j)||''}${window.v66ReviewMetadata?window.v66ReviewMetadata(j):''}</div></details>`;
}
function historyHtml(id){const s=state(id),all=[...journals(id).filter(j=>completed(j)),...(historyExtra.get(key(id))?.client===ojmDb?historyExtra.get(key(id)).rows:[]).filter(j=>!['submitted','returned','draft'].includes(j.status))];
 const date=j=>String(j.period_start||j.submitted_at||j.created_at||'');const years=[...new Set([String(new Date().getFullYear()),...all.map(j=>date(j).slice(0,4))])].filter(Boolean).sort().reverse();
 if(!s.historyPeriodPicked14341)s.historyPeriod14341=historyMonth14341.choose('personal:'+id,all.map(j=>date(j).slice(0,7)));const filtered=all.filter(j=>date(j).startsWith(s.historyPeriod14341)&&(!s.search||JSON.stringify(j).toLowerCase().includes(s.search.toLowerCase())||window.submissionHistoryIds.report(j).toLowerCase().includes(s.search.toLowerCase())||j.lines?.some(line=>window.submissionHistoryIds.entry(line).toLowerCase().includes(s.search.toLowerCase())))).sort(StaffJournalView.newestReport);
 const visible=filtered;
 return `<section class="personal-history1437"><header class="history-header14342"><h3>Submission History</h3><div class="archive-month-actions"><input type="search" class="je-input history-search14359" data-history-search aria-label="Search selected month" placeholder="Search this month" value="${esc(s.search)}"><label class="history-month14341"><input type="month" aria-label="History month" data-history-period14341 value="${esc(s.historyPeriod14341)}"></label></div></header><div class="period-summary-grid history-summary14360"><div class="period-summary-card"><span>Completed Reports</span><strong>${filtered.filter(j=>!editable(j)).length}</strong></div></div><div class="personal-history-list1437">${visible.map(j=>`<div data-history-record="${esc(j.id)}">${historyCard(j)}</div>`).join('')||'<p class="period-empty">No completed records match these filters.</p>'}</div></section>`;
}
// Compare source markup, not decorated DOM: icons must survive unrelated updates.
function paintPanel1437(panel,markup){if(!panel||panel._personalMarkup1437===markup)return;panel._personalMarkup1437=markup;panel.innerHTML=markup;panel.querySelectorAll('.personal-active1437 tbody').forEach(body=>window.JournalEntryMenu14387?.decorate(body,[],true));if(panel.matches('[data-personal-panel=history]'))historyMonth14341.expand(panel);window.savedReports1434?.decorate();window.headerIcons112?.decorate();}
function summaryRows14331(id){const selected=window.funds113?.selectedMonths(id)||[];return journals(id).filter(editable).flatMap(j=>(j.lines||[]).filter(l=>!l.voided_at&&l.status!=='voided'&&(!selected.length||selected.includes(String(l.transaction_date).slice(0,7)))))}
function reviewHtml(id){
 const s=state(id),items=[...(s.reviewJournals||journals(id)),...(s.reviewAdjustments||[])].filter(j=>['submitted','returned'].includes(j.status)).sort(StaffJournalView.newestReport);
 return '<h3>Review</h3>'+items.map(j=>workspaceRecords1437.card(j)).join('')+
  (s.reviewMessage?'<p role="status">'+esc(s.reviewMessage)+'</p>':items.length?'':'<p class="period-empty">No submissions are awaiting review or returned for correction. Drafts are in Journal. Completed submissions are in History.</p>');
}
function updatePanels(id){const root=$('personalWorkspace1437');if(!root||root.dataset.owner!==id)return;const tab=state(id).tab;if(tab==='home'){paintPanel1437(root.querySelector('[data-personal-panel=home]'),homeHtml(id));startStanding(id)}if(tab==='review')paintPanel1437(root.querySelector('[data-personal-panel=review]'),reviewHtml(id));if(tab==='journal')paintPanel1437(root.querySelector('#personalActive1437'),activeHtml(id));if(tab==='summary')paintPanel1437(root.querySelector('#personalTotals1437'),workspaceAccountSummary(summaryRows14331(id)));if(tab==='history')paintPanel1437(root.querySelector('[data-personal-panel=history]'),historyHtml(id));window.dropdown1434?.enhance(root.querySelector('[data-personal-panel="'+tab+'"]')||root);}
function show(id,tab){const actor=liveProfile?.id,client=ojmDb;const root=$('personalWorkspace1437');if(!root||root.dataset.owner!==id||!tabs.includes(tab))return;state(id).tab=tab;try{localStorage.setItem(tabKey(id),tab)}catch{}
 if(tab!=='home')WorkingStanding379.close();
 if(tab==='review'){
  const s=state(id),request=Symbol();s.reviewRequest=request;s.reviewMessage='Loading submissions…';
  Promise.all([client.from('staff_journals').select('*,lines:staff_journal_lines(*)').eq('owner_id',id).in('status',['submitted','returned']).order('period_start',{ascending:false}),workspaceRecords1437.getAdjustments(id)]).then(([books,adjustments])=>{
   if(books.error)throw books.error;
   if(s.reviewRequest===request){s.reviewJournals=books.data;s.reviewAdjustments=adjustments;s.reviewMessage=''}
  }).catch(e=>{if(s.reviewRequest===request)s.reviewMessage='Review could not load completely. '+e.message}).finally(()=>{if(actor===liveProfile?.id&&client===ojmDb&&root===$('personalWorkspace1437')&&s.tab==='review')updatePanels(id)});
 }
 root.closest('.v49-desktop-workspace')?.classList.toggle('ledger-view14281',tab==='ledger');
 if(tab==='journal')mount(id);else detach();
 root.querySelectorAll('[data-personal-panel]').forEach(n=>n.hidden=n.dataset.personalPanel!==tab);
 document.querySelectorAll('#personalWorkspace1437 .personal-tabs1437 [data-personal-tab],#sub-users-workspace>.personal-tabs1437 [data-personal-tab]').forEach(b=>{const selected=b.dataset.personalTab===tab;b.classList.toggle('active',selected);b.setAttribute('aria-selected',String(selected))});
 updatePanels(id);if(tab==='ledger')window.AssignedLedger14281?.mount(root.querySelector('[data-personal-panel=ledger]'),id);
 if(tab==='reports')window.reportHistory1443?.render(id,root.querySelector('[data-personal-panel=reports]'));
 if(tab==='history')window.workspaceRecords1437.getAdjustments(id).then(rows=>{if(actor!==liveProfile?.id||client!==ojmDb)return;historyExtra.set(key(id),{client,rows});if($('personalWorkspace1437')===root&&root.dataset.owner===id)paintPanel1437(root.querySelector('[data-personal-panel=history]'),historyHtml(id))}).catch(e=>{if(actor===liveProfile?.id&&client===ojmDb&&$('personalWorkspace1437')===root)showCenterStatus('History could not load: '+e.message,true)});
}
function installDesktop(){if(!desktop()||!$('sub-users-workspace')?.classList.contains('active'))return;const id=String(activeSubUserTab()?.userId||''),u=user(id),shell=$('subUserWorkspacePanel')?.querySelector('.v49-desktop-workspace');if(!id||!u||!shell)return;
 const existing=shell.querySelector('#personalWorkspace1437');if(existing?.dataset.owner===id){updatePanels(id);return}if(shell.dataset.workspaceOwner252!==id)return;if(existing){detach();existing.remove();}
 const main=shell.querySelector('main');if(!main)return;
 shell.querySelectorAll('[onclick*="openWorkspaceReview"]').forEach(b=>{if(b.getAttribute('onclick').includes("'history'"))b.remove()});
 const accounts=main.querySelector('.v49-desktop-accounts'),funds=main.querySelector('.fund-summary113');
 main.innerHTML=`<div id="personalWorkspace1437" data-owner="${esc(id)}"><nav class="personal-tabs1437" role="tablist" aria-label="Personal account sections">${[['home','Home'],['journal','Journal'],['summary','Summary'],['history','History'],['ledger','Ledger']].map(([t,n])=>`<button type="button" role="tab" data-personal-tab="${t}">${n}</button>`).join('')}</nav><section data-personal-panel="home"></section><section data-personal-panel="review" hidden></section><section data-personal-panel="journal" hidden><div id="personalEditor1437"></div><div id="personalActive1437"></div></section><section data-personal-panel="summary" hidden><div id="personalFunds1437"></div><section class="personal-totals1437"><header><h3>Account Totals</h3><span>Draft and returned entries · selected summary period</span></header><div id="personalTotals1437"></div></section></section><section data-personal-panel="history" hidden></section><section data-personal-panel="reports" hidden></section><section data-personal-panel="ledger" hidden></section></div>`;
 const fundHost=$('personalFunds1437');if(funds)fundHost.append(funds);if(accounts)fundHost.append(accounts);
 updatePanels(id);show(id,state(id).tab);
 const root=$('personalWorkspace1437');root.addEventListener('summary-period14331',()=>paintPanel1437(root.querySelector('#personalTotals1437'),workspaceAccountSummary(summaryRows14331(id))));root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-entry-sort')){state(id).entryAscending=!state(id).entryAscending;updatePanels(id);return}if(b.dataset.personalTab)show(id,b.dataset.personalTab);if(b.dataset.editPersonal)edit(id,b.dataset.editPersonal);if(b.dataset.voidPersonal)voidGroup(id,b.dataset.voidPersonal);});
 root.addEventListener('change',e=>{const n=e.target;if(n.matches('[data-cashbook-fund240]')){state(id).cashbookFund240=n.value;updatePanels(id)}if(n.matches('[data-personal-month]')){state(id).month=n.value;wsPeriod[id]=n.value;updatePanels(id)}if(n.matches('[data-history-period14341]')&&/^\d{4}-(0[1-9]|1[0-2])$/.test(n.value)){const s=state(id);s.historyPeriod14341=n.value;s.historyPeriodPicked14341=true;paintPanel1437(root.querySelector('[data-personal-panel=history]'),historyHtml(id))}});
 root.addEventListener('input',e=>{if(!e.target.matches('[data-history-search]'))return;const s=state(id),pos=e.target.selectionStart;s.search=e.target.value;paintPanel1437(root.querySelector('[data-personal-panel=history]'),historyHtml(id));const n=root.querySelector('[data-history-search]');n.replaceWith(e.target);e.target.focus();e.target.setSelectionRange(pos,pos)});
 window.funds113?.refresh();
}
function findGroup(id,lineId){return groupsFor(id).find(g=>g.some(l=>l.id===lineId))}
async function edit(id,lineId){const actor=liveProfile?.id,client=ojmDb;if(!access113.can('sub-users-workspace','edit'))return;const group=findGroup(id,lineId);if(!group)return;const unfinished=scope===id?capture():readDraft(id);if(unfinished?.memo?.trim()&&!await ui117.confirm('Replace the unfinished entry with this saved entry for editing?'))return;if(actor!==liveProfile?.id||client!==ojmDb||!access113.can('sub-users-workspace','edit'))return;show(id,'journal');const first=group[0];let d=cashbook(id)&&group.length===1?null:StaffJournalView.validSnapshot(group);
 if(!d){const single=group.map(l=>({direction:l.direction||'out',source:l.fund_account_id,affected:l.direction==='in'&&l.account_id===l.fund_account_id?workspaceRules(user(id)).counterpart:l.account_id,amount:String(l.amount),memo:l.memo,date:l.transaction_date}));d={mode:'single',memo:first.memo,date:first.transaction_date,single,rows:[],fxRates:Object.fromEntries(group.filter(l=>l.fx_rate_lak).map(l=>[l.currency_code,l.fx_rate_lak]))};}
 if(d.multiple&&!d.allocatedReceipt)d={...d,rows:(d.rows||[]).filter(r=>r.date===first.transaction_date),single:(d.single||[]).filter(r=>r.date===first.transaction_date)};
 restore({...d,owner:'',journal:'',local:false,editing:null,editIds:group.map(l=>l.id),requestKey:'pj-'+crypto.randomUUID()});label();remember();card.scrollIntoView({block:'start',behavior:'smooth'});
}
async function voidGroup(id,lineId){const actor=liveProfile?.id,client=ojmDb;const group=findGroup(id,lineId);if(!group||!access113.can('sub-users-workspace','edit')||!access113.can('sub-users-workspace','void'))return;const reason=await ui117.prompt('Reason for voiding this personal journal entry:');if(!reason?.trim()||actor!==liveProfile?.id||client!==ojmDb||!access113.can('sub-users-workspace','void'))return;const r=await client.rpc('void_staff_editor1437',{p_owner:id,p_ids:group.map(l=>l.id),p_reason:reason.trim()});if(actor!==liveProfile?.id||client!==ojmDb)return;if(r.error)return showCenterStatus(r.error.message,true);await loadStaffJournalsForReview();if(actor!==liveProfile?.id||client!==ojmDb)return;showCenterStatus('Personal journal entry voided.')}
function prepareItems(id){if(entry1430.retained)throw Error('Switch to Double Entry to review and post these retained journal lines.');const u=user(id),rules=workspaceRules(u),memo=$('jeGeneralMemo').value.trim();if(!memo)throw Error('Add the General Description / Memo.');
 const current=collectLiveJournalGroups();if(current.errors.length||current.differences.length)throw Error(current.errors[0]||'Each date and currency must balance.');
 const items=[];const add=(direction,fund,account,value,date,description)=>{
  if(!rules.directions.includes(direction))throw Error(direction==='in'?'Money In is not enabled for this user.':'Money Out is not enabled for this user.');
  if(!rules.fundIds.includes(fund))throw Error('Choose one of this user’s assigned fund accounts.');
  if(!rules.entryIds.includes(account)||fund===account)throw Error('Choose a different category account assigned to this user.');
  const existingId=card?._editIds1437?.[items.length],existing=existingId?rowsFor(id).find(l=>l.id===existingId):null;
  items.push({direction,fund,account,fx_rate_lak:window.JournalFX14383?.rate(AccountingStore.accounts.find(a=>a.id===fund)?.currency),amount:value,date,memo:description||memo,reference:existing?.reference||'',kind:direction==='in'?'collection':'payment'});
 };
 if(entry1430.mode==='single'){
  for(const r of entry1430.read()){if(!r.affected&&!r.amount&&!r.memo)continue;const n=parseAppNumber(r.amount);if(!Number.isFinite(n)||!(n>0))throw Error('Enter a positive amount.');add(r.direction,r.source,r.affected,n,$('jeMultipleDates').checked?r.date:$('jeTransDate').value,r.memo||memo)}
 }else{
  for(const [date,g] of Object.entries(current.grouped)){
   for(const currency of [...new Set(g.lines.map(l=>l.currency))]){
    const dr=g.lines.filter(l=>l.currency===currency&&Number(l.debit)>0).map(l=>({...l,left:Number(l.debit)}));
    const cr=g.lines.filter(l=>l.currency===currency&&Number(l.credit)>0).map(l=>({...l,left:Number(l.credit)}));
    // Match assigned fund payments and receipts to their selected categories.
    for(const d of dr)for(const c of cr){if(d.left<0.00000001||c.left<0.00000001)continue;
     const outgoing=rules.fundIds.includes(c.account.id)&&rules.entryIds.includes(d.account.id)&&rules.directions.includes('out');
     const incoming=rules.fundIds.includes(d.account.id)&&rules.entryIds.includes(c.account.id)&&rules.directions.includes('in');
     if(!outgoing&&!incoming)continue;const value=Math.min(d.left,c.left);
     add(outgoing?'out':'in',outgoing?c.account.id:d.account.id,outgoing?d.account.id:c.account.id,value,date,[d.memo,c.memo].filter((x,i,a)=>x&&a.indexOf(x)===i).join(' · ')||memo);d.left-=value;c.left-=value;
    }
    if(dr.some(l=>l.left>0.00000001)||cr.some(l=>l.left>0.00000001))throw Error('These lines use accounts or directions outside this user’s assigned funds and entry permissions.');
   }
  }
 }
 if(!items.length)throw Error('Enter at least one complete transaction.');return items;
}
async function save(){const invalid=card?.querySelector('.account-search1428:invalid');if(invalid){invalid.focus();invalid.reportValidity();return;}if(!scope||busy)return;const id=scope,actor=liveProfile?.id,client=ojmDb,draftKey=key(id);let frozen=[],confirmed=false;if(!access113.can('sub-users-workspace','edit'))return showCenterStatus('Editing is not enabled for this workspace.',true);
 try{if(entry1430.mode==='single')entry1430.sync();const items=prepareItems(id);remember();const snapshot={...capture(),workspace_entry_mode240:entry1430.mode==='single'?'cashbook':'double',components1437:items,...(card._editIds1437?.length>1?{groupedReceipt:true}:{}),correction_journal14347:state(id).correction||null},requestKey=card._requestKey1437;busy=true;frozen=[...card.querySelectorAll('input,select,textarea,button')].map(n=>[n,n.disabled]);frozen.forEach(([n])=>n.disabled=true);
 const r=await window.staffSave14228({p_owner:id,p_key:requestKey,p_items:items,p_snapshot:snapshot,p_edit_ids:card._editIds1437||[]});if(r.error)throw Error(r.error.message+(r.error.code==='PGRST202'?' — run setup/INSTALL-DESKTOP-JOURNAL-v142.17.sql once.':''));
 confirmed=r.queued?'device':true;if(actor!==liveProfile?.id||client!==ojmDb)return;const cleared={mode:snapshot.mode,date:snapshot.date,multiple:snapshot.multiple,rows:[],single:[],memo:'',editIds:[],requestKey:'pj-'+crypto.randomUUID()};drafts.set(draftKey,cleared);localStorage.setItem('ojm-personal-journal1437:'+(window.accountingReset143108?.suffix()||'')+draftKey,JSON.stringify(cleared));if(scope===id&&actor===liveProfile?.id&&client===ojmDb)restore(cleared);if(actor!==liveProfile?.id)return;state(id).month=items[0].date.slice(0,7);wsPeriod[id]=state(id).month;
 if(r.queued)showCenterStatus('Saved on this device. Your entry will sync when connected.');else void loadStaffJournalsForReview().catch(e=>{if(actor===liveProfile?.id&&client===ojmDb)showCenterStatus('Entry saved. Refresh History to load the updated records. '+e.message,true)});
 }catch(e){if(actor!==liveProfile?.id||client!==ojmDb)return;showCenterStatus((confirmed==='device'?'Entry saved on this device; open Connection & sync to review it. ':confirmed?'Entry saved, but the local update or History refresh failed. Do not create it again. Refresh History. ': 'Saving was not confirmed. Your draft is kept; check History before retrying. ')+e.message,true)}finally{frozen.forEach(([n,disabled])=>{if(n.isConnected&&!n.hasAttribute('data-personal-disabled1437'))n.disabled=disabled});busy=false;card.querySelectorAll('[data-pending-save-disabled1437]').forEach(n=>{if(!n.hasAttribute('data-personal-disabled1437'))n.disabled=false;delete n.dataset.pendingSaveDisabled1437});if(scope&&scopeActor===liveProfile?.id&&scopeClient===ojmDb){calculateJournalBalance();label()}}
}
function ready(){card=$('journalEntry98');if(!card||!window.entry1430)return;anchor=document.createComment('Main journal editor position');card.before(anchor);
 const render=window.renderSubUserWorkspace;window.renderSubUserWorkspace=function(...args){if(rendering)return;rendering=true;try{if(scope)detach();const out=render.apply(this,args);installDesktop();return out}finally{rendering=false}};
 const switchPage=window.switchTab;window.switchTab=function(...args){if(scope)detach();const out=switchPage.apply(this,args);if(args[0]==='sub-users-workspace')installDesktop();return out};
 const post=window.submitJournalEntry;window.submitJournalEntry=function(...args){return scope?save():post.apply(this,args)};
 const clear=window.clearJournalEntry;window.clearJournalEntry=function(...args){if(!scope)return clear.apply(this,args);restore({mode:entry1430.mode,date:$('jeTransDate').value,rows:[],single:[],memo:''});remember();label()};
 const openReview=window.openWorkspaceReview;window.openWorkspaceReview=function(id,mode,...args){if(desktop()&&mode!=='history'&&$('personalWorkspace1437')?.dataset.owner===String(id))return show(String(id),'review');if(desktop()&&mode==='history'&&$('personalWorkspace1437')?.dataset.owner===String(id))return show(String(id),'history');return openReview.call(this,id,mode,...args)};
 const submissions=new Set();
 window.submitWorkspaceForReview=async function(id){
   const actor=liveProfile?.id,client=ojmDb,current=()=>actor===liveProfile?.id&&client===ojmDb;
   if(!actor||!client)return;
   const action=id===actor?'sub-users-workspace':'user-entry-review';
   if(!access113.can(action,'edit'))return showCenterStatus('Submission is not enabled for this workspace.',true);
   const token=key(id);if(submissions.has(token))return;
   const hasUnfinished=()=>{const d=scope===id?capture():readDraft(id);return d&&(d.memo?.trim()||d.rows?.some(r=>r.account||r.dr||Object.values(r.credits||{}).some(Boolean))||d.single?.some(r=>Number(String(r.amount||'').replaceAll(',',''))>0))};
   const blocked=()=>window.offline14239?.pendingOwner(id)||busy||hasUnfinished();
   if(blocked())return showCenterStatus('Post or reset unfinished entries and sync pending entries before submitting.',true);
   const s=state(id),correction=s.correction;submissions.add(token);
   try{
     // Submission is an explicit online action. Use the authorized complete
     // report inbox, not the potentially stale startup/period display snapshot.
     const read=()=>client.rpc('review_inbox14229');
     const result=await (window.offline14239?.freshReads?offline14239.freshReads(read):read());
     if(!current()||s.correction!==correction)return;
     if(result.error)throw Error(result.error.message);
     if(!Array.isArray(result.data))throw Error('The complete report data could not be read. Refresh and retry.');
     if(blocked())return showCenterStatus('Post or reset unfinished entries and sync pending entries before submitting.',true);
     const batches=result.data.filter(j=>String(j.owner_id)===String(id)&&(correction?j.status==='returned'&&j.id===correction:j.status==='draft'))
       .map(j=>({...j,lines:(j.lines||[]).filter(l=>!l.voided_at&&l.status!=='voided'&&!l.journal_entry_id)}))
       .filter(j=>j.lines.length).sort((a,b)=>String(b.period_start).localeCompare(String(a.period_start)));
     if(!batches.length)return showCenterStatus('There are no unsubmitted saved entries ready for review.');
     if(await Reports14253.submit(batches)){if(!current())return;s.correction=null;await loadStaffJournalsForReview();if(current())showCenterStatus('Submitted for review.')}
   }catch(e){if(current())showCenterStatus(e.message,true)}finally{submissions.delete(token)}
 };
 const logout=window.logoutDemoUser;window.logoutDemoUser=function(...args){detach();return logout.apply(this,args)};
 for(const type of ['input','change'])card.addEventListener(type,()=>{if(scope&&!restoring){card._requestKey1437='pj-'+crypto.randomUUID();remember();label()}});
 window.addEventListener('staff-retried14234',e=>{const d=e.detail;if(d.actor!==liveProfile?.id)return;const k=key(d.owner),saved=drafts.get(k);if(saved?.requestKey===d.key){drafts.delete(k);if(scope===d.owner&&card._requestKey1437===d.key){restore(null);remember();label()}}});
 window.addEventListener('pagehide',remember);window.addEventListener('resize',()=>{if(!desktop())detach();else if($('sub-users-workspace')?.classList.contains('active'))installDesktop()});
 let queued=false;new MutationObserver(records=>{if(queued||!records.some(r=>r.target.closest?.('.fund-result113')))return;queued=true;requestAnimationFrame(()=>{queued=false;const root=$('personalWorkspace1437');if(root&&state(root.dataset.owner).tab==='home')updatePanels(root.dataset.owner)})}).observe(document.body,{subtree:true,childList:true});
 installDesktop();
}
function openCorrection(journalId){const j=(reviewStaffJournals||[]).find(x=>x.id===journalId);if(!j||j.status!=='returned'||!access113.can('sub-users-workspace','edit'))return false;const id=String(j.owner_id);if(!Organization14229.mayOpen(id))return false;document.getElementById('finalRecordsOverlay')?.remove();document.getElementById('returnedBookOverlay')?.remove();openWorkspaceUser(id);installDesktop();state(id).correction=journalId;state(id).tab='journal';updatePanels(id);show(id,'journal');document.getElementById('personalActive1437')?.scrollIntoView({block:'start'});return true;}
window.personalJournal1437={chooseMode,openCorrection,endCorrection(id){if(busy)return;const d=scope===id?capture():readDraft(id);if(d?.editIds?.some(lineId=>journals(id).find(j=>j.id===state(id).correction)?.lines?.some(l=>l.id===lineId))){restore(null);remember();}state(id).correction=null;updatePanels(id);show(id,'review')},correctionFor(id){return state(id).correction||null},get offersBothMethods(){return !!scope&&entrySetting(scope)==='both'},get cashbook(){return !!scope&&cashbook(scope)},get active(){return !!scope},get owner(){return scope},get rules(){return scope?workspaceRules(user(scope)):null},allowed,show,save,prepareItems,detach};
if(document.readyState==='loading')window.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();
