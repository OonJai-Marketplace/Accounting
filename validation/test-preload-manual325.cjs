const assert=require('node:assert/strict');
const fixture=require('./phase0-browser-fixture.cjs');
(async()=>{
 const f=await fixture();
 try{
  const {page,login}=await f.open();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await login();await page.waitForFunction(()=>startup14257.interactive);
  const report=await page.evaluate(async()=>{
   const panels=['journal','period-review','transactions-all','dashboard','payroll-overview','payroll-employees','hr-leave','report-gl','report-pl','transactions-budget14313'];
   const prepared=workspaceViews14364.state().prepared;
   const untilReady=async()=>{const end=Date.now()+20000;while(!startup14257.interactive){if(Date.now()>end)throw Error("Area did not finish loading");await new Promise(r=>setTimeout(r,30));}};
   const rows=id=>document.querySelector('#'+id+' tbody tr')||document.getElementById(id).firstElementChild;
   const reused=[];
   for(const id of panels){
    switchTab(id);await untilReady();
    const first=rows(id);
    switchTab('settings-business');await untilReady();switchTab(id);await untilReady();
    if(first&&first===rows(id))reused.push(id);
   }
   let full=0;const before=startup14257.revalidate;
   startup14257.revalidate=(...args)=>{full++;return before(...args)};
   window.dispatchEvent(new Event('online'));
   window.dispatchEvent(new Event('session-online14333'));
   await new Promise(r=>setTimeout(r,80));
   switchTab('transactions-closing14325');
   return {panels,prepared,reused,full,dataCheck:!!document.querySelector('.tab-content.active [data-sync-groups]')};
  });
  assert(!report.prepared.includes('payroll-overview'),'unopened payroll is not prepared at login');assert(!report.prepared.includes('report-gl'),'unopened reports are not prepared at login');
  assert.deepEqual(report.reused,report.panels);assert.equal(report.full,0);assert(report.dataCheck);assert.deepEqual(errors,[]);
  console.log('PASS authenticated screen preparation, row reuse across ten workspaces, reconnect without full sync and group controls in Data Check');
 }finally{await f.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
