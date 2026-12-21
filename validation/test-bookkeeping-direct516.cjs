const assert=require('node:assert/strict'),create=require('./phase0-browser-fixture.cjs');
(async()=>{const f=await create();try{
 const {page,context,login}=await f.open();await login();await page.waitForFunction(()=>startup14257.interactive);await page.evaluate(()=>switchTab('journal'));
 const receipts=new Map(),posts=[],changes=[];let hold,release,lose=false,rejectEdit=false;
 await page.route(/\/rpc\/post_(?:device_journal335|.*journal.*14228)$/,async route=>{
  const p=route.request().postDataJSON();posts.push(p.p_request_key);
  if(!receipts.has(p.p_request_key))receipts.set(p.p_request_key,[{entry_id:crypto.randomUUID(),entry_no:'OJM26'+String(receipts.size+1).padStart(4,'0')}]);
  if(hold)await hold;
  if(lose){lose=false;return route.abort('failed');}
  return route.fulfill({json:receipts.get(p.p_request_key)});
 });
 await page.route('**/rest/v1/rpc/change_journal14385',async route=>{
  const p=route.request().postDataJSON();changes.push(p);
  if(rejectEdit)return route.fulfill({status:409,json:{code:'40001',message:'Other session changed this record'}});
  return route.fulfill({json:{entry_id:p.p_entry_id,request_key:p.p_request_key,kind:p.p_kind}});
 });
 const prepare=async memo=>page.evaluate(memo=>{
  clearJournalEntry();entry1430.restore('double',[]);const accounts=AccountingStore.accounts.filter(a=>a.currency==='LAK').slice(0,2);
  document.getElementById('jeTransDate').value=appLocalDate();document.getElementById('jeGeneralMemo').value=memo;document.getElementById('jeLinesBody').replaceChildren();
  addJournalLineRow(accounts[0].code+' — '+accounts[0].name,'Expense',100,{});addJournalLineRow(accounts[1].code+' — '+accounts[1].name,'Cash','',{LAK:100});
 },memo);
 await prepare('Online direct');hold=new Promise(r=>release=r);
 const sending=page.evaluate(()=>submitJournalEntry());await page.waitForFunction(()=>journalDurable14385.pending().some(j=>j.status==='saving'));
 assert.equal(await page.locator('#jeGeneralMemo').inputValue(),'Online direct','editor is not cleared before server confirmation');
 assert.equal(await page.evaluate(()=>journalDurable14385.pending()[0].receipt),null);
 release();hold=null;await sending;assert.equal(await page.locator('#jeGeneralMemo').inputValue(),'');
 assert.equal(await page.evaluate(()=>journalDurable14385.pending()[0].status),'saved');assert.equal(posts.length,1);
 console.log('PASS online Post waits for receipt and sends exactly once');
 // Edits and voids use the same direct delivery and preserve sequence per record.
 await page.evaluate(async()=>{
  const lines=JournalModule.entries.filter(l=>l.generalMemo==='Online direct'),expected=journalDurable14385.fromLines(lines);
  await journalDurable14385.change(lines,'revise',{...expected,memo:'Revised online'},'Correction',expected);
  await journalDurable14385.deliver(lines[0].journalJob14385);
 });assert.equal(changes.length,1);assert.equal(changes[0].p_kind,'revise');
 await context.setOffline(true);
 await page.evaluate(async()=>{
  const job=journalDurable14385.pending()[0],lines=JournalModule.entries.filter(l=>l.dbEntryId===job.receipt[0].entry_id),expected=journalDurable14385.fromLines(lines);
  await journalDurable14385.change(lines,'void',null,'Duplicate',expected);await journalDurable14385.deliver(job.id);
 });assert.equal(changes.length,1,'offline void makes no server call');
 await context.setOffline(false);await page.evaluate(()=>bookkeepingDelivery516.resume('online'));
 assert.equal(changes.length,2);assert.equal(changes[1].p_kind,'void');assert.equal(await page.evaluate(()=>journalDurable14385.pending()[0].status),'saved');
 console.log('PASS offline void resumes automatically, after its confirmed edit');
 await prepare('Confirmed while validation refreshed');hold=new Promise(r=>release=r);
 const refreshing=page.evaluate(()=>submitJournalEntry());await page.waitForFunction(()=>journalDurable14385.pending().some(j=>j.entries[0].memo==='Confirmed while validation refreshed'&&j.status==='saving'));
 await page.evaluate(()=>{const month=appLocalDate().slice(0,7);PeriodReview.periods[month]={status:'closed'};});
 release();hold=null;await refreshing;
 assert.equal(await page.locator('#jeGeneralMemo').inputValue(),'','confirmed entry clears even if revalidating the payload would now fail');
 await page.evaluate(()=>{delete PeriodReview.periods[appLocalDate().slice(0,7)]});
 console.log('PASS confirmed post clears unchanged input after validation refresh');
 await prepare('Lost acknowledgement');lose=true;await page.evaluate(()=>submitJournalEntry());
 const uncertain=await page.evaluate(()=>journalDurable14385.pending().find(j=>j.status==='uncertain').id);const committed=receipts.size;
 await page.evaluate(()=>bookkeepingDelivery516.resume('foreground'));
 assert.equal(receipts.size,committed);assert.equal(posts.filter(k=>k===uncertain).length,2);
 console.log('PASS dropped acknowledgement retries original reference without another entry');
 // A rejected edit does not block the next posting, and is not automatically retried.
 rejectEdit=true;await page.evaluate(async()=>{
  const job=journalDurable14385.pending().find(j=>j.entries[0].memo==='Lost acknowledgement'),lines=JournalModule.entries.filter(l=>l.dbEntryId===job.receipt[0].entry_id),expected=journalDurable14385.fromLines(lines);
  await journalDurable14385.change(lines,'revise',{...expected,memo:'Rejected'},'Correction',expected);
  try{await journalDurable14385.deliver(job.id);}catch{}
 });const rejectedCalls=changes.length;
 await prepare('Independent post');await page.evaluate(()=>submitJournalEntry());
 await page.evaluate(()=>bookkeepingDelivery516.resume('foreground'));
 assert.equal(changes.length,rejectedCalls);assert.equal(await page.evaluate(()=>journalDurable14385.pending().find(j=>j.entries[0].memo==='Independent post').status),'saved');
 console.log('PASS rejected edit is isolated; independent post saves and rejection does not retry');
}finally{await f.close();}})().catch(e=>{console.error(e);process.exitCode=1});
