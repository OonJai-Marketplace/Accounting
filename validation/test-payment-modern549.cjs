const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const dom=new JSDOM('<main contenteditable="true"></main>',{runScripts:'outside-only'}),w=dom.window;
w.eval(fs.readFileSync('src/reports/vouchers/receipt-workflow245.js','utf8'));
const R=w.Receipt245,root=w.document.querySelector('main');
for(const type of ['voucher','receipt','invoice']){
 root.innerHTML=R.html({type,number:'OJM27-VA0101',date:'2027-01-01',displayDate:'01/01/2027',currency:'LAK',paymentMethod:'Credit',party:'Ryan',reference:'Personal account',rows:[{description:'Office supplies',reference:'1',amount:'150000'},{description:'Transport',reference:'1',amount:'50000'}]});
 R.upgradeLayout(root);R.syncFields(root,{documentType:type,currency:'LAK',paymentMethod:'Credit'},200000);
 assert.equal(root.querySelector('img').alt,'Oon Jai tree logo');assert(root.querySelector('img').src.startsWith('data:image/webp;base64,'));
 assert.equal(root.querySelector('img').style.width,'19.8mm');assert.equal(root.querySelector('img').parentElement.style.display,'flex');
 assert.equal(Buffer.from(root.querySelector('img').src.split(',')[1],'base64').length,27798);
 const partyDate=root.querySelector('[data-voucher-date14299]').parentElement.parentElement;assert.equal(partyDate.firstElementChild.querySelector('strong').textContent,type==='invoice'?'Bill to':type==='receipt'?'Received from':'Pay to');assert.equal(partyDate.children.length,3);assert.equal(partyDate.children[1].querySelector('strong').textContent,'Reference');assert.equal(partyDate.lastElementChild.querySelector('strong').textContent,'Date:');assert.equal(partyDate.style.display,'flex');
 const date=root.querySelector('[data-voucher-date14299]');assert.notEqual(date.getAttribute('contenteditable'),'false');
 for(const c of root.querySelectorAll('tbody tr td:last-child'))assert.notEqual(c.getAttribute('contenteditable'),'false');
 assert.equal(root.querySelector('[data-voucher-total14298]').textContent,'200,000');
 assert.match(root.querySelector('[data-receipt-field245="words"]').textContent,/Two hundred thousand Lao kip/);
 assert.equal(root.querySelector('[data-receipt-field245="receive-role"]').textContent,'Acknowledged by');
 assert.equal(root.querySelector('[data-receipt-field245="release-role"]').textContent,type==='invoice'?'Issued by':'Authorized by');
 assert.equal(root.querySelector('[data-receipt-field245="prepare-role"]'),null);
 assert.equal(root.querySelector('[data-receipt-field245="signatures"]').children.length,2);
 R.syncFields(root,{documentType:type,currency:'LAK',paymentMethod:'Cash'},200000);
 assert.equal(root.querySelector('[data-receipt-field245="release-role"]').textContent,type==='invoice'?'Issued by':'Paid by');
 assert.equal(root.querySelector('[data-receipt-field245="receive-role"]').textContent,type==='invoice'?'Acknowledged by':'Received by');
 R.syncFields(root,{documentType:type,currency:'LAK',paymentMethod:'Credit'},200000);
 assert.equal(root.querySelector('[data-voucher-number14299]').getAttribute('contenteditable'),'false');
 assert.equal(root.querySelectorAll('tbody tr').length,2);
 assert.equal(root.querySelector('thead th').style.backgroundColor,'transparent');
 assert.equal(root.querySelector('[data-receipt-choice249="paymentMethod:Credit"]').dataset.checked250,'true');
}
// Preserve the exact decimal amount and currency; make long amounts wrap at
// their first-line baseline in every payment document, including saved forms.
for(const type of ['receipt','voucher','invoice']){
 root.innerHTML=R.html({type,number:'sample',date:'2026-12-29',currency:'LAK',rows:[{description:'Decimal amount',amount:'324093.30'}]});
 const words=root.querySelector('[data-receipt-field245="words"]'),label=words.previousElementSibling;
 assert.equal(root.querySelector('[data-voucher-total14298]').textContent,'324,093.30');
 assert.equal(root.querySelector('tbody td:last-child').textContent,'324,093.30');
 assert.equal(words.textContent,'Three hundred twenty-four thousand ninety-three point three zero Lao kip');
 assert.equal(words.parentElement.style.alignItems,'baseline');
 assert.equal(parseFloat(words.style.minWidth),0);
 assert.equal(words.style.whiteSpace,'normal');
 assert.equal(words.style.overflowWrap,'anywhere');
 assert.equal(words.style.lineHeight,label.style.lineHeight);
 // Simulate reopening a previously saved document with the old alignment.
 words.parentElement.style.alignItems='end';words.style.minHeight='5mm';words.style.minWidth='';
 R.upgradeLayout(root);R.syncFields(root,{documentType:type,currency:'LAK',paymentMethod:'Cash'},324093.30);
 assert.equal(words.parentElement.style.alignItems,'baseline');assert.equal(parseFloat(words.style.minHeight),0);assert.equal(parseFloat(words.style.minWidth),0);
 assert.equal(words.textContent,'Three hundred twenty-four thousand ninety-three point three zero Lao kip');
 const restored=w.document.createElement('div');restored.innerHTML=R.restoreDocument552(R.packDocument552(root.innerHTML),'sample');
 assert.equal(restored.querySelector('[data-receipt-field245="words"]').textContent,words.textContent);
}
assert.equal(R.amountWords(0.05,'LAK'),'Zero point zero five Lao kip');
assert.equal(R.amountWords(42.09,'LAK'),'Forty-two point zero nine Lao kip');
assert.equal(R.amountWords(42.30,'USD'),'Forty-two US dollars and thirty cents');
assert.equal(R.amountWords(42.30,'THB'),'Forty-two baht and thirty satang');
assert.equal(R.amountWords(200000,'LAK'),'Two hundred thousand Lao kip');
assert.equal(R.fmt(324093.3,'LAK'),'324,093.30');
assert.equal(R.fmt(324093.05,'LAK'),'324,093.05');
// Upgrade an unused old three-party form without rewriting completed signatory names.
for(const type of ['voucher','receipt','invoice']){
 root.innerHTML=R.html({type,number:'sample',date:'2027-01-01'});
 const pair=root.querySelector('[data-receipt-field245="signatures"]');
 pair.insertAdjacentHTML('afterbegin','<div><div data-receipt-field245="preparer"><br></div><p data-receipt-field245="prepare-role">Prepared by</p></div>');
 pair.querySelector('[data-receipt-field245="release-role"]').textContent='Verified by';
 const old=pair.outerHTML;
 R.upgradeLayout(root);
 assert.equal(pair.children.length,2);
 assert.equal(pair.querySelector('[data-receipt-field245="release-role"]').textContent,type==='invoice'?'Issued by':'Paid by');
 pair.outerHTML=old;
 const existing=root.querySelector('[data-receipt-field245="signatures"]');
 existing.querySelector('[data-receipt-field245="preparer"]').textContent='Named preparer';
 R.upgradeLayout(root);assert.equal(existing.children.length,3);
}
assert.equal((R.html({type:'voucher',rows:Array(9).fill({amount:'1'})}).match(/<tr style="height:7mm"/g)||[]).length,9);
assert.match(R.paymentFooter549,/Vientiane, Lao PDR/);
root.innerHTML='<div data-payment-modern549="1"><div><img alt="Oon Jai tree logo"></div><div><div>INVOICE</div><p><strong data-voucher-number14299="1">OLD-12</strong></p></div></div><p><strong>Date:</strong><span data-voucher-date14299="1">2027-02-05</span></p><p><strong>Bill to</strong><span>Ryan</span></p><p>Keep reference</p>';
R.upgradeHeader551(root);
assert.equal(root.querySelector('img').alt,'Oon Jai tree logo');assert.equal(root.querySelector('[data-voucher-number14299]').textContent,'OLD-12');assert.equal(root.querySelector('[data-voucher-date14299]').parentElement.parentElement.firstElementChild.textContent,'Bill toRyan');assert.match(root.textContent,/Keep reference/);
const source=fs.readFileSync('src/documents/editor/document-editor-v105.js','utf8');
assert(source.includes('readPaymentDate549()'));
const install=source.slice(source.indexOf('function installPaymentDatePickers551'),source.indexOf('function readPaymentDate549'));
w.model={voucher14299:{kind:'E',date:'2027-02-05'}};w.docCan1434=()=>true;w.readPaymentDate549=()=>true;w.formatAppDate=d=>d;let changes=0;w.changed=()=>changes++;
w.eval(install+';window.installPaymentDatePickers551=installPaymentDatePickers551;');
w.installPaymentDatePickers551(root);
let picker=root.querySelector('.payment-date-picker551 input[type=date]');assert(picker);assert.equal(picker.value,'2027-02-05');assert.equal(picker.getAttribute('aria-label'),'Choose document date');
picker.value='2027-03-01';picker.dispatchEvent(new w.Event('change',{bubbles:true}));assert.equal(w.model.voucher14299.date,'2027-03-01');assert.equal(root.querySelector('[data-voucher-date14299]').textContent,'2027-03-01');assert.equal(changes,1);
w.installPaymentDatePickers551(root);assert.equal(root.querySelectorAll('.payment-date-picker551').length,1);
picker=root.querySelector('.payment-date-picker551 input');picker.value='';picker.dispatchEvent(new w.Event('change'));
const prompt=picker.parentElement.querySelector('span');assert.equal(prompt.textContent,'Select date');assert.equal(prompt.hidden,false);
picker.value='2027-03-02';picker.dispatchEvent(new w.Event('change'));assert.equal(prompt.hidden,true);
assert(source.includes("pages.querySelectorAll('.image-handle109,.payment-date-picker551,.payment-row-controls560,.payment-role-picker560')"));assert(source.includes("out.querySelectorAll('.payment-date-picker551,.payment-row-controls560,.payment-role-picker560')"));
assert(source.includes("modern?window.Receipt245.paymentFooter549"));
const settings=fs.readFileSync('src/reports/vouchers/vouchers14299.js','utf8');
assert(settings.includes("paymentModern549:true,headerImage:'',footerImage:''"));
root.innerHTML=R.html({type:'voucher',number:'OJM27-VA0101',displayDate:'01/01/2027',currency:'LAK',paymentMethod:'Cash',party:'Ryan',reference:'Personal account',rows:[{description:'Office supplies',reference:'1',amount:'150000'},{description:'Transport',reference:'1',amount:'50000'}]});
fs.writeFileSync('/tmp/modern549.html','<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;background:#ddd;color:#21382d;font:10pt Arial;line-height:1.15}.page{width:210mm;height:297mm;background:white;position:relative;padding:12mm 14mm;}table{border-collapse:collapse;margin:8pt 0}th{background:#e1eee2;color:#174f3d}footer{position:absolute;bottom:12mm;left:14mm;right:14mm}</style><div class="page">'+root.innerHTML+'<footer>'+R.paymentFooter549+'</footer></div>');
console.log('PASS modern forms, credit semantics, editable date and amount, automatic totals, protected sequence, row expansion, signatures and footer.');
// Editing the party mirrors only the correct signature while preserving manual
// overrides, including an intentionally blank signature and reopened drafts.
for(const [type,key,roleKey] of [['receipt','releaser','release-role'],['voucher','receiver','receive-role'],['invoice','receiver','receive-role']]){
 const meta={kind:'E',documentType:type,currency:'LAK',paymentMethod:'Bank transfer'};
 root.innerHTML=R.html({type,number:'sample',date:'2026-12-29'});
 const party=root.querySelector('[data-voucher-date14299]').parentElement.parentElement.firstElementChild.querySelector('span');
 const signature=root.querySelector('[data-receipt-field245="'+key+'"]');
 const other=root.querySelector('[data-receipt-field245="'+(key==='receiver'?'releaser':'receiver')+'"]');
 const role=root.querySelector('[data-receipt-field245="'+roleKey+'"]');
 const defaultRole=role.textContent;
 const editParty=value=>{party.textContent=value;R.syncPartyName565(root,meta,party.firstChild||party);R.syncFields(root,meta,0);};
 other.textContent='Independent signatory';
 editParty('Santos Cabbigat');assert.equal(signature.textContent,'Santos Cabbigat');assert.equal(other.textContent,'Independent signatory');
 editParty('Santos Cabbigat Jr.');assert.equal(signature.textContent,'Santos Cabbigat Jr.');
 editParty('');assert.equal(signature.textContent,'');
 editParty('Santos Cabbigat');assert.equal(signature.textContent,'Santos Cabbigat');
 role.textContent='Verified by';role.setAttribute('data-payment-role-custom560','1');R.syncFields(root,meta,0);
 assert.equal(signature.textContent,'');assert.equal(other.textContent,'Independent signatory');
 role.textContent=defaultRole;role.removeAttribute('data-payment-role-custom560');R.syncFields(root,meta,0);
 assert.equal(signature.textContent,'Santos Cabbigat');
 signature.textContent='Different person';R.syncPartyName565(root,meta,signature.firstChild);
 editParty('Other counterparty');assert.equal(signature.textContent,'Different person');
 signature.textContent='';R.syncPartyName565(root,meta,signature);
 editParty('Another counterparty');assert.equal(signature.textContent,'');
 const restored=w.document.createElement('div');restored.innerHTML=R.restoreDocument552(R.packDocument552(root.innerHTML),'sample');
 const restoredSig=restored.querySelector('[data-receipt-field245="'+key+'"]');
 const restoredParty=restored.querySelector('[data-voucher-date14299]').parentElement.parentElement.firstElementChild.querySelector('span');
 restoredParty.textContent='Reopened edit';R.syncPartyName565(restored,meta,restoredParty);
 assert.equal(restoredSig.dataset.paymentPartyName565,'manual');assert.equal(restoredSig.textContent,'');
 // Older saved name without metadata is never overwritten.
 restoredSig.removeAttribute('data-payment-party-name565');restoredSig.textContent='Previously saved name';
 R.syncPartyName565(restored,meta,restoredParty);assert.equal(restoredSig.textContent,'Previously saved name');
}
assert(source.includes("'data-payment-party-name565'"));
assert(source.includes('Receipt245.syncPartyName565(root,model.voucher14299,n)'));
console.log('PASS payment counterparty autofill, live edits, manual overrides, role changes and saved data.');
