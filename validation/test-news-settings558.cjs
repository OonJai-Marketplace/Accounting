const assert=require('node:assert/strict'),create=require('./phase0-browser-fixture.cjs');
(async()=>{const f=await create();try {
 const {page,login}=await f.open();await login();
 await page.waitForFunction(()=>startup14257.interactive);
 const record={id:true,version:3,data:{chatgptAccountEmail:'news@example.org',googleSheets143129:{accountEmail228:'drive@example.org'}}};
 let reads=0,writes=0;
 await page.route('**/rest/v1/budget_settings14313?*',async r=>{
   if(r.request().method()==='PATCH'){writes++;Object.assign(record,r.request().postDataJSON());return r.fulfill({json:[record]});}
   reads++;return r.fulfill({json:record});
 });
 await page.route('**/rest/v1/rpc/accounting_auto_archive_status',r=>r.fulfill({json:{authorized:true,google_token_current:true,google_email:'news@example.org',enabled:true}}));
 assert.equal(await page.locator('#nav-module-local-events button').count(),2);
 assert.equal(await page.locator('#local-events-account').count(),0);
 await page.evaluate(()=>{switchTab('settings-accounting');settingsStack143176.open('google')});
 const host=page.locator('#googleSheets143129 #newsSheetsSettings143558');
 await host.locator('[name=chatgptAccountEmail]').waitFor({state:'visible'});
 assert.equal(await host.locator('[name=chatgptAccountEmail]').inputValue(),'news@example.org');
 await page.waitForFunction(()=>document.querySelector('[data-archive-status]')?.textContent.includes('Google connected:'));
 assert.equal(await page.locator('#googleSheets143129 [data-receipt-email228]').inputValue(),'drive@example.org');
 await host.locator('[name=chatgptAccountEmail]').fill('next@example.org');
 await host.getByRole('button',{name:'Save Default Account'}).click();
 await host.getByText('Default ChatGPT account saved for the company.').waitFor();
 assert.equal(writes,1);assert.equal(record.data.chatgptAccountEmail,'next@example.org');assert.equal(record.data.googleSheets143129.accountEmail228,'drive@example.org');
 await page.evaluate(()=>settingsStack143176.open('accounting'));await host.waitFor({state:'hidden'});
 await page.evaluate(()=>settingsStack143176.open('google'));await host.waitFor({state:'visible'});
 assert.equal(await host.locator('[name=chatgptAccountEmail]').inputValue(),'next@example.org');
 await page.evaluate(()=>switchTab('local-events'));await host.waitFor({state:'hidden'});
 await page.evaluate(()=>switchTab('local-events-account'));await host.waitFor({state:'visible'});
 assert.equal(await page.locator('#newsSheetsSettings143558').count(),1);
 console.log('PASS relocated configuration, original receipt settings preserved, shared email save, connection display, navigation and legacy redirect');
 }finally{await f.close()}})().catch(e=>{console.error(e);process.exitCode=1});
