const assert=require('node:assert/strict'),create=require('./phase0-browser-fixture.cjs');
(async()=>{const f=await create();try{
 const {page,login}=await f.open();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const issued=[], serial={invoice:1,receipt:1,voucher:1};
 f.fixture.tables.voucher_settings14299=[{id:1,prefix:'OJM',handwritten_code:'H',editor_code:'E',digits:4}];
 f.fixture.tables.vouchers14299=issued;f.fixture.tables.voucher_sequences14299=[];
 const number=(t,date,n)=>'OJM'+date.slice(2,4)+'-'+({invoice:'I',receipt:'R',voucher:'V'}[t])+String.fromCharCode(65+Math.floor((n-1)/99))+date.slice(5,7)+String((n-1)%99+1).padStart(2,'0');
 await page.route('**/rest/v1/rpc/*',async route=>{
  const name=route.request().url().split('/').pop(),p=route.request().postDataJSON();let result;
  if(name==='payment_preview401')result=Array.from({length:p.p_count},(_,i)=>number(p.p_type,p.p_date,serial[p.p_type]+i));
  else if(name==='payment_reserve401')result=Array.from({length:p.p_count},()=>number(p.p_type,p.p_date,serial[p.p_type]++));
  else if(name==='voucher_issue14299'){
   const type=p.p_data.documentType||'voucher';
   result=issued.filter(r=>r.batch_key===p.p_request_key);
   if(!result.length){result=Array.from({length:p.p_count},(_,i)=>{const n=p.p_data.holds401?.[i]?.number||number(type,p.p_date,serial[type]++);return {id:crypto.randomUUID(),number:n,kind:p.p_kind,ordinal:issued.length+i+1,voucher_date:p.p_date,status:'issued',version:1,batch_key:p.p_request_key,data:{...p.p_data,id_format:{scheme:'separate401',label:type}}};});issued.push(...result);}
  }else if(name==='receipt_layout245')result=p.p_settings||{};
  else return route.fallback();
  await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(result)});
 });
 await login();
 await page.evaluate(()=>{const old=ui108.modal;ui108.modal=(title,...a)=>title==='Open in Document Editor'?Promise.resolve('new'):old(title,...a)});
 await page.evaluate(()=>openDocumentEditor105());
 const frame=()=>page.frameLocator('#document-editor105 iframe');
 for(const [type,label,title,payer] of [['invoice','Invoice','INVOICE','Bill to'],['receipt','Receipt','PAYMENT RECEIPT','Received from'],['voucher','Voucher','PAYMENT VOUCHER','Pay to']]){
   await page.locator('#docMenuButton1426-documents').click();
   await page.locator('#docMenu1426-documents').getByRole('menuitem',{name:label,exact:true}).click();
   await page.waitForFunction(t=>documentWorkspace105.voucher?.documentType===t&&document.querySelector('#document-editor105 iframe')?.contentDocument?.querySelector('[data-voucher-table14298="payment-'+t+'"]'),type);
   assert.equal(await frame().locator('tbody tr').count(),7);
   assert.equal(await frame().locator('h2').first().innerText(),title);
   assert((await frame().locator('body').innerText()).includes(payer));
   const settings=await page.evaluate(()=>documentWorkspace105.model.settings);
   assert.equal(settings.paper,'A4');assert.equal(settings.orientation,'portrait');assert.equal(settings.footerPosition,'bottom');
   await frame().locator('[data-receipt-choice249="currency:LAK"]').click();
   await frame().locator('[data-receipt-choice249="paymentMethod:Credit"]').click();
   await frame().locator('tbody tr').first().locator('td').nth(2).evaluate(n=>{n.textContent='125000';n.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText'}))});
   assert.equal((await frame().locator('tfoot td').first().innerText()).trim(),type==='invoice'?'TOTAL DUE':'TOTAL CHARGED');
   assert.equal(await frame().locator('[data-voucher-total14298]').innerText(),'125,000');
   await page.evaluate(()=>{void documentWorkspace105.action('receipt-details245')});
   const form=page.locator('#receiptDetails245');await form.locator('[name=date]').fill('2026-12-28');await page.locator('.ui-overlay108').last().getByRole('button',{name:'Apply',exact:true}).click();
   await page.evaluate(()=>documentWorkspace105.action('voucher-save14299'));
   await page.waitForFunction(t=>documentWorkspace105.voucher?.documentType===t&&!!documentWorkspace105.voucher?.id,type);
   assert.equal(issued.at(-1).data.documentType,type);assert.equal(issued.at(-1).data.paymentMethod,'Credit');
   assert.equal(issued.at(-1).number,number(type,'2026-12-28',1));
   assert.equal(await frame().locator('.page').count(),1);
 }
 assert.equal(issued.length,3);
 await page.evaluate(()=>vouchers14299.createInvoice());
 await page.waitForFunction(()=>documentWorkspace105.voucher?.documentType==='invoice'&&!documentWorkspace105.voucher?.id);
 assert.equal(await page.evaluate(()=>documentWorkspace105.voucher.number),number('invoice','2026-12-28',2));
 assert.equal(issued.length,3);
 assert.equal(await page.locator('#nav-module-transactions .tab-btn').filter({hasText:'Documents'}).count(),1);
 assert.deepEqual(errors,[]);
 console.log('PASS editor dropdown, A4 forms, seven rows, live totals, credit wording, independent IDs and retained register.');
}finally{await f.close()}})().catch(e=>{console.error(e);process.exitCode=1});
