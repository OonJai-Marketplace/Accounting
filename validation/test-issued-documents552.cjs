const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const dom=new JSDOM('<!doctype html><body><section id="document-editor105" class="active"></section></body>',{runScripts:'outside-only'});
const w=dom.window;w.liveProfile={id:'admin',role:'admin',status:'active'};w.parseAppNumber=v=>Number(v.replace(/,/g,''));w.formatAppDate=d=>d;
let requestList=[],document=null,version=0,currentId='ref-1',fail=false,flushes=0;
w.documentWorkspace105={flush:async()=>{flushes++}};
w.ojmDb={rpc:async(name,args)=>{
 if(name==='payment_save552'){requestList.push(JSON.parse(JSON.stringify(args)));if(fail)return {error:{message:'network error'}};document=args.p_document;version++;return {data:{id:currentId,number:'OJM27-VA0101',version:1,detailVersion552:version}};}
 if(name==='payment_confirm552')return {data:args.p_detail_version===version};
 throw Error('unexpected RPC '+name);
},from:()=>{throw Error('No background table in fixture')}};
for(const f of ['src/reports/vouchers/receipt-workflow245.js','src/reports/vouchers/payment-number-store.js','src/reports/vouchers/vouchers14299.js'])w.eval(fs.readFileSync(f,'utf8'));
(async()=>{
 const R=w.Receipt245,api=w.vouchers14299;
 const model={html:R.html({type:'voucher',number:'OJM27-VA0101',date:'2027-01-01',displayDate:'2027-01-01',currency:'LAK',party:'Ryan',rows:[{description:'Private details',reference:'1',amount:'12'}]}),settings:{paymentModern549:true},voucher14299:{kind:'E',documentType:'voucher',date:'2027-01-01',currency:'LAK',requestKey:'key'}};
 fail=true;await assert.rejects(api.saveEditor(model),/network error/);
 assert.equal(requestList.length,1);assert.equal(model.voucher14299.id,undefined);assert(flushes>0);assert(model.voucher14299.issueRequest552);
 fail=false;let row=await api.saveEditor(model);assert.equal(row.number,'OJM27-VA0101');
 assert.deepEqual(requestList[0],requestList[1]);assert.equal(requestList[1].p_id,null);
 assert.match(document.html,/Private details/);assert(!document.html.includes('data:image/webp;base64'));assert(document.html.includes('data-payment-art551'));
 const restored=R.restoreDocument552(document.html,row.number);assert.match(restored,/OJM27-VA0101/);assert(restored.includes('data:image/webp;base64,'));
 model.html=model.html.replace('Private details','Updated details');await api.saveEditor(model);assert.equal(requestList.at(-1).p_id,currentId);assert.equal(requestList.at(-1).p_expected_version,1);assert(document.html.includes('Updated details'));
 assert.equal(await api.confirmDetails552(currentId,2),true);
 const previous=requestList.length;await assert.rejects(api.saveEditor({...model,voucher14299:{...model.voucher14299,kind:'H'}}),/Handwritten forms are retired/);assert.equal(requestList.length,previous);
 const old={id:'historic',number:'OJM26-RA1104',journal_entry_id:'old',data:{documentType:'receipt'}};
 Object.assign(api.state,{actor:'admin',client:w.ojmDb,rows:[old]});
 const td=w.document.createElement('td');api.appendJournalDocuments(td,{dbEntryId:'old'},api.journalReferences(true));assert.match(td.textContent,/Receipt OJM26-RA1104/);assert.equal(td.children.length,0);
 const source=fs.readFileSync('src/reports/vouchers/vouchers14299.js','utf8'),editor=fs.readFileSync('src/documents/editor/document-editor-v105.js','utf8');
 assert(!source.includes('cashSlipCreate277'));assert(!source.includes('documentStatus'));assert(!source.includes('documentClass'));assert(!editor.includes('Create blank forms'));
 assert(source.includes("['issued','linked'].includes(v.status)"));assert(editor.includes('confirmDetails552(meta.id,meta.detailVersion552)'));assert(editor.includes('return await saveVoucher14299()'));
 console.log('PASS atomic issuance retry, private compact details, saved edits, output confirmation, retired handwritten mode, and unchanged plain-text historical journal references.');dom.window.close();
})().catch(e=>{console.error(e);dom.window.close();process.exitCode=1});
