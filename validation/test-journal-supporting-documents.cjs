const assert=require('node:assert/strict');
const create=require('./phase0-browser-fixture.cjs');
(async()=>{
 const f=await create();
 try{
  const {page,login,context}=await f.open();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await login();await page.waitForFunction(()=>startup14257.interactive);
  await page.evaluate(()=>switchTab('journal'));
  assert.equal(await page.locator('#journalDocumentRef,#jeVoucher14299,#journalDocumentChoices').count(),0);
  await page.evaluate(()=>{const id='00000000-0000-4000-8000-000000000032',entry='00000000-0000-4000-8000-000000000036';Object.assign(vouchers14299.state,{actor:liveProfile.id,client:ojmDb,ready:true,rows:[{id,number:'OJM26-A1102',status:'issued',data:{documentType:'receipt'},kind:'E',version:1}]});window.testRow={id:'OJM260377',dbEntryId:entry,date:'2026-11-03',postingDate:'2026-11-03',generalMemo:'Bank transfer',memo:'Payment',currency:'LAK',account:'Cash',debit:100,credit:0};});
  await page.evaluate(()=>{JournalModule.entries=[testRow];refreshAllTables();vouchers14299.acceptLinked({...vouchers14299.state.rows[0],journal_entry_id:testRow.dbEntryId,status:'linked',version:2});});
  const header=page.locator('#tblJournalHistoryBody .general-description14281').filter({hasText:'Bank transfer'});await header.getByText('Receipt OJM26-A1102',{exact:false}).waitFor();
  assert.equal(await header.locator('button,a,[role=button]').count(),0);
  assert.equal(await page.locator('dialog.journal-document-preview').count(),0);
  await context.setOffline(true);
  await page.evaluate(()=>{clearJournalEntry();switchTab('journal');entry1430.restore('double',[]);AccountingStore.accounts=[{id:'00000000-0000-4000-8000-000000000103',code:'103',name:'Test cash',currency:'LAK',type:'ASSET',isPosting:true},{id:'00000000-0000-4000-8000-000000000104',code:'104',name:'Test expense',currency:'LAK',type:'EXPENSE',isPosting:true}];document.querySelector('#jeTransDate').value='2026-11-12';document.querySelector('#jeGeneralMemo').value='Paper slip test';document.querySelector('#jeLinesBody').replaceChildren();addJournalLineRow('103 — Test cash','Paper',100,{});addJournalLineRow('104 — Test expense','Offset','',{LAK:100});});
  await page.evaluate(()=>submitJournalEntry());
  const job=await page.evaluate(()=>journalDurable14385.pending().find(j=>j.entries[0]?.memo==='Paper slip test'));
  assert.ok(job);assert.equal(job.entries[0].cashSlipRef,undefined);assert.equal(job.payload.p_cash_slip_ref,undefined);
  assert.equal(await page.locator('#journalDocumentRef,#jeVoucher14299').count(),0);
  assert.deepEqual(errors,[]);console.log('PASS plain-text historic receipt references and new offline posting without supporting-document controls');
 }finally{await f.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
