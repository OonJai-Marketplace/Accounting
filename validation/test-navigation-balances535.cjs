const assert=require('node:assert/strict'),create=require('./phase0-browser-fixture.cjs');
(async()=>{
 const f=await create();let release;
 try{
  const {page,login,context}=await f.open();
  const account=f.fixture.tables.accounts[0];
  // Large enough to force a vertical scrollbar; distinct maximum number widths.
  for(let i=0;i<65;i++)f.fixture.tables.accounts.push({...account,id:'00000000-0000-4000-8000-'+String(6000+i).padStart(12,'0'),code:String(6000+i),name:'Long account description '+i});
  const date=new Date().toISOString().slice(0,10);
  f.fixture.journal=[{id:'TEST535',date,accountId:account.id,account:account.name,accountCode:account.code,currency:account.currency||account.currency_code,debit:1234567890.12,credit:123.45,status:'posted'}];
  await login();await page.waitForFunction(()=>startup14257.interactive);
  assert.equal(await page.evaluate(()=>Location69.view),'dashboard');
  // A real navigation during an explicit Home refresh wins.
  let arrived;const requested=new Promise(r=>arrived=r),hold=new Promise(r=>release=r);
  await page.route('**/rest/v1/rpc/journal_window14333',async route=>{arrived();await hold;await route.continue()});
  await page.evaluate(()=>{window.__refresh535=startup14257.refreshVisible()});
  await Promise.race([requested,page.waitForTimeout(20000).then(()=>{throw Error('Home refresh never started')})]);
  await page.locator('#nav-module-settings .nav-header').click();
  await page.waitForFunction(()=>Location69.view.startsWith('settings-'));
  const target=await page.evaluate(()=>Location69.view);
  release();await page.unroute('**/rest/v1/rpc/journal_window14333');
  await page.evaluate(()=>window.__refresh535);
  await page.waitForFunction(()=>startup14257.interactive);
  assert.equal(await page.evaluate(()=>document.querySelector('.tab-content.active').id),target,'Home refresh stole the active view');
  // No explicit saveLocation call: normal navigation must survive actual reload.
  await page.reload();await page.waitForFunction(t=>startup14257?.interactive&&document.querySelector('.tab-content.active')?.id===t,target);
  assert.equal(await page.evaluate(()=>Location69.view),target);
  console.log('PASS Home refresh during real navigation and browser reload preserve selected area');
  await page.evaluate(()=>{switchTab('dashboard')});await page.waitForFunction(()=>startup14257.interactive);
  await page.locator('#dashboard [data-tab112="Overview"]').click();
  await page.waitForFunction(()=>startup14257.interactive);
  await page.reload();await page.waitForFunction(()=>startup14257?.interactive&&dashboardWarm112.state.tab==='Overview');
  console.log('PASS Dashboard subsection survives reload');
  await page.locator('#desktopStatusDock').getByRole('button',{name:'Account balances'}).click();
  const dialog=page.locator('dialog.monthly-trial-dialog'),table=dialog.locator('table');
  await table.waitFor();
  const inspect=()=>dialog.evaluate(box=>{
   const wrap=box.querySelector('.monthly-trial-scroll'),t=wrap.querySelector('table'),r=box.getBoundingClientRect(),tr=t.getBoundingClientRect();
   const cols=[...t.querySelectorAll('col')].map(c=>c.getBoundingClientRect().width);
   const numeric=[...t.querySelectorAll('tbody td,tfoot td')].map(c=>({scroll:c.scrollWidth,width:c.clientWidth}));
   return {cols,numeric:numeric.some(c=>c.scroll>c.width+1),forced:t.classList.contains('money-table1439')||!!t.querySelector('[data-money1439]'),scroll:wrap.scrollWidth,client:wrap.clientWidth,right:r.right-tr.right,left:tr.left-r.left,box:r.width,viewport:innerWidth,vertical:wrap.scrollHeight>wrap.clientHeight};
  });
  for(const width of [1440,900,768]){
   await page.setViewportSize({width,height:620});await page.waitForTimeout(180);
   const a=await inspect();
   assert.equal(a.cols.length,4);assert(a.vertical,'Fixture must exercise vertical overflow');
   assert(a.scroll<=a.client+1,JSON.stringify(a));
   assert(a.right>=7&&a.left>=7,'Missing window padding '+JSON.stringify(a));
   assert(!a.numeric,'Overlapping numeric cells');assert(!a.forced,'Legacy fixed-width rule still applied');
   assert(a.cols[1]>a.cols[2]&&a.cols[3]>a.cols[2],'Distinct amount lengths should produce distinct widths');
  }
  const full=await inspect();
  await dialog.getByText('Filter',{exact:true}).click();
  await dialog.locator('[name=trialColumns]').selectOption('balance');await page.waitForTimeout(180);
  const balance=await inspect();assert.equal(balance.cols.length,2);assert(balance.box<full.box,'Balance-only must shrink dialog');assert(balance.scroll<=balance.client+1);
  await dialog.locator('[name=trialColumns]').selectOption('full');await page.waitForTimeout(180);
  const again=await inspect();assert.equal(again.cols.length,4);assert(again.scroll<=again.client+1);
  console.log('PASS actual scrollbar, right/left padding, independent numeric widths, one-period full view and shrinking/expanding with filters');
  await context.close();
 }finally{release?.();await f.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
