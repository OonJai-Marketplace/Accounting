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
async function load(){const actor=liveProfile?.id,client=ojmDb;if(state.loading&&state.loadActor===actor&&state.loadClient===client)return state.loading;if(!admin()){state.ready=false;state.rows=[];state.sequences=[];state.settings=null;state.actor=null;state.client=null;state.error='Sign in with an active administrator account to use vouchers.';render();return false}state.loadActor=actor;state.loadClient=client;const check=guard14370();const task=(async()=>{try{const page=async(table,orders)=>{const read=async()=>{const rows=[];for(let offset=0;;offset+=500){check();let q=client.from(table).select('*');for(const [key,ascending]of orders)q=q.order(key,{ascending});const r=await q.range(offset,offset+499);check();if(r.error)throw r.error;if(!Array.isArray(r.data))throw Error('The complete dataset could not be read.');rows.push(...r.data);if(r.data.length<500)return rows}};const rows=window.offline14239?await offline14239.snapshot('vouchers-complete14370:'+table,read):await read();check();return rows};const [s,rows,sequences]=await Promise.all([client.from('voucher_settings14299').select('*').eq('id',1).single(),page('vouchers14299',[['created_at',false],['id',true]]),page('voucher_sequences14299',[['year_no',true],['kind',true]])]);check();if(s.error)throw s.error;if(!s.data)throw Error('Voucher settings are unavailable.');const prior=new Map((state.actor===actor&&state.client===client?state.rows:[]).map(v=>[v.id,v]));state.settings=s.data;state.rows=rows.map(v=>prior.get(v.id)?.version>v.version?prior.get(v.id):v);state.sequences=sequences;state.ready=true;state.error='';state.actor=actor;state.client=client;status('');render();window.preparedViews14340?.documentsChanged?.();window.refreshNotices1443?.();return true}catch(e){if(actor!==liveProfile?.id||client!==ojmDb)return false;state.ready=false;state.rows=[];state.error='Voucher database check failed: '+(e.message||e);status(state.error,true);return false}})();state.loading=task;try{return await task}finally{if(state.loading===task)state.loading=null}}
async function ensureReady(){if(state.ready&&state.actor===liveProfile?.id&&state.client===ojmDb)return true;status('Checking the voucher database…');if(await load())return true;status(state.error||'The voucher database is unavailable. Refresh and try again.',true);return false}
const register={pages:{},owner:null,client:null};
const referenceGroups=[['receipt','Payment receipts'],['invoice','Invoices'],['voucher','Payment vouchers']];
const pageSize=25;
async function openStored552(v){
 const check=guard14370();check();status('Loading document details…');
 const result=await rpc('payment_detail552',{p_id:v.id});check();
 if(!result?.document){status('This historical reference is retained, but its document contents were previously removed.',true);return}
 const d=result.document;closeReferences();
 await openDocumentEditor105({title:documentName(result.documentType)+' '+result.number,category:'Transactions',html:Receipt245.restoreDocument552(d.html,result.number),settings:d.settings,
  voucher14299:{kind:'E',documentType:result.documentType,id:result.id,number:result.number,version:result.version,detailVersion552:result.detailVersion552,date:d.date,issueDate:v.voucher_date,unit:d.unit,currency:d.currency,paymentMethod:d.paymentMethod,requestKey:result.requestKey}});
}
function storedRow(v){
 const tr=document.createElement('tr'),open=document.createElement('button');
 open.type='button';open.className='je-btn je-btn-secondary';open.textContent=v.number;open.title='Open saved document';
 open.onclick=()=>{open.disabled=true;openStored552(v).catch(e=>status(e.message,true)).finally(()=>open.disabled=false)};
 tr.innerHTML=`<td></td><td>${esc(documentName(v.data?.documentType))}</td><td>${esc(formatAppDate(v.voucher_date))}</td><td>Issued</td>`;
 tr.firstElementChild.append(open);return tr;
}
function render(){
 const body=$('voucherRows14299');if(!body)return;
 const year=$('documentYear'),type=$('documentType');
 const owner=admin()?liveProfile.id:null,client=typeof ojmDb==='undefined'?null:ojmDb;
 if(register.owner!==owner||register.client!==client){
  register.owner=owner;register.client=client;register.pages={};
  year.replaceChildren(new Option(today().slice(0,4),today().slice(0,4)));type.value='';
 }
 const rows=owner&&state.actor===owner&&state.client===client?state.rows.filter(v=>['issued','linked'].includes(v.status)):[];
 const currentYear=today().slice(0,4),selectedYear=year.value;
 const years=[...new Set([currentYear,selectedYear,...rows.map(v=>v.voucher_date?.slice(0,4))].filter(Boolean))].sort().reverse();
 year.replaceChildren(new Option('All years',''),...years.map(y=>new Option(y,y)));year.value=selectedYear;
 const filtered=rows.filter(v=>(!year.value||year.value===v.voucher_date?.slice(0,4))&&(!type.value||type.value===(v.data?.documentType||'voucher')));
 body.replaceChildren();
 for(const [key,label] of referenceGroups){
  if(type.value&&type.value!==key)continue;
  const group=filtered.filter(v=>(v.data?.documentType||'voucher')===key),pages=Math.ceil(group.length/pageSize);
  const page=register.pages[key]=Math.min(register.pages[key]||0,Math.max(0,pages-1)),start=page*pageSize;
  const header=document.createElement('tr');header.className='document-type-group143569';header.dataset.documentGroup=key;
  const heading=document.createElement('th');heading.colSpan=4;heading.scope='rowgroup';heading.textContent=label+' · '+group.length;header.append(heading);body.append(header);
  if(group.length)body.append(...group.slice(start,start+pageSize).map(storedRow));
  else{const row=document.createElement('tr');row.innerHTML='<td colspan="4">No '+esc(label.toLowerCase())+' for the selected year.</td>';body.append(row);}
  if(pages>1){
   const nav=document.createElement('tr'),cell=document.createElement('td');cell.colSpan=4;nav.className='document-group-pages143569';
   const controls=document.createElement('div');controls.className='document-pagination';const count=document.createElement('span');count.textContent=(start+1)+'–'+Math.min(start+pageSize,group.length)+' of '+group.length;controls.append(count);
   const buttons=document.createElement('span');for(const [caption,delta,disabled] of [['Previous',-1,page===0],['Next',1,page+1>=pages]]){const b=document.createElement('button');b.type='button';b.className='je-btn je-btn-secondary';b.textContent=caption;b.disabled=disabled;b.setAttribute('aria-label',caption+' '+label.toLowerCase());b.onclick=()=>{register.pages[key]=page+delta;render();};buttons.append(b);}controls.append(buttons);cell.append(controls);nav.append(cell);body.append(nav);
  }
 }
 $('documentPageCount').textContent=filtered.length+' document'+(filtered.length===1?'':'s');

}
function voucherHTML(number,date,unit='Restaurant',currency='',rows=7,heading='PAYMENT VOUCHER'){
 return Receipt245.html({number,date,currency,blank:heading.startsWith('HANDWRITTEN'),type:'voucher',displayDate:date?formatAppDate(date):''});
}
function receiptHTML(number,date,currency='',method=''){return Receipt245.html({number,date,currency,paymentMethod:method,displayDate:date?formatAppDate(date):''})}

async function previewIssued552(type,date){if(offline())return 'Assigned on save';const check=guard14370();try{const result=await rpc('payment_preview401',{p_type:type,p_date:date,p_count:1});check();return result?.[0]||'Assigned on save'}catch(e){check();return 'Assigned on save'}}
async function createReceipt(){
 if(!admin())return;const check=guard14370();check();
 const unit='Accounting',currency='',when='',issueDate=today(),number=await previewIssued552('receipt',issueDate);check();
 await openDocumentEditor105({title:'Payment Receipt · Draft',category:'Transactions',html:receiptHTML(number,when,currency),settings:sheetSettings,voucher14299:{kind:'E',documentType:'receipt',date:when,issueDate,unit,currency,paymentMethod:'',number,requestKey:crypto.randomUUID()}});
}
const sheetSettings={paymentModern549:true,headerImage:'',footerImage:'',headerPlacement:'none',applyHeader:false,applyFooter:true,headerHeight:0,headerGap:0,footerHeight:7,footerGap:3,footerPosition:'bottom',footerPlacement:'all',size:10,line:1.15,font:'Arial',paper:'A4',orientation:'portrait',top:12,right:14,bottom:12,left:14,showBusinessName:false,pageNumbers:false};
async function create(){if(!admin())return;const check=guard14370();check();const unit='Accounting',currency='',when='',issueDate=today(),number=await previewIssued552('voucher',issueDate);check();await openDocumentEditor105({title:'Payment Voucher · Draft',category:'Transactions',html:voucherHTML(number,when,unit,currency),settings:sheetSettings,voucher14299:{kind:'E',documentType:'voucher',date:when,issueDate,unit,currency,paymentMethod:'',number,requestKey:crypto.randomUUID()}})}
async function createInvoice(){
 if(!admin())return;const check=guard14370();check();
 const unit='Accounting',currency='',date='',issueDate=today(),number=await previewIssued552('invoice',issueDate);check();
 return openDocumentEditor105({title:'Invoice · Draft',category:'Transactions',html:Receipt245.html({type:'invoice',number,date,currency}),settings:sheetSettings,voucher14299:{kind:'E',documentType:'invoice',date,issueDate,unit,currency,paymentMethod:'',number,requestKey:crypto.randomUUID()}});
}
async function createDocument(type){
 if(!['invoice','receipt','voucher'].includes(type))throw Error('Unknown document type.');
 if(type==='invoice')return createInvoice();if(type==='receipt')return createReceipt();return create();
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

}
async function showDeviceDocuments(){if($('voucherRows14299')&&admin())render();}
async function resumePending(){
 if(!admin()||offline())return;const check=guard14370(),info=await numbering.summary();
 const pending=info.pending.filter(item=>item.held&&!item.conflict&&!item.blocked);
 if(!pending.length)return;
 for(const item of pending){check();try{await numbering.syncOne(item.id);}catch(e){check();if(window.bookkeepingDelivery516?.transient(e))window.bookkeepingDelivery516.retrySoon();}}
 check();await load();await showDeviceDocuments();
}
async function syncDeviceDocuments(){
 const check=guard14370(),info=await numbering.summary();let problem='';
 for(const item of info.pending.filter(item=>item.held)){check();try{await numbering.syncOne(item.id)}catch(e){problem=e.message;}}
 check();const loaded=await load();check();await showDeviceDocuments();if(problem)status(problem,true);
}
function closeReferences(){const panel=$('documentReferences547');if(panel)panel.hidden=true;if($('document-editor105')?.classList.contains('active'))$('docMenuButton1426-documents')?.focus({preventScroll:true});}
async function openReferences(){
 if(!admin()||window.access113&&!access113.can('document-editor105','view'))return;
 const panel=$('documentReferences547');if(!panel)return;
 const check=guard14370();render();panel.hidden=false;panel.querySelector('#closeReferences547').focus();
 try{await ensureReady();check();await showDeviceDocuments();}catch(e){try{check();status(e.message,true)}catch{}}
}
function install(){const settings=$('settings-accounting');if(!settings)return;
 const panel=document.createElement('section');panel.id='documentReferences547';panel.className='document-references547';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','Document reference numbers');
 panel.innerHTML=`<div class="je-card"><div class="je-card-header"><div><h3 class="je-title">Reference numbers</h3><p class="je-subtitle">Select a reference number to open its saved document.</p></div><button id="closeReferences547" class="je-btn je-btn-secondary" type="button">Close</button></div>
 <div class="document-filterbar"><label>Year<select id="documentYear"></select></label>
 <label>Document<select id="documentType"><option value="">All documents</option><option value="receipt">Payment receipts</option><option value="invoice">Invoices</option><option value="voucher">Payment vouchers</option></select></label>
 <button id="paymentSync401" class="je-btn je-btn-secondary" type="button">Sync</button></div><p id="voucherStatus14299" role="status"></p><div class="table-container"><table class="je-table"><thead><tr><th>Reference number</th><th>Type</th><th>Date</th><th>Status</th></tr></thead><tbody id="voucherRows14299"></tbody></table></div>
 <div class="document-pagination"><span id="documentPageCount" aria-live="polite"></span></div></div>`;document.body.append(panel);
 panel.querySelector('.document-filterbar').onchange=()=>{register.pages={};render();};
 $('closeReferences547').onclick=closeReferences;
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();closeReferences();}});
 const sync=$('paymentSync401');sync.onclick=async()=>{sync.disabled=true;try{await syncDeviceDocuments();}catch(e){status(e.message,true)}finally{sync.disabled=false}};
 window.addEventListener('page113',()=>{if(!admin()||!$('document-editor105')?.classList.contains('active'))closeReferences();});
 const gate=$('loginGate');if(gate)new MutationObserver(()=>{if(!gate.classList.contains('is-authenticated'))closeReferences()}).observe(gate,{attributes:true,attributeFilter:['class']});
const card=document.createElement('div');card.className='settings-compact-block voucher-config14299';card.innerHTML=`<div class="settings-mini-header"><div><h4>Document IDs</h4><p>Vouchers, receipts and invoices have separate monthly numbers, for example OJM26-VA1101, OJM26-RA1101 and OJM26-IA1101. Each series starts at 01 and advances to B after A99. Earlier documents keep their original numbers.</p></div></div>`;const accountingForm=settings.querySelector('form[data-settings-group=accounting]');if(accountingForm)accountingForm.after(card);else settings.querySelector('.je-card')?.append(card);
const hydrate=window.hydrateSupabaseSession;if(typeof hydrate==='function')window.hydrateSupabaseSession=async function(...args){closeReferences();const result=await hydrate.apply(this,args);void load();return result};load();}
window.vouchers14299= {async hasPendingDelivery(){if(!admin())return false;const info=await numbering.summary();return info.pending.some(j=>j.held&&!j.conflict&&!j.blocked);},resumePending,load,numbering,showDeviceDocuments,appendJournalDocuments,acceptLinked,journalReferences,createReceipt,createInvoice,createDocument,open:openReferences,get state(){return state},async confirmDetails552(id,version){return rpc('payment_confirm552',{p_id:id,p_detail_version:version})},async saveEditor(model){
 const check=guard14370();check();const meta=model.voucher14299;if(!meta)throw Error('No document is open.');
 if(offline())throw Error('Connect to the database before issuing, printing or downloading a document. Your draft remains on this device.');
 if(meta.kind!=='E')throw Error('Handwritten forms are retired. Create a new voucher, receipt or invoice.');
 if(meta.local401)throw Error('This older offline reference must finish synchronization before saving details.');
 const template=document.createElement('template');template.innerHTML=model.html;
 const rows=[...template.content.querySelectorAll('table[data-voucher-table14298] tbody tr')];
 const amount=template.content.querySelector('[data-voucher-total14298]')?.textContent.trim()||'';
 const total=parseAppNumber(amount);
 if(!rows.some(r=>r.cells[0]?.textContent.trim()&&r.cells[2]?.textContent.trim())||!Number.isFinite(total)||total<0)throw Error('Enter a description and valid amount before issuing.');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(meta.date||''))throw Error('Choose a date.');
 if(!['LAK','USD','THB'].includes(meta.currency))throw Error('Select a currency.');
 const documentSnapshot={html:Receipt245.packDocument552(model.html),settings:JSON.parse(JSON.stringify(model.settings)),date:meta.date,currency:meta.currency,paymentMethod:meta.paymentMethod||'',unit:meta.unit||'Accounting',total:total.toFixed(2)};
 const type=meta.documentType||'voucher',requestKey=meta.requestKey||=crypto.randomUUID();
 const args=(id,version,doc)=>({p_id:id||null,p_request_key:requestKey,p_date:doc.date,p_type:type,p_document:doc,p_expected_version:version||0});
 let row;
 if(!meta.id){
  if(!meta.issueRequest552){meta.issueRequest552=args(null,0,documentSnapshot);await documentWorkspace105.flush();check();}
  row=await rpc('payment_save552',meta.issueRequest552);check();
  if(!row?.id||!row.number||!row.detailVersion552)throw Error('Document issuance was not confirmed.');
  meta.id=row.id;meta.number=row.number;meta.version=row.version;meta.detailVersion552=row.detailVersion552;meta.local401=false;meta.held401=false;
  const original=meta.issueRequest552.p_document;delete meta.issueRequest552;await documentWorkspace105.flush();check();
  if(JSON.stringify(original)!==JSON.stringify(documentSnapshot)){row=await rpc('payment_save552',args(meta.id,meta.detailVersion552,documentSnapshot));check();}
 }else{row=await rpc('payment_save552',args(meta.id,meta.detailVersion552,documentSnapshot));check();}
 if(!row?.id||!row.number||!row.detailVersion552)throw Error('Saving document details was not confirmed.');
 Object.assign(meta,{id:row.id,number:row.number,version:row.version,detailVersion552:row.detailVersion552,local401:false,held401:false,batchIds:[row.id],batchNumbers:[row.number]});
 void load();return {...row,batchIds:[row.id],batchNumbers:[row.number]};

}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
