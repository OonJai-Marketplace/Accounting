const assert=require('node:assert/strict'),create=require('./phase0-browser-fixture.cjs');

(async()=>{const f=await create();try{
 const {page,context,login}=await f.open();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 f.fixture.tables.accounts=f.fixture.tables.accounts.filter(a=>!['103','104'].includes(a.code)).concat([
  {id:'00000000-0000-4000-8000-000000000103',code:'103',name:'THB cash',currency_code:'THB',type:'ASSET',is_posting:true,is_active:true},
  {id:'00000000-0000-4000-8000-000000000104',code:'104',name:'THB offset',currency_code:'THB',type:'SYSTEM',is_posting:true,is_active:true}
 ]);
 await login();await page.evaluate(()=>idleSync14341.run(false));await page.waitForFunction(()=>offline14239.state().shellReady);
 await context.setOffline(true);
 await page.evaluate(()=>{
  clearJournalEntry();switchTab('journal');entry1430.restore('double',[]);
  AccountingStore.accounts=[
   {id:'00000000-0000-4000-8000-000000000103',code:'103',name:'THB cash',currency:'THB',type:'ASSET',isPosting:true},
   {id:'00000000-0000-4000-8000-000000000104',code:'104',name:'THB offset',currency:'THB',type:'SYSTEM',isPosting:true}
  ];
  document.getElementById('jeTransDate').value=new Date().getFullYear()+'-10-15';
  document.getElementById('jeGeneralMemo').value='THB posting clears';
  document.getElementById('jeLinesBody').replaceChildren();
  addJournalLineRow('103 — THB cash','Receipt',100,{});
  addJournalLineRow('104 — THB offset','Offset','',{THB:100});
  for(const row of document.querySelectorAll('#jeLinesBody tr'))row.dataset.bookRate14383='650';
  JournalFX14383.restore({THB:650});
  const original=localFirst14333.edit;let refreshed=false;
  localFirst14333.edit=async function(owner,name,...args){
   const result=await original.call(this,owner,name,...args);
   if(!refreshed&&name==='journal-outbox14385'&&typeof args[0]==='function'&&result.some(j=>j.payload)){
    refreshed=true;
    for(const row of document.querySelectorAll('#jeLinesBody tr'))row.dataset.bookRate14383='660';
   }
   return result;
  };
 });
 await page.evaluate(()=>submitJournalEntry());
 assert.equal(await page.locator('#jeGeneralMemo').inputValue(),'','confirmed device save clears the original foreign currency editor');
 assert.equal(await page.locator('#jeLinesBody .je-line-acc').evaluateAll(nodes=>nodes.filter(n=>n.value).length),0);
 assert.equal(await page.evaluate(()=>journalDurable14385.pending().length),1);
 await page.evaluate(()=>submitJournalEntry());
 assert.equal(await page.evaluate(()=>journalDurable14385.pending().length),1,'a second press cannot enqueue the retained transaction');
 assert.deepEqual(errors,[]);console.log('PASS foreign-currency editor clears after automatic book-rate refresh; repeated Post does not duplicate');
 }finally{await f.close()}})().catch(e=>{console.error(e);process.exitCode=1});
