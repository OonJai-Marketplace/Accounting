const assert=require('node:assert/strict');
require('../src/bookkeeping/journal/completion-core258.js');
const G=globalThis.JournalCompletion258;
const account=(code,currency,type,technical=false)=>({id:code,code,name:code,currency,baseType:type,isTechnical:technical,isPosting:true,active:true});
const chart=[account('1041','USD','ASSET'),account('1040','LAK','ASSET'),account('9011','USD','SYSTEM',true),account('9010','LAK','SYSTEM',true),account('5419','LAK','EXPENSE')];
const book=22406.0302114804;
const source=[{account_id:'1041',debit:0,credit:650,line_memo:'USD exchanged'},
 {account_id:'1040',debit:14556750,credit:0,line_memo:'LAK received'}];
const input=rows=>({chart,rows,rates:{USD:22395},balances:{1041:{quantity:2000,rate:book}}});
function complete(rows){const result=G.complete(input(rows));assert.deepEqual(result.errors,[]);return result.rows;}
function check(rows){
 assert.equal(rows.length,5,'Two canceling actual-rate USD bridge rows are absent');
 const bridge=rows.filter(l=>l.account_id==='9011');assert.equal(bridge.length,1);
 assert.equal(bridge[0].debit,650);assert.equal(bridge[0].book_rate_lak,book);
 assert.equal(rows.find(l=>l.account_id==='5419').debit,7169.64);
 assert.equal(rows.find(l=>l.account_id==='9010').credit,14563919.64);
 assert.deepEqual(complete(rows),rows,'Generate remains idempotent');
}
check(complete(source));
// A saved draft from the older seven-line generator can be regenerated safely.
const old=[...source,
 {account_id:'9011',debit:650,credit:0,book_rate_lak:22395,fx_rate_lak:22395,generated:'output'},
 {account_id:'9011',debit:0,credit:650,book_rate_lak:22395,fx_rate_lak:22395,generated:'output'},
 {account_id:'9011',debit:650,credit:0,book_rate_lak:book,fx_rate_lak:book,generated:'output'},
 {account_id:'5419',debit:7169.64,credit:0,generated:'output'},
 {account_id:'9010',debit:0,credit:14563919.64,generated:'output'}];
check(complete(old));
console.log('PASS five-line USD to LAK exchange, carrying value, FX loss and old-draft regeneration.');
