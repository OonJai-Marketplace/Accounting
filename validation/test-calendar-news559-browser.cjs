const assert=require('node:assert/strict'),create=require('./phase0-browser-fixture.cjs');
(async()=>{const f=await create();try{
 const {page,login}=await f.open();await login();await page.waitForFunction(()=>startup14257.interactive);
 assert.equal(await page.locator('#nav-module-local-events').count(),0);assert.equal(await page.locator('#nav-module-hr button[onclick*="hr-calendar"]').count(),0);
 const current=await page.locator('.tab-content.active').getAttribute('id');
 await page.getByRole('button',{name:'Company calendar',exact:true}).click();
 const rail=page.locator('dialog.rail-calendar379[open]');await rail.getByRole('button',{name:'Manage Holidays'}).click();
 let manage=page.locator('dialog.holiday-manager559[open]');await manage.getByRole('button',{name:'Add Annual Holiday'}).click();
 let editor=page.locator('dialog.hr-dialog14306[open]').last();await editor.locator('[name=title]').fill('Fixture annual');
 await editor.locator('[name=kind]').selectOption('movable');assert(await editor.locator('[name=annualMonth]').isDisabled());await editor.getByRole('button',{name:'Cancel'}).click();
 await manage.waitFor({state:'visible'});await manage.getByRole('button',{name:'Close',exact:true}).last().click();
 await rail.getByRole('button',{name:'Close',exact:true}).click();assert.equal(await page.locator('.tab-content.active').getAttribute('id'),current);
 await page.locator('#upcomingBell101').click();await page.locator('[data-news-inbox559]').click();
 const news=page.locator('dialog.hr-news-dialog14309[open]');await news.waitFor({state:'visible'});await news.getByRole('button',{name:/Community & Marketing/}).click();
 assert.equal(await page.locator('.tab-content.active').getAttribute('id'),current);
 console.log('PASS floating calendar, annual holiday manager, movable editor, News bell popup and no sidebar navigation');
}finally{await f.close()}})().catch(e=>{console.error(e);process.exitCode=1});
