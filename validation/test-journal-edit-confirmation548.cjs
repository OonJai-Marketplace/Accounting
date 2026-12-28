const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom'),{randomUUID}=require('node:crypto');
const dom=new JSDOM('<section id="journal" class="active"><section id="journalEntry98"><input id="jeTransDate" value="2026-12-28"><input id="jeGeneralMemo"><input id="jeMultipleDates" type="checkbox"><table><tbody id="jeLinesBody"><tr><td><input class="je-line-acc" value="Cash"><input class="je-line-memo" value="Test"><input class="je-line-dr" value="100"><input class="je-line-cr" data-currency="LAK"></td></tr><tr><td><input class="je-line-acc" value="Revenue"><input class="je-line-memo" value="Test"><input class="je-line-dr"><input class="je-line-cr" data-currency="LAK" value="100"></td></tr></tbody></table></section></section>',{runScripts:'outside-only',url:'https://accounting.example'});
const w=dom.window,doc=w.document;w.structuredClone=structuredClone;w.crypto.randomUUID=randomUUID;
const accounts=[{id:'a',name:'Cash',currency:'LAK'},{id:'b',name:'Revenue',currency:'LAK'}];
const oldRows=[{id:'OJM260431',dbEntryId:'journal-id',created_at:'2026-12-28T00:00:00Z',date:'2026-12-28',postingDate:'2026-12-28',generalMemo:'Original',memo:'Test',accountId:'a',currency:'LAK',debit:100,credit:0,fx_rate_lak:1,book_rate_lak:1},{id:'OJM260431',dbEntryId:'journal-id',created_at:'2026-12-28T00:00:00Z',date:'2026-12-28',postingDate:'2026-12-28',generalMemo:'Original',memo:'Test',accountId:'b',currency:'LAK',debit:0,credit:100,fx_rate_lak:1,book_rate_lak:1}];
let queue=[],mode='ok',cloud=null,rpcCalls=0,directReads=0,clears=0,renders=0,invalidated=0,notices=[],derivedChanged=false,hold=null,multiDate=false;
const canon=v=>JSON.stringify(v,(_k,value)=>value&&typeof value==='object'&&!Array.isArray(value)?Object.fromEntries(Object.keys(value).sort().map(k=>[k,value[k]])):value);
const query=(kind,payload)=>({kind,payload,setHeader(k,v){this.header=[k,v];return this;},select(){return this;},eq(){return this;},single(){return this;}});
Object.assign(w,{liveProfile:{id:'owner',role:'admin'},OJM_SUPABASE_URL:'https://db.example',ojmDb:{rpc:(name,payload)=>query(name,payload),from:()=>query('read')},
 JournalModule:{entries:structuredClone(oldRows),editingEntryId:null},AccountingStore:{accounts},ApplicationSettings:{accounting:{}},PeriodReview:{status:()=> 'open'},
 localFirst14333:{canonical:canon,mainLoad:()=>[],mainFinish(){},edit:async(_actor,_name,fn)=>{if(fn)queue=structuredClone(fn(structuredClone(queue)));return structuredClone(queue);}},
 offlineAudit143174:{initialize:async()=>{}},entryNumber14257:{prepareLocalHistory:async()=>{}},access113:{can:()=>true},businessInitials:()=> 'OJM',journalEditReason:()=> 'Edit',
 offline14239:{offline:()=>mode==='offline',canRefresh:()=>mode!=='offline',confirmConnection:async()=>{},request:async q=>{
  assert.deepEqual(q.header,['x-ojm-database-only','1']);
  if(q.kind==='read'){directReads++;if(mode==='readfail')return {error:{message:'Network lost'}};return {data:cloud};}
  assert.equal(q.kind,'change_journal14385');rpcCalls++;
  if(mode==='conflict')return {error:{code:'PT409',message:'Another session changed the journal'}};
  const v=q.payload.p_value;
  cloud={id:'journal-id',entry_no:'OJM260431',created_at:'2026-12-28T00:00:00Z',transaction_date:v.date,memo:v.memo,status:'posted',source:'manual',journal_lines:v.lines.map((l,i)=>({...l,line_no:i+1,base_debit:l.debit,base_credit:l.credit,accounts:accounts[i]}))};
  derivedChanged=true; // a revalidation after confirmation would now fail
  if(mode==='newer')doc.getElementById('jeGeneralMemo').value='New unsaved draft';
  return {data:{entry_id:q.payload.p_entry_id,request_key:q.payload.p_request_key,kind:'revise',entry_no:'OJM260431'}};
 }},
 collectLiveJournalGroups:()=>{if(derivedChanged)throw Error('Derived values changed after confirmation');return {errors:[],differences:[],grouped:{'2026-12-28':{lines:accounts.map((account,i)=>({account,currency:'LAK',memo:'Test',debit:i?0:100,credit:i?100:0,line_date:multiDate?(i?'2026-12-19':'2026-12-07'):'2026-12-28',fx_rate_lak:1,book_rate_lak:1}))}}};},
 loadEntryForEdit(id){w.JournalModule.editingEntryId=id;doc.getElementById('jeGeneralMemo').value='Edited description';},
 confirmEntryOverride(){throw Error('Unexpected legacy edit');},submitJournalEntry(){},voidLiveJournalEntry(){},confirmVoidTransaction(){},loadLiveProfile(){},
 clearJournalEntry(){clears++;w.JournalModule.editingEntryId=null;doc.getElementById('jeGeneralMemo').value='';},refreshAllTables(){renders++},renderJournalHistoryTable(){renders++},renderReopened67(){},
 preparedViews14340:{invalidate(){invalidated++}},workspaceViews14364:{invalidate(){}},yearWindow14333:{invalidateMemory(){}},showCenterStatus:t=>notices.push(t),showAppNotification:(t,m)=>notices.push(t+': '+m)});
(async()=>{
 const source=fs.readFileSync('src/bookkeeping/journal/journal-data-and-posting.js','utf8');
 w.eval(source.slice(source.indexOf('async function completeDirectForeignJournal518'),source.indexOf('\nsubmitJournalEntry =')));
 w.eval(fs.readFileSync('src/bookkeeping/journal/durable-journal14385.js','utf8'));
 await new Promise(r=>w.addEventListener('DOMContentLoaded',r,{once:true}));
 await w.loadEntryForEdit('OJM260431');await w.confirmEntryOverride();
 assert.equal(rpcCalls,1);assert.equal(directReads,1);assert.equal(clears,1);assert.equal(w.JournalModule.editingEntryId,null);assert.equal(doc.getElementById('jeGeneralMemo').value,'');
 assert.equal(w.JournalModule.entries[0].generalMemo,'Edited description');assert.equal(w.JournalModule.entries[0].base_debit,100);assert.equal(w.JournalModule.entries[0].created_at,oldRows[0].created_at);assert.equal(w.JournalModule.entries.length,2);assert.match(notices.at(-1),/updated in Supabase/);assert.ok(renders>0&&invalidated>0);
 // Changing an existing journal from single date to multiple dates must survive
 // the actual completion function, durable RPC, and journal readback.
 derivedChanged=false;multiDate=true;await w.loadEntryForEdit('OJM260431');doc.getElementById('jeMultipleDates').checked=true;await w.confirmEntryOverride();
 assert.deepEqual(Array.from(cloud.journal_lines,l=>l.line_date),['2026-12-07','2026-12-19']);
 assert.deepEqual(Array.from(w.JournalModule.entries,l=>l.date),['2026-12-07','2026-12-19']);assert.equal(cloud.transaction_date,'2026-12-28');
 assert.equal(clears,2);assert.match(notices.at(-1),/updated in Supabase/);
 // A new genuine draft must remain, with the previous accepted edit shown in the journal.
 derivedChanged=false;mode='newer';await w.loadEntryForEdit('OJM260431');doc.getElementById('jeGeneralMemo').value='Second edit';await w.confirmEntryOverride();
 assert.equal(clears,2);assert.equal(doc.getElementById('jeGeneralMemo').value,'New unsaved draft');assert.equal(w.JournalModule.entries[0].generalMemo,'Second edit');assert.match(notices.at(-1),/Newer editor changes/);
 // A lost readback is not a failed write and must not prompt resubmission.
 derivedChanged=false;mode='readfail';doc.getElementById('jeGeneralMemo').value='Third edit';await w.confirmEntryOverride();
 assert.equal(clears,3);assert.equal(w.JournalModule.entries[0].generalMemo,'Third edit');assert.match(notices.at(-1),/Latest database read failed/);
 // Database rejection retains the editor and is explicitly reported.
 derivedChanged=false;mode='conflict';await w.loadEntryForEdit('OJM260431');doc.getElementById('jeGeneralMemo').value='Conflict draft';await w.confirmEntryOverride();
 assert.equal(clears,3);assert.equal(doc.getElementById('jeGeneralMemo').value,'Conflict draft');assert.match(notices.at(-1),/Edit retained.*Another session/);assert.equal(queue[0].status,'conflict');
 console.log('PASS confirmed journal edit clears original form, refreshes affected row and retains ID/created date; newer draft and readback failure are safe; PT409 conflict is visible.');
 dom.window.close();
})().catch(e=>{console.error(e);dom.window.close();process.exitCode=1});
