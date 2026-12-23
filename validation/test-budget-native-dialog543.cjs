/* Regression for native-dialog migration: use real UI controls and an isolated report store. */
const assert=require('node:assert/strict'),create=require('./phase0-browser-fixture.cjs');
(async()=>{
 const f=await create();
 try{
  const {page,login}=await f.open();
  const parentId='20000000-0000-4000-8000-000000000011',childId='20000000-0000-4000-8000-000000000012';
  const data={kind:'finance',mode:'request',budgetMonth290:'2026-11',date:'2026-11-30',purpose:'November test',recipient:'Board',notes:'',lines:[{category:'Salary',description:'Employee',currency:'USD',amount:400,key117:'employee'}],movements:[],conversions:[]};
  const parent={id:parentId,data,version:1},draft={id:childId,version:1,data:{...data,mode:'utilization',status:'draft',requestId14316:parentId,requestVersion14316:1,date:'2026-12-21',movements:[{id290:'receipt-1',date290:'2026-12-07',type290:'receipt',inflow:2050,outflow:0,currency:'USD',account:'Owner',reference:'RECEIPT'}]}};
  let saved=[];const rows=[parent,draft];
  await page.route('**/rest/v1/operational_reports*',r=>{const q=new URL(r.request().url()).searchParams,id=q.get('id')?.slice(3);return r.fulfill({json:id?rows.find(v=>v.id===id)||null:q.get('data->>status')?[]:q.get('data->>requestId14316')?[draft]:rows});});
  await page.exposeFunction('fixtureBudgetSave',(d,record)=>{saved.push(structuredClone(d));Object.assign(draft,{version:record.version+1,data:d});return draft;});
  await login();await page.waitForFunction(()=>startup14257.interactive);
  await page.evaluate(()=>{window.saveWork82=(_kind,d,r)=>window.fixtureBudgetSave(d,r);switchTab('transactions-budget14313')});
  await page.evaluate(id=>budgetWorkflow14316.openAllocation(id),childId);
  const fund=page.locator('dialog.fund-popup326');
  await fund.waitFor();await fund.locator('[data-fund-summary] table').waitFor();
  assert.match(await fund.locator('[data-fund-summary]').innerText(),/2,050/);
  const amount=fund.getByLabel('USD expense for Employee');await amount.fill('400');await fund.getByLabel('Reference for Employee').fill('PAYMENT');
  assert.match(await fund.locator('[data-disbursements] tfoot').innerText(),/400\.00/);
  await fund.getByRole('button',{name:'Edit funding',exact:true}).click();
  const funding=page.locator('dialog.funding-inline');await funding.waitFor();
  await funding.locator('[data-add-funding-row=conversion]').click();
  const fx=funding.locator('[data-funding-grid=conversion] tbody tr');
  await fx.locator('[name=source]').fill('USD bank');await fx.locator('[name=destination290]').fill('LAK bank');
  await fx.locator('[name=amount]').fill('650');await fx.locator('[name=targetAmount290]').fill('14556750');await fx.locator('[name=evidence]').fill('EXCHANGE');
  await funding.getByRole('button',{name:'Apply changes'}).click();
  await funding.waitFor({state:'detached'});
  assert.match(await fund.locator('[data-fund-summary]').innerText(),/14,556,750/);
  await fund.locator('[data-activity=spend]').click();
  const extra=page.locator('dialog.fund-activity');await extra.waitFor();
  await extra.locator('[name=item290]').fill('Legal permits');await extra.locator('[name=category290]').fill('Legal');
  await extra.locator('[name=currency]').selectOption('LAK');await extra.locator('[name=amount]').fill('14500000');await extra.locator('[name=reference]').fill('PERMITS');
  await extra.getByRole('button',{name:'Add movement'}).click();
  await extra.waitFor({state:'detached'});
  assert.match(await fund.locator('[data-disbursements] tfoot').innerText(),/14,500,000/);
  await fund.getByRole('button',{name:'Save',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('#budgetFunds290 [data-disbursements] tfoot')?.textContent.includes('14,500,000')&&!document.querySelector('.fund-save-draft')?.disabled);
  assert.equal(saved.length,1);assert.equal(saved[0].status,'draft');assert.equal(saved[0].conversions[0].amount,650);assert.equal(saved[0].conversions[0].targetAmount290,14556750);
  assert(saved[0].movements.some(m=>m.outflow===400&&m.reference==='PAYMENT'));assert(saved[0].movements.some(m=>m.outflow===14500000&&m.reference==='PERMITS'));
  await fund.getByRole('button',{name:'Close',exact:true}).click();
  await page.evaluate(id=>budgetWorkflow14316.openAllocation(id),childId);
  await fund.locator('[data-fund-summary] table').waitFor();
  assert.match(await fund.locator('[data-disbursements] tfoot').innerText(),/14,500,000/);
  // Deliberately simulate incomplete initialization: Save must not discard typed fields.
  await page.evaluate(()=>document.getElementById('budgetFunds290').applySpending=null);
  await fund.getByRole('button',{name:'Save',exact:true}).click();
  assert.equal(saved.length,1);
  console.log('PASS native dialog: funding summary, live amounts, Edit funding, exchange and expense rows, save/reopen, and fail-closed saving.');
 }finally{await f.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
