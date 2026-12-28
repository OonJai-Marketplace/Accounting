const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('src/bookkeeping/journal/durable-journal14385.js','utf8');
const draft=fs.readFileSync('src/subusers/entries/drafts1427.js','utf8');
const context={
 window:{},
 JournalModule:{entries:[{id:'A',cashSlipRef:'S2611-04'},{id:'B'}],editingEntryId:null},
 editing:null,
 document:{querySelector:()=>null,getElementById:()=>({value:'Memo with receipt 1104'})},
 collectLiveJournalGroups:()=>({errors:[],differences:[],grouped:{'2026-12-28':{lines:[{account:{id:'cash'},currency:'LAK',debit:100},{account:{id:'expense'},currency:'LAK',credit:100}]}}}),
 PeriodReview:{status:()=>'open'},ApplicationSettings:{accounting:{journalPrefix:'OJM'}},
 businessInitials:()=>'OJM'
};
vm.createContext(context);
vm.runInContext(source.slice(source.indexOf('function existingSlip()'),source.indexOf('async function completedPayloads518')),context);
vm.runInContext(draft.slice(draft.indexOf('function migrateJournalDocumentFields('),draft.indexOf('function read(id)')),context);
assert.equal(context.payloads()[0].p_cash_slip_ref,undefined);
assert.equal(context.payloads()[0].p_memo,'Memo with receipt 1104');
context.JournalModule.editingEntryId='A';assert.equal(context.payloads()[0].p_cash_slip_ref,'S2611-04');
context.editing={id:'A',expected:{cashSlipRef:'S2610-09'}};assert.equal(context.payloads()[0].p_cash_slip_ref,'S2610-09');
context.JournalModule.editingEntryId='B';assert.equal(context.payloads()[0].p_cash_slip_ref,undefined);
context.JournalModule.editingEntryId=null;assert.equal(context.payloads()[0].p_cash_slip_ref,undefined);
const fields={'#jeGeneralMemo':'Purchase','#journalDocumentRef':'OJM26-VA1204','#jeVoucher14299':'uuid'};
const entry={panel:'journal',fields};
context.migrateJournalDocumentFields(entry);
assert.deepEqual(fields,{'#jeGeneralMemo':'Purchase · OJM26-VA1204'});
context.migrateJournalDocumentFields(entry);assert.equal(fields['#jeGeneralMemo'],'Purchase · OJM26-VA1204');
assert(!source.includes("getElementById('jeVoucher14299')"));
assert(source.includes('voucher:options.voucher||null'),'pending and imported jobs retain the legacy voucher field');
assert(source.includes('p_cash_slip_ref?{cashSlipRef:'),'queued monthly slip payloads remain readable');
const html=fs.readFileSync('desktop.html','utf8');
assert(html.includes('id="journalRateKind536"'));assert(!html.includes('id="journalDocumentRef"'));
console.log('PASS new posting without links, existing slip retention in edits, old draft memo recovery and legacy queue compatibility.');
