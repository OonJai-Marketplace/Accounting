/* Branch/department labels organize the chart without changing account identity or access. */
(()=>{'use strict';
const $=id=>document.getElementById(id),esc=value=>escapeHtml(String(value??''));
const types=[['ALL','All types'],['ASSET','Assets'],['LIABILITY','Liabilities'],['EQUITY','Equity'],['INCOME','Income'],['EXPENSE','Expenses'],['SYSTEM','System']];
let renderedEditAccess;
let groups=[],owner='',client=null,loaded=false,loading=null,error='',group='all',type='ALL',assignment='all',epoch=0,readSerial=0;
const desktop=()=>innerWidth>640&&document.documentElement.dataset.device132!=='phone';
const actor=()=>typeof liveProfile==='undefined'?'':liveProfile?.id||'';
const accounts=()=>typeof AccountingStore==='undefined'?[]:AccountingStore.accounts||[];
const canRead=()=>!!actor()&&(liveProfile.role==='admin'||window.access113?.can('sec-chart-accounts')||window.access113?.can('settings-users'));
const canEdit=()=>desktop()&&!!actor()&&liveProfile.role==='admin'&&(!window.access113||access113.can('sec-chart-accounts','edit'));
function context(){const db=typeof ojmDb==='undefined'?null:ojmDb;if(owner!==actor()||client!==db){owner=actor();client=db;groups=[];loaded=false;loading=null;error='';group='all';type='ALL';assignment='all';epoch++;}return {owner,client,epoch};}
const current=c=>c.owner===actor()&&c.client===(typeof ojmDb==='undefined'?null:ojmDb)&&c.epoch===epoch;
// Membership only changes when a group's saved records are replaced.
let indexedGroups, memberships, accountLabels;
function indexGroups(){
 if(indexedGroups===groups)return;
 memberships=new Map(groups.map(g=>[g.id,new Set()]));
 accountLabels=new Map();
 const branches=new Set(groups.filter(g=>g.kind==='branch').map(g=>g.id));
 for(const g of groups){
  const members=memberships.get(g.id),parent=branches.has(g.parent_id)&&memberships.get(g.parent_id);
  for(const id of new Set(g.account_ids||[])){
   members.add(id);
   if(parent)parent.add(id);
   if(!accountLabels.has(id))accountLabels.set(id,[]);
   accountLabels.get(id).push(g.name);
  }
 }
 indexedGroups=groups;
}
function idsFor(id){indexGroups();return new Set(memberships.get(id));}
function inGroup(account,id){
 if(id==='all')return true;
 indexGroups();
 return id==='unassigned'?!accountLabels.has(account.id):!!memberships.get(id)?.has(account.id);
}
function matches(account){return !desktop()||(inGroup(account,group)&&(type==='ALL'||account.type===type||(type==='INCOME'&&account.type==='REVENUE')));}
function labels(account){indexGroups();return accountLabels.get(account.id)||[];}
function badge(account){return desktop()?labels(account).map(name=>'<span class="account-group-badge143180 no-print">'+esc(name)+'</span>').join(''):'';}
async function load(force=false){
 const c=context();if(!canRead()||!c.client)return [];if(loading&&!force)return loading;if(loaded&&!force)return groups;const serial=++readSerial;
 const task=(async()=>{try{const fetchRows=async()=>{const r=await c.client.from('account_groups143180').select('*').order('name');if(r.error)throw r.error;return r.data||[];};
  const read=()=>force&&window.offline14239?.freshReads?offline14239.freshReads(fetchRows):fetchRows();const rows=window.localFirst14333?.snapshot?await localFirst14333.snapshot('account-groups143180',read,{force}):await read();
  if(!current(c)||serial!==readSerial)return [];groups=rows;loaded=true;error='';if(!['all','unassigned'].includes(group)&&!groups.some(g=>g.id===group))group='all';renderChartOfAccountsTable();refreshAssignment();return groups;
 }catch(e){if(current(c)&&serial===readSerial){error=e.message||'Groups could not be loaded.';render();}throw e;}finally{if(current(c)&&loading===task)loading=null;}})();loading=task;return task;
}
async function prepare(force=false){
 if(!desktop()||!actor()||!window.access113?.can('sec-chart-accounts'))return;
 // An unavailable optional group snapshot can retry when the chart opens.
 // An explicit refresh still reports its error to the synchronization screen.
 try{await load(force);}catch(error){if(force)throw error;}
}
function choose(nextGroup=group,nextType=type){group=nextGroup;type=nextType;renderChartOfAccountsTable();const main=$('chartMain143180');if(main)main.scrollTop=0;}
function mount(){const root=$('sec-chart-accounts');if(!root||!desktop()||$('chartBrowser143180'))return;
 const grid=document.createElement('div');grid.id='chartBrowser143180';const main=document.createElement('div');main.id='chartMain143180';main.tabIndex=0;main.setAttribute('aria-label','Chart of accounts list');main.append(...root.childNodes);
 const aside=document.createElement('aside');aside.id='chartAside143180';aside.className='no-print';aside.innerHTML='<section class="chart-sidecard143180"><h3>Account groups</h3><nav id="chartGroupNav143180" aria-label="Account groups"></nav><button type="button" class="je-btn je-btn-secondary" id="chartManage143180">Manage groups</button><p role="status" id="chartGroupStatus143180"></p></section><section class="chart-sidecard143180"><h3>Account types</h3><nav id="chartTypeNav143180" aria-label="Account types"></nav></section>';
 grid.append(main,aside);root.append(grid);const assign=document.createElement('button');assign.id='chartAssign143180';assign.type='button';assign.className='je-btn je-btn-secondary no-print';assign.textContent='Assign accounts';assign.onclick=()=>assignAccounts().catch(e=>showCenterStatus(e.message,true));main.querySelector('.coa-actions')?.append(assign);$('chartManage143180').onclick=()=>manage().catch(e=>showCenterStatus(e.message,true));
}
function navigation(host,items,selected,handler){const signature=JSON.stringify(items);if(host.dataset.signature!==signature){host.dataset.signature=signature;host.innerHTML=items.map(([id,name,count,child])=>`<button type="button" class="chart-filter143180${child?' chart-department143180':''}" data-filter="${esc(id)}"><span>${esc(name)}</span><small>${count}</small></button>`).join('');host.querySelectorAll('button').forEach(b=>b.onclick=()=>handler(b.dataset.filter));}for(const b of host.querySelectorAll('button')){b.classList.toggle('active',b.dataset.filter===selected);b.setAttribute('aria-current',b.dataset.filter===selected?'page':'false');}}
function ordered(){const priority=['Company','Restaurant','Wellness','Other'];return [...groups].sort((a,b)=>{const ai=priority.indexOf(a.name),bi=priority.indexOf(b.name);return (ai<0?priority.length:ai)-(bi<0?priority.length:bi)||a.name.localeCompare(b.name);});}
function render(){context();syncMappingReview();if(!desktop()){const grid=$('chartBrowser143180');if(grid){$('chartAssign143180')?.remove();grid.before(...$('chartMain143180').childNodes);grid.remove();}return;}mount();if(!$('chartBrowser143180'))return;
 const list=accounts(),count=id=>list.filter(a=>inGroup(a,id)).length;
 navigation($('chartGroupNav143180'),[['all','All accounts',list.length],...ordered().map(g=>[g.id,g.name,count(g.id),g.kind==='department']),...(count('unassigned')?[['unassigned','Unassigned',count('unassigned')]]:[])],group,id=>choose(id));
 navigation($('chartTypeNav143180'),types.map(([id,label])=>[id,label,list.filter(a=>inGroup(a,group)&&(id==='ALL'||a.type===id||id==='INCOME'&&a.type==='REVENUE')).length]),type,id=>choose(group,id));
 renderedEditAccess=canEdit();$('chartManage143180').hidden=!renderedEditAccess;$('chartAssign143180').hidden=!renderedEditAccess;$('chartAssign143180').textContent=groups.some(g=>g.id===group)?'Add existing accounts':'Assign accounts';$('chartGroupStatus143180').textContent=error||(!loaded?'Loading groups…':'');
 const title=$('sec-chart-accounts').querySelector('.card-title');if(title)title.textContent=group==='all'?'Chart of Accounts':group==='unassigned'?'Unassigned accounts':groups.find(g=>g.id===group)?.name+' accounts';
}
async function saveGroup(values,record){const c=context();if(!canEdit())throw Error('Administrator access is required.');if(navigator.onLine===false)throw Error('Connect to save group changes. Your selections are kept here.');
 const r=await c.client.rpc('save_account_group143180',{p_id:values.id,p_name:values.name,p_kind:values.kind,p_parent:values.parent_id||null,p_accounts:values.account_ids,p_revision:record?.revision??null});
 if(!current(c)||!canEdit())throw Error('Account changed. Reopen the chart.');if(r.error)throw r.error;const row=Array.isArray(r.data)?r.data[0]:r.data;if(!row||row.id!==values.id||!Number.isInteger(row.revision))throw Error('Saving was not confirmed. Reopen the group before retrying.');
 readSerial++;groups=[...groups.filter(g=>g.id!==row.id).map(g=>({...g,account_ids:(g.account_ids||[]).filter(id=>!row.account_ids.includes(id))})),row].sort((a,b)=>a.name.localeCompare(b.name));loaded=true;renderChartOfAccountsTable();refreshAssignment();return row;
}
async function manage(){await load(true);if(!canEdit())return;
 const done=ui108.modal('Manage account groups','<div class="group-manager143180">'+ordered().map(g=>`<button type="button" class="je-btn je-btn-secondary" data-edit-group="${esc(g.id)}">${esc(g.name)}</button>`).join('')+'<button type="button" class="je-btn je-btn-emerald" data-new-group>Add group</button></div>',[{label:'Close',value:false}]),overlay=document.querySelector('.ui-overlay108:last-child');
 overlay.querySelectorAll('[data-edit-group],[data-new-group]').forEach(b=>b.onclick=()=>{overlay.resolve108(false);editGroup(groups.find(g=>g.id===b.dataset.editGroup));});await done;
}
async function assignAccounts(){await load(true);if(!canEdit())return;const record=groups.find(g=>g.id===group);if(record)return editGroup(record,true);
 const done=ui108.modal('Assign existing accounts','<p>Choose the group for these accounts.</p><div class="group-manager143180">'+ordered().map(g=>`<button type="button" class="je-btn je-btn-secondary" data-assign-group="${esc(g.id)}">${esc(g.name)}</button>`).join('')+'</div>',[{label:'Cancel',value:false}]),overlay=document.querySelector('.ui-overlay108:last-child');overlay.querySelectorAll('[data-assign-group]').forEach(b=>b.onclick=()=>{overlay.resolve108(false);editGroup(groups.find(g=>g.id===b.dataset.assignGroup),true);});await done;
}
function editGroup(record,membersOnly=false){
 if(!canEdit())return;const c=context(),id=record?.id||crypto.randomUUID(),selected=new Set(record?.account_ids||[]),list=accounts();
 const done=ui108.modal(membersOnly?'Add accounts to '+record.name:record?'Manage '+record.name:'Add account group',`<form id="accountGroupForm143180"><div class="group-fields143180"><label>Name<input name="name" maxlength="80" required value="${esc(record?.name||'')}"></label><label>Type<select name="kind"><option value="company" ${record?.kind==='company'?'selected':''}>Company / Shared</option><option value="branch" ${!record||record.kind==='branch'?'selected':''}>Branch</option><option value="department" ${record?.kind==='department'?'selected':''}>Department</option></select></label><label>Parent group<select name="parent"><option value="">No parent group</option>${groups.filter(g=>g.kind!=='department'&&g.id!==id).map(g=>`<option value="${esc(g.id)}" ${g.id===record?.parent_id?'selected':''}>${esc(g.name)}</option>`).join('')}</select></label></div><label>Find accounts<input type="search" name="search" placeholder="Code, name or currency"></label><p class="group-help143180">Selected accounts move into this group. Branch views also include their departments.</p><div class="group-account-list143180">${list.map(a=>`<label data-account-row><input type="checkbox" name="account" value="${esc(a.id)}" ${selected.has(a.id)?'checked':''}><span><strong>${esc(a.code)} · ${esc(a.name)}</strong><small>${esc(a.currency)} · ${esc(a.type)}</small></span></label>`).join('')}</div><p role="status"></p><footer><button type="submit" class="je-btn je-btn-emerald">Save group</button></footer></form>`,[{label:'Cancel',value:false}],true),overlay=document.querySelector('.ui-overlay108:last-child'),form=overlay.querySelector('form'),status=form.querySelector('[role=status]');
 if(membersOnly)form.querySelector('.group-fields143180').hidden=true;
 const parent=()=>{const kind=form.elements.kind.value;form.elements.parent.disabled=kind==='company';for(const opt of form.elements.parent.options)if(opt.value){const target=groups.find(g=>g.id===opt.value);opt.disabled=target?.kind!==(kind==='branch'?'company':'branch');}if(form.elements.parent.disabled||form.elements.parent.selectedOptions[0]?.disabled)form.elements.parent.value='';};parent();form.elements.kind.onchange=parent;
 form.elements.search.oninput=()=>{const terms=form.elements.search.value.toLocaleLowerCase().trim().split(/\s+/);form.querySelectorAll('[data-account-row]').forEach(row=>row.hidden=!terms.every(t=>row.textContent.toLocaleLowerCase().includes(t)));};
 form.onsubmit=async e=>{e.preventDefault();if(!current(c)||!canEdit()){status.textContent='Account changed. Reopen the chart.';return;}const button=form.querySelector('[type=submit]');if(button.disabled)return;button.disabled=true;try{const known=new Set(list.map(a=>a.id));const account_ids=[...form.querySelectorAll('[name=account]:checked')].map(n=>n.value).concat((record?.account_ids||[]).filter(x=>!known.has(x)));await saveGroup({id,name:form.elements.name.value.trim(),kind:form.elements.kind.value,parent_id:form.elements.parent.value,account_ids},record);if(!current(c))return;group=id;renderChartOfAccountsTable();overlay.resolve108(true);showCenterStatus('Account group saved.');load(true).catch(()=>{});}catch(e){if(current(c))status.textContent=e.message||'Could not save this group.';}finally{button.disabled=false;}};
 return done;
}
async function assignAccount(id){
 await load(true);if(!canEdit())return;const account=accounts().find(a=>a.id===id);if(!account)return;const c=context(),selected=groups.find(g=>(g.account_ids||[]).includes(id));
 const done=ui108.modal('Group · '+account.code+' — '+account.name,`<form id="rowGroupForm143180"><label>Account group<select name="group" required><option value="">Choose a group</option>${ordered().map(g=>`<option value="${esc(g.id)}" ${g.id===selected?.id?'selected':''}>${esc(g.name)}</option>`).join('')}</select></label><p role="status"></p><button type="submit" class="je-btn je-btn-emerald">Save assignment</button></form>`,[{label:'Cancel',value:false}],true),overlay=document.querySelector('.ui-overlay108:last-child'),form=overlay.querySelector('form');
 form.onsubmit=async e=>{e.preventDefault();if(!current(c)||!canEdit())return;const button=form.querySelector('button');if(button.disabled)return;button.disabled=true;try{const target=groups.find(g=>g.id===form.elements.group.value);if(!target)throw Error('Choose an available group.');await saveGroup({...target,account_ids:[...new Set([...(target.account_ids||[]),id])]},target);if(!current(c))return;overlay.resolve108(true);showCenterStatus('Account assigned to '+target.name+'.');load(true).catch(()=>{});}catch(e){form.querySelector('[role=status]').textContent=e.message;}finally{button.disabled=false;}};return done;
}
function refreshAssignment(){
 const field=$('userAccessDepartment14229');if(field){let dl=$('accountDepartments143180');if(!dl){dl=document.createElement('datalist');dl.id='accountDepartments143180';field.after(dl);field.setAttribute('list',dl.id);}dl.innerHTML=groups.map(g=>'<option value="'+esc(g.name)+'"></option>').join('');}
 let select=$('assignmentGroup143180'),panel=$('userAccountAssignmentPanel');if(!panel||!desktop())return;
 if(!select){const label=document.createElement('label');label.className='assignment-group143180';label.textContent='Filter accounts by group';select=document.createElement('select');select.id='assignmentGroup143180';label.append(select);panel.prepend(label);select.onchange=()=>{assignment=select.value;filterAssignment();};}
 select.innerHTML='<option value="all">All accounts</option>'+ordered().map(g=>`<option value="${esc(g.id)}">${esc(g.kind==='department'?'↳ ':'')+esc(g.name)}</option>`).join('');select.value=groups.some(g=>g.id===assignment)?assignment:'all';filterAssignment();
}
function filterAssignment(){const selected=$('assignmentGroup143180')?.value||'all';for(const input of document.querySelectorAll('#userFundAccountGrid input,#userAccountAccessGrid input')){const a=accounts().find(a=>(a.id||a.code)===input.value);input.closest('label').hidden=!!a&&!input.checked&&!inGroup(a,selected);}}
let actionHeader=null,actionMenu=null,actionAnchor=null,anchorBox=null;
const rowActions=new WeakMap();
function closeActions(focus=false){actionMenu?.remove();actionMenu=null;if(actionAnchor){actionAnchor.setAttribute('aria-expanded','false');actionAnchor.removeAttribute('aria-controls');if(focus&&actionAnchor.isConnected)actionAnchor.focus();}actionAnchor=null;anchorBox=null;}
function decorateTable(){
 closeActions();const table=$('tblChartOfAccounts'),body=$('coaTableBody');if(!table||!body)return;
 const head=table.tHead?.rows[0];if(!head)return;
 table.classList.toggle('chart-long-list',desktop()&&body.rows.length>=50);
 if(desktop()){
  if(head.cells.length===6){window.tableResize143117?.reset(table);actionHeader=head.lastElementChild;actionHeader.remove();}
  table.classList.add('chart-no-actions143181');
  for(const row of body.rows){if(row.cells.length===1){row.cells[0].colSpan=5;continue;}if(row.cells.length!==6)continue;
   const cell=row.lastElementChild,buttons=[...cell.querySelectorAll('button')];
   for(const b of buttons){if(b.classList.contains('btn-action-edit')){b.textContent='Edit';b.className='je-btn je-btn-secondary chart-edit143181';}if(b.classList.contains('btn-action-delete')){b.textContent='Delete';b.className='je-btn je-btn-danger chart-delete143181';}}
   rowActions.set(row,buttons);cell.remove();row.tabIndex=0;row.setAttribute('aria-haspopup','menu');row.setAttribute('aria-expanded','false');row.setAttribute('aria-label',row.cells[0].textContent+' '+row.cells[1].textContent+'; Enter for actions');row.title='Double-click this row for account actions';
  }
 }else{if(actionHeader&&!actionHeader.isConnected){window.tableResize143117?.reset(table);head.append(actionHeader);}table.classList.remove('chart-no-actions143181');}
 window.tableResize143117?.install(table);
}
function openActions(row,event){
 const buttons=rowActions.get(row);if(!desktop()||!buttons?.length)return;closeActions();window.getSelection()?.removeAllRanges();actionAnchor=row;
 const menu=document.createElement('div');actionMenu=menu;menu.id='chartActionMenu143181';menu.className='chart-action-menu143181';menu.setAttribute('role','menu');menu.setAttribute('aria-label','Account actions');row.setAttribute('aria-expanded','true');row.setAttribute('aria-controls',menu.id);
 const title=document.createElement('strong');title.textContent=row.cells[0].textContent+' · '+row.cells[1].querySelector('strong').textContent;menu.append(title);
 for(const b of buttons){b.setAttribute('role','menuitem');menu.append(b);}
 document.body.append(menu);const box=row.getBoundingClientRect();anchorBox=box;menu.style.left=Math.max(8,Math.min(event?event.clientX+6:box.left,innerWidth-menu.offsetWidth-8))+'px';menu.style.top=Math.max(8,Math.min(event?event.clientY+6:box.bottom+4,innerHeight-menu.offsetHeight-8))+'px';menu.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
}
const canReviewMappings=()=>!!actor() && liveProfile.role==='admin' &&
 (!window.access113 || (access113.can('sec-chart-accounts','view') && access113.can('journal','view')));
let reviewOwner='',reviewClient=null,reviewRequest=0,reviewRows=[],reviewSubscription,reviewLoading=false;
let postingRent=false,retiringMappings=false,postingOwnerReceipts=false;
function syncMappingReview(){
 const button=$('mappingReviewOpen'),dialog=$('mappingReview');
 if(!button||!dialog)return;
 button.hidden=!canReviewMappings();
 if(dialog.open && (button.hidden || actor()!==reviewOwner || (typeof ojmDb==='undefined'?null:ojmDb)!==reviewClient ||
    document.querySelector('.tab-content.active')?.id!=='accounts-modular-container'))dialog.close();
}
function renderMappingReview(){
 const filter=$('mappingReviewFilter').value,rows=reviewRows.filter(row=>!filter||row.recommendation===filter);
 const body=$('mappingReview').querySelector('tbody'),fragment=document.createDocumentFragment();
 const number=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
 for(const item of rows){
  const row=document.createElement('tr');
  const cell=(label,detail)=>{
   const td=document.createElement('td');td.textContent=label;
   if(detail){const small=document.createElement('small');small.textContent=detail;td.append(small);}
   row.append(td);
  };
  const balance=Number(item.balance),journals=item.journals||[];
  cell(item.code+' · '+item.name,item.active?'Active':'Inactive');
  cell(item.recommendation,(item.reasons||[]).join(' · '));
  cell(item.replacement||'—');
  cell(number.format(Math.abs(balance))+' '+item.currency+(balance>0?' DR':balance<0?' CR':''));
  cell(item.posting_count+' posted',journals.join(', '));fragment.append(row);
 }
 body.replaceChildren(fragment);
 const rentButton=$('mappingReviewRent');
 rentButton.hidden=!['9222','9290'].every(code=>rows.some(r=>r.code===code&&r.journals?.includes('AMO26-000006'))) ||
  !window.access113?.can('journal','post') || !window.access113?.can('sec-chart-accounts','edit');
 rentButton.disabled=postingRent;
 const retire=$('mappingReviewRetire');
 retire.hidden=filter!=='Retirement candidate'||!rows.length||!window.access113?.can('sec-chart-accounts','edit');
 retire.disabled=retiringMappings;
 const ownerReceipts=$('mappingReviewOwnerReceipts');
 ownerReceipts.hidden=!window.access113?.can('journal','post')||!window.access113?.can('sec-chart-accounts','edit');
 ownerReceipts.disabled=postingOwnerReceipts;
 retire.textContent='Deactivate '+rows.length+(rows.length===1?' account':' accounts');
 $('mappingReviewStatus').textContent=rows.length+' of '+reviewRows.length+' mapping accounts · All posting dates';
}
async function readMappingReview(){
 const dialog=$('mappingReview'),filter=$('mappingReviewFilter');
 if(reviewLoading)return;
 const request=++reviewRequest,selection=filter.value;
 filter.disabled=true;reviewLoading=true;$('mappingReviewRent').hidden=true;$('mappingReviewRetire').hidden=true;
 reviewRows=[];dialog.querySelector('tbody').replaceChildren();
 $('mappingReviewStatus').textContent='Checking accounts and posted journals…';
 try{
  if(!reviewClient||!navigator.onLine)throw Error('Connect to the internet and select Refresh to check the database.');
  const {data,error}=await reviewClient.rpc('review_mapping_accounts');
  if(error)throw error;
  if(!Array.isArray(data))throw Error('The account review could not be read.');
  if(request!==reviewRequest||!dialog.open)return;
  syncMappingReview();if(!dialog.open)return;
  reviewRows=data;
  const choices=[...new Set(data.map(row=>row.recommendation))].sort();
  filter.replaceChildren(new Option('All accounts',''),...choices.map(value=>new Option(value,value)));
  if(choices.includes(selection))filter.value=selection;
  filter.disabled=false;renderMappingReview();
 }catch(error){
  if(request===reviewRequest&&dialog.open)$('mappingReviewStatus').textContent=error?.message||'Could not load mapping accounts. Select Refresh to try again.';
 }finally{if(request===reviewRequest)reviewLoading=false;}
}
async function correctNovemberRent(){
 const button=$('mappingReviewRent'),client=reviewClient,user=reviewOwner,dialog=$('mappingReview');
 if(postingRent||!client||!user||user!==actor()||button.hidden||!dialog.open)return;
 const sameSession=()=>actor()===user&&(typeof ojmDb==='undefined'?null:ojmDb)===client;
 postingRent=true;button.disabled=true;
 try{
  const result=await client.rpc('apply_reviewed_restaurant_rent_2026');
  if(!sameSession())return;
  if(result.error||result.data!=='AMO26-000006')throw Error(result.error?.message||'Could not verify the November rent revision.');
  showCenterStatus('November restaurant rent corrected · AMO26-000006');
  if(dialog.open&&reviewOwner===user)await readMappingReview();
  if(sameSession()&&typeof loadJournalFromSupabase==='function')await loadJournalFromSupabase();
 }catch(error){
  if(sameSession())showCenterStatus(error.message||'Check the connection and refresh the review.',true);
 }finally{postingRent=false;button.disabled=false;}
}
async function postOwnerReceipts(){
 const button=$('mappingReviewOwnerReceipts'),dialog=$('mappingReview'),client=reviewClient,user=reviewOwner;
 const current=()=>user===actor()&&reviewOwner===user&&reviewClient===client&&dialog.open;
 if(postingOwnerReceipts||!user||!client||button.hidden||!current())return;
 postingOwnerReceipts=true;button.disabled=true;
 const status=$('mappingReviewStatus');
 let month='';
 try{
  for(let i=1;i<=10;i++){
   if(!current())return;
   month='2026-'+String(i).padStart(2,'0');
   status.textContent='Checking owner receipts for '+month+'…';
   const {data,error}=await client.rpc('phase8_owner_receipts_2026',{p_month:month+'-01'});
   if(error||data?.period!==month+'-01')throw Error(error?.message||'The monthly receipt check did not finish.');
  }
  if(!current())return;
  month='Monthly utilization';
  status.textContent='Applying verified owner spending in the original months…';
  const result=await client.rpc('apply_verified_owner_support_uses_2026');
  if(result.error||result.data?.applied!==true)throw Error(result.error?.message||'The spending import did not finish.');
  if(!current())return;
  await readMappingReview();
  if(current())status.textContent='Phase 8 receipts and matched spending posted. Unmatched spending remains under review.';
  if(current()&&typeof loadJournalFromSupabase==='function')await loadJournalFromSupabase();
 }catch(error){
  if(current())status.textContent=month+' · '+(error?.message||'Check the connection and retry.');
 }finally{postingOwnerReceipts=false;button.disabled=false;}
}
async function deactivateReviewedMappings(){
 const button=$('mappingReviewRetire'),client=reviewClient,user=reviewOwner;
 const sameSession=()=>actor()===user&&(typeof ojmDb==='undefined'?null:ojmDb)===client;
 if(retiringMappings||reviewLoading||button.hidden||!client||!user||!sameSession()||!$('mappingReview').open)return;
 const codes=reviewRows.filter(row=>row.recommendation==='Retirement candidate'&&row.active).map(row=>row.code);
 if(!codes.length)return;
 retiringMappings=true;button.disabled=true;
 try{
  const {data,error}=await client.rpc('deactivate_reviewed_mapping_accounts',{p_codes:codes});
  if(!sameSession())return;
  if(error||data!==codes.length)throw Error(error?.message||'Refresh the review to verify which accounts are inactive.');
  window.AccountSheet143191?.changed({owner:user,db:client});
  if($('mappingReview').open&&reviewOwner===user)await readMappingReview();
  if(!sameSession())return;
  showCenterStatus(data+' mapping '+(data===1?'account deactivated':'accounts deactivated'));
  if(typeof loadReferenceDataFromSupabase==='function')await loadReferenceDataFromSupabase({databaseOnly:true});
 }catch(error){
  if(sameSession())showCenterStatus(error.message||'Refresh the mapping review and check the accounts.',true);
 }finally{retiringMappings=false;button.disabled=false;}
}
function initMappingReview(){
 const button=$('mappingReviewOpen'),dialog=$('mappingReview');
 if(!button||!dialog)return;
 button.onclick=()=>{
  if(!canReviewMappings()||dialog.open)return;
  reviewOwner=actor();reviewClient=typeof ojmDb==='undefined'?null:ojmDb;
  dialog.showModal();
  reviewSubscription=reviewClient?.auth?.onAuthStateChange?.((event,session)=>{
   if(dialog.open && (event==='SIGNED_OUT'||(session?.user && session.user.id!==reviewOwner)))dialog.close();
  })?.data?.subscription;
  readMappingReview();
 };
 dialog.querySelector('[data-close-review]').onclick=()=>dialog.close();
 $('mappingReviewRefresh').onclick=readMappingReview;
 $('mappingReviewRent').onclick=correctNovemberRent;
 $('mappingReviewOwnerReceipts').onclick=postOwnerReceipts;
 $('mappingReviewRetire').onclick=deactivateReviewedMappings;
 $('mappingReviewFilter').onchange=renderMappingReview;
 dialog.addEventListener('close',()=>{
  reviewRequest++;reviewSubscription?.unsubscribe();reviewSubscription=null;reviewRows=[];reviewOwner='';reviewClient=null;
  dialog.querySelector('tbody').replaceChildren();$('mappingReviewStatus').textContent='';
  reviewLoading=false;$('mappingReviewRent').hidden=true;$('mappingReviewRetire').hidden=true;
  $('mappingReviewFilter').replaceChildren(new Option('All accounts',''));
 });
 syncMappingReview();
}

function ready(){
 initMappingReview();
 document.addEventListener('dblclick',e=>{if(e.target.closest('button,input,select,a,.column-resize143117'))return;const row=e.target.closest('#coaTableBody tr');if(row)openActions(row,e);});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&actionMenu){e.preventDefault();closeActions(true);return;}if(actionMenu?.contains(e.target)){if(e.key==='Tab'){closeActions(true);return;}if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){const buttons=[...actionMenu.querySelectorAll('button:not(:disabled)')],i=buttons.indexOf(document.activeElement);e.preventDefault();buttons[e.key==='Home'?0:e.key==='End'?buttons.length-1:(i+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length]?.focus();return;}}if(e.key==='Enter'&&e.target.matches('#coaTableBody tr')){e.preventDefault();openActions(e.target);}});
 document.addEventListener('focusin',e=>{if(actionMenu&&!actionMenu.contains(e.target))closeActions();});
 // Wait until delegated Group/Edit/Delete handlers have received the original button.
 document.addEventListener('click',()=>{const opened=actionMenu;if(opened)setTimeout(()=>{if(actionMenu===opened)closeActions();},0);});
 document.addEventListener('scroll',e=>{
  if(!actionMenu||actionMenu.contains(e.target))return;
  const box=actionAnchor.getBoundingClientRect();
  if(box.top!==anchorBox.top||box.left!==anchorBox.left)closeActions();
 },true);
 window.addEventListener('page113',()=>closeActions());window.addEventListener('resize',()=>closeActions());

 const add=window.openAddAccountModal;if(typeof add==='function')window.openAddAccountModal=function(...args){const result=add.apply(this,args);const selected=desktop()&&document.querySelector('.tab-content.active')?.id==='accounts-modular-container'?groups.find(g=>g.id===group):null;const form=$('formAccount');if(form){form.dataset.group143180=selected?.id||'';form.dataset.create143180=crypto.randomUUID();let field=$('newAccountGroupField143180');if(desktop()&&canRead()){if(!field){field=document.createElement('label');field.id='newAccountGroupField143180';field.className='form-group';field.innerHTML='Business group<select id="newAccountGroup143180" required></select>';form.prepend(field);}field.hidden=false;const select=field.querySelector('select');select.disabled=false;const creation=form.dataset.create143180;const fill=()=>{if(form.dataset.create143180!==creation||$('accountOrigCode').value)return;select.innerHTML='<option value="">Choose a group</option>'+ordered().map(g=>'<option value="'+esc(g.id)+'">'+esc(g.name)+'</option>').join('');select.value=selected?.id||'';};fill();select.onchange=()=>form.dataset.group143180=select.value;if(!loaded)load().then(fill).catch(()=>{});}else if(field){field.hidden=true;field.querySelector('select').disabled=true;}}if(selected)$('modalAccountTitle').textContent+=' · '+selected.name;return result;};
 const edit=window.openEditAccountModal;if(typeof edit==='function')window.openEditAccountModal=function(...args){const field=$('newAccountGroupField143180');if(field){field.hidden=true;field.querySelector('select').disabled=true;}return edit.apply(this,args);};
 const open=window.openUserAccessEditor;if(typeof open==='function')window.openUserAccessEditor=function(...args){const result=open.apply(this,args);assignment='all';refreshAssignment();const id=$('userAccessId')?.value;load().then(()=>{if($('userAccessId')?.value!==id)return;assignment=groups.find(g=>g.name.toLocaleLowerCase()===($('userAccessDepartment14229')?.value||'').trim().toLocaleLowerCase())?.id||'all';refreshAssignment();}).catch(()=>{});return result;};
 document.addEventListener('click',e=>{const button=e.target.closest?.('[data-account-group143180]');if(button)assignAccount(button.dataset.accountGroup143180).catch(e=>showCenterStatus(e.message,true));});
 document.addEventListener('change',e=>{if(e.target.id==='userAccessDepartment14229'){assignment=groups.find(g=>g.name.toLocaleLowerCase()===e.target.value.trim().toLocaleLowerCase())?.id||'all';refreshAssignment();}else if(e.target.closest?.('#userFundAccountGrid,#userAccountAccessGrid'))filterAssignment();});
 let desktopLayout=desktop();
 function route(){
  context();syncMappingReview();
  const area=document.querySelector('.tab-content.active')?.id;
  if(!desktop()||!canRead()||!['accounts-modular-container','settings-users'].includes(area))return;
  if(area==='accounts-modular-container'&&(!document.getElementById('chartBrowser143180')||renderedEditAccess!==canEdit())){
   render();
  }
  if(!loaded&&!loading)load().catch(()=>{});
 }
 let queued=false;
 function schedule(){
  if(queued)return;
  queued=true;requestAnimationFrame(()=>{queued=false;route();});
 }
 window.addEventListener('page113',schedule);
 new MutationObserver(rs=>{if(rs.some(r=>r.target.matches?.('.tab-content')))schedule();}).observe(document.querySelector('.main-content-area')||document.body,{attributes:true,subtree:true,attributeFilter:['class']});
 window.addEventListener('resize',()=>{
  if(desktopLayout===desktop())return;
  desktopLayout=desktop();render();renderChartOfAccountsTable();route();
 });
 window.addEventListener('online',()=>{if(canRead()&&(!window.startup14257?.onDemand?.()||window.startup14257.requirements(typeof Location69==='undefined'?'':Location69.view).includes('reference')))load(true).catch(()=>{});});
 route();
}
window.AccountGroups143180={decorateTable,matches,badge,render,load,prepare,save:saveGroup,idsFor,inGroup,labels,get filterKey(){context();return desktop()?[group,type]:[];},get groups(){return groups;},canEdit,choose,refreshAssignment};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();

