const assert=require('node:assert/strict'),create=require('./phase0-browser-fixture.cjs');
(async()=>{
 const f=await create();let release;
 try{
  const {page,context,login,me}=await f.open();
  const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('Browser error:',e.message)});
  // Delay the first payroll download without delaying other workspaces.
  let arrived;const requested=new Promise(r=>arrived=r);const hold=new Promise(r=>release=r);
  await page.route('**/rest/v1/rpc/payroll_window14334',async route=>{arrived();await hold;await route.continue()});
  await login();await page.waitForFunction(()=>startup14257.interactive);
  assert.equal(await page.evaluate(()=>liveProfile.id),me.id);
  assert.equal(await page.evaluate(()=>startup14257.isPrepared('payroll')),false,'Home must not preload payroll');
  assert.equal(await page.evaluate(()=>startup14257.isPrepared('documents')),false,'Home must not preload documents');
  assert(!f.requests.some(r=>/payroll_window14334|company_documents105/.test(r)),'Home requested unrelated tables');
  console.log('PASS fresh login, authenticated Home, selective dependencies');
  await page.evaluate(()=>{switchTab('payroll-overview')});
  await Promise.race([requested,page.waitForTimeout(20000).then(()=>{throw Error('Payroll request did not start')})]);
  await page.evaluate(()=>{switchTab('journal')});
  await page.waitForFunction(()=>Location69.view==='journal'&&startup14257.interactive);
  release();await page.unroute('**/rest/v1/rpc/payroll_window14334');
  await page.evaluate(()=>{switchTab('payroll-overview')});
  await page.waitForFunction(()=>Location69.view==='payroll-overview'&&startup14257.interactive&&startup14257.isPrepared('payroll'));
  console.log('PASS navigation remains available while payroll waits; HR/payroll opens on request');
  f.requests.length=0;await page.evaluate(()=>startup14257.refreshVisible());
  assert(f.requests.some(r=>/payroll_window14334/.test(r)),'explicit payroll refresh must read the server');
  assert(!f.requests.some(r=>/journal_window14333|company_documents105/.test(r)),'payroll refresh may not reload journal or documents');
  console.log('PASS payroll refresh is scoped');
  await page.evaluate(()=>{switchTab('journal')});await page.waitForFunction(()=>Location69.view==='journal'&&startup14257.interactive);
  await page.locator('#jeSearchInput').click();await page.locator('#jeSearchInput').pressSequentially('Fixture search preserved');await page.evaluate(()=>saveLocation69());
  f.requests.length=0;await page.reload();await page.waitForFunction(()=>window.startup14257?.interactive&&Location69.view==='journal');
  assert.equal(await page.evaluate(()=>liveProfile.id),me.id);
  assert.equal(await page.locator('#jeSearchInput').inputValue(),'Fixture search preserved');
  assert(!f.requests.some(r=>/payroll_window14334|company_documents105/.test(r)),'reload downloaded unrelated area');
  console.log('PASS real page reload restores session, journal and saved search');
  await context.setOffline(true);await page.evaluate(()=>{switchTab('dashboard')});
  await page.waitForFunction(()=>Location69.view==='dashboard'&&startup14257.interactive);
  await context.setOffline(false);
  console.log('PASS offline cached navigation and reconnect');
  await page.evaluate(()=>{switchTab('settings-system')});
  await page.waitForFunction(()=>Location69.view==='settings-system'&&startup14257.interactive);
  await context.setOffline(true);
  const rejected=await page.evaluate(async()=>{const form=document.querySelector('[data-settings-group="system"]'),before=JSON.stringify(ApplicationSettings.system);const result=await saveSettingsGroup({currentTarget:form,preventDefault(){}});return {result,unchanged:JSON.stringify(ApplicationSettings.system)===before}});
  assert.equal(rejected.result,false,'Offline settings must reject save');assert.equal(rejected.unchanged,true);
  await context.setOffline(false);await page.evaluate(()=>requireOnlineSettings143533());
  console.log('PASS settings writes require a live database connection');
  assert.deepEqual(errors,[],'Unexpected JavaScript errors');
  await context.close();
 }finally{release?.();await f.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
