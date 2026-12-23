const assert=require('node:assert/strict');
const fixture=require('./phase0-browser-fixture.cjs');

(async()=>{
 const f=await fixture();
 try{
  const {page,login}=await f.open(),calls=[],saved=[];
  await page.route('**/rpc/account_ledger379',route=>{
   calls.push(route.request().postDataJSON());
   if(calls.at(-1).p_account==='extra-1')return route.fulfill({json:
    [4,98,5].flatMap((count,id)=>Array.from({length:count},(_,i)=>({id:'MULTI-'+id,date:'2026-11-01',currency:'USD',debit:1,credit:0,
     memo:i===0&&id===0?'Kitchen supplies invoice K12':i===count-1&&id===2?'Vendor delivery fee':''})))
   });
   return route.fulfill({json:[
    {id:'OPEN',date:'2025-01-01',memo:'Opening Balances',debit:100,credit:0,annualOpening:true},
    {id:'FIRST',date:'2025-03-12',memo:'Initial payment',debit:0,credit:40.01},
    {id:'SECOND',date:'2025-05-10',memo:'Final payment',debit:0,credit:60}
   ].map(l=>({...l,currency:'USD'}))});
  });
  await page.route('**/rpc/reconciliation_differences379',route=>{
   calls.push(route.request().postDataJSON());
   return route.fulfill({json:{month:'2026-11',months:[{month:'2026-11'}],rows:[{code:'TEST',name:'Bank',currency:'LAK',method:'bank',book:12000,actual:null,outstanding:0,difference:null}]}});
  });
  await page.route('**/rest/v1/hr_calendar_events14306*',route=>{
   if(route.request().method()!=='POST')return route.fallback();
   const row={...route.request().postDataJSON(),id:'fixture-'+saved.length};
   saved.push(row);return route.fulfill({json:[row]});
  });
  await page.route('**/rpc/reconciliation_records305',route=>route.fulfill({json:[{account:{id:'fixture-clearing',name:'Fixture bank',code:'TEST'},currency:'USD',from:'2025-04-01',to:'2025-04-30',closing:10000,statement:'80',findings:[],status:'reconciled'}]}));
  await login();await page.waitForFunction(()=>startup14257.interactive);
  await page.evaluate(()=>{
   AccountingStore.accounts.push({id:'fixture-clearing',name:'Fixture clearing',code:'TEST',currency:'USD',isPosting:true});
   for(let i=1;i<=10;i++)AccountingStore.accounts.push({id:'extra-'+i,code:'T'+i,name:'Extra '+i,currency:'USD',isPosting:true});
   window.dispatchEvent(new Event('focus'));
  });
  const dock=page.locator('#desktopStatusDock'),dialog=dock.locator('.watch-dialog');
  const tool=name=>dock.getByRole('button',{name,exact:true});
  const dismiss=async box=>{await page.mouse.click(3,3);await box.waitFor({state:'hidden',timeout:4000});};
  const closeFloating=async box=>{await page.mouse.click(3,3);assert(await box.isVisible(),'Floating windows remain open outside');await box.getByRole('button',{name:'Close',exact:true}).click();await box.waitFor({state:'hidden'});};
  await tool('Account ledger').waitFor();
  assert.equal(calls.length,0);
  await tool('Account ledger').click();
  assert(await dialog.locator('.ledger-placeholder379').isVisible());
  await dialog.getByRole('searchbox').fill('clear');
  assert(!await dialog.locator('.ledger-placeholder379').isVisible());
  assert.equal(calls.length,0);
  await dialog.getByRole('button',{name:/TEST · Fixture/}).click();
  const period=dialog.getByLabel('Ledger month'),stats=dialog.locator('.ledger-stats379 strong');
  await period.selectOption('2025-04');
  assert.deepEqual(await stats.allTextContents(),['59.99','0.00','0.00','59.99']);
  await period.selectOption('2025-05');
  assert.deepEqual(await stats.allTextContents(),['59.99','0.00','60.00','(0.01)']);
  await dialog.getByText('Final payment',{exact:true}).waitFor();
  await period.selectOption('');
  assert.deepEqual(await stats.allTextContents(),['100.00','0.00','100.01','(0.01)']);
  assert.equal(await dialog.locator('.ledger-lines379 tbody tr').first().locator('td').nth(2).textContent(),'Final payment');
  assert.equal(await dialog.locator('.ledger-lines379 tbody tr').first().locator('td').last().textContent(),'(0.01)');
  assert(await dialog.locator('.ledger-stats379').evaluate(n=>Boolean(n.compareDocumentPosition(n.parentElement.querySelector('.watch-scroll')) & Node.DOCUMENT_POSITION_FOLLOWING)));
  assert.deepEqual(calls,[{p_account:'fixture-clearing'}]);
  const search=dialog.getByRole('searchbox');
  assert.equal(await search.evaluate(n=>n.tagName),'SPAN');
  await dialog.locator('[data-line]').first().click();assert.equal(await dialog.locator('tr.selected').count(),1);
  for(let i=1;i<=9;i++){await search.fill('Extra '+i);await dialog.getByRole('button',{name:'T'+i+' · Extra '+i+' (USD)',exact:true}).click();}
  await dialog.getByRole('button',{name:'T1',exact:true}).click();await period.selectOption('');
  const pager=dialog.locator('.ledger-page-controls');await pager.waitFor();
  assert.equal(await dialog.locator('.ledger-lines379 tbody tr').count(),103);
  assert.equal(await dialog.locator('.ledger-lines379 tbody tr').first().locator('td').last().textContent(),'107.00');
  assert.equal(await pager.evaluate(n=>getComputedStyle(n).position),'sticky');
  await pager.getByRole('button',{name:'Next'}).click();assert.equal(await dialog.locator('.ledger-lines379 tbody tr').count(),4);
  assert(await pager.getByRole('button',{name:'Next'}).isDisabled());await pager.getByRole('button',{name:'Previous'}).click();
  await search.fill('Extra 10');
  const nextAccount=dialog.getByRole('button',{name:'T10 · Extra 10 (USD)',exact:true});
  assert(await nextAccount.evaluate(b=>{const r=b.getBoundingClientRect(),hit=b.getRootNode().elementFromPoint(r.x+r.width/2,r.y+r.height/2);return hit===b||b.contains(hit)}),'Suggestions above summary must receive pointer clicks');
  await nextAccount.click();
  const tab=code=>dialog.getByRole('button',{name:code,exact:true});
  assert.equal(await tab('TEST').count(),0,'The oldest open ledger is evicted');
  assert.equal(await dialog.locator('.ledger-tabs379 span').count(),10);
  assert.equal(await tab('T10').getAttribute('aria-pressed'),'true');
  assert(await dialog.locator('.ledger-placeholder379').isVisible());
  await search.fill('Extra 1');await dialog.getByRole('button',{name:'T1 · Extra 1 (USD)',exact:true}).click();
  assert.equal(await dialog.locator('.ledger-tabs379 span').count(),10,'Opening an existing ledger never evicts another');
  await tab('T10').click();await dialog.getByText('Final payment',{exact:true}).waitFor();
  const before=calls.length;await dialog.getByRole('button',{name:'Refresh',exact:true}).click();
  await page.waitForFunction(()=>!document.querySelector('#desktopStatusDock').shadowRoot.querySelector('.watch-dialog select').disabled);
  await dialog.getByText('Final payment',{exact:true}).waitFor();
  for(let i=0;i<20&&calls.length<before+10;i++)await page.waitForTimeout(50);
  assert.equal(calls.length,before+10);
  await dialog.getByRole('button',{name:'Close ledger T9',exact:true}).click();
  await closeFloating(dialog);await tool('Account ledger').click();assert.equal(await dialog.locator('.ledger-tabs379 span').count(),9);await closeFloating(dialog);
  await tool('Reconciliation differences').click();await dialog.getByText('Awaiting statement').waitFor();
  const recMonth=dialog.getByLabel('Reconciliation month');await recMonth.selectOption('2025-04');
  await dialog.getByText('Fixture bank').waitFor();await dialog.getByText('20.00',{exact:true}).waitFor();
  await recMonth.selectOption('2026-11');await dialog.getByText('Awaiting statement').waitFor();await closeFloating(dialog);
  {await tool('Foreign account rates').click();assert.equal(await dialog.locator('header [data-edit],header [data-refresh],header .close').count(),3);await closeFloating(dialog);}
  await tool('Company calendar').click();
  const calendar=page.getByRole('dialog',{name:'Company calendar',exact:true}),form=page.locator('dialog.hr-dialog14306[open]');
  await calendar.locator('[data-cal-add] + button').waitFor();
  assert.equal(await calendar.locator('[data-cal-add] + button').textContent(),'×');
  for(const [selector,type] of [['[data-cal-add]','occasion'],['[data-cal-holiday]','holiday']]){
   await calendar.locator(selector).click();await form.locator('[name=title]').fill('Fixture '+type);
   await form.getByRole('button',{name:'Save',exact:true}).click();await form.waitFor({state:'hidden'});
   assert.equal(saved.at(-1).data.type,type);
  }
  await calendar.locator('[data-cal-add]').click();await dismiss(form);await calendar.waitFor();
  await page.mouse.click(3,3);assert(await calendar.isVisible());await calendar.getByRole('button',{name:'Close',exact:true}).first().click();await calendar.waitFor({state:'hidden'});
  const bell=page.locator('#upcomingBell101');
  await bell.click();const notice=page.locator('#headerNotices104');
  await notice.waitFor();await dismiss(notice);
  await page.evaluate(()=>offline14239.open());await dismiss(page.locator('#syncSummary143162'));
  await page.setViewportSize({width:1024,height:768});
  const last=await tool('Account ledger').boundingBox(),task=await dock.locator('.tasks').boundingBox();
  assert.ok(last.y+last.height<=task.y,'Five shortcuts must fit above the task controls');
  assert.equal(await page.evaluate(()=>hrCalendar14306.state.rows.filter(r=>r.id.startsWith('fixture-')).length),2);
  await page.evaluate(()=>{window.dispatchEvent(new Event('focus'));window.dispatchEvent(new Event('local-work14333'));});
  assert(calls.length>=before+10);
  await tool('Account ledger').click();
  await tab('T1').click();await period.selectOption('2026-11');
  await dialog.getByRole('columnheader',{name:'Running balance'}).waitFor();
  assert.equal(await dialog.locator('.ledger-lines379 tbody tr').count(),103);
  await dialog.getByRole('button',{name:'Open in editor'}).click();
  const signers=page.locator('#reportSignatories275');await signers.locator('[name=person0]').fill('Fixture signer');
  await page.locator('.ui-overlay108').last().getByRole('button',{name:'Open report',exact:true}).click();
  await page.getByRole('button',{name:'Add new tab',exact:true}).click();
  const frame=page.frameLocator('#docFrame105');await frame.getByText(/^Fixture signer$/i).first().waitFor();
  const reportRows=frame.locator('tbody tr').filter({hasText:/MULTI-/});
  assert.equal(await reportRows.count(),107,'Every posting from both ledger screen pages reaches the editor');
  assert.equal(await reportRows.first().locator('td').nth(2).textContent(),'Kitchen supplies invoice K12');
  assert.equal(await reportRows.last().locator('td').nth(2).textContent(),'Vendor delivery fee');
  assert.equal(await reportRows.last().locator('td').last().textContent(),'107.00');
  for(const name of ['Opening balance','Total debit','Total credit','Closing balance','Running balance'])await frame.getByText(new RegExp('^'+name+'$','i')).first().waitFor();
  await page.evaluate(()=>{void documentWorkspace105.action('export')});
  const downloadBox=page.locator('.document-download14313');
  await downloadBox.locator('[name=downloadFormat]').selectOption('pdf');
  await downloadBox.locator('[name=encryptDownload]').uncheck();
  const downloaded=page.waitForEvent('download',{timeout:60000});
  await downloadBox.getByRole('button',{name:'Download',exact:true}).click();
  const pdf=await downloaded,stream=await pdf.createReadStream(),chunks=[];
  for await(const chunk of stream)chunks.push(chunk);
  const bytes=Buffer.concat(chunks).toString('latin1');
  assert(bytes.startsWith('%PDF-')&&bytes.match(/\/Type \/Page\b/g).length>1,'Downloaded ledger is a multi-page PDF');
  console.log('PASS ledger search, ten persistent FIFO tabs, visible suggestions, signed balances, row highlighting, refresh all, historical reconciliation, header controls and calendar dismissal');
 }finally{await f.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
