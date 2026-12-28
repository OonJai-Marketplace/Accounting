/* Voucher register: Stable sheet references plus journal-derived voucher IDs. */
(()=>{'use strict';
const $=id=>document.getElementById(id), esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const state={settings:null,rows:[],versions:[],ready:false,loading:null,error:'',actor:null,pending:null,blankRequest:null,posting:false,client:null,sequences:[],loadActor:null,loadClient:null};
const admin=()=>typeof liveProfile!=='undefined'&&liveProfile?.role==='admin'&&liveProfile.status==='active';
const documentName=type=>type==='receipt'?'Receipt':type==='invoice'?'Invoice':'Voucher';
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Vientiane',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const guard14370=()=>{const actor=liveProfile?.id,client=ojmDb;return()=>{if(!admin()||actor!==liveProfile?.id||client!==ojmDb)throw Error('Account changed. Reopen vouchers.')}};
const rpc=async(name,args,columns)=>{const check=guard14370();check();const query=columns?ojmDb.schema('public').rpc(name,args).select(columns):ojmDb.rpc(name,args);const {data,error}=await query;check();if(error)throw Object.assign(Error(error.message),{code:error.code});return data};
const status=(message,bad=false)=>{const el=$('voucherStatus14299');if(el){el.textContent=message;el.classList.toggle('error',bad)}};
const offline=()=>navigator.onLine===false||window.deviceVault14334?.offline===true||window.sessionCache14333?.localMode===true;
const numbering=paymentNumberStore401({rpc,guard:guard14370,actor:()=>liveProfile.id,today,offline});
const labels=()=>({H:state.settings?.handwritten_label||'Handwritten',E:state.settings?.editor_label||'Edited and Printed'});
const code=k=>k==='H'?state.settings?.handwritten_code||'H':state.settings?.editor_code||'E';
const number=v=>['shared245','separate401'].includes(v.data?.id_format?.scheme)||v.data?.documentType==='receipt'?v.number:(v.journal_number||v.number);
const pendingNumber=(k,date=today())=>`${state.settings?.prefix||'OJM'}-${date.slice(state.settings?.year_digits===4?0:2,4)}${code(k)}-${String(Math.max(1,Number(state.sequences.find(r=>r.kind===k&&r.year_no===Number(date.slice(0,4)))?.next_no)||1)).padStart(state.settings?.digits||4,'0')}`;
async function load(){const actor=liveProfile?.id,client=ojmDb;if(state.loading&&state.loadActor===actor&&state.loadClient===client)return state.loading;if(!admin()){state.ready=false;state.rows=[];state.sequences=[];state.settings=null;state.actor=null;state.client=null;state.error='Sign in with an active administrator account to use vouchers.';render();return false}state.loadActor=actor;state.loadClient=client;const check=guard14370();const task=(async()=>{try{const page=async(table,orders)=>{const read=async()=>{const rows=[];for(let offset=0;;offset+=500){check();let q=client.from(table).select('*');for(const [key,ascending]of orders)q=q.order(key,{ascending});const r=await q.range(offset,offset+499);check();if(r.error)throw r.error;if(!Array.isArray(r.data))throw Error('The complete dataset could not be read.');rows.push(...r.data);if(r.data.length<500)return rows}};const rows=window.offline14239?await offline14239.snapshot('vouchers-complete14370:'+table,read):await read();check();return rows};const [s,rows,sequences]=await Promise.all([client.from('voucher_settings14299').select('*').eq('id',1).single(),page('vouchers14299',[['created_at',false],['id',true]]),page('voucher_sequences14299',[['year_no',true],['kind',true]])]);check();if(s.error)throw s.error;if(!s.data)throw Error('Voucher settings are unavailable.');const prior=new Map((state.actor===actor&&state.client===client?state.rows:[]).map(v=>[v.id,v]));state.settings=s.data;state.rows=rows.map(v=>prior.get(v.id)?.version>v.version?prior.get(v.id):v);state.sequences=sequences;state.ready=true;state.error='';state.actor=actor;state.client=client;status('');render();window.preparedViews14340?.documentsChanged?.();window.refreshNotices1443?.();return true}catch(e){if(actor!==liveProfile?.id||client!==ojmDb)return false;state.ready=false;state.rows=[];state.error='Voucher database check failed: '+(e.message||e);status(state.error,true);return false}})();state.loading=task;try{return await task}finally{if(state.loading===task)state.loading=null}}
async function ensureReady(){if(state.ready&&state.actor===liveProfile?.id&&state.client===ojmDb)return true;status('Checking the voucher database…');if(await load())return true;status(state.error||'The voucher database is unavailable. Refresh and try again.',true);return false}
function settings(){const s=state.settings;if(!s)return;const form=$('voucherSettings14299');if(!form)return;for(const key of ['prefix','handwritten_code','editor_code','handwritten_label','editor_label','digits','year_digits'])form.elements[key].value=s[key]??(key==='year_digits'?2:'');$('voucherExample14299').textContent=`Example: ${pendingNumber('H')} / ${pendingNumber('E')}. H = handwritten; E = edited and printed. Linked voucher IDs use the main journal Entry ID; unlinked sheets keep their reserved reference.`}
const registerLabels={reserved:'Reserved',issued:'Issued',linked:'Linked',void:'Unused'};
const register={page:0,owner:null,client:null,pending:[]};
const pageSize=25;
function storedRow(v,waiting){
 const tr=document.createElement('tr');
 tr.innerHTML=`<td>${esc(v.number)}</td><td>${esc(documentName(v.data?.documentType))}</td><td>${esc(formatAppDate(v.voucher_date))}</td><td>${esc(waiting?'Pending sync':v.status==='void'?'Unused':v.status==='reserved'?'Reserved':'Issued')}</td><td></td>`;
 return tr;
}
function pendingRow(item){
 const check=guard14370(),row=document.createElement('tr'),open=document.createElement('button');
 open.type='button';open.className='je-btn je-btn-secondary';open.textContent='Open';
  const range=item.numbers.length>1?item.numbers[0]+' – '+item.numbers.at(-1):item.numbers[0];
  row.innerHTML=`<td>${esc(range)}</td><td>${esc(documentName(item.type))} · ${esc(labels()[item.kind])}</td>
    <td>${esc(formatAppDate(item.date))}</td><td>${item.conflict?'Number conflict':item.held?'Pending sync · reserved ID':'Pending sync · provisional ID'}</td><td></td>`;
  const line=row.lastElementChild;
  open.onclick=async()=>{try{
   const pending=await numbering.pending(item.id);check();if(!pending){await showDeviceDocuments();return}
   const req=pending.request,d=req.p_data,rows=numbering.localRows(pending),html=document.createElement('div');html.innerHTML=d.html;
   html.querySelectorAll('[data-voucher-number14299]').forEach((el,i)=>{if(rows[i])el.textContent=rows[i].number});
   closeReferences();await openDocumentEditor105({title:(documentName(item.type)+' ')+range,category:'Transactions',html:html.innerHTML,settings:d.settings,
    voucher14299:{kind:req.p_kind,id:rows[0].id,number:rows[0].number,date:d.displayDate250??req.p_date,issueDate:req.p_date,unit:d.unit,currency:d.currency,paymentMethod:d.paymentMethod,
      documentType:item.type,local401:true,held401:item.held,requestKey:item.id,issueRequest:req,count:rows.length,batchNumbers:pending.numbers,batchIds:rows.map(r=>r.id),reopened401:true}});
  }catch(e){status(e.message,true)}};
  if(item.legacyContents)line.append(open);
  if(item.conflict){const review=document.createElement('button');review.type='button';review.className=open.className;review.textContent='Review numbers';
   review.onclick=async()=>{try{const pending=await numbering.pending(item.id);check();if(!pending)return;
    const next=await rpc('payment_preview401',{p_type:item.type,p_date:pending.request.p_date,p_count:pending.request.p_count});check();
    if(!await ui108.confirm('Assign available numbers','Replace '+range+' with '+next.join(', ')+' for these unprinted documents?'))return;
    check();await numbering.acceptNext(item.id,next);await load();await showDeviceDocuments();
   }catch(e){status(e.message,true)}};line.append(review);}
 return row;
}
function render(){
 settings();const body=$('voucherRows14299');if(!body)return;
 const year=$('documentYear'),statusFilter=$('documentStatus'),type=$('documentType'),kind=$('documentClass');
 const owner=admin()?liveProfile.id:null,client=typeof ojmDb==='undefined'?null:ojmDb;
 if(register.owner!==owner||register.client!==client){
  register.owner=owner;register.client=client;register.page=0;register.pending=[];
  year.replaceChildren(new Option(today().slice(0,4),today().slice(0,4)));
  statusFilter.value=type.value=kind.value='';
 }
 const classNames=labels();kind.options[1].text=classNames.H;kind.options[2].text=classNames.E;
 const rows=owner&&state.actor===owner&&state.client===client?state.rows:[],reserved=owner?reservedIds():new Set();
 if(!year.options.length)year.add(new Option(today().slice(0,4),today().slice(0,4)));
 const currentYear=today().slice(0,4),selectedYear=year.value;
 const entries=[
  ...register.pending.map(v=>({v,local:true,year:v.date?.slice(0,4),status:'pending',type:v.type,kind:v.kind})),
  ...rows.map(v=>({v,year:v.voucher_date?.slice(0,4),status:!v.journal_entry_id&&reserved.has(v.id)?'pending':v.status,type:v.data?.documentType||'voucher',kind:v.kind}))
 ];
 const years=[...new Set([currentYear,selectedYear,...entries.map(e=>e.year)].filter(Boolean))].sort().reverse();
 year.replaceChildren(new Option('All years',''),...years.map(y=>new Option(y,y)));year.value=selectedYear;
 const matchesStatus=e=>{
  if(statusFilter.value==='used')return ['issued','linked'].includes(e.status)||(!e.local&&e.status==='pending');
  return !statusFilter.value||statusFilter.value===e.status;
 };
 const filtered=entries.filter(e=>(!year.value||year.value===e.year)&&(!type.value||type.value===e.type)&&
  (!kind.value||kind.value===e.kind)&&matchesStatus(e));
 const pages=Math.ceil(filtered.length/pageSize);
 register.page=Math.min(register.page,Math.max(0,pages-1));
 const start=register.page*pageSize;
 body.replaceChildren(...filtered.slice(start,start+pageSize).map(e=>e.local?pendingRow(e.v):storedRow(e.v,e.status==='pending')));
 if(!filtered.length)body.innerHTML='<tr><td colspan="5">'+(entries.length?'No documents match these filters.':'No documents issued yet.')+'</td></tr>';
 $('documentPageCount').textContent=filtered.length?`${start+1}–${Math.min(start+pageSize,filtered.length)} of ${filtered.length} documents`:'0 documents';
 $('documentPrev').disabled=!register.page;$('documentNext').disabled=register.page+1>=pages;
 $('documentPages').hidden=pages<2;

}
async function saveSettings(e){e.preventDefault();if(!admin())return;const f=e.currentTarget,b=f.querySelector('button[type=submit]');b.disabled=true;status('Saving voucher ID settings…');try{const o=Object.fromEntries(new FormData(f));o.prefix=o.prefix.trim().toUpperCase();o.handwritten_code=o.handwritten_code.trim().toUpperCase();o.editor_code=o.editor_code.trim().toUpperCase();if(o.handwritten_code===o.editor_code)throw Error('Choose different letters for the two classifications.');state.settings=await rpc('voucher_config14299',{p_prefix:o.prefix,p_handwritten_code:o.handwritten_code,p_editor_code:o.editor_code,p_handwritten_label:o.handwritten_label,p_editor_label:o.editor_label,p_digits:Number(o.digits),p_year_digits:Number(o.year_digits)});settings();render();status('Voucher ID settings saved. Issued numbers retain their original prefix and codes.')}catch(error){status(error.message,true)}finally{b.disabled=false}}
function voucherHTML(number,date,unit='Restaurant',currency='',rows=7,heading='PAYMENT VOUCHER'){
 return Receipt245.html({number,date,currency,blank:heading.startsWith('HANDWRITTEN'),type:'voucher',displayDate:date?formatAppDate(date):''});
}
function receiptHTML(number,date,currency='',method=''){return Receipt245.html({number,date,currency,paymentMethod:method,displayDate:date?formatAppDate(date):''})}

async function createReceipt(){
 if(!admin())return;const check=guard14370();check();
 const unit='Accounting',currency='',when='',issueDate=today(),number=(await numbering.preview('receipt',issueDate))[0];check();
 await openDocumentEditor105({title:'Payment Receipt · Draft',category:'Transactions',html:receiptHTML(number,when,currency),settings:sheetSettings,voucher14299:{kind:'E',documentType:'receipt',date:when,issueDate,unit,currency,paymentMethod:'',number,requestKey:crypto.randomUUID()}});
}
const sheetSettings={paymentModern549:true,headerImage:'',footerImage:'',headerPlacement:'none',applyHeader:false,applyFooter:true,headerHeight:0,headerGap:0,footerHeight:7,footerGap:3,footerPosition:'bottom',footerPlacement:'all',size:10,line:1.15,font:'Arial',paper:'A4',orientation:'portrait',top:12,right:14,bottom:12,left:14,showBusinessName:false,pageNumbers:false};
async function create(){if(!admin())return;const check=guard14370();check();const unit='Accounting',currency='',when='',issueDate=today(),number=(await numbering.preview('voucher',issueDate))[0];check();await openDocumentEditor105({title:'Payment Voucher · Draft',category:'Transactions',html:voucherHTML(number,when,unit,currency),settings:sheetSettings,voucher14299:{kind:'E',documentType:'voucher',date:when,issueDate,unit,currency,paymentMethod:'',number,requestKey:crypto.randomUUID()}})}
async function createInvoice(){
 if(!admin())return;const check=guard14370();check();
 const unit='Accounting',currency='',date='',issueDate=today(),number=(await numbering.preview('invoice',issueDate))[0];check();
 return openDocumentEditor105({title:'Invoice · Draft',category:'Transactions',html:Receipt245.html({type:'invoice',number,date,currency}),settings:sheetSettings,voucher14299:{kind:'E',documentType:'invoice',date,issueDate,unit,currency,paymentMethod:'',number,requestKey:crypto.randomUUID()}});
}
async function createDocument(type){
 if(!['invoice','receipt','voucher'].includes(type))throw Error('Unknown document type.');
 if(type==='invoice')return createInvoice();if(type==='receipt')return createReceipt();return create();
}
function blankPages(rows,signatures){const html=rows.map((v,i)=>`<div data-handwritten-sheet14303="${i}">${Receipt245.html({number:v.number,date:v.voucher_date,blank:true,type:v.data?.documentType||'voucher'})}</div>`+(i<rows.length-1?'<div data-page-break="1"><br></div>':'')).join('');
 if(!signatures)return html;
 const template=document.createElement('template');template.innerHTML=html;
 for(const pair of template.content.querySelectorAll('[data-receipt-field245="signatures"]'))pair.outerHTML=signatures;
 return template.innerHTML;
}

async function blankDraft250(count,documentType='voucher',settings=sheetSettings,unit='Accounting',signatures=''){
 const check=guard14370();if(!admin())throw Error('Administrator access required.');if(!Number.isInteger(count)||count<1||count>50)throw Error('Choose 1 to 50 blank forms.');
 const when=today(),numbers=await numbering.preview(documentType,when,count);check();const rows=numbers.map(number=>({number,voucher_date:when,data:{unit,documentType}}));
 await openDocumentEditor105({title:('Blank '+documentName(documentType)+'s')+' · Draft ('+count+')',category:'Transactions',html:blankPages(rows,signatures),settings:{...sheetSettings,...settings},voucher14299:{kind:'H',documentType,date:'',issueDate:when,unit,number:numbers[0],count,requestKey:crypto.randomUUID()}});
}
// A voucher selected for an unsynced journal is already in use on this device.
function reservedIds(){
 return new Set((window.journalDurable14385?.pending()||[]).filter(j=>j.voucher&&!j.voucherSkipped).map(j=>j.voucher));
}
function journalReferences(documents=false){
 const refs=new Map();
 if(!admin()||state.actor!==liveProfile.id||state.client!==ojmDb)return refs;
 const numbers=new Map();
 for(const v of state.rows){
  const ref=documents?v:v.number;
  numbers.set(v.id,ref);
  if(v.journal_entry_id)refs.set(v.journal_entry_id,ref);
 }
 for(const j of window.journalDurable14385?.pending()||[]){
  if(j.voucher&&!j.voucherSkipped&&numbers.has(j.voucher))refs.set(j.receipt?.[0]?.entry_id||j.id,numbers.get(j.voucher));
 }
 return refs;
}
function acceptLinked(result){
 const v=Array.isArray(result)?result[0]:result;
 if(!admin()||state.actor!==liveProfile.id||state.client!==ojmDb||!v?.journal_entry_id)return;
 const i=state.rows.findIndex(row=>row.id===v.id);
 if(i<0)state.rows.push(v);else if(state.rows[i].version<=v.version)state.rows[i]=v;
 render();window.preparedViews14340?.documentsChanged?.();window.refreshNotices1443?.();
}
let lastReservations='';
window.addEventListener('local-work14333',()=>{
 const key=JSON.stringify([...reservedIds()].sort());
 if(key!==lastReservations){lastReservations=key;render();}
});
// Display the original references without opening or changing any linked records.
function appendJournalDocuments(cell,entry,refs){
 if(!cell||!entry)return;
 const doc=admin()&&(refs?.get(entry.dbEntryId||entry.journalJob14385)||entry.supportingDocument);
 const add=label=>cell.append(document.createTextNode(' · '+label));
 if(doc)add(documentName(doc.documentType||doc.data?.documentType)+' '+doc.number);
 const slip=entry.cashSlipRef;
 if(slip&&MonthlyCashSlip277.reference(slip)===slip)add('Monthly slip '+slip);
}
async function showDeviceDocuments(){
 if(!$('voucherRows14299')||!admin())return;
 const check=guard14370(),info=await numbering.summary();check();
 if(register.owner!==liveProfile.id||register.client!==ojmDb)render();
 register.pending=info.pending;render();
}
async function prepareOfflineStock(){
 if(offline()||!admin())return;
 const date=today(),check=guard14370(),{stock}=await numbering.summary();
 for(const type of ['voucher','receipt']){
  check();if(!stock[type+':'+date.slice(0,7)])await numbering.prepareStock(type,date);
 }
}
function prepareOnOpen(){
 if($('documentReferences547')?.hidden!==false)return;
 const check=guard14370();
 void prepareOfflineStock().catch(error=>{try{check();status('Offline numbers could not be prepared. Use Sync to retry. '+error.message,true)}catch{}});
}
async function resumePending(){
 if(!admin()||offline())return;const check=guard14370(),info=await numbering.summary();
 const pending=info.pending.filter(item=>!item.conflict&&!item.blocked);
 if(!pending.length)return;
 for(const item of pending){check();try{await numbering.syncOne(item.id);}catch(e){check();if(window.bookkeepingDelivery516?.transient(e))window.bookkeepingDelivery516.retrySoon();}}
 check();await load();await showDeviceDocuments();
}
async function syncDeviceDocuments(){
 const check=guard14370(),info=await numbering.summary();let problem='';
 for(const item of info.pending){check();try{await numbering.syncOne(item.id)}catch(e){problem=e.message;}}
 check();const loaded=await load();check();await showDeviceDocuments();if(problem)status(problem,true);else if(loaded)await prepareOfflineStock();
}
function closeReferences(){const panel=$('documentReferences547');if(panel)panel.hidden=true;if($('document-editor105')?.classList.contains('active'))$('docMenuButton1426-documents')?.focus({preventScroll:true});}
async function openReferences(){
 if(!admin()||window.access113&&!access113.can('document-editor105','view'))return;
 const panel=$('documentReferences547');if(!panel)return;
 const check=guard14370();render();panel.hidden=false;panel.querySelector('#closeReferences547').focus();prepareOnOpen();
 try{await ensureReady();check();await showDeviceDocuments();}catch(e){try{check();status(e.message,true)}catch{}}
}
function install(){const settings=$('settings-accounting');if(!settings)return;
 const panel=document.createElement('section');panel.id='documentReferences547';panel.className='document-references547';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','Document reference numbers');
 panel.innerHTML=`<div class="je-card"><div class="je-card-header"><div><h3 class="je-title">Reference numbers</h3><p class="je-subtitle">Independent document numbers only. Document contents are not stored in the database.</p></div><button id="closeReferences547" class="je-btn je-btn-secondary" type="button">Close</button></div>
 <div class="document-filterbar"><label>Year<select id="documentYear"></select></label>
 <label>Status<select id="documentStatus"><option value="">All statuses</option><option value="reserved">Reserved</option><option value="used">Issued</option><option value="pending">Pending sync</option><option value="void">Unused</option></select></label>
 <label>Document<select id="documentType"><option value="">All documents</option><option value="invoice">Invoices</option><option value="voucher">Vouchers</option><option value="receipt">Receipts</option></select></label>
 <label>Classification<select id="documentClass"><option value="">All classifications</option><option value="H">Handwritten</option><option value="E">Edited and printed</option></select></label>
 <button id="cashSlipCreate277" class="je-btn je-btn-secondary" type="button">Monthly cash slip</button><button id="paymentSync401" class="je-btn je-btn-secondary" type="button">Sync</button></div><p id="voucherStatus14299" role="status"></p><div class="table-container"><table class="je-table"><thead><tr><th>Reference number</th><th>Type</th><th>Date</th><th>Status</th><th>Actions</th></tr></thead><tbody id="voucherRows14299"></tbody></table></div>
 <div class="document-pagination"><span id="documentPageCount" aria-live="polite"></span><span id="documentPages" hidden><button id="documentPrev" class="je-btn je-btn-secondary" type="button">Previous</button> <button id="documentNext" class="je-btn je-btn-secondary" type="button">Next</button></span></div></div>`;document.body.append(panel);
 panel.querySelector('.document-filterbar').onchange=()=>{register.page=0;render();};
 $('closeReferences547').onclick=closeReferences;
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();closeReferences();}});
 $('documentPrev').onclick=()=>{register.page--;render();};$('documentNext').onclick=()=>{register.page++;render();};
 const sync=$('paymentSync401');sync.onclick=async()=>{sync.disabled=true;try{await syncDeviceDocuments();}catch(e){status(e.message,true)}finally{sync.disabled=false}};
 $('cashSlipCreate277').onclick=()=>{closeReferences();MonthlyCashSlip277.create().catch(e=>showCenterStatus(e.message,true));};
 window.addEventListener('page113',()=>{if(!admin()||!$('document-editor105')?.classList.contains('active'))closeReferences();});
 const gate=$('loginGate');if(gate)new MutationObserver(()=>{if(!gate.classList.contains('is-authenticated'))closeReferences()}).observe(gate,{attributes:true,attributeFilter:['class']});
const card=document.createElement('div');card.className='settings-compact-block voucher-config14299';card.innerHTML=`<div class="settings-mini-header"><div><h4>Document IDs</h4><p>Vouchers, receipts and invoices have separate monthly numbers, for example OJM26-VA1101, OJM26-RA1101 and OJM26-IA1101. Each series starts at 01 and advances to B after A99. Earlier documents keep their original numbers.</p></div></div>`;const accountingForm=settings.querySelector('form[data-settings-group=accounting]');if(accountingForm)accountingForm.after(card);else settings.querySelector('.je-card')?.append(card);
const hydrate=window.hydrateSupabaseSession;if(typeof hydrate==='function')window.hydrateSupabaseSession=async function(...args){closeReferences();const result=await hydrate.apply(this,args);void load();return result};load();}
window.vouchers14299= {async hasPendingDelivery(){if(!admin())return false;const info=await numbering.summary();return info.pending.some(j=>!j.conflict&&!j.blocked);},resumePending,load,numbering,showDeviceDocuments,appendJournalDocuments,acceptLinked,journalReferences,createReceipt,createInvoice,createDocument,blankDraft250,open:openReferences,get state(){return state},async saveEditor(model){
 const check=guard14370();check();const meta=model.voucher14299;if(!meta)throw Error('No document is open.');
 if(meta.id){return {id:meta.id,number:meta.number,version:meta.version||1,batchIds:meta.batchIds,batchNumbers:meta.batchNumbers};}
 const template=document.createElement('template');template.innerHTML=model.html;
 if(meta.kind==='E'&&!meta.currency&&!Array.from(template.content.querySelectorAll('tbody tr')).some(r=>r.cells[2]?.textContent.trim())){meta.kind='H';meta.count=1;}
 if(meta.kind==='E'){
  const total=parseAppNumber(template.content.querySelector('[data-voucher-total14298]')?.textContent.trim()||'');
  if(!Number.isFinite(total)||total<0)throw Error('Document amount must be valid.');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(meta.date||''))throw Error('Choose a date in Details.');
  if(!['LAK','USD','THB'].includes(meta.currency))throw Error('Select a currency.');
 }
 if(!meta.issueRequest){
  meta.issueRequest={p_kind:meta.kind,p_count:meta.count||1,p_date:meta.date||meta.issueDate||today(),p_data:{documentType:meta.documentType||'voucher',numberSeries401:true,numberOnly547:true},p_request_key:meta.requestKey};
  await documentWorkspace105.flush();check();
 }
 const rows=await numbering.issue(meta.issueRequest);check();const row=rows[0];meta.local401=!!row.local401;meta.held401=!!row.held401;meta.id=row.id;meta.version=row.version;meta.batchIds=rows.map(r=>r.id);meta.batchNumbers=rows.map(r=>r.number);
 if(!meta.local401)void load();void showDeviceDocuments().catch(()=>{});
 return {...row,batchIds:meta.batchIds,batchNumbers:meta.batchNumbers};
}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
