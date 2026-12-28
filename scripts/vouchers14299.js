// One transaction assigns a number to one local save, even in concurrent tabs.
function paymentNumberStore401({rpc, guard, actor, offline}) {
  const scope = (type,date) => type + ':' + date.slice(0,7);
  const empty = () => ({stock:[], next:{}, intents:{}, pending:{}, confirmed:{}});
  function serial(number) {
    const m = /^OJM\d{2}-[VRI]([A-Z])\d{2}(\d{2})$/.exec(number);
    return m ? (m[1].charCodeAt(0)-65)*99 + Number(m[2]) : 0;
  }
  function labels(type,date,start,count) {
    if(start+count-1>2574)throw Error('No more numbers are available for this type and month.');
    return Array.from({length:count},(_,i)=>{
      const n=start+i-1;
      return 'OJM'+date.slice(2,4)+'-'+(type==='receipt'?'R':type==='invoice'?'I':'V')+String.fromCharCode(65+Math.floor(n/99))+date.slice(5,7)+String(n%99+1).padStart(2,'0');
    });
  }
  async function local(change,write=false,fileKey=null) {
    const check=guard(),user=actor(),label='payment-documents401:'+user;
    check();
    const db=await new Promise((resolve,reject)=>{
      const req=indexedDB.open('oonjai-payment-documents401',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('accounts');
      req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
    });
    try {
      check();
      return await new Promise((resolve,reject)=>{
        const tx=db.transaction('accounts',write?'readwrite':'readonly'),store=tx.objectStore('accounts'),req=store.get(user);
        let value,failed;
        const pdfKey=key=>user+':pdf:'+key;
        const pdf=fileKey===null?null:store.get(pdfKey(fileKey));
        (pdf||req).onsuccess=()=>{try{
          check();
          const state=deviceVault14334.unpack(req.result,label)||empty();
          const bytes=pdf?.result?deviceVault14334.unpack(pdf.result,label+':pdf:'+fileKey):null;
          value=change(state,bytes,{
            put:data=>store.put(deviceVault14334.pack(data,label+':pdf:'+fileKey),pdfKey(fileKey)),
            remove:key=>store.delete(pdfKey(key))
          });
          if(write)store.put(deviceVault14334.pack(state,label),user);
        }catch(e){failed=e;tx.abort()}};
        tx.oncomplete=()=>{try{check();resolve(value)}catch(e){reject(e)}};
        tx.onabort=tx.onerror=()=>reject(failed||tx.error||Error('Could not retain the document on this device.'));
      });
    }finally{db.close()}
  }
  const networkFailure=e=>offline()||/failed to fetch|networkerror|network request failed|load failed|network connection|fetch failed|timeout/i.test(e?.message||'');
  function available(s,type,date,count) {
    const key=scope(type,date),stock=s.stock.filter(x=>x.scope===key);
    if(stock.length>=count)return stock.slice(0,count).map(x=>x.number);
    return labels(type,date,s.next[key]||1,count);
  }
  async function preview(type,date,count=1) {
    const check=guard(),key=scope(type,date);
    const saved=await local(s=>s.stock.filter(x=>x.scope===key).slice(0,count));
    if(saved.length===count)return saved.map(x=>x.number);
    if(!offline()){
      try{
        const numbers=await rpc('payment_preview401',{p_type:type,p_date:date,p_count:count});
        if(!Array.isArray(numbers)||numbers.length!==count||!serial(numbers[0]))throw Error('Document number preview is unavailable.');
        check();await local(s=>{s.next[key]=Math.max(s.next[key]||1,serial(numbers[0]))},true);
        return numbers;
      }catch(e){check();if(!networkFailure(e))throw e}
    }
    return local(s=>available(s,type,date,count));
  }
  async function withSeries(type,date,action) {
    const check=guard(),run=()=>{check();return action()};
    const locks=globalThis.navigator?.locks;
    return locks?locks.request('payment-stock401:'+actor()+':'+scope(type,date),run):run();
  }
  async function prepareStock(type,date) {
    if(offline())return;
    const check=guard(),key=scope(type,date);
    // Check stock and persist its retry key in the same device transaction, across tabs.
    const intent=await local(s=>{
      if(s.intents[key])return s.intents[key];
      if(s.stock.some(x=>x.scope===key))return null;
      // A reservation must not take the numbers of an unconfirmed offline save.
      if(Object.values(s.pending).some(i=>!i.held&&scope(i.request.p_data.documentType||'voucher',i.request.p_date)===key))return null;
      return s.intents[key]={key:crypto.randomUUID(),type,date,count:10};
    },true);
    if(!intent)return;
    check();
    const numbers=await rpc('payment_reserve401',{p_type:type,p_date:intent.date,p_count:intent.count,p_key:intent.key});
    check();
    if(!Array.isArray(numbers)||numbers.length!==intent.count||numbers.some(n=>!serial(n)))throw Error('Number reservation was not confirmed.');
    await local(s=>{
      if(s.intents[key]?.key!==intent.key)return;
      s.stock.push(...numbers.map(number=>({number,key:intent.key,scope:key})));
      s.next[key]=Math.max(s.next[key]||1,serial(numbers.at(-1))+1);
      delete s.intents[key];
    },true);
    return numbers;
  }
  function localRows(item) {
    return item.numbers.map((number,i)=>({id:item.request.p_request_key+':'+i,number,version:1,local401:true,held401:item.held}));
  }
  async function enqueue(request) {
    return local(s=>{
      const id=request.p_request_key;
      if(s.confirmed[id])return;
      if(s.pending[id])return;
      const req=structuredClone(request),type=req.p_data.documentType||'voucher',date=req.p_date,key=scope(type,date),count=req.p_count;
      const holds=s.stock.filter(x=>x.scope===key).slice(0,count);
      const held=!!req.p_data.numberSeries401&&holds.length===count;
      const numbers=available(s,type,date,count);
      if(held){
        req.p_data.holds401=holds.map(({key,number})=>({key,number}));
        const used=new Set(numbers);s.stock=s.stock.filter(x=>!used.has(x.number));
      }else if(req.p_data.numberSeries401)req.p_data.expected401=numbers;
      s.next[key]=Math.max(s.next[key]||1,serial(numbers.at(-1))+1);
      s.pending[id]={request:req,numbers,held,pdfs:{},conflict:false};
    },true);
  }
  const deliveryFlights516=new Map();
  function syncOne(id){
    const check=guard(),key=String(window.OJM_SUPABASE_URL||'')+':'+actor()+':'+id;
    if(deliveryFlights516.has(key))return deliveryFlights516.get(key);
    const send=()=>{check();return sendOne516(id);};
    const task=Promise.resolve().then(()=>navigator.locks?navigator.locks.request('ojm-document-delivery516:'+key,{},send):send()).finally(()=>deliveryFlights516.delete(key));
    deliveryFlights516.set(key,task);return task;
  }
  async function sendOne516(id) {
    const check=guard(),item=await local(s=>s.pending[id]);
    if(!item)return local(s=>s.confirmed[id]);
    let rows;
    try{rows=await rpc('voucher_issue14299',item.request,'id,number,version')}catch(e){
      if(e.code==='P0401'||e.message?.includes('pending document number is no longer available')){
        check();await local(s=>{if(s.pending[id])s.pending[id].conflict=true},true);
      }else if(window.bookkeepingDelivery516?.transient(e)===false){check();await local(s=>{if(s.pending[id])s.pending[id].blocked=true},true);}
      if(window.bookkeepingDelivery516?.transient(e))window.bookkeepingDelivery516.retrySoon();throw e;
    }
    check();
    if(rows?.length!==item.numbers.length||rows.some(r=>!r.id||!r.number))throw Error('The complete document batch was not confirmed.');
    const confirmed=rows.map(({id,number,version})=>({id,number,version}));
    // Old offline installations may still have locally rendered PDF files.
    // Retire these only after the matching saved document and number are confirmed.
    check();
    await local((s,bytes,files)=>{
      for(const index of Object.keys(s.pending[id]?.pdfs||{})){
        const row=confirmed[Number(index)];
        if(!row||row.version!==1||row.number!==item.numbers[index])
          throw Error('The printed number or version differs. The device copy is kept for review.');
        files.remove(id+':'+index);
      }
      const key=scope(item.request.p_data.documentType||'voucher',item.request.p_date);
      s.next[key]=Math.max(s.next[key]||1,serial(confirmed.at(-1).number)+1);
      s.confirmed[id]=confirmed;delete s.pending[id];
    },true);
    return confirmed;
  }
  async function issue(request){
    const id=request.p_request_key,check=guard();
    const known=await local(s=>!!(s.pending[id]||s.confirmed[id]));
    if(!known&&!offline()&&request.p_data.numberSeries401)await preview(request.p_data.documentType||'voucher', request.p_date,request.p_count);
    check();await enqueue(request);
    if(!offline()){
      try{return await syncOne(id)}catch(e){check();if(!networkFailure(e))throw e}
    }
    return local(s=>s.confirmed[id]||localRows(s.pending[id]));
  }
  async function pendingPdf(id,args){
    const index=Number(String(args.p_id).split(':')[1]);
    if(!Number.isInteger(index))return rpc('receipt_pdf245',args);
    const result=await local((s,bytes,files)=>{
      const item=s.pending[id];
      if(!item)return {confirmed:s.confirmed[id]?.[index]};
      if(!item.held)throw Error('This number is pending confirmation. Use Sync in Editor → Documents → Reference numbers when connected before printing.');
      if(index<0||index>=item.numbers.length)throw Error('Document page not found.');
      if(args.p_pdf){
        if(item.pdfs[index]&&bytes!==args.p_pdf)throw Error('A different device PDF is already retained.');
        if(!item.pdfs[index])files.put(args.p_pdf);
        item.pdfs[index]=true;
      }
      return {file:item.pdfs[index]?{base64:bytes||args.p_pdf,filename:item.numbers[index]+'.pdf',version:1}:null};
    },!!args.p_pdf,id+':'+index);
    if(result.confirmed)return rpc('receipt_pdf245',{...args,p_id:result.confirmed.id,p_version:result.confirmed.version});
    return result.file;
  }
  async function acceptNext(id,numbers) {
    await local(s=>{
      const item=s.pending[id];
      if(!item?.conflict||item.held||Object.keys(item.pdfs).length)throw Error('These numbers cannot be reassigned.');
      item.request.p_data.expected401=numbers;item.numbers=numbers;item.conflict=false;
    },true);
    return syncOne(id);
  }
  const summary=()=>local(s=>({stock:s.stock.reduce((map,x)=>(map[x.scope]=(map[x.scope]||0)+1,map),{}),
    pending:Object.entries(s.pending).map(([id,i])=>({id,type:i.request.p_data.documentType||'voucher',date:i.request.p_date,kind:i.request.p_kind,numbers:i.numbers,conflict:i.conflict,blocked:!!i.blocked,held:i.held,legacyContents:!!i.request.p_data.html}))}));
  return {preview,syncOne,acceptNext,summary,pendingPdf,
    prepareStock:(type,date)=>withSeries(type,date,()=>prepareStock(type,date)),
    issue:request=>withSeries(request.p_data.documentType||'voucher',request.p_date,()=>issue(request)),
    confirmed:id=>local(s=>s.confirmed[id]),pending:id=>local(s=>s.pending[id]),localRows};
}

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

/* Monthly cash slip */
/* Blank monthly cash slips. Preferences only; no voucher or journal issuance. */
(()=>{'use strict';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const currentMonth=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Vientiane',year:'numeric',month:'2-digit'}).format(new Date());
const validMonth=value=>/^\d{4}-(0[1-9]|1[0-2])$/.test(value)&&Number(value.slice(0,4))>=1900&&Number(value.slice(0,4))<=9999;
const monthLabel=value=>validMonth(value)?new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(value+'-01T12:00:00Z')):'________________ '+currentMonth().slice(0,4);
// The printed form accepts up to six-digit row numbers across continuation sheets.
function reference(text){
 const value=String(text||'').trim().toUpperCase();
 const full=/^S(\d{2}(?:0[1-9]|1[0-2]))-(\d{1,6})$/.exec(value);
 const short=/^S(\d{1,6})$/.exec(value);
 const row=Number(full?.[2]||short?.[1]);
 if(!row)return '';
 const period=full?.[1]||currentMonth().slice(2).replace('-','');
 return 'S'+period+'-'+String(row).padStart(2,'0');
}
const permitted=()=>typeof liveProfile!=='undefined'&&liveProfile?.role==='admin'&&liveProfile.status==='active'&&(!window.access113||access113.can('document-editor105','edit'));
function validate(value){
 const legend=(value.legend||[]).map(r=>({initials:String(r.initials||'').trim().toUpperCase(),name:String(r.name||'').trim()})).filter(r=>r.initials||r.name);
 if(legend.length>12)throw Error('Use up to 12 names so the legend fits on the page.');
 const seen=new Set();for(const row of legend){if(!/^[\p{L}]{1,2}$/u.test(row.initials)||!row.name)throw Error('Enter one or two letters and a full name for each legend entry.');if(row.name.length>80)throw Error('Keep each legend name within 80 characters.');if(seen.has(row.initials))throw Error('Use different initials for each person.');seen.add(row.initials);}
 const reviewer=String(value.reviewer||'').trim(),role=String(value.role||'').trim();
 if(!reviewer||!role)throw Error('Enter the reviewer’s name and role.');
 if(reviewer.length>120||role.length>80)throw Error('Shorten the reviewer name or role.');
 return {legend,reviewer,role};
}
const sheetSettings={paper:'A4',orientation:'portrait',top:10,right:10,bottom:10,left:10,size:10,line:1,font:'Arial',showBusinessName:false,pageNumbers:false,applyHeader:false,applyFooter:false};
function html(options){
 const value=validate(options),period=options.month||'',start=Number(options.start)||1;
 const widths=[3,4,4,37,6,11,11,12,12],head=['No','Date','Name','Description','Source','Debit','Credit','Signature 1','Signature 2'];
 const cell='border:0.5pt solid #555;padding:0.25mm 0.5mm;vertical-align:middle;font-size:10pt;line-height:1;color:#111;';
 const legend=[...value.legend,{initials:'____',name:'____________________'},{initials:'____',name:'____________________'}];
 return `<h1 style="text-align:center;color:#111;font-size:14pt;line-height:1.1;margin:0 0 2mm">MONTHLY CASH SLIP</h1>
 <p style="font-size:9pt;line-height:1.15;color:#111;margin:0 0 2mm">Internal record of cash receipts, releases and other cash movements. Supporting voucher for cash transactions without official receipts; secondary supporting document for bank movements.</p>
 <table data-cash-slip-table277="1" style="width:100%;table-layout:fixed;border-collapse:collapse;margin:0;color:#111"><colgroup>${widths.map(w=>`<col style="width:${w}%">`).join('')}</colgroup><thead><tr>${head.map(h=>`<th style="${cell}text-align:center;background-color:#fff;height:7mm;white-space:nowrap;padding:0.25mm 0.1mm;font-size:${['No','Date','Name'].includes(h)?'8':'9'}pt">${h}</th>`).join('')}</tr></thead><tbody>${Array.from({length:40},(_,i)=>`<tr style="height:4.8mm">${head.map((_,j)=>`<td style="${cell}height:4.8mm;${j===0?'text-align:center;':''}">${j===0?start+i:'<br>'}</td>`).join('')}</tr>`).join('')}</tbody></table>
 <div data-cash-slip-bottom277="1" style="display:flex;gap:6mm;margin-top:2mm;break-inside:avoid;color:#111">
 <div style="flex:1;min-width:0"><p style="font-size:10pt;line-height:1.15;margin:0 0 1.5mm"><strong>Month: </strong><span data-cash-slip-month277="${esc(period)}" style="display:inline-block;min-width:40mm;border-bottom:0.5pt solid #555">${esc(monthLabel(period))}</span></p><p style="font-size:9pt;line-height:1;margin:0 0 1mm"><strong>Name initials</strong></p><div style="column-count:2;column-gap:4mm">${legend.map(r=>`<p style="font-size:9pt;line-height:1.15;margin:0 0 1mm;break-inside:avoid"><strong>${esc(r.initials)}</strong> — ${esc(r.name)}</p>`).join('')}</div></div>
 <div data-cash-slip-reviewer277="1" style="width:46mm;flex-shrink:0;text-align:center"><p style="font-size:9pt;line-height:1.15;margin:0;text-align:center">Reviewed by</p><div style="height:11mm;border-bottom:0.5pt solid #333;margin:0 3mm 1mm"></div><p style="font-size:10pt;line-height:1.15;text-align:center;margin:0 0 1mm">${esc(value.reviewer)}</p><p style="font-size:9pt;line-height:1.15;text-align:center;margin:0">${esc(value.role)}</p></div></div>`;
}
function installStyle(){if(document.getElementById('cashSlipStyle277'))return;const style=document.createElement('style');style.id='cashSlipStyle277';style.textContent='.cash-slip-dialog277 .ui-modal108{width:min(620px,94vw)}#cashSlipSetup277 .cash-slip-fields277{display:grid;grid-template-columns:1fr 1fr;gap:12px}#cashSlipSetup277 .cash-slip-legend277{max-height:240px;overflow:auto;margin:8px 0}#cashSlipSetup277 [data-legend-row277]{display:grid;grid-template-columns:64px 1fr 32px;gap:8px;align-items:end;margin:6px 0}#cashSlipSetup277 input{min-width:0;width:100%}#cashSlipSetup277 input[type=checkbox]{width:auto}#cashSlipSetup277 label{display:block}#cashSlipSetup277 [role=alert]{color:#a32b2b}';document.head.append(style);}
let opening=false;
async function create(){
 if(opening||!permitted())return;opening=true;const actor=liveProfile.id,client=ojmDb,current=()=>permitted()&&liveProfile.id===actor&&ojmDb===client;
 try{
 const defaults=await window.printPreferences1434?.load();if(!current())return;const previous=defaults?.cashSlip277||{legend:[],reviewer:'Santos Cabigat',role:'Manager'};installStyle();
 const pending=ui108.modal('Monthly Cash Slip',`<form id="cashSlipSetup277"><div class="cash-slip-fields277"><label>Month and year<input class="je-input" type="month" name="month" min="1900-01" max="9999-12" value="${currentMonth()}"></label><label>First row number<input class="je-input" name="start" type="number" min="1" max="999960" value="1" required></label></div><p>40 blank rows for handwriting. Date cells are for the day number only.</p><fieldset><legend>Name initials</legend><div class="cash-slip-legend277"></div><button type="button" class="je-btn je-btn-secondary" data-add277>Add name</button></fieldset><div class="cash-slip-fields277"><label>Reviewer<input class="je-input" name="reviewer" list="cashSlipPeople277" maxlength="120" required value="${esc(previous.reviewer)}"></label><label>Role<input class="je-input" name="role" list="cashSlipRoles277" maxlength="80" required value="${esc(previous.role)}"></label></div><datalist id="cashSlipPeople277">${[...new Set([liveProfile.full_name,...(typeof liveProfiles!=='undefined'?liveProfiles:[]).map(p=>p.full_name)].filter(Boolean))].map(n=>`<option value="${esc(n)}"></option>`).join('')}</datalist><datalist id="cashSlipRoles277">${['Manager','Director','Cashier','Employee'].map(r=>`<option value="${r}"></option>`).join('')}</datalist><label><input type="checkbox" name="saveDefaults"> Save legend and reviewer as my defaults</label><p role="alert" aria-live="polite"></p></form>`,[{label:'Cancel',value:false},{label:'Open in Editor',value:true,primary:true}],true);
 const form=document.getElementById('cashSlipSetup277'),overlay=form.closest('.ui-overlay108'),list=form.querySelector('.cash-slip-legend277'),add=form.querySelector('[data-add277]'),button=overlay.querySelector('footer .primary108');overlay.classList.add('cash-slip-dialog277');
 const addRow=(r={})=>{if(list.children.length>=12)return;const row=document.createElement('div');row.dataset.legendRow277='1';row.innerHTML=`<label>Initials<input class="je-input" data-initials277 maxlength="2" value="${esc(r.initials||'')}" aria-label="Name initials"></label><label>Full name<input class="je-input" data-name277 maxlength="80" value="${esc(r.name||'')}" aria-label="Legend full name"></label><button class="je-btn je-btn-secondary" type="button" aria-label="Remove legend name">×</button>`;row.querySelector('button').onclick=()=>{row.remove();add.disabled=false};list.append(row);add.disabled=list.children.length>=12;};
 (previous.legend?.length?previous.legend:[{},{}]).forEach(addRow);add.onclick=()=>addRow();let options;
 button.onclick=async()=>{if(button.disabled)return;try{if(!current())throw Error('Your account changed. Reopen the cash slip.');if(!form.reportValidity())return;const value=validate({legend:[...list.children].map(r=>({initials:r.querySelector('[data-initials277]').value,name:r.querySelector('[data-name277]').value})),reviewer:form.elements.reviewer.value,role:form.elements.role.value});const month=form.elements.month.value,start=Number(form.elements.start.value);if(month&&!validMonth(month))throw Error('Choose a valid month and year.');if(!Number.isInteger(start)||start<1||start>999960)throw Error('Choose a valid first row number.');button.disabled=true;
 if(form.elements.saveDefaults.checked){if(!window.printPreferences1434)throw Error('Saved defaults are unavailable.');const latest=await printPreferences1434.load();if(!current())return;await printPreferences1434.save({...latest,cashSlip277:value});if(!current())return;}
 options={...value,month,start};overlay.resolve108(true);
 }catch(e){if(form.isConnected)form.querySelector('[role=alert]').textContent=e.message;}finally{button.disabled=false;}};
 if(!await pending||!options||!current())return;
 await openDocumentEditor105({title:'Monthly Cash Slip · '+monthLabel(options.month),category:'Transactions',cashSlip277:true,source:'document-editor105',html:html(options),settings:sheetSettings});
 }finally{opening=false;}
}
async function pickMonth(node,changed,isCurrent){
 if(!node?.isConnected||!permitted())return;const actor=liveProfile.id,client=ojmDb,current=()=>permitted()&&liveProfile.id===actor&&ojmDb===client&&node.isConnected&&isCurrent();
 const pending=ui108.modal('Cash slip month',`<label>Month and year<input id="cashSlipMonth277" class="je-input" type="month" min="1900-01" max="9999-12" value="${esc(node.dataset.cashSlipMonth277||currentMonth())}"></label><p role="alert" id="cashSlipMonthError277"></p>`,[{label:'Cancel',value:false},{label:'Apply',value:true,primary:true}]);
 const input=document.getElementById('cashSlipMonth277'),overlay=input.closest('.ui-overlay108');let value;
 overlay.querySelector('footer .primary108').onclick=()=>{if(!input.reportValidity())return;if(input.value&&!validMonth(input.value)){document.getElementById('cashSlipMonthError277').textContent='Choose a valid month and year.';return;}value=input.value;overlay.resolve108(true);};
 if(await pending&&current()){node.dataset.cashSlipMonth277=value;node.textContent=monthLabel(value);changed();}
}
window.MonthlyCashSlip277={create,html,validate,monthLabel,currentMonth,reference,pickMonth,sheetSettings};
})();
