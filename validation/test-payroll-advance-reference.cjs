const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const fixture=require('./payroll-lifecycle-fixture277.cjs');

const dom=new JSDOM(fixture.html,{url:'https://fixture.test',runScripts:'dangerously',pretendToBeVisual:true});
const w=dom.window;
w.eval('('+fixture.baseSetup.toString()+')();('+fixture.setup.toString()+')();');
fixture.scripts().forEach(script=>w.eval(script));
const tick=()=>new Promise(resolve=>setTimeout(resolve,40));
async function close(){
 const save=[...w.document.querySelectorAll('#payroll-entries button')].find(button=>button.textContent.trim()==='Save & Close Payroll');
 assert(save,'Save & Close Payroll button');save.click();await tick();
 const confirm=[...w.document.querySelectorAll('.ui-overlay108 button')].find(button=>button.textContent.trim()==='Confirm');
 if(confirm){confirm.click();await tick();}
}
(async()=>{
 await tick();
 const input=w.Work82.run.rows[0].input;
 input.advance=500000;
 input.absentDays=1;
 input.penalty=10000;
 assert.equal(input.note||'','');
 await close();
 assert.equal(w.Work82.run.status,'finalized','cash advance, unpaid absence and manual adjustment close without a deduction reference');
 assert.equal(w.Work82.runs[0].data.rows[0].input.advance,500000,'advance remains in the saved payroll');
 assert.equal(w.Work82.runs[0].data.rows[0].input.absentDays,1,'unpaid absence remains in the saved payroll');
 assert.equal(w.Work82.runs[0].data.rows[0].input.penalty,10000,'manual adjustment remains in the saved payroll');
 console.log('PASS: Save & Close accepts cash advance, unpaid absence and manual adjustment without a mandatory reference.');
 w.close();
})().catch(error=>{console.error(error);console.error(w.document.getElementById('qa-status')?.textContent);w.close();process.exitCode=1;});
