const assert=require('node:assert/strict'),createFixture=require('./phase0-browser-fixture.cjs');
(async()=>{const f=await createFixture();try{const {page,login}=await f.open();await login();await page.waitForFunction(()=>startup14257.interactive);
 const entry={id:'11111111-1111-4111-8111-111111111111',entry_no:'OJM260001',created_at:'2026-12-01T00:00:00Z',transaction_date:'2026-12-01',status:'posted',memo:'Saved server memo'};
 const lines=await page.evaluate(()=>AccountingStore.accounts.filter(a=>a.currency==='LAK').slice(0,2).map((a,i)=>({account_id:a.id,line_no:i+1,currency_code:'LAK',description:'Saved server memo',debit:i?0:100,credit:i?100:0,fx_rate_lak:1})));
 f.fixture.tables.journal_entries=[{...entry,journal_lines:lines}];
 await page.evaluate(async({entry,lines})=>{
  const original=journalDurable14385.content({p_transaction_date:entry.transaction_date,p_memo:'Original memo',p_lines:lines}),revised={...original,memo:'Rejected memo'};
  await localFirst14333.edit(liveProfile.id,'journal-outbox14385',()=>[{id:'remote:'+entry.id,entries:[original],receipt:[{entry_id:entry.id,entry_no:entry.entry_no}],changes:[{id:'rejected-edit',index:0,kind:'revise',expected:original,value:revised,reason:'Correction',status:'pending'}],status:'blocked',message:'Database rejected this edit'}]);
  await journalDurable14385.refreshDevice();switchTab('transactions-closing14325');document.getElementById('maintenanceMonth14324').value='2026-12';syncAssessment14332.render();
 },{entry,lines});
 const button=page.getByRole('button',{name:'Cancel edit & restore saved version'});await button.waitFor();
 page.once('dialog',d=>d.dismiss());await button.click();assert.equal(await button.count(),1,'declining preserves the edit');
 page.once('dialog',d=>d.accept());await button.click();await page.waitForFunction(()=>document.querySelector('[data-sync-tools14351] p')?.textContent==='Edit cancelled. Saved database version restored.');
 assert.equal(await button.count(),0);const saved=await page.evaluate(()=>({jobs:journalDurable14385.pending(),lines:JournalModule.entries}));assert.equal(saved.jobs[0].status,'saved');assert.equal(saved.jobs[0].changes.length,0);assert.equal(saved.jobs[0].cancelledHistory515[0].changes[0].id,'rejected-edit');assert.equal(saved.lines.find(l=>l.dbEntryId==='11111111-1111-4111-8111-111111111111').generalMemo,'Saved server memo');
 console.log('PASS Data Check cancellation button, declined confirmation, fresh restore and retained cancellation history in full app browser fixture');
}finally{await f.close()}})().catch(e=>{console.error(e);process.exitCode=1});
