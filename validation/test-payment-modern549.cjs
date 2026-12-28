const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const dom=new JSDOM('<main contenteditable="true"></main>',{runScripts:'outside-only'}),w=dom.window;
w.eval(fs.readFileSync('src/reports/vouchers/receipt-workflow245.js','utf8'));
const R=w.Receipt245,root=w.document.querySelector('main');
for(const type of ['voucher','receipt','invoice']){
 root.innerHTML=R.html({type,number:'OJM27-VA0101',date:'2027-01-01',displayDate:'01/01/2027',currency:'LAK',paymentMethod:'Credit',party:'Ryan',reference:'Personal account',rows:[{description:'Office supplies',reference:'1',amount:'150000'},{description:'Transport',reference:'1',amount:'50000'}]});
 R.upgradeLayout(root);R.syncFields(root,{documentType:type,currency:'LAK',paymentMethod:'Credit'},200000);
 assert.equal(root.querySelector('img').alt,'Oon Jai tree logo');assert(root.querySelector('img').src.startsWith('data:image/png;base64,'));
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
 assert.equal(root.querySelectorAll('tbody tr').length,4);
 assert.equal(root.querySelector('thead th').style.backgroundColor,'transparent');
 assert.equal(root.querySelector('[data-receipt-choice249="paymentMethod:Credit"]').dataset.checked250,'true');
}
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
const source=fs.readFileSync('src/documents/editor/document-editor-v105.js','utf8');
assert(source.includes('readPaymentDate549()'));assert(source.includes("modern?window.Receipt245.paymentFooter549"));
const settings=fs.readFileSync('src/reports/vouchers/vouchers14299.js','utf8');
assert(settings.includes("paymentModern549:true,headerImage:'',footerImage:''"));
root.innerHTML=R.html({type:'voucher',number:'OJM27-VA0101',displayDate:'01/01/2027',currency:'LAK',paymentMethod:'Cash',party:'Ryan',reference:'Personal account',rows:[{description:'Office supplies',reference:'1',amount:'150000'},{description:'Transport',reference:'1',amount:'50000'}]});
fs.writeFileSync('/tmp/modern549.html','<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;background:#ddd;color:#21382d;font:10pt Arial;line-height:1.15}.page{width:210mm;height:297mm;background:white;position:relative;padding:12mm 14mm;}table{border-collapse:collapse;margin:8pt 0}th{background:#e1eee2;color:#174f3d}footer{position:absolute;bottom:12mm;left:14mm;right:14mm}</style><div class="page">'+root.innerHTML+'<footer>'+R.paymentFooter549+'</footer></div>');
console.log('PASS modern forms, credit semantics, editable date and amount, automatic totals, protected sequence, row expansion, signatures and footer.');
