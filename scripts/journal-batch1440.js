/* Multi-date client recovery only. Existing RPCs and accounting-period rules remain authoritative. */
(()=>{'use strict';
const cache=new Map();let busy=false,revision=0,drawnRevision=-1,drawnOwner;
const owner=()=>typeof liveProfile!=='undefined'?liveProfile?.id||'':'';
const key=id=>'ojm_journal_batch1440:'+String(window.OJM_SUPABASE_URL||location.origin)+(window.accountingReset143108?.suffix()||'')+':'+id;
const esc=v=>escapeHtml(String(v??''));
const canonical=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort(([a],[b])=>a.localeCompare(b))):x);
function load(id=owner()){
 if(!id)return null;if(cache.has(id))return cache.get(id);
 let job=null;try{job=JSON.parse(localStorage.getItem(key(id))||'null');if(job?.owner!==id||!Array.isArray(job?.dates)||!job.dates.length||!Array.isArray(job.payloads)||job.payloads.length!==job.dates.length||job.payloads.some(p=>!p||!Array.isArray(p.p_lines)))job=null;job?.dates.forEach(d=>{if(d.status==='sending')d.status='uncertain'});}catch{}
 cache.set(id,job);return job;
}
function persist(job){localStorage.setItem(key(job.owner),JSON.stringify(job));cache.set(job.owner,job);revision++;}
function payloads(groups){
 const memo=document.getElementById('jeGeneralMemo').value.trim(),prefix=String(ApplicationSettings.accounting?.journalPrefix||businessInitials()||'OJM').trim(),digits=Math.max(3,Math.min(9,Number(ApplicationSettings.accounting?.journalDigits)||6));
 return groups.map(([date,g])=>({p_transaction_date:date,p_memo:memo,p_lines:g.lines.map(l=>({account_id:l.account?.id||null,description:l.memo,currency_code:l.currency,debit:Number(l.debit||0),credit:Number(l.credit||0),fx_rate_lak:l.fx_rate_lak,book_rate_lak:l.book_rate_lak})),p_prefix:prefix,p_digits:digits})).sort((a,b)=>a.p_transaction_date.localeCompare(b.p_transaction_date));
}
function download(job){const url=URL.createObjectURL(new Blob([JSON.stringify(job,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='journal-batch-'+job.id+'.json';Promise.resolve(window.exportCenter14337?exportCenter14337.fromLink(a):a.click()).finally(()=>setTimeout(()=>URL.revokeObjectURL(url),60000)).catch(()=>{});}
async function restore(job){
 if(busy||owner()!==job.owner)return;const memo=document.getElementById('jeGeneralMemo');
 const populated=memo.value.trim()||[...document.querySelectorAll('#jeLinesBody .je-line-acc,#jeLinesBody .je-line-dr,#jeLinesBody .je-line-cr')].some(n=>n.value.trim()&&!/^0(?:\.00)?$/.test(n.value));
 if(populated&&!await ui117.confirm('Replace the current editor with this saved batch draft? Confirmed dates will still be skipped on retry.'))return;
 if(owner()!==job.owner||busy)return;window.entry1430?.setMode?.('double');memo.value=job.payloads[0].p_memo;document.getElementById('jeTransDate').value=job.payloads[0].p_transaction_date;setJournalDateMode(true);document.getElementById('jeLinesBody').replaceChildren();
 for(const payload of job.payloads)for(const line of payload.p_lines){const a=AccountingStore.accounts.find(a=>a.id===line.account_id);addJournalLineRow(a?a.code+' — '+a.name:'',line.description,line.debit?String(line.debit):'',{[line.currency_code]:line.credit?String(line.credit):''});const row=document.querySelector('#jeLinesBody tr:last-child');row.querySelector('.je-line-date').value=payload.p_transaction_date;row.dataset.fxRate14383=line.fx_rate_lak||'';row.dataset.bookRate14383=line.book_rate_lak||'';}
 window.JournalFX14383?.restore(Object.fromEntries(job.payloads.flatMap(p=>p.p_lines).map(l=>[l.currency_code,l.fx_rate_lak])));calculateJournalBalance();showJournalEntry98();showCenterStatus('Batch draft restored. Post Entry retries failed dates and skips confirmed dates.');
}
function draw(){
 const id=owner(),job=load(id);let host=document.getElementById('journalBatch1440');
 const changed=drawnRevision!==revision||drawnOwner!==id;
 if(changed){drawnRevision=revision;drawnOwner=id;window.dispatchEvent(new Event('save-state14234'));}
 else if(job&&!job.completed?host:!host)return;
 if(!job||job.completed){host?.remove();return;}
 if(!host){host=document.createElement('section');host.id='journalBatch1440';host.className='journal-batch1440';document.getElementById('journalEntry98')?.after(host);}
 host.hidden=true;const names={pending:'Not sent',sending:'Sending',saved:'Saved — will not resend',failed:'Not saved — may retry',uncertain:'Unconfirmed — check History first'};
 host.innerHTML='<h3>Multi-date posting status</h3><p>Confirmed dates are skipped on retry. A retry uses the same server reference and cannot post the batch twice.</p><ul>'+job.dates.map(d=>'<li><strong>'+esc(formatAppDate(d.date))+'</strong> — '+esc(names[d.status])+(d.message?' · '+esc(d.message):'')+'</li>').join('')+'</ul><div><button type="button" data-restore1440>Restore batch draft</button><button type="button" data-copy1440>Download entry copy</button><button type="button" data-history1440>Refresh History</button></div>';
 host.querySelector('[data-restore1440]').onclick=()=>restore(job);host.querySelector('[data-copy1440]').onclick=()=>download(job);
 host.querySelector('[data-history1440]').onclick=async()=>{try{await loadJournalFromSupabase();showCenterStatus('History refreshed. Verify each unconfirmed date, memo and amount before recording its outcome below.')}catch(e){showCenterStatus(e.message,true)}};
 for(const d of job.dates.filter(d=>d.status==='uncertain')){
  const box=document.createElement('div');box.className='batch-resolve1440';box.append(document.createTextNode(formatAppDate(d.date)+' — after checking History: '));
  for(const [label,status] of [['Verified saved','saved'],['Verified not saved','failed']]){const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=busy;b.onclick=async()=>{if(busy||owner()!==job.owner)return;
     if(!job.protocol14228){showCenterStatus('This older attempt has no server receipt. Verify its History before migrating the draft.',true);return;}
     try{const r=await ojmDb.rpc('journal_receipt14228',{p_request_key:job.id});if(r.error)throw r.error;if(owner()!==job.owner)return;
      const saved=!!r.data;if(saved&&canonical(r.data.payload)!==canonical(job.payloads))throw Error('Receipt data does not match this draft');
      job.dates.forEach(x=>{x.status=saved?'saved':'failed';x.message=saved?'Confirmed by the database receipt.':'No committed receipt. Retry keeps the same reference.'});persist(job);draw();
     }catch(e){if(owner()!==job.owner)return;showCenterStatus('Cannot verify posting: '+e.message,true)}
    };box.append(b);}
  host.append(box);
 }
}
async function post(groups){
 if(busy)return;
 if(window.offline14239?.offline()){showCenterStatus('Final posting requires connection. Your complete batch stays in the editor.',true);return;}
 const id=owner();if(!id||!window.access113?.can('journal','post'))return;let job=load(id);const data=payloads(groups);
 if(data.some(p=>p.p_lines.some(l=>!l.account_id))){showCenterStatus('Select a valid database account for every line.',true);return;}
 if(job?.completed&&JSON.stringify(job.payloads)!==JSON.stringify(data))job=null;
 if(job&&JSON.stringify(job.payloads)!==JSON.stringify(data)){draw();showCenterStatus('Restore the unfinished batch before changing its posting data.',true);return;}
 if(job&&!job.protocol14228&&job.dates.some(d=>!['pending','failed'].includes(d.status))){draw();showCenterStatus('This batch was sent by the previous version. Verify its old History and keep its entry copy before starting a new batch.',true);return;}
 if(window.workflow136?.state.sessions.some(s=>data.some(p=>p.p_transaction_date.slice(0,7)===String(s.month).slice(0,7)))){showCenterStatus('Post one date at a time in a book correction session.',true);return;}
 busy=true;
 try{
  if(!job)job={id:crypto.randomUUID(),owner:id,created:new Date().toISOString(),payloads:data,dates:data.map(p=>({date:p.p_transaction_date,status:'pending'}))};
  job.protocol14228=true;
  if(job.completed){showCenterStatus('This batch is already confirmed saved. Start a new draft for another posting.');return;}
  // Every retry sends the identical batch and reference. The server returns the original receipt.
  if(!job.dates.every(d=>d.status==='saved')){
   job.dates.forEach(d=>{d.status='sending';d.message=''});persist(job);draw();
   const result=await ojmDb.rpc('post_journal_batch14228',{p_request_key:job.id,p_entries:job.payloads});
   if(result.error)throw result.error;
   if(!Array.isArray(result.data)||result.data.length!==job.dates.length||result.data.some(r=>!r.entry_id))throw Error('Posting receipt was not confirmed. Retry this same batch.');
   job.result=result.data;job.dates.forEach(d=>d.status='saved');persist(job);
  }
  if(owner()!==id)return;
  await loadJournalFromSupabase();if(owner()!==id)return;
  // Keep a completion receipt until a new user-edited draft starts. Repeated clicks cannot create a new batch.
  job.completed=true;persist(job);const current=Object.entries(collectLiveJournalGroups().grouped).filter(([,g])=>g.lines.length);if(canonical(payloads(current))===canonical(job.payloads))finalizePostSuccess();draw();
 }catch(error){
  if(job?.dates.every(d=>d.status==='saved')){job.refreshError='Entry saved; the journal view could not reload. '+(error.message||'');try{persist(job)}catch{}}
  if(job&&!job.dates.every(d=>d.status==='saved')){job.dates.forEach(d=>{d.status=error.code&&!/fetch|network|timeout|connection/i.test(error.message||'')?'failed':'uncertain';d.message=error.message||'Result unconfirmed. Retry uses the same reference.'});try{persist(job)}catch{}}
  if(owner()===id)showCenterStatus(job?.dates.every(d=>d.status==='saved')?'Entry saved; the journal view could not reload. Use Sync before continuing.':'Posting not confirmed: '+(error.message||'Connection interrupted')+'. Keep this draft; retrying the same reference cannot duplicate it.',true);
 }finally{busy=false;if(owner()===id)draw();}
}
window.journalBatch1440={retire14385(id){const j=load();if(j?.id===id){j.completed=true;persist(j);draw()}},getJob:()=>load(),retry:async()=>{const j=load();if(!j||busy||!access113.can('journal','post'))return;const who=owner();busy=true;try{const r=await ojmDb.rpc('post_journal_batch14228',{p_request_key:j.id,p_entries:j.payloads});if(r.error)throw r.error;if(!Array.isArray(r.data)||r.data.length!==j.dates.length||r.data.some(x=>!x.entry_id))throw Error('Complete database receipt not confirmed. Retry the same reference.');j.dates.forEach(d=>d.status='saved');persist(j);if(owner()!==who)return;await loadJournalFromSupabase();if(owner()!==who)return;j.completed=true;persist(j);if(owner()===who){const current=Object.entries(collectLiveJournalGroups().grouped).filter(([,g])=>g.lines.length);if(canonical(payloads(current))===canonical(j.payloads))finalizePostSuccess();}}catch(e){j.dates.forEach(d=>{d.status=d.status==='saved'?'saved':'uncertain';d.message=e.message});persist(j);throw e}finally{busy=false;if(owner()===who)draw()}},post,hasPending:()=>!!load()&&!load().completed,draw};
document.addEventListener('input',e=>{if(e.isTrusted&&e.target.closest('#journalEntry98')){const job=load();if(job?.completed){localStorage.removeItem(key(job.owner));cache.set(job.owner,null);revision++;draw()}}},true);
window.addEventListener('page113',draw);document.addEventListener('DOMContentLoaded',draw,{once:true});
})();

/* Original-currency journals with explicit LAK valuation. No live/guessed rates. */
(()=>{'use strict';
const $=id=>document.getElementById(id),esc=v=>escapeHtml(String(v??''));
let rates={},queued=false,kind='valuation';
function rateKind(){return kind}
function setKind(value){kind=value==='actual'?'actual':value==='recorded'?'recorded':'valuation';refreshKind();}
function refreshKind(){const card=$('journalEntry98'),button=$('journalRateKind536');if(!card||!button)return;
 const editing=!!JournalModule.editingEntryId,foreign=currencies().length>0;
 button.hidden=!foreign||!!window.personalJournal1437?.active||card.classList.contains('single-entry1430');button.disabled=editing;
 const label=kind==='actual'?'ER':kind==='recorded'?'ER/VR':'VR';
 if(button.textContent!==label)button.textContent=label;
 button.title=editing?'Historic rate classification retained':'Switch between valuation rate (VR) and actual exchange rate (ER)';
 button.setAttribute('aria-label','Rate type: '+label+'. Switch valuation or exchange rate');
 button.onclick=()=>{if(editing)return;setKind(kind==='actual'?'valuation':'actual');button.dispatchEvent(new Event('change',{bubbles:true}));window.dispatchEvent(new Event('save-state14234'));};
 const head=$('jeHeaderRow')?.querySelector('th.line-rate291');if(head){if(head.textContent!==label)head.textContent=label;head.title=label==='ER'?'Actual exchange rate':label==='VR'?'Valuation rate':'Recorded rate';head.setAttribute?.('aria-label',head.title);if(head.dataset)head.dataset.resizeLabel=head.title;}
 for(const input of card.querySelectorAll('[data-line-rate291="fxRate14383"]')){input.setAttribute('aria-label',input.closest('tr')?.dataset.autoSpend536?'Automatic book rate (BR)':label==='ER'?'Exchange rate':label==='VR'?'Valuation rate':'Recorded rate');}
}
const round=n=>Math.round((Number(n)+Number.EPSILON)*100)/100;
const positive=n=>Number.isFinite(Number(n))&&Number(n)>0;
const parse=v=>typeof v==='number'?v:parseAppNumber(String(v||''));
const accounts=()=>AccountingStore.accounts||[];
function currencies(){return [...new Set([...document.querySelectorAll('#jeLinesBody .je-line-acc')].map(n=>getSelectedAccountInfo(n.value)?.currency).filter(c=>c&&c!=='LAK'&&c!=='NA'))].sort()}
function capture(){for(const n of document.querySelectorAll('input[data-fx-rate14383]'))rates[n.dataset.fxRate14383]=readAppRateInput(n);return {...rates}}
function rate(c){if(c==='LAK')return 1;const n=parse(capture()[c]);return positive(n)?n:null}
function lineRate(row,c){return c==='LAK'?1:positive(row?.dataset.fxRate14383)?Number(row.dataset.fxRate14383):positive(row?.dataset.inheritedFx294)?Number(row.dataset.inheritedFx294):rate(c)}
function restore(value={}){rates={...value};const host=$('journalRates14383');if(host)host.replaceChildren();draw()}
function draw(){queued=false;refreshKind();const grid=document.querySelector('#journalEntry98 .je-meta-grid');if(!grid)return;let host=$('journalRates14383');if(!host){host=document.createElement('div');host.id='journalRates14383';host.className='journal-rates14383';const voucher=grid.querySelector('.voucher-pick14299');if(voucher)voucher.before(host);else grid.append(host)}const inline=!!window.AccountRates143186&&!$('journalEntry98').classList.contains('single-entry1430');
 const cs=inline?[]:currencies();
 if(host.hidden!==!cs.length)host.hidden=!cs.length;grid.classList.toggle('has-fx14383',!!cs.length);for(const n of [...host.children])if(!cs.includes(n.dataset.currency))n.remove();for(const c of cs){if(host.querySelector(`[data-currency="${c}"]`))continue;const label=document.createElement('label');label.dataset.currency=c;label.textContent=`LAK / 1 ${c}`;const input=document.createElement('input');input.type='text';input.inputMode='decimal';input.className='je-input';input.dataset.fxRate14383=c;input.setAttribute('aria-label',`LAK per 1 ${c}`);input.placeholder='Rate';bindAppRateInput(input,rates[c]??'');input.autocomplete='off';input.addEventListener('input',()=>{rates[c]=readAppRateInput(input);input.setCustomValidity('');document.querySelectorAll('#jeLinesBody tr').forEach(tr=>{if(!tr.dataset.explicitFx291&&!JournalModule.editingEntryId&&getSelectedAccountInfo(tr.querySelector('.je-line-acc')?.value)?.currency===c)delete tr.dataset.fxRate14383})});input.addEventListener('blur',()=>{const n=readAppRateInput(input);if(positive(n)){rates[c]=n}else input.setCustomValidity('Enter a positive exchange rate.')});label.append(input);host.append(label)}}
function schedule(){if(!queued){queued=true;requestAnimationFrame(draw)}}
function attach(state){const card=$('journalEntry98');if(card){window.AccountRates143186?.syncLineRates?.(card);if(card.querySelector('input[data-line-rate291]:invalid'))state.errors.push('Enter a positive rate on each edited foreign line.');}capture();const rows=[...document.querySelectorAll('#jeLinesBody tr')].filter(r=>getSelectedAccountInfo(r.querySelector('.je-line-acc')?.value)&&(parse(r.querySelector('.je-line-dr')?.value)>0||parse(r.querySelector('.je-line-cr')?.value)>0));let i=0;for(const [date,g] of Object.entries(state.grouped))for(const l of g.lines){const row=(Number.isInteger(l.rowIndex143118)?document.querySelectorAll('#jeLinesBody tr')[l.rowIndex143118]:null)||rows.find(r=>!r._fxUsed14383&&getSelectedAccountInfo(r.querySelector('.je-line-acc')?.value)?.id===l.account?.id&&(!r.querySelector('.je-line-date')?.value||r.querySelector('.je-line-date').value===(l.line_date||date)||!$('jeMultipleDates')?.checked))||rows[i];if(row)row._fxUsed14383=true;i++;l.fx_rate_lak=lineRate(row,l.currency);l.book_rate_lak=positive(row?.dataset.bookRate14383)?Number(row.dataset.bookRate14383):null;if(l.currency!=='LAK'&&!JournalModule.editingEntryId&&!window.personalJournal1437?.active&&!card?.classList.contains('single-entry1430'))l.fx_rate_kind=row?.dataset.autoSpend536?"book":kind==="recorded"?"valuation":kind;if(l.currency!=='LAK'&&!positive(l.fx_rate_lak)&&!row?.dataset.autoSpend536)state.errors.push(`Enter LAK per 1 ${l.currency} before posting.`)}rows.forEach(r=>delete r._fxUsed14383);return state}
function base(line,side){const c=line.currency||line.currency_code;if(c==='LAK')return round(Number(line[side]||0));const stored=line['base_'+side];if(stored!==null&&stored!==undefined&&Number.isFinite(Number(stored)))return Number(stored);if(!Number(line[side]||0))return 0;const r=line.book_rate_lak||line.fx_rate_lak;return positive(r)?round(Number(line[side]||0)*Number(r)):null}
function carrying(accountId,date){const ws=window.yearWindow14333?.state();if(ws?.available&&(date<ws.from||date>ws.to||window.yearWindow14333.loading))return null;let qty=0,value=0,missing=false;for(const b of window.yearWindow14333?.openingFor(date)||[])if(String(b.accountId)===String(accountId)){qty+=Number(b.balance);if(b.base_balance==null&&b.currency!=='LAK')missing=true;else value+=Number(b.currency==='LAK'?b.balance:b.base_balance)}for(const l of JournalModule.entries){if(String(l.accountId)!==String(accountId)||l.date>date||ws?.available&&l.date<ws.from||l.date<date.slice(0,4)+'-01-01'||l.id===JournalModule.editingEntryId||l.pendingSync||l.local14333||l.voided_at||(l.status&&l.status!=='posted'))continue;qty+=Number(l.debit)-Number(l.credit);const d=base(l,'debit'),c=base(l,'credit');if(d===null||c===null)missing=true;else value+=d-c}return !missing&&qty>0&&value>0?{quantity:qty,value:round(value),rate:value/qty}:null}
// Built-ins use the same editable, zero-amount journal structure as saved templates.
function templates(){
 const row=(code,currency,side,memo,legacy)=>({code:accounts().some(a=>a.code===code)?code:legacy||code,currency,side,memo});
 const reg=window.JournalCompletion258?.registry(accounts());
 const directPair=(code,side,memo)=>{const a=reg.replacement.get(code);return row(a.code,a.currency||a.currency_code,side,memo);};
 const sales=reg?.replacement.has('9101')&&reg.replacement.has('9102');
 const costs=reg?.replacement.has('9201')&&reg.replacement.has('9202');
 return [
 {id:'fx14383-income',builtin:true,name:'Record sales received in multiple currencies',generalMemo:sales?'Record sales in the currency received.':'Record sales received in LAK and foreign currencies, with income mapped to LAK.',lines:sales?[
 row('1016','LAK','debit','Cash received in LAK'),row('4010','LAK','credit','Sales paid in LAK'),
 row('1017','THB','debit','Actual Thai baht cash received'),directPair('9101','credit','Sales paid in THB'),
 row('1018','USD','debit','Actual US dollar cash received'),directPair('9102','credit','Sales paid in USD')]:[
 row('1016','LAK','debit','Total cash received in LAK'),
 row('4010','LAK','credit','Total dine-in sales in LAK, including foreign-currency receipts'),
 row('9190','LAK','debit','LAK equivalent of THB and USD sales received','9035'),
 row('1017','THB','debit','Actual Thai baht cash received'),
 row('9101','THB','credit','System offset for dine-in sales in THB','9031'),
 row('1018','USD','debit','Actual US dollar cash received'),
 row('9102','USD','credit','System offset for dine-in sales in USD','9033')]},
 {id:'fx14383-expense',builtin:true,name:'Pay food costs in multiple currencies',generalMemo:costs?'Record food costs in the currency paid.':'Record expenses paid in foreign currencies, with LAK mapping and exchange gain or loss.',lines:costs?[
 directPair('9201','debit','Food costs paid in THB'),row('1017','THB','credit','Actual Thai baht cash paid'),
 directPair('9202','debit','Food costs paid in USD'),row('1018','USD','credit','Actual US dollar cash paid'),
 row('5010','LAK','debit','Food costs paid in LAK'),row('1016','LAK','credit','Cash paid in LAK')]:[
 row('9201','THB','debit','System offset for cost of goods in THB','9032'),
 row('1017','THB','credit','Actual Thai baht cash paid'),
 row('5010','LAK','debit','Cost of goods purchased at the transaction-date LAK value'),
 row('9290','LAK','credit','Recorded LAK value of foreign currency spent','9036'),
 row('5419','LAK','','Realized exchange difference: debit loss or credit gain'),
 row('9202','USD','debit','System offset for cost of goods in USD','9034'),
 row('1018','USD','credit','Actual US dollar cash paid')]}
 ];
}
function openTemplate(kind){return applyTransactionTemplate('fx14383-'+kind)}
function ready(){const collect=window.collectLiveJournalGroups;window.collectLiveJournalGroups=function(...args){return attach(collect.apply(this,args))};const clear=window.clearJournalEntry;window.clearJournalEntry=function(...args){const out=clear.apply(this,args);setKind("valuation");restore({});return out};const card=$('journalEntry98');if(card){card.addEventListener('change',e=>{if(e.target.matches('.je-line-acc'))schedule()});card.addEventListener('input',e=>{if(e.target.matches('.je-line-acc')){const row=e.target.closest('tr');if(row){delete row.dataset.fxRate14383;delete row.dataset.bookRate14383}}if(e.target.matches('.je-line-acc'))schedule()});new MutationObserver(rs=>{if(rs.some(r=>r.target===$('jeLinesBody')))schedule()}).observe($('jeLinesBody'),{childList:true})}draw();window.addEventListener('page113',schedule)}
function compact(rate,c){return c!=='LAK'&&rate>0?formatAppRate(rate)+' '+currencySymbolV6('LAK')+'/'+currencySymbolV6(c):'—'}
// Rate evidence and account carrying value can have different sources.
function lineRates(line){
 const c=line.originalCurrency||line.currency||line.currency_code;
 if(!c||c==='LAK'||c==='NA')return [];
 const fx=Number(line.fx_rate_lak),book=Number(line.book_rate_lak);
 const kind=line.fxRateKind288;
 if(kind==='book')return positive(book||fx)?['BR '+compact(book||fx,c)]:[];
 const codes={actual:'ER ',equivalent:'VR ',valuation:'VR ',reference:'VR ',review:'',recorded:''};
 const out=positive(fx)?[(codes[kind]??'ER/VR ')+compact(fx,c)]:[];
 if(positive(book)&&(!positive(fx)||formatAppRate(book)!==formatAppRate(fx)))out.push('BR '+compact(book,c));
 return out;
}
window.JournalFX14383={compact,lineRates,capture,restore,rate,lineRate,base,carrying,templates,openTemplate,round,positive,rateKind,setKind,refreshKind};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();

;

/* Account-specific comparison only. Never replace entered FX/book rates. */
(()=>{'use strict';
const $=id=>document.getElementById(id),esc=v=>escapeHtml(String(v??''));
const snapshots=new Map(),flights=new Map(),failures=new Map(),cards=new Set();
let owner='',client=null,queued=false,checkingPost=false;
const num=v=>typeof v==='number'?v:parseAppNumber(String(v??'')),valid=n=>Number.isFinite(n)&&n>0;
const fmt=n=>n==null?'—':formatAppRate(n);
const offline=()=>!navigator.onLine||window.offline14239?.offline()||window.sessionCache14333?.localMode;
function session(){const id=typeof liveProfile==='undefined'?'':liveProfile?.id||'';if(owner!==id||client!==ojmDb){owner=id;client=ojmDb;snapshots.clear();flights.clear();failures.clear();}return id;}
const key=(date,exclude)=>date+'|'+(exclude||'');
function local(account,date,exclude){
 const windowState=window.yearWindow14333?.state();
 if(!windowState||date<windowState.from||date>windowState.to||window.yearWindow14333?.loading)return {rate:null,status:'Period not loaded on this device',pending:false};
 let quantity=0,value=0,missing=false,pending=false;
 const earlierPending=(window.journalDurable14385?.pending()||[]).some(j=>(j.status!=='saved'||j.changes?.some(o=>o.status!=='saved'))&&[...(j.entries||[]),...(j.changes||[]).flatMap(o=>[o.expected,o.value].filter(Boolean))].some(e=>e.date?.slice(0,4)===date.slice(0,4)&&e.date<windowState.from&&(e.lines||[]).some(l=>String(l.account_id)===String(account.id))));
 if(earlierPending)return {rate:null,status:'An earlier journal change needs synchronization before its carrying rate can be calculated',pending:true};
 for(const b of window.yearWindow14333.openingFor(date))if(String(b.accountId)===String(account.id)&&b.currency===(account.currency||account.currency_code)){quantity+=Number(b.balance);if(b.base_balance==null)missing=true;else value+=Number(b.base_balance);}
 for(const l of JournalModule.entries||[]){
  if(String(l.accountId)!==String(account.id)||l.date<windowState.from||l.date<date.slice(0,4)+'-01-01'||l.date>date||exclude&&(l.id===exclude||l.dbEntryId===exclude)||l.voided_at||l.status&&l.status!=='posted')continue;
  pending ||= !!(l.pendingSync||l.local14333);
  quantity+=Number(l.debit||0)-Number(l.credit||0);
  const debit=JournalFX14383.base(l,'debit'),credit=JournalFX14383.base(l,'credit');
  if(debit==null||credit==null||l.currency!==(account.currency||account.currency_code))missing=true;else value+=debit-credit;
 }
 // Pending voids can remove the entire projected entry, leaving no local line to flag.
 pending ||= (window.journalDurable14385?.pending()||[]).some(j=>(j.status!=='saved'||j.changes?.some(o=>o.status!=='saved'))&&[...(j.entries||[]),...(j.changes||[]).flatMap(o=>[o.expected,o.value].filter(Boolean))].some(e=>e.date?.slice(0,4)===date.slice(0,4)&&e.date<=date&&(e.lines||[]).some(l=>String(l.account_id)===String(account.id))));
 const negativeAsset=quantity<0&&(account.baseType||account.type||account.account_type)==='ASSET'&&!account.isTechnical&&!account.is_technical&&(!account.purpose||account.purpose==='regular');
 return {quantity,value:missing?null:value,rate:!missing&&!negativeAsset&&quantity*value>0?value/quantity:null,pending,status:negativeAsset?'Negative asset balance — review':missing?'Missing recorded valuation':quantity===0?'No balance':quantity*value>0?'Available':'Balance needs review'};
}
function linesMain(){return [...document.querySelectorAll('#jeLinesBody tr')].map(row=>{const a=getSelectedAccountInfo(row.querySelector('.je-line-acc')?.value);return {account_id:a?.id,currency:a?.currency,posting_date:$('jeTransDate')?.value,line_date:$('jeMultipleDates')?.checked?row.querySelector('.je-line-date')?.value:'',fx_rate_lak:a?JournalFX14383.lineRate(row,a.currency):null,book_rate_lak:row.dataset.bookRate14383||null};});}
function descriptors(rows,chart){const seen=new Set();return rows.flatMap(r=>{const a=chart.find(a=>String(a.id)===String(r.account_id)),currency=a?.currency||a?.currency_code;if(!a||!currency||['LAK','NA'].includes(currency))return [];let date=r.line_date||r.posting_date;if(date?.slice(0,7)!==r.posting_date?.slice(0,7))date=r.posting_date;const fx=num(r.fx_rate_lak),book=num(r.book_rate_lak),s=[a.id,date,fx,book].join('|');if(seen.has(s))return [];seen.add(s);return [{a,currency,date,fx:valid(fx)?fx:null,book:valid(book)?book:null}];});}
async function fetchSnapshot(date,exclude,force=false){
 if(!session()||offline()||!/^\d{4}-\d{2}-\d{2}$/.test(date||''))return null;
 const k=key(date,exclude),old=snapshots.get(k);if(!force&&old)return old.data;
 if(!force&&failures.has(k))return null;
 if(flights.has(k))return flights.get(k);
 const id=owner,db=client;
 const job=(async()=>{try{let query=db.rpc('account_exchange_rates143186',{p_as_of:date,p_exclude_entry:exclude||null});if(query.abortSignal)query=query.abortSignal(AbortSignal.timeout(15000));const r=await query;if(r.error)throw r.error;if(!r.data||!Array.isArray(r.data.accounts)||r.data.as_of!==date)throw Error('Incomplete rate snapshot');if(session()!==id||client!==db)return null;snapshots.set(k,{data:r.data,received:Date.now()});failures.delete(k);return r.data;}catch{if(session()===id&&client===db)failures.set(k,Date.now());return null;}finally{if(owner===id&&client===db){flights.delete(k);schedule();}}})();
 flights.set(k,job);return job;
}
function mount(card,rows,chart,exclude=null){if(!card)return;card._rateReview143186={rows,chart,exclude};cards.add(card);renderCard(card);}
function renderCard(card){
 const source=card._rateReview143186;if(!source)return;
 let host=card.querySelector(':scope > .account-rate-review143186');if(!host){host=document.createElement('section');host.className='account-rate-review143186 no-print';host.setAttribute('aria-label','Account exchange rate comparison');card.append(host);}
 const rows=descriptors(source.rows,source.chart);host.hidden=!rows.length;if(!rows.length)return;
 const body=rows.map(({a,currency,date,fx,book})=>{
  const k=key(date,source.exclude),snapshot=snapshots.get(k),remote=snapshot?.data.accounts.find(r=>r.account_id===a.id),device=local(a,date,source.exclude);
  const average=remote?recordedRate(a,remote.foreign_balance,remote.lak_carrying_value,remote.average_rate):null,useDevice=device.pending||!remote,rate=useDevice?recordedRate(a,device.quantity,device.value,device.rate):average;
  const used=book||fx,diff=used!=null&&rate!=null?used-rate:null;
  let detail=remote?'Database checked '+formatAppDate(snapshot.data.calculated_at,true):'Device records · database freshness unconfirmed';
  if(offline())detail='Offline · '+detail;
  if(device.pending)detail+=' · Device estimate · local changes may not be in Google Sheets';
  if(failures.has(k))detail+=' · Could not refresh database';
  if(!valid(rate))detail+=' · '+(useDevice?device.status:({no_balance:'No balance',missing_valuation:'Missing recorded valuation',invalid_balance:'Balance needs review',negative_asset_balance:'Negative asset balance — review'}[remote?.rate_status]||'No rate available'));
  if(device.pending&&average!=null)detail+=' · Last checked database average '+fmt(average);
  if(!offline())void fetchSnapshot(date,source.exclude);
  return '<tr><td>'+esc(a.code+' — '+a.name)+'<small>'+esc(currency+' · '+(date?formatAppDate(date):'Choose date'))+'</small></td><td>'+esc(fmt(fx))+'</td><td>'+esc(book==null?'Uses ER':fmt(book))+'</td><td><strong>'+esc(fmt(rate))+'</strong></td><td class="'+(diff!=null&&Math.abs(diff)>0.00000001?'rate-different143186':'')+'">'+esc(diff==null?'—':Math.abs(diff)<0.00000001?'Matches':(diff>0?'+':'')+fmt(diff))+'</td></tr><tr class="rate-source143186"><td colspan="5">'+esc(detail)+'</td></tr>';
 }).join('');
 const html='<div class="rate-review-title143186"><strong>Account book rate · LAK per foreign unit</strong><button type="button" class="je-btn je-btn-secondary" data-refresh-rates>Refresh averages</button></div><small>ER = exchange rate · VR = valuation rate · BR = book rate</small><div class="rate-review-scroll143186"><table class="valuation-columns"><thead><tr><th>Account / date</th><th title="Entered transaction rate">'+(card.id==='journalEntry98'?(window.JournalFX14383?.rateKind?.()==='actual'?'ER':window.JournalFX14383?.rateKind?.()==='valuation'?'VR / BR':'ER / VR'):'ER / VR')+'</th><th title="Book rate saved with this journal, calculated from the transaction and carrying balance">Journal BR</th><th title="Book rate from the account balance">Account BR</th><th>Difference</th></tr></thead><tbody>'+body+'</tbody></table></div>';
 if(host._html!==html){host.innerHTML=html;host._html=html;host.querySelector('[data-refresh-rates]').onclick=async()=>{const button=host.querySelector('button');button.disabled=true;await Promise.all(rows.map(r=>fetchSnapshot(r.date,source.exclude,true)));renderCard(card);button.disabled=false;};}
}

// Existing journal rows, restored drafts and generated lines carry exact rates.
// Only an unpriced new line follows the account's as-of-date carrying value.
const lineState=new WeakMap();
const rateFields=[['fxRate14383','Exchange rate'],['bookRate14383','Book rate']];
function rateCell(row,field,label){
 const cell=document.createElement('td'),input=document.createElement('input');
 cell.className='line-rate291';input.type='text';input.inputMode='decimal';input.autocomplete='off';
 input.dataset.lineRate291=field;input.setAttribute('aria-label',label);input.title=label+' in LAK per foreign unit';
 bindAppRateInput(input,'');
 input.addEventListener('input',()=>{
  const state=lineState.get(row),n=readAppRateInput(input);
  if(!state)return;
  if(field==='bookRate14383'){state.automatic=false;delete row.dataset.averageBookRate;}
  else row.dataset.explicitFx291=input.value.trim()?'1':'';
  if(input.value.trim()&&valid(n))row.dataset[field]=String(n);else delete row.dataset[field];
  input.setCustomValidity(input.value.trim()&&!valid(n)?'Enter a positive rate.':'');
 });
 cell.append(input);
 const action=row.querySelector('td.action-col');row.insertBefore(cell,action);return input;
}
// A credit on a staff ledger is an amount owed to the employee.
function recordedRate(account,quantity,value,average){
 if(valid(Number(average)))return Number(average);
 if(/^12[12]\d$/.test(String(account.code))&&quantity<0&&value<0)return value/quantity;
 return null;
}
function effectiveAverage(account,date,exclude,staffSettlement=false){
 const saved=snapshots.get(key(date,exclude))?.data.accounts.find(r=>r.account_id===account.id);
 const device=local(account,date,exclude);
 if(device.pending||!saved)return staffSettlement?recordedRate(account,device.quantity,device.value,device.rate):device.rate;
 if(staffSettlement)return recordedRate(account,saved.foreign_balance,saved.lak_carrying_value,saved.average_rate);
 return valid(Number(saved.average_rate))?Number(saved.average_rate):null;
}
function automaticBookRate518(account,debit,credit,transactionRate,average){
 const type=account.account_type||account.baseType||account.type;
 const existingBalance=type==='LIABILITY'&&debit>0||type==='ASSET'&&credit>0||/^12[12]\d$/.test(String(account.code))&&debit>0;
 return existingBalance?average:transactionRate;
}
async function bookRateFor(account,date,exclude=null,staffSettlement=false){
 const ownerId=session(),db=client;
 if(!ownerId||!account?.id||!/^\d{4}-\d{2}-\d{2}$/.test(date))return null;
 await fetchSnapshot(date,exclude);
 return ownerId===session()&&db===client?effectiveAverage(account,date,exclude,staffSettlement):null;
}
function syncLineRates(card){
 const body=$('jeLinesBody'),header=$('jeHeaderRow');
 if(!body||!header)return;
 const rows=[...body.rows].map(row=>({row,account:getSelectedAccountInfo(row.querySelector('.je-line-acc')?.value)}));
 const foreign=a=>a&&a.currency&&a.currency!=='LAK'&&a.currency!=='NA';
 const show=rows.some(({account})=>foreign(account))&&!card.classList.contains('single-entry1430');
 card.classList.toggle('foreign-lines291',show);
 if(!show&&!header.querySelector('.line-rate291'))return;
 if(!header.querySelector('.line-rate291'))for(const [,label] of rateFields){
  const th=document.createElement('th');th.className='line-rate291';th.textContent=label==='Book rate'?'BR':'ER';th.title=label+' in LAK per foreign unit';th.setAttribute('aria-label',label);th.dataset.resizeLabel=label;header.insertBefore(th,header.querySelector('th.action-col'));
 }
 const exclude=JournalModule.entries?.find(l=>l.id===JournalModule.editingEntryId)?.dbEntryId||null;
 const postDate=$('jeTransDate').value;
 const rowDate=row=>{
  const date=$('jeMultipleDates')?.checked?row.querySelector('.je-line-date')?.value:postDate;
  return date&&date.slice(0,7)===postDate.slice(0,7)?date:postDate;
 };
 // A single confirmed rate can be shared within this entry, currency and day.
 // Two different explicit rates leave remaining lines for individual review.
 const entered=new Map();
 for(const {row,account} of rows){
  if(!foreign(account)||!row.dataset.fxRate14383||JournalModule.editingEntryId)continue;
  const previous=lineState.get(row)?.account;
  if(previous&&previous!==account.id)continue;
  const key=rowDate(row)+'|'+account.currency,value=Number(row.dataset.fxRate14383);
  if(valid(value))entered.set(key,entered.has(key)&&entered.get(key)!==value?null:value);
 }
 // Only an unambiguous two-line expense paid from existing same-currency funds
 // is automatically valued at BR. An explicitly entered reference wins.
 const filled=rows.filter(x=>x.account&&(num(x.row.querySelector('.je-line-dr')?.value)>0||num(x.row.querySelector('.je-line-cr')?.value)>0));
 const fund=filled.find(x=>window.JournalCompletion258?.fund(x.account)&&num(x.row.querySelector('.je-line-cr')?.value)>0);
 const expense=filled.find(x=>window.JournalCompletion258?.type(x.account)==='EXPENSE'&&num(x.row.querySelector('.je-line-dr')?.value)>0);
 const autoSpend=show&&!JournalModule.editingEntryId&&window.JournalFX14383?.rateKind?.()==='valuation'&&filled.length===2&&fund&&expense&&foreign(fund.account)&&fund.account.currency===expense.account.currency&&rowDate(fund.row)===rowDate(expense.row)&&num(fund.row.querySelector('.je-line-cr')?.value)===num(expense.row.querySelector('.je-line-dr')?.value)&&filled.every(x=>!x.row.dataset.explicitFx291&&!x.row.dataset.savedRate291&&!x.row.dataset.fxRate14383&&!JournalFX14383.rate(x.account.currency)&&(!x.row.dataset.bookRate14383||x.row.dataset.averageBookRate));
 const spendRate=autoSpend?effectiveAverage(fund.account,rowDate(fund.row),exclude):null;
 for(const {row,account} of rows){
  if(!row.querySelector('.je-line-acc'))continue;
  let state=lineState.get(row);
  if(!state){state={account:null,automatic:!!row.dataset.averageBookRate||!row.dataset.bookRate14383&&!row.dataset.savedRate291,inputs:{},autoValue:row.dataset.averageBookRate?row.dataset.bookRate14383:null};lineState.set(row,state);}
  const id=account?.id||'';
  if(state.account!==null&&state.account!==id){
   delete row.dataset.fxRate14383;delete row.dataset.bookRate14383;delete row.dataset.explicitFx291;delete row.dataset.savedRate291;delete row.dataset.averageBookRate;
   for(const input of Object.values(state.inputs)){input.setCustomValidity('');bindAppRateInput(input,'');}
   state.automatic=true;state.autoValue=null;
  }
  state.account=id;
  if(row.dataset.savedRate291)state.automatic=false;
  const active=foreign(account);
  if(active&&row.dataset.bookRate14383&&row.dataset.bookRate14383!==state.autoValue){state.automatic=false;delete row.dataset.averageBookRate;}
  const date=rowDate(row);
  const inherited=active&&!JournalModule.editingEntryId&&!row.dataset.savedRate291&&!row.dataset.fxRate14383?entered.get(date+'|'+account.currency):null;
  if(valid(inherited))row.dataset.inheritedFx294=String(inherited);else delete row.dataset.inheritedFx294;
  if(active&&state.automatic){
   // New receipts, revenue and expenses enter at the dated valuation rate.
   // Only a release of an existing monetary balance uses its old carrying rate.
   const debit=num(row.querySelector('.je-line-dr')?.value),credit=num(row.querySelector('.je-line-cr')?.value);
   const value=automaticBookRate518(account,debit,credit,JournalFX14383.lineRate(row,account.currency),date?effectiveAverage(account,date,exclude):null);
   if(valid(value)){state.autoValue=String(value);row.dataset.bookRate14383=state.autoValue;row.dataset.averageBookRate='1';}
   else{state.autoValue=null;delete row.dataset.bookRate14383;delete row.dataset.averageBookRate;}
  }
  delete row.dataset.autoSpend536;
  if(active&&valid(spendRate)&&(row===fund.row||row===expense.row)){
   row.dataset.inheritedFx294=String(spendRate);row.dataset.bookRate14383=String(spendRate);row.dataset.autoSpend536='1';state.autoValue=String(spendRate);row.dataset.averageBookRate='1';
  }
  for(const [field,label] of rateFields){
   let input=state.inputs[field];
   if(!input?.isConnected)input=state.inputs[field]=rateCell(row,field,label);
   if(input.disabled===!!active)input.disabled=!active;
   if(input.hidden===!!active)input.hidden=!active;
   if(document.activeElement===input||active&&!input.validity.valid)continue;
   const common=active&&field==='fxRate14383'?JournalFX14383.lineRate(row,account.currency):null;
   const raw=active?(row.dataset[field]||common):null;
   const n=raw&&valid(Number(raw))?Number(raw):null;
   if((n===null&&input.value)||(n!==null&&readAppRateInput(input)!==n))bindAppRateInput(input,n??'');
   input.setCustomValidity('');
   if(field==='fxRate14383')input.title=row.dataset.autoSpend536?'Automatic book rate (BR) from paying account':'Enter the selected transaction rate';
   const placeholder=active&&field==='fxRate14383'?'Enter rate':active&&row.dataset.savedRate291&&valid(Number(row.dataset.fxRate14383))?'Uses entered rate':'—';
   if(input.placeholder!==placeholder)input.placeholder=placeholder;
  }
 }
 window.JournalFX14383?.refreshKind?.();
}

function render(){queued=false;session();const card=$('journalEntry98');if(card?.getClientRects().length){syncLineRates(card);card._rateReview143186={rows:linesMain(),chart:AccountingStore.accounts||[],exclude:JournalModule.entries?.find(l=>l.id===JournalModule.editingEntryId)?.dbEntryId||null};cards.add(card);}for(const c of cards){if(!c.isConnected){cards.delete(c);continue;}if(!c.getClientRects().length)continue;if(!owner){c.querySelector(':scope > .account-rate-review143186')?.remove();continue;}renderCard(c);}}
function schedule(){if(!queued){queued=true;requestAnimationFrame(render);}}
async function checkReview(rows,chart,exclude=null){
 const actor=session(),db=client;if(offline())return;
 const list=descriptors(rows,chart),dates=[...new Set(list.map(r=>r.date))];
 const before=new Map(list.map(r=>{const a=snapshots.get(key(r.date,exclude))?.data.accounts.find(a=>a.account_id===r.a.id);return [r.a.id+'|'+r.date,a?JSON.stringify([a.average_rate,a.rate_status]):null];}));
 await Promise.all(dates.map(date=>fetchSnapshot(date,exclude,true)));if(session()!==actor||client!==db)throw Error('Account changed. Review the entry again.');render();
 for(const r of list){const next=snapshots.get(key(r.date,exclude))?.data.accounts.find(a=>a.account_id===r.a.id),old=before.get(r.a.id+'|'+r.date);if(failures.has(key(r.date,exclude)))throw Error('Account averages could not be refreshed. Review the displayed device values and reconnect before online posting.');if(next&&old!==JSON.stringify([next.average_rate,next.rate_status]))throw Error('Account averages have been refreshed. Compare the rates below the transaction, then press Post again.');}
}
function ready(){
 const style=document.createElement('style');style.textContent='.account-rate-review143186{margin:10px 12px 14px;padding:10px 12px;border:1px solid #cbd5e1;border-radius:6px;background:#f8fafc;color:#334155}.account-rate-review143186[hidden]{display:none!important}.rate-review-title143186{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:8px}.rate-review-scroll143186{overflow-x:auto}#journal .account-rate-review143186 table{width:100%;min-width:650px;table-layout:fixed;margin:0;font-size:12px}#journal .account-rate-review143186 th,#journal .account-rate-review143186 td{padding:6px 8px;border:0;width:auto;text-align:right;white-space:nowrap}#journal .account-rate-review143186 th:first-child,#journal .account-rate-review143186 td:first-child{text-align:left;white-space:normal;min-width:180px}#journal .account-rate-review143186 th{white-space:normal}#journal .account-rate-review143186 th:first-child{width:30%}.account-rate-review143186 small{display:block;color:#64748b}.account-rate-review143186 .rate-source143186 td{font-size:11px;color:#64748b;padding-top:0!important;white-space:normal!important;border-bottom:1px solid #e2e8f0!important}.rate-different143186{color:#92400e;font-weight:600}';document.head.append(style);
 document.addEventListener('input',e=>{if(e.target.closest('#journalEntry98'))schedule();});document.addEventListener('change',e=>{if(e.target.closest('#journalEntry98'))schedule();});
 const body=$('jeLinesBody');if(body)new MutationObserver(schedule).observe(body,{childList:true,subtree:true});
 for(const name of ['page113','online','offline','local-work14333','sync-assessment14332','focus'])window.addEventListener(name,schedule);
 setTimeout(()=>{const submit=window.submitJournalEntry;window.submitJournalEntry=async function(...args){if(checkingPost)return;checkingPost=true;try{if(!window.personalJournal1437?.active){const card=$('journalEntry98');if(card)syncLineRates(card);const bad=card?.querySelector('input[data-line-rate291]:invalid');if(bad){bad.reportValidity();return;}const rows=linesMain();await checkReview(rows,AccountingStore.accounts||[],JournalModule.entries?.find(l=>l.id===JournalModule.editingEntryId)?.dbEntryId||null);if(JSON.stringify(rows)!==JSON.stringify(linesMain()))throw Error('The entry changed during the rate check. Review it before posting.');}return await submit.apply(this,args);}catch(e){showCenterStatus(e.message,true);}finally{checkingPost=false;}};},0);schedule();
}
window.AccountRates143186={bookRateFor,syncLineRates,mount,refresh:schedule,local,descriptors,checkReview,snapshot:fetchSnapshot};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();

;

/* Phase 2: recorded fund valuation, without rewriting historical journal amounts. */
(()=>{'use strict';
const esc=v=>escapeHtml(String(v??'')), num=v=>Number(v)||0;
const rateText=v=>Number.isFinite(v)&&v>0?formatAppRate(v):'—';
const posting=a=>a.isPosting!==false&&a.is_posting!==false;
const tracked=a=>posting(a)&&!!(a.currency||a.currency_code)&&!['LAK','NA','__PARENT__'].includes(a.currency||a.currency_code);
function lineRateText(l){const c=l.originalCurrency||l.currency||l.currency_code;if(c==='LAK')return '1';const rates=window.JournalFX14383?.lineRates?.(l);if(rates?.length)return rates.join(' / ');const amount=num(l.debit)-num(l.credit),d=JournalFX14383.base(l,'debit'),cr=JournalFX14383.base(l,'credit');const saved=Number(l.book_rate_lak||l.fx_rate_lak);const r=saved>0?saved:amount&&d!==null&&cr!==null?(d-cr)/amount:null;return rateText(r)+' LAK / '+c+(l.book_rate_lak?' · carrying':'');}
function original(r){return r.original||r}
function parentIndex(){
 const byCode=new Map(AccountingStore.accounts.map(a=>[a.code,a])),cache=new Map();
 return account=>{
  if(cache.has(account.code))return cache.get(account.code);
  const parents=[],seen=new Set([account.code]);
  let p=byCode.get(account.parentCode);
  while(p&&!posting(p)&&!seen.has(p.code)){
   parents.push(p);seen.add(p.code);p=byCode.get(p.parentCode);
  }
  cache.set(account.code,parents);return parents;
 };
}
function descendants(rows,parent,parents=parentIndex()){
 return rows.filter(r=>posting(r.account)&&parents(r.account).some(p=>p.code===parent.code));
}
function select(rows,key){if(!key)return rows;const parent=AccountingStore.accounts.find(a=>!posting(a)&&accountKey69(a)===key);return parent?descendants(rows,parent):rows.filter(r=>r.key===key);}
function hierarchy(rows,compare){
 if(compare)rows=[...rows].sort(compare);
 // Subtotals are display rows only. Financial metrics always use the leaf rows.
 const leaves=rows.filter(r=>posting(r.account)),parents=AccountingStore.accounts.filter(a=>!posting(a)).sort(compare?(a,b)=>compare({account:a},{account:b}):()=>0),result=[],emitted=new Set(), ancestry=parentIndex();
 function emit(parent,depth,path){if(path.has(parent.code))return;const children=descendants(leaves,parent,ancestry);if(!children.length)return;const next=new Set(path).add(parent.code),total={...children[0],account:{...parent,name:'\u00a0'.repeat(depth*3)+parent.name+' — subtotal'},lines:[],isSubtotal14386:true};for(const k of ['opening','debit','credit','closing','baseOpening','baseDebit','baseCredit','baseClosing','missingRates'])total[k]=children.reduce((n,r)=>n+num(r[k]),0);result.push(total);for(const p of parents.filter(a=>a.parentCode===parent.code))emit(p,depth+1,next);for(const r of children.filter(r=>r.account.parentCode===parent.code)){if(emitted.has(r.key))continue;emitted.add(r.key);result.push({...r,account:{...r.account,name:'\u00a0'.repeat((depth+1)*3)+r.account.name}})}}
 for(const p of parents.filter(p=>!parents.some(a=>a.code===p.parentCode)))emit(p,0,new Set());
 for(const r of leaves)if(!emitted.has(r.key))result.push(r);
 return result;
}
// Keep hierarchy spacing outside the account link and its navigation value.
function presentation(value){
 const raw=String(value??''),text=raw.trim(),name=text.replace(/(?: — subtotal| \(subtotal\))$/,'');
 const account=AccountingStore.accounts.find(a=>name===a.code+' — '+a.name)||AccountingStore.accounts.find(a=>name===a.name);
 let depth=0,a=account;const seen=new Set();
 while(a?.parentCode&&!seen.has(a.parentCode)){seen.add(a.parentCode);const parent=AccountingStore.accounts.find(p=>p.code===a.parentCode);if(!parent)break;depth++;a=parent;}
 const prefix=raw.match(/^\u00a0+/);if(prefix)depth=Math.ceil(prefix[0].length/3);
 return {text,name:account?.name||name,depth,subtotal:/(?: — subtotal| \(subtotal\))$/.test(text)||!!account&&!posting(account)||/^Total\s/i.test(text)};
}
function label(value,content,p=presentation(value)){return '<span class="account-indent143185" style="display:block;margin-left:'+p.depth*24+'px">'+(content??esc(p.text))+'</span>';}
function average(r){const o=original(r);if(!tracked(r.account))return '—';if(r.missingRates)return 'Valuation incomplete';if(!o.closing)return r.baseClosing?'Residual LAK value — review':'—';const rate=r.baseClosing/o.closing;if(!Number.isFinite(rate)||rate<=0)return 'Valuation mismatch — review';if(o.closing<0&&(r.account.baseType||r.account.type)==='ASSET'&&!r.account.isTechnical&&(!r.account.purpose||r.account.purpose==='regular'))return 'Negative balance — review';return rateText(rate)+' LAK / '+(r.sourceCurrency||r.currency);}
function detailRows(rows){
 const leaves=rows.filter(r=>posting(r.account)),values=[],ancestry=parentIndex();
 for(const p of AccountingStore.accounts.filter(a=>!posting(a))){const children=descendants(leaves,p,ancestry).filter(r=>{const o=original(r);return o.opening||o.debit||o.credit});if(!children.length)continue;const currencies=new Map();for(const r of children){const c=r.sourceCurrency||r.currency;currencies.set(c,(currencies.get(c)||0)+original(r).closing)}const missing=children.reduce((n,r)=>n+r.missingRates,0);values.push([p.code+' — '+p.name+' (subtotal)',[...currencies].map(([c,v])=>c+' '+balanceText69(v)).join('; '),missing?'Valuation incomplete':balanceText69(children.reduce((n,r)=>n+r.baseClosing,0)),currencies.size===1&&children.every(r=>tracked(r.account))&&!missing&&[...currencies.values()][0]!==0&&children.reduce((n,r)=>n+r.baseClosing,0)/[...currencies.values()][0]>0?rateText(children.reduce((n,r)=>n+r.baseClosing,0)/[...currencies.values()][0])+' LAK / '+[...currencies.keys()][0]:'Separate child rates']);
 for(const r of children)values.push([r.account.code+' — '+r.account.name,(r.sourceCurrency||r.currency)+' '+balanceText69(original(r).closing),r.missingRates?'Valuation incomplete':balanceText69(r.baseClosing),average(r)]);
 }
 for(const r of leaves.filter(r=>tracked(r.account)&&!r.account.parentCode))values.push([r.account.code+' — '+r.account.name,(r.sourceCurrency||r.currency)+' '+balanceText69(original(r).closing),r.missingRates?'Valuation incomplete':balanceText69(r.baseClosing),average(r)]);
 return values;
}
const headers=['Account / parent','Original closing balance','Recorded closing LAK','Average carrying rate'];
const note='Parent subtotals sum each descendant posting account once. Original currencies remain separate; there is no mixed-currency average. Recorded LAK = opening LAK + recorded debits − recorded credits. Foreign-currency tracking is automatic for all posting accounts, including System and mapping accounts. Average carrying rate = recorded closing LAK ÷ original closing balance. A mapping balance’s rate describes its recorded net valuation, not a rate to use for a new transaction. Use the General Ledger for each saved transaction/carrying rate. These are recorded values, not current market valuations. Parent and child rows are explanatory and must not be added together.';
function reportDetails(rows,kind){let selected=rows;if(['pl','expense'].includes(kind))selected=rows.filter(r=>['REVENUE','EXPENSE'].includes(r.account.baseType||r.account.type));if(kind==='bs')selected=rows.filter(r=>['ASSET','LIABILITY','EQUITY'].includes(r.account.baseType||r.account.type));if(['cf','payroll'].includes(kind))selected=rows.filter(r=>Reports79[kind==='cf'?'cash':'payroll'].includes(r.key));if(['gl','activity'].includes(kind)&&Reports79.account)selected=select(rows,Reports79.account);const values=detailRows(selected);return values.length?{currency:'Recorded valuation detail',headers,values,metrics:[],note}:null;}
function html(rows){const values=detailRows(rows);return values.length?'<h4>Recorded valuation detail</h4><div class="table-container"><table class="valuation-columns"><thead><tr>'+headers.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+values.map(r=>{const p=presentation(r[0]);return '<tr'+(p.subtotal?' class="report-subtotal143185"':'')+'>'+r.map((v,i)=>'<td>'+(p.subtotal?'<strong>':'')+(i===0?label(v):esc(v))+(p.subtotal?'</strong>':'')+'</td>').join('')+'</tr>'}).join('')+'</tbody></table></div><p class="report-note69">'+esc(note)+'</p>':'';}
window.ForeignFunds14386={presentation,label,tracked,select,hierarchy,descendants,parentIndex,average,lineRateText,reportDetails,detailRows,html};
})();

;

/* Selection-based journal arithmetic. Display only: never assigns roles or writes amounts. */
(()=>{'use strict';
const $=id=>document.getElementById(id),esc=v=>escapeHtml(String(v??''));
const amountSelector='#jeLinesBody .je-line-dr,#jeLinesBody .je-line-cr';
const selected=new Set();
let selectedRate='',selectedRateInput=null,queued=false,drag=null,host,results,signature='',noticeTimer;
const round=n=>Math.round((n+Number.EPSILON)*100)/100;
const number=v=>{const text=String(v??'').trim();return text?parseAppNumber(text):0};
const money=n=>formatAppNumber(n),rateText=n=>formatAppRate(n);
const copyIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V3H3v13h5"/></svg>';
function copyButton(value,label){return '<button type="button" class="calc-copy14391" data-copy-number="'+esc(String(value))+'" aria-label="Copy '+esc(label)+'" title="Copy '+esc(label)+'">'+copyIcon+'</button>'}
function resultValue(value,currency,label){return '<strong>'+esc(money(value))+' '+esc(currency)+'</strong>'+copyButton(value,label)}
// Same-currency amounts are magnitudes; selected LAK cells are the comparison total.
function summarize(cells,rates,chosenCurrency=''){
 const totals={},errors=[];
 for(const c of cells){if(!c.currency||c.currency==='NA'){errors.push('Choose an account for every selected amount.');continue}if(!Number.isFinite(c.amount)||c.amount<0){errors.push('Selected amounts must be valid non-negative numbers.');continue}totals[c.currency]=(totals[c.currency]||0)+c.amount;}
 for(const c of Object.keys(totals))totals[c]=round(totals[c]);
 const foreign=Object.keys(totals).filter(c=>c!=='LAK');
 if(foreign.length>1)errors.push('Select one foreign currency at a time. USD and THB amounts cannot share one conversion.');
 const currency=foreign[0]||chosenCurrency;
 const rate=Number(rates[currency]),reverse=!foreign.length&&Object.hasOwn(totals,'LAK');
 if(!currency&&!errors.length)errors.push('Select a foreign amount or a matching exchange rate.');
 else if(!(Number.isFinite(rate)&&rate>0)&&!errors.length)errors.push('Enter a positive LAK per '+currency+' rate in the journal row.');
 const result={totals,currency,rate,reverse,errors:[...new Set(errors)],hasLak:Object.hasOwn(totals,'LAK')};
 if(!errors.length&&cells.length){result.source=reverse?totals.LAK:totals[currency];result.value=round(reverse?result.source/rate:result.source*rate);if(!Number.isFinite(result.value)){result.errors.push('The selected amounts are too large to calculate.');delete result.value}else if(!reverse&&result.hasLak)result.difference=round(result.value-totals.LAK);}
 return result;
}
function read(input){const row=input.closest('tr'),a=getSelectedAccountInfo(row?.querySelector('.je-line-acc')?.value);return {input,row,a,account:a?.name||'Choose account',currency:a?.currency,amount:input.dataset.numeric88?Number(input.value):number(input.value),side:input.matches('.je-line-dr')?'DR':'CR',date:($('jeMultipleDates')?.checked?row.querySelector('.je-line-date')?.value:'')||$('jeTransDate')?.value};}
function rates(){return Object.fromEntries(Object.keys(JournalFX14383.capture()).map(c=>[c,JournalFX14383.rate(c)]))}
function differenceHtml(value,lak){
 const difference=round(value-lak),sign=difference>0?'+':difference<0?'−':'',label=difference>0?'remaining':difference<0?'over':'matched';
 return '<span class="calc-line14391 calc-difference14391" data-difference="'+difference+'">Selected LAK: '+esc(money(lak))+' · Difference: <strong>'+sign+esc(money(Math.abs(difference)))+' LAK</strong> ('+label+')'+copyButton(difference,'signed difference')+'</span>';
}
function currencyGroup(currency,html){return '<section class="calc-currency14392" data-calculation-currency="'+esc(currency)+'">'+html+'</section>'}
function selectionHtml(cells){
 const foreign=[...new Set(cells.map(c=>c.currency).filter(c=>c&&c!=='LAK'))],groups=foreign.length?foreign:[selectedRate||'LAK'],columns=[],availableRates=rates();
 let total=0,complete=true;
 for(const currency of groups){
  const group=foreign.length?cells.filter(c=>c.currency===currency):cells;
  const rowRates=group.filter(c=>c.currency!=='LAK').map(c=>JournalFX14383.lineRate(c.row,c.currency));
  const picked=selectedRateInput?.isConnected?readAppRateInput(selectedRateInput):null;
  const chosen=rowRates.length?rowRates[0]:(picked||availableRates[currency]);
  const s=summarize(group,{...availableRates,[currency]:chosen},selectedRate),lines=[];
  if(rowRates.some(r=>r!==chosen))s.errors=['Selected lines use different rates. Select lines with the same transaction rate.'];
  if(s.errors.length){complete=false;lines.push('<span class="calc-warning14391">'+s.errors.map(esc).join(' ')+'</span>')}
  else if(s.value!==undefined){
   total+=s.value;
   lines.push('<span class="calc-line14391"><b>Selected '+esc(s.reverse?'LAK':s.currency)+' total</b> · '+esc(money(s.source))+' '+esc(s.reverse?'LAK':s.currency)+(s.reverse?' ÷ ':' × ')+esc(rateText(s.rate))+' LAK/'+esc(s.currency)+' = '+resultValue(s.value,s.reverse?s.currency:'LAK','converted total')+'</span>');
   const accounts=[];for(const c of group.filter(c=>c.currency!=='LAK'))accounts.push('<span class="calc-line14391 calc-muted14391">'+esc(c.account)+' · '+esc(c.side)+' '+esc(money(c.amount))+' '+esc(c.currency)+' × '+esc(rateText(s.rate))+' = '+resultValue(round(c.amount*s.rate),'LAK',c.account+' equivalent')+'</span>');
   lines.push('<div class="calc-accounts14394">'+accounts.join('<span class="calc-separator14394"> · </span>')+'</div>');
  }else complete=false;
  columns.push(currencyGroup(currency,lines.join('')));
 }
 const unknown=cells.some(c=>!c.currency);
 if(unknown){complete=false;columns.push('<span class="calc-warning14391">Choose an account for every selected amount.</span>')}
 const lak=cells.filter(c=>c.currency==='LAK'),validLak=lak.every(c=>Number.isFinite(c.amount)&&c.amount>=0);
 if(!validLak)columns.push('<span class="calc-warning14391">Selected LAK amounts must be valid non-negative numbers.</span>');
 if(complete&&validLak&&foreign.length&&lak.length)columns.push('<div class="calc-comparison14392">'+(foreign.length>1?'<span class="calc-line14391">Combined LAK equivalent: '+resultValue(round(total),'LAK','combined equivalent')+'</span>':'')+differenceHtml(round(total),lak.reduce((sum,c)=>sum+c.amount,0))+'</div>');
 return columns.join('');
}
function decorate(){
 for(const input of document.querySelectorAll(amountSelector)){
  const cell=input.closest('td');if(!cell)continue;
  if(!cell.classList.contains('calc-amount-cell14391'))cell.classList.add('calc-amount-cell14391');
  let pick=cell.querySelector('.calc-pick14391');
  if(!pick){pick=document.createElement('button');pick.type='button';pick.className='calc-pick14391';pick.textContent='✓';cell.append(pick)}
  pick._amount14391=input;
  const checked=selected.has(input),side=input.matches('.je-line-dr')?'Debit':'Credit';
  const pressed=String(checked),label='Select '+side+' amount for calculation';if(pick.getAttribute('aria-pressed')!==pressed)pick.setAttribute('aria-pressed',pressed);if(pick.getAttribute('aria-label')!==label)pick.setAttribute('aria-label',label);if(pick.title!==label)pick.title=label;if(cell.classList.contains('calc-selected14391')!==checked)cell.classList.toggle('calc-selected14391',checked);
 }
}
function visible(){const card=$('journalEntry98');return !!card?.getClientRects().length&&document.documentElement.dataset.device132!=='phone'&&!window.personalJournal1437?.active&&!$('loginGate')?.matches(':not(.is-authenticated)')}
function layout(){
 if(!host)return;const show=!!selected.size&&!!signature&&visible();host.hidden=!show;document.body.classList.toggle('has-calculation14391',show);
 if(!show){document.documentElement.style.setProperty('--calculation-height14391','0px');return}
 const main=document.querySelector('.main-content-area');if(!main)return;
 if(!main.dataset.calcPadding14391){main.dataset.calcPadding14391='1';main.style.setProperty('--calc-original-padding14391',getComputedStyle(main).paddingBottom)}
 if(show){const left=Math.max(0,main.getBoundingClientRect().left);host.style.left=left+'px';document.documentElement.style.setProperty('--calculation-height14391',Math.ceil(host.getBoundingClientRect().height)+'px')}
 else document.documentElement.style.setProperty('--calculation-height14391','0px');
}
function render(){
 queued=false;if(!host)return;
 for(const n of selected)if(!n.isConnected||!n.matches(amountSelector))selected.delete(n);
 if(!visible()||window.entry1430?.mode==='single'){clear();return}
 decorate();
 const foreignSelected=[...selected].some(n=>read(n).currency!=='LAK');
 for(const input of document.querySelectorAll('[data-fx-rate14383]'))input.classList.toggle('calc-rate-selected14391',!foreignSelected&&selectedRate===input.dataset.fxRate14383);
 const html=selected.size?selectionHtml([...selected].map(read)):'';
 if(html!==signature){results.innerHTML=html;signature=html}
 results.hidden=!html;layout();
}
function refresh(){if(!queued){queued=true;requestAnimationFrame(render)}}
function clear(){for(const input of selected){input.closest('td')?.classList.remove('calc-selected14391');input.closest('td')?.querySelector('.calc-pick14391')?.setAttribute('aria-pressed','false')}selected.clear();selectedRate='';selectedRateInput=null;drag=null;signature='';if(results)results.replaceChildren();document.querySelectorAll('.calc-rate-selected14391').forEach(n=>n.classList.remove('calc-rate-selected14391'));clearTimeout(noticeTimer);if($('calcCopyStatus14391'))$('calcCopyStatus14391').textContent='';layout()}
function changed(){if(selected.size&&visible())refresh()}
function toggle(input){if(selected.has(input))selected.delete(input);else selected.add(input);refresh()}
async function copy(value,button){
 value=Number(value).toLocaleString(appNumberLocale(),{useGrouping:false,maximumFractionDigits:8});
 const active=document.activeElement,start=active?.selectionStart,end=active?.selectionEnd;
 try{
  if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(value);
  else{const field=document.createElement('textarea');field.value=value;field.style.cssText='position:fixed;left:-10000px;top:0';document.body.append(field);field.select();const ok=document.execCommand('copy');field.remove();active?.focus?.({preventScroll:true});if(start!=null)active.setSelectionRange?.(start,end);if(!ok)throw Error('copy unavailable')}
  $('calcCopyStatus14391').textContent='Copied';button.title='Copied';
 }catch{$('calcCopyStatus14391').textContent='Copy unavailable. Select the displayed result and copy manually.'}
 clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>{$('calcCopyStatus14391').textContent=''},3500);
}
function ready(){
 if(!$('jeLinesBody'))return;
 host=document.createElement('section');host.id='journalCalculation14391';host.className='no-print';host.hidden=true;host.setAttribute('aria-label','Selected amount calculations');
 host.innerHTML='<div id="calcResults14391" aria-live="polite" aria-atomic="true"></div><span id="calcCopyStatus14391" role="status"></span>';
 document.body.append(host);results=$('calcResults14391');
 host.addEventListener('click',e=>{const b=e.target.closest('[data-copy-number]');if(b)void copy(b.dataset.copyNumber,b)});
 const card=$('journalEntry98'),body=$('jeLinesBody');
 card.addEventListener('input',changed);card.addEventListener('change',changed);
 // Rate controls can be moved into the journal header by the responsive layout.
 const chooseRate=e=>{if(selected.size&&visible()&&e.target.matches('[data-fx-rate14383],[data-line-rate291="fxRate14383"]')){
  selectedRate=e.target.dataset.fxRate14383||getSelectedAccountInfo(e.target.closest('tr')?.querySelector('.je-line-acc')?.value)?.currency||'';
  selectedRateInput=e.target;refresh();
 }};
 document.addEventListener('focusin',chooseRate,true);document.addEventListener('click',chooseRate,true);
 document.addEventListener('input',e=>{if(e.target.matches('[data-fx-rate14383]'))changed()},true);
 body.addEventListener('click',e=>{const pick=e.target.closest('.calc-pick14391');if(pick){e.preventDefault();e.stopPropagation();toggle(pick._amount14391)}},true);
 document.addEventListener('pointerdown',e=>{
  if(e.button!==0||!(e.ctrlKey||e.metaKey)||!e.target.closest('#jeLinesBody')||!visible())return;
  if(host.contains(e.target)||e.target.closest('[data-fx-rate14383],#journalRates14383,.calc-pick14391'))return;
  const input=e.target.closest('#jeLinesBody td')?.querySelector('.je-line-dr,.je-line-cr');
  if(!input)return;
  const inputs=[...body.querySelectorAll('.je-line-dr,.je-line-cr')],start=inputs.indexOf(input),base=new Set(selected),add=!selected.has(input);
  e.preventDefault();if(add)selected.add(input);else selected.delete(input);
  if(e.pointerType!=='touch')drag={inputs,start,base,add};
  refresh();
 },true);
 document.addEventListener('pointermove',e=>{if(!drag)return;const input=document.elementFromPoint(e.clientX,e.clientY)?.closest('#jeLinesBody td')?.querySelector('.je-line-dr,.je-line-cr'),end=drag.inputs.indexOf(input);if(end<0||end===drag.start&&!drag.moved)return;drag.moved=true;e.preventDefault();window.getSelection()?.removeAllRanges();selected.clear();for(const n of drag.base)selected.add(n);const r1=Math.floor(drag.start/2),r2=Math.floor(end/2),c1=drag.start%2,c2=end%2;for(let r=Math.min(r1,r2);r<=Math.max(r1,r2);r++)for(let c=Math.min(c1,c2);c<=Math.max(c1,c2);c++){const n=drag.inputs[r*2+c];if(drag.add)selected.add(n);else selected.delete(n)}refresh()});
 document.addEventListener('pointerup',()=>{drag=null});document.addEventListener('pointercancel',()=>{drag=null});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&selected.size)clear()});
 new MutationObserver(records=>{if(visible()&&records.some(r=>[...r.addedNodes,...r.removedNodes].some(n=>n.nodeName==='TR'||n.nodeName==='INPUT')))refresh()}).observe(body,{childList:true,subtree:true});
 const reset=window.clearJournalEntry;window.clearJournalEntry=function(...args){clear();return reset.apply(this,args)};
 const editor=window.loadEntryForEdit;window.loadEntryForEdit=function(...args){clear();return editor.apply(this,args)};
 window.addEventListener('page113',()=>{if(visible())refresh();else if(selected.size)clear()});window.addEventListener('resize',layout);
 window.visualViewport?.addEventListener('resize',layout);
 new ResizeObserver(layout).observe(host);new ResizeObserver(layout).observe(document.querySelector('.main-content-area'));
 new MutationObserver(()=>{if(selected.size&&!visible())clear()}).observe(card,{attributes:true,attributeFilter:['hidden','class']});
 refresh();
}
window.JournalCalculation14391={summarize,refresh:changed,clear,get selected(){return [...selected].map(read)}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();

;

/* One entry menu shared by active journal, review and history. */
(()=>{'use strict';
let menu=null,anchor=null;const actions=new WeakMap();
function close(focus=false){menu?.remove();menu=null;if(focus&&anchor?.isConnected)anchor.focus();anchor=null}
function open(row,event){const body=row.closest('tbody'),id=row.dataset.entryId,entry=actions.get(body)?.get(id);if(!entry?.length)return;close();anchor=row;menu=document.createElement('div');menu.className='journal-entry-menu14387';menu.setAttribute('role','menu');menu.setAttribute('aria-label','Journal '+(row.dataset.entryNumber||id)+' actions');const label=document.createElement('strong');label.textContent=row.dataset.entryNumber||id;menu.append(label);for(const button of entry){button.setAttribute('role','menuitem');menu.append(button)}document.body.append(menu);const box=anchor.getBoundingClientRect();menu.style.left=Math.max(8,Math.min(event?event.clientX+6:box.left,innerWidth-menu.offsetWidth-8))+'px';menu.style.top=Math.max(8,Math.min(event?event.clientY+6:box.bottom+4,innerHeight-menu.offsetHeight-8))+'px';menu.querySelector('button:not(:disabled)')?.focus()}
function decorate(body,records=[],personal=false){if(!body)return;const previous=actions.get(body),map=new Map();body.closest('table')?.classList.add('journal-no-actions14388');
 for(const row of body.querySelectorAll('tr[data-entry-id]')){const id=row.dataset.entryId;if(map.has(id))continue;const host=row.querySelector('.transaction-review-actions');if(!host)continue;
  const label=host.parentElement.querySelector(':scope>span'),entryLabel=label?.textContent||id,buttons=[...host.querySelectorAll('button')];
  if(personal){const root=body.closest('#personalWorkspace1437');for(const button of buttons)button.onclick=()=>{const event=new MouseEvent('click',{bubbles:true}),proxy=button.cloneNode(true);proxy.hidden=true;root.append(proxy);proxy.dispatchEvent(event);proxy.remove();};}
  else if(document.documentElement.dataset.device132==='tablet'){const view=document.createElement('button');view.type='button';view.className='je-btn je-btn-secondary';view.textContent='View entry';view.onclick=()=>showJournalSource69(encodeURIComponent(id));buttons.unshift(view);}
  const trigger=document.createElement('span');trigger.className='entry-menu-trigger14387';trigger.dataset.entryMenu14387=id;if(buttons.length){trigger.setAttribute('aria-label','Actions for '+entryLabel);trigger.setAttribute('aria-haspopup','menu');trigger.title='Double-click this row for entry actions';}if(label)trigger.append(...label.childNodes);else trigger.textContent=id;label?.replaceWith(trigger);host.remove();map.set(id,buttons);
 }
 // A heading may precede a freshly rendered action host. Only reuse a prior
 // menu after processing every new host, otherwise the heading masks it.
 for(const row of body.querySelectorAll('tr[data-entry-id]')){const id=row.dataset.entryId;if(!map.has(id)&&previous?.has(id))map.set(id,previous.get(id));if(map.get(id)?.length){row.tabIndex=0;row.setAttribute('aria-label','Journal '+(row.dataset.entryNumber||id)+'; Enter for actions');}else{row.removeAttribute('tabindex');row.removeAttribute('aria-label');}}actions.set(body,map);
}
function ready(){const render=window.renderTransactionReviewTable;window.renderTransactionReviewTable=function(body,records,...args){close();const result=render.call(this,body,records,...args);decorate(body,records);return result};document.addEventListener('click',e=>{if(menu?.contains(e.target)){if(e.target.closest('button'))close();return}if(menu)close()});document.addEventListener('dblclick',e=>{if(e.target.closest('button,input,select,a'))return;const row=e.target.closest('tr[data-entry-id]');if(row&&actions.has(row.closest('tbody')))open(row,e)});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu){e.preventDefault();close(true);return}if(menu&&['ArrowDown','ArrowUp','Home','End'].includes(e.key)){const buttons=[...menu.querySelectorAll('button:not(:disabled)')],i=buttons.indexOf(document.activeElement);e.preventDefault();buttons[e.key==='Home'?0:e.key==='End'?buttons.length-1:(i+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length]?.focus();return}if(e.key==='Enter'&&e.target.matches('tr[data-entry-id]')){e.preventDefault();open(e.target)}});window.addEventListener('page113',()=>close());window.addEventListener('resize',()=>close());}
window.JournalEntryMenu14387={close,decorate};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();

;

/* Display-only pagination. Source rows stay available for exports. */
(()=>{'use strict';const states=new WeakMap(),tables=new Set();let queued=false;
function restoreSpans(table){for(const cell of table.querySelectorAll('[data-page-cell14383]'))cell.remove();for(const cell of table.querySelectorAll('[data-page-span14383]')){cell.rowSpan=Number(cell.dataset.pageSpan14383);delete cell.dataset.pageSpan14383}}
// Use one floating control among the paginated tables in the active work area.
const pagerSelector='.transaction-pages14340,.table-pages14383,.audit-pager377';
let activeBar=null,candidates=[],dockFrame=0;
function placeDock(){
 dockFrame=0;let selected=null,best=Infinity;
 const workspace=document.getElementById('printableDocArea');
 const viewport=workspace?.getBoundingClientRect(),center=viewport?(viewport.top+viewport.bottom)/2:innerHeight/2;
 for(const bar of candidates){
  if(!bar.isConnected||bar.closest('[hidden]')||!bar.closest('.tab-content.active'))continue;
  const table=bar.previousElementSibling?.matches('table')?bar.previousElementSibling:bar.previousElementSibling?.querySelector('table');
  if(!table?.getClientRects().length)continue;
  const box=table.getBoundingClientRect(),distance=Math.max(0,center-box.bottom,box.top-center);
  if(distance<best){best=distance;selected=bar;}
 }
 if(activeBar!==selected){activeBar?.removeAttribute('data-current-pager');selected?.setAttribute('data-current-pager','');activeBar=selected;}
 if(selected&&viewport)selected.style.setProperty('--pager-center',((viewport.left+viewport.right)/2)+'px');
}
function updateDock(){
 candidates=[...document.querySelectorAll('.tab-content.active :is('+pagerSelector+')')];
 placeDock();
}
function scheduleDock(){if(!dockFrame)dockFrame=requestAnimationFrame(placeDock);}
document.addEventListener('scroll',()=>{if(candidates.length>1)scheduleDock();},true);
window.addEventListener('resize',scheduleDock);
const wholeView='#gptDrafts143129,#personalWorkspace1437,.assigned-ledger14281,#transactions-recurring,#userEntryHistoryPanel,#userEntryReviewCards,#finalRecordsOverlay,#budgetHistory14316,#transactions-voided,#auditDetails14361';
function install(table){if(table.dataset.ownPager14383||table.closest(wholeView)||!table.closest('#transactions-journal,#transactions-all')||[...table.tBodies].reduce((n,b)=>n+b.rows.length,0)<=100){const prior=states.get(table);prior?.bar.remove();restoreSpans(table);table.querySelectorAll('[data-page-hidden14383]').forEach(row=>row.removeAttribute('data-page-hidden14383'));states.delete(table);tables.delete(table);return}if(table.closest('#document-editor105,[contenteditable=true],#journalEntry98,.phone-app132,form,.r79-original'))return;const bodies=[...table.tBodies];if(!bodies.length)return;let s=states.get(table);const rows=bodies.flatMap(b=>[...b.rows]);
 if(!s){const bar=document.createElement('div');bar.className='table-pages14383 no-print';bar.setAttribute('role','navigation');bar.setAttribute('aria-label','Table pagination');const prev=document.createElement('button'),label=document.createElement('span'),next=document.createElement('button');prev.type=next.type='button';prev.className=next.className='je-btn je-btn-secondary';prev.textContent='Previous';next.textContent='Next';bar.append(prev,label,next);s={page:0,table,bar,prev,label,next,rows:[]};states.set(table,s);tables.add(table);prev.onclick=()=>turn(s,-1);next.onclick=()=>turn(s,1)}
 if(rows.length!==s.rows.length||rows.some((r,i)=>r!==s.rows[i])){if(!table.dataset.preservePage14397)s.page=0;s.ranges=entryPageRanges14340(rows,r=>r.dataset.entryId,()=>1,r=>[...r.cells].reduce((max,c)=>Math.max(max,c.rowSpan||1),1))}s.rows=rows;const container=table.closest('.table-container,.r79-table,.data-table82')||table;if(container.nextElementSibling!==s.bar)container.after(s.bar);paint(s)}
function turn(s,delta){s.page+=delta;paint(s);s.table.scrollIntoView({block:'start',inline:'nearest',behavior:'instant'})}
function reset(table){const s=states.get(table);if(s)s.page=0}
function refresh(table){install(table)}
function paint(s){const count=s.ranges.length;s.page=Math.max(0,Math.min(s.page,count-1));for(const [i,row] of s.rows.entries()){const [start,end]=s.ranges[s.page],hide=i<start||i>=end;if(row.hasAttribute('data-page-hidden14383')!==hide)row.toggleAttribute('data-page-hidden14383',hide)}const value=`${s.page+1} of ${count}`;if(s.label.textContent!==value)s.label.textContent=value;s.prev.disabled=s.page===0;s.next.disabled=s.page===count-1;s.bar.hidden=count===1;}
function scan(){queued=false;for(const table of tables)if(!table.isConnected){states.get(table)?.bar.remove();tables.delete(table)}document.querySelectorAll('.tab-content.active table,.modal-overlay.active table,.ui-dialog108 table').forEach(install);updateDock()}
function schedule(){if(!queued){queued=true;requestAnimationFrame(scan)}}
function ready(){
 new MutationObserver(records=>{
  for(const r of records){
   if(r.target.closest?.(pagerSelector))continue;
   if(r.target.closest?.('table')||[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&(n.matches('table,'+pagerSelector)||n.querySelector('table,'+pagerSelector)))){
    schedule();break;
   }
  }
 }).observe(document.body,{childList:true,subtree:true});
 window.addEventListener('page113',schedule);scan();
}
window.tablePagination14383={scan,restoreSpans,reset,refresh};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();

;
