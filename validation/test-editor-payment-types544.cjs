const assert=require('node:assert/strict'),fs=require('node:fs');
const {JSDOM}=require('jsdom'),{randomUUID}=require('node:crypto');
// In-memory single-flight fixture: no browser or production database connection.
const data=new Map();
const indexedDB={open(){const req={result:{close(){},transaction(){const tx={abort(){tx.onabort?.()},objectStore(){return {get(key){const r={result:structuredClone(data.get(key))};queueMicrotask(()=>{r.onsuccess?.();queueMicrotask(()=>tx.oncomplete?.())});return r},put(v,k){data.set(k,structuredClone(v))},delete(k){data.delete(k)}}}};return tx}}};queueMicrotask(()=>req.onsuccess?.());return req}};
(async()=>{const dom=new JSDOM('<div id="journal"></div><div id="settings-accounting"></div>',{runScripts:'outside-only',url:'https://fixture.invalid'});const w=dom.window;try{
 const records=[],serial={receipt:1,voucher:1,invoice:1};let draft;
 const number=(type,date,n)=>'OJM'+date.slice(2,4)+'-'+({receipt:'R',voucher:'V',invoice:'I'}[type])+String.fromCharCode(65+Math.floor((n-1)/99))+date.slice(5,7)+String((n-1)%99+1).padStart(2,'0');
 Object.assign(w,{indexedDB,structuredClone,formatAppDate:String,parseAppNumber:s=>Number(s.replace(/,/g,'')),liveProfile:{id:'fixture-admin',role:'admin',status:'active'},BusinessSettings:{current:{}},documentWorkspace105:{flush:async()=>{}},openDocumentEditor105:async o=>{draft=o;return true},deviceVault14334:{unpack:x=>x,pack:x=>x},ojmDb:{from(table){const q={select:()=>q,eq:()=>q,order:()=>q,single:async()=>({data:{id:1}}),range:async()=>({data:table==='vouchers14299'?records:[]})};return q;},schema:()=>w.ojmDb,rpc(name,p){
  if(name==='payment_preview401')return Promise.resolve({data:Array.from({length:p.p_count},(_,i)=>number(p.p_type,p.p_date,serial[p.p_type]+i))});
  if(name==='receipt_layout245')return Promise.resolve({data:p.p_settings});
  if(name==='voucher_issue14299'){const key=p.p_data.documentType||'voucher';const old=records.find(r=>r.batch_key===p.p_request_key);const row=old||{id:randomUUID(),number:number(key,p.p_date,serial[key]++),version:1,kind:p.p_kind,voucher_date:p.p_date,batch_key:p.p_request_key,status:'issued',data:p.p_data};if(!old)records.push(row);return {select:async()=>({data:[row]})};}
  throw Error('Unexpected RPC '+name);
 }}});w.crypto.randomUUID=randomUUID;
 w.eval(fs.readFileSync('src/reports/vouchers/receipt-workflow245.js','utf8'));
 w.eval(fs.readFileSync('src/reports/vouchers/payment-number-store.js','utf8')+'\n'+fs.readFileSync('src/reports/vouchers/vouchers14299.js','utf8'));
 await new Promise(r=>w.addEventListener('load',r,{once:true}));await w.vouchers14299.load();
 for(const [type,party,title] of [['invoice','Bill to','INVOICE'],['receipt','Received from','PAYMENT RECEIPT'],['voucher','Pay to','PAYMENT VOUCHER']]){
  assert.equal(records.length,Object.keys(serial).filter(x=>serial[x]>1).length);
  await w.vouchers14299.createDocument(type);
  const meta=draft.voucher14299;assert.equal(meta.documentType,type);
  assert.equal(draft.settings.paper,'A4');assert.equal(draft.settings.footerPosition,'bottom');assert.equal(draft.settings.orientation,'portrait');
  assert.equal(meta.number,number(type,meta.issueDate,1));
  const root=w.document.createElement('div');root.innerHTML=draft.html;
  assert.equal(root.querySelector('h2').textContent,title);assert(root.textContent.includes(party));assert.equal(root.querySelectorAll('tbody tr').length,7);
  assert(root.querySelector('[data-receipt-choice249="paymentMethod:Credit"]'));
  meta.date=meta.issueDate;meta.currency='LAK';meta.paymentMethod='Credit';
  root.querySelector('tbody tr').cells[2].textContent='125000';
  w.Receipt245.syncFields(root,meta,125000);
  assert.equal(root.querySelector('tfoot strong').textContent,type==='invoice'?'TOTAL DUE':'TOTAL CHARGED');
  assert.equal(root.querySelector('[data-voucher-total14298]').textContent,'125,000');
  assert(root.querySelector('[data-receipt-choice249="paymentMethod:Credit"]').textContent.includes('✓'));
  draft.html=root.innerHTML;
  const result=await w.vouchers14299.saveEditor(draft);assert.equal(result.number,number(type,meta.issueDate,1));assert.equal(records.at(-1).data.documentType,type);assert.equal(records.at(-1).data.paymentMethod,'Credit');
 }
 await w.vouchers14299.createDocument('invoice');assert.equal(draft.voucher14299.number,number('invoice',draft.voucher14299.issueDate,2));
 assert.equal(records.length,3,'opening a new draft must not issue an ID');
 assert.equal(w.document.getElementById('transactions-vouchers14299').querySelector('select#documentType option[value="invoice"]').textContent,'Invoices');
 console.log('PASS three independent series, A4 and bottom footer, seven rows, credit labels, saved document types, and non-issuing preview');
 }finally{w.close();}})().catch(e=>{console.error(e);process.exitCode=1});
