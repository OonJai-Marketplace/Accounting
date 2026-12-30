/* scripts/carry-forward-v142.js */
/* Read-only presentation of saved year-end checkpoints. Never enters JournalModule. */
(function(){
'use strict';
const state={owner:null,client:null,rows:[],loaded:false,loading:false,error:'',request:0};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const profile=()=>typeof liveProfile==='undefined'?null:liveProfile;
const amount=n=>typeof formatAppNumber==='function'?formatAppNumber(n):Number(n).toLocaleString();
function syncOwner(){const p=profile(),key=p?.id+'|'+p?.role+'|'+(window.workspaceRequest138?.target||'');const client=typeof ojmDb==='undefined'?null:ojmDb;if(state.owner!==key||state.client!==client){state.owner=key;state.client=client;state.rows=[];state.loaded=false;state.loading=false;state.error='';state.request++;document.getElementById('carryForward142')?.remove();}return p?.role==='admin';}
function render(){
 if(!syncOwner())return;
 const card=document.querySelector('#transactions-all > .je-card,#journalHistory14316 > .je-card');if(!card)return;
 let host=document.getElementById('carryForward142');if(!host){host=document.createElement('section');host.id='carryForward142';card.append(host);}
 if(card.lastElementChild!==host)card.append(host);
 const signature=JSON.stringify([state.loading,state.loaded,state.error]);if(host.carryRows142===state.rows&&host.dataset.carryState142===signature)return;host.carryRows142=state.rows;host.dataset.carryState142=signature;
 const open=new Set([...host.querySelectorAll('[data-carry-year][open]')].map(d=>d.dataset.carryYear));
 const rows=[...new Map(state.rows.map(r=>[Number(r.year),r])).values()].sort((a,b)=>b.year-a.year);
 host.innerHTML='<header><h3>Year-end records</h3><button type="button" class="je-btn je-btn-secondary" data-refresh-carry '+(state.loading?'disabled':'')+'>Refresh</button></header>'+
 (state.loading&&!state.loaded?'<p role="status">Loading saved year-end records…</p>':state.error?'<p role="alert">Unable to load year-end records: '+esc(state.error)+'. Use Refresh to try again.</p>':!state.loaded?'<p role="status">Loading saved year-end records…</p>':!rows.length?'<p>No completed year-end closing records are available.</p>':
 rows.map(r=>{
 const year=Number(r.year),balances=Array.isArray(r.balances)?r.balances:[],totals=Object.create(null);
 const lines=balances.map(b=>{const n=Number(b.balance);if(!Number.isFinite(n))throw Error('Invalid saved opening balance');const c=String(b.currency||'');totals[c]??={debit:0,credit:0};totals[c].debit+=Math.max(n,0);totals[c].credit+=Math.max(-n,0);return '<tr><td>'+esc(b.code)+' · '+esc(b.name)+'</td><td>'+esc(c)+'</td><td>'+amount(Math.max(n,0))+'</td><td>'+amount(Math.max(-n,0))+'</td><td>'+(b.base_balance==null&&c!=='LAK'?'Rate missing':amount(c==='LAK'?n:b.base_balance))+'</td><td>'+(c==='LAK'?'1':n&&b.base_balance!=null&&Number(b.base_balance)/n>0?esc(formatAppRate(b.base_balance/n)):n===0&&Number(b.base_balance)?'Residual LAK value — review':'—')+'</td></tr>';}).join('');
 return '<details data-carry-year="'+year+'" '+(open.has(String(year))?'open':'')+'><summary><strong>Closed year: '+year+'</strong><span>'+esc(formatAppDate(year+'-12-31'))+' · '+balances.length+' account balances</span></summary><div class="carry-content142"><p>Source: completed '+year+' year-end closing'+(r.closed_at?' · Closed '+esc(formatAppDate(r.closed_at,true)):'')+'. Read-only saved checkpoint.</p><div class="table-container"><table><thead><tr><th>Account</th><th>Currency</th><th>Debit</th><th>Credit</th><th>LAK carrying balance</th><th>LAK / unit</th></tr></thead><tbody>'+lines+'</tbody><tfoot>'+Object.entries(totals).map(([c,t])=>'<tr><th>Total</th><th>'+esc(c)+'</th><th>'+amount(t.debit)+'</th><th>'+amount(t.credit)+'</th><th colspan="2"></th></tr>').join('')+'</tfoot></table></div>'+(!balances.length?'<p>No nonzero balances were saved for this closing.</p>':'')+'<button type="button" class="je-btn je-btn-secondary" data-print-year143112="'+year+'">Print Report</button><p>Review this saved report before manually entering next year’s opening balances.</p></div></details>';
 }).join(''));
 host.querySelector('[data-refresh-carry]').onclick=()=>load(true);
 host.querySelectorAll('[data-print-year143112]').forEach(b=>b.onclick=()=>printRecord(state.rows.find(r=>String(r.year)===b.dataset.printYear143112)));

}
async function load(force=false){
 if(!syncOwner())return;if(state.loading||state.loaded&&!force){render();return;}
 if(typeof ojmDb==='undefined'||!ojmDb)return;
 const request=++state.request,owner=state.owner,client=ojmDb;state.loading=true;state.error='';render();
 try{const read=async()=>{const result=await client.from('year_closings136').select('year,closed_at,balances,closing_entries').order('year',{ascending:false}).limit(300);if(result.error)throw result.error;if(!Array.isArray(result.data))throw Error('Saved closing records could not be read.');return {data:result.data}};const result=window.offline14239?await offline14239.snapshot('year-end-reports143112',read):await read();
 syncOwner();if(request!==state.request||owner!==state.owner)return;
 if(result.error)throw Error(result.error.message||'Request failed');
 const records=result.data||[];
 if(records.some(r=>!Number.isInteger(Number(r.year))||!Array.isArray(r.balances)||r.balances.some(b=>!Number.isFinite(Number(b.balance)))))throw Error('Saved closing record has an invalid format');
 state.rows=records;state.loaded=true;
 }catch(e){if(request!==state.request||owner!==state.owner)return;state.rows=[];state.loaded=false;state.error=e.message||'Request failed';}
 finally{if(request===state.request&&owner===state.owner){state.loading=false;render();}}
}
const previous=window.renderAllTransactionsTable;
window.renderAllTransactionsTable=function(...args){const result=previous.apply(this,args);render();load();return result;};
window.addEventListener('page113',()=>{syncOwner();if(document.querySelector('.tab-content.active')?.id==='transactions-all')load();});
window.addEventListener('focus',()=>{if(document.querySelector('.tab-content.active')?.id==='transactions-all')load(true);});
function reportHTML(record){
 const totals={},rows=record.balances||[];let base=0,missing=false;
 const body=rows.map(b=>{const n=Number(b.balance),c=b.currency,v=c==='LAK'?n:b.base_balance;totals[c]??={dr:0,cr:0};totals[c].dr+=Math.max(n,0);totals[c].cr+=Math.max(-n,0);if(v==null)missing=true;else base+=Number(v);return '<tr><td>'+esc(b.code+' · '+b.name)+'</td><td>'+esc(b.type||'')+'</td><td>'+esc(c)+'</td><td>'+amount(Math.max(n,0))+'</td><td>'+amount(Math.max(-n,0))+'</td><td>'+(v==null?'Missing':amount(v))+'</td><td>'+(c==='LAK'?'1':n&&v!=null&&Number(v)/n>0?esc(formatAppRate(v/n)):'—')+'</td></tr>'}).join('');
 return '<p>Saved year-end balances for review and manual opening entry. This report does not post or transfer any amounts to the next year.</p>'+(record.closed_at?'<p>Closed: '+esc(formatAppDate(record.closed_at,true))+'</p>':'')+'<table><thead><tr><th>Account</th><th>Type</th><th>CCY</th><th>Debit</th><th>Credit</th><th>LAK balance</th><th>LAK / unit</th></tr></thead><tbody>'+body+'</tbody></table>'+(!rows.length?'<p>No posted balances for this year.</p>':'')+'<h3>Currency totals</h3><table><thead><tr><th>CCY</th><th>Debit</th><th>Credit</th><th>Difference</th></tr></thead><tbody>'+Object.entries(totals).map(([c,t])=>'<tr><td>'+esc(c)+'</td><td>'+amount(t.dr)+'</td><td>'+amount(t.cr)+'</td><td>'+amount(t.dr-t.cr)+'</td></tr>').join('')+'</tbody></table><p>Net LAK balance (debit positive): '+(missing?'Incomplete saved valuations':amount(base))+'.</p><p>Income and expense balances are included for the annual review; they are not next-year opening balances. Verify asset, liability, equity and system balances before recording the new opening journal.</p>';
}
function printRecord(record){if(!syncOwner()||!record)return;return print82('Year-end Balance Report',reportHTML(record),String(record.year));}
window.carryForward142={load,render,reportHTML,printRecord};
})()
;

;
/* scripts/recovery-reset-fix-v142.js */
/* Range cleanup is provided solely by Backup & Recovery. */
(function(){
 'use strict';
 function showRecoveryNote(){
  const host=document.getElementById('settings-recovery113');
  if(!host||document.getElementById('recoveryServiceNote142'))return;
  const note=document.createElement('p');
  note.id='recoveryServiceNote142';
  note.textContent='Account recovery uses the secure company recovery service.';
  host.prepend(note);
 }
 function install(){showRecoveryNote();window.addEventListener('page113',showRecoveryNote);}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
;
;
/* scripts/post-entry-diagnostics-v142.js */
/* Version 142 focused repair: visible, exact Post Double Entry diagnostics. */
(function(){'use strict';
 const byId=id=>document.getElementById(id);
 let touched=false,batchDepth261=0,batchDirty261=false,generalPresent261=false;
 function started(){return touched||!!JournalModule.editingEntryId||!!byId('jeGeneralMemo')?.value.trim()||[...document.querySelectorAll('#jeLinesBody .je-line-acc,#jeLinesBody .je-line-dr,#jeLinesBody .je-line-cr,#jeLinesBody .je-line-memo')].some(n=>n.value.trim())}
 const number=(value,input)=>{const clean=String(value??'').trim();if(!clean)return 0;const n=input?.dataset.numeric88||input?.type==='number'?Number(clean):parseAppNumber(clean);return Number.isFinite(n)?n:NaN};
 const money=value=>typeof formatAppNumber==='function'?formatAppNumber(value):Number(value).toLocaleString(undefined,{maximumFractionDigits:2});
 function diagnose(){
  const rows=[...document.querySelectorAll('#jeLinesBody tr')],problems=[];
  const general=(byId('jeGeneralMemo')?.value||'').trim();
  let used=0;
  rows.forEach((row,index)=>{
   const raw=(row.querySelector('.je-line-acc')?.value||'').trim(),drRaw=(row.querySelector('.je-line-dr')?.value||'').trim(),crInput=row.querySelector('.je-line-cr'),crRaw=(crInput?.value||'').trim();
   if(!raw&&!drRaw&&!crRaw)return;used++;
   const date=(byId('jeMultipleDates')?.checked?row.querySelector('.je-line-date')?.value:'')||byId('jeTransDate')?.value||'';
   const account=typeof getSelectedAccountInfo==='function'?getSelectedAccountInfo(raw):null,dr=number(drRaw,row.querySelector('.je-line-dr')),cr=number(crRaw,crInput);
   if(!date)problems.push(`Row ${index+1}: select a transaction date.`);
   if(!raw)problems.push(`Row ${index+1}: select an account.`);else if(!account)problems.push(`Row ${index+1}: “${raw}” is not a valid Chart of Accounts account.`);
   if(Number.isNaN(dr)||dr<0)problems.push(`Row ${index+1}: Debit must be zero or a positive number.`);
   if(Number.isNaN(cr)||cr<0)problems.push(`Row ${index+1}: Credit must be zero or a positive number.`);
   if(Number.isFinite(dr)&&Number.isFinite(cr)){if(dr>0&&cr>0)problems.push(`Row ${index+1}: enter an amount in Debit or Credit—not both.`);else if(!(dr>0)&&!(cr>0))problems.push(`Row ${index+1}: enter a Debit or Credit amount.`);}
   if(account&&cr>0&&crInput?.dataset.currency&&crInput.dataset.currency!==account.currency)problems.push(`Row ${index+1}: ${account.name} requires ${account.currency}.`);
  });
  if(used&&!general)problems.unshift('Add the General Description / Memo.');
  let state={grouped:{},errors:[],differences:[]};try{state=getMultiDateJournalState()}catch(error){problems.push(error.message||'The entry could not be calculated.');}
  for(const message of state.errors||[])if(!problems.includes(message))problems.push(message);
  const differences=(state.differences||[]).map(d=>{const gap=Math.abs(Number(d.debit)-Number(d.credit)),side=Number(d.debit)>Number(d.credit)?'Credit':'Debit';return `${formatAppDate(d.date)} · ${d.currency}: add ${side} ${money(gap)} (DR ${money(d.debit)} / CR ${money(d.credit)}).`;});
  if(!used)return {valid:false,label:'Enter debit and credit',details:'Start with at least two posting lines: one Debit and one Credit.'};
  const gaps=(state.differences||[]).map(d=>`${Object.keys(state.grouped||{}).length>1?formatAppDate(d.date)+' · ':''}Add ${Number(d.debit)>Number(d.credit)?'CR':'DR'} ${d.currency} ${money(Math.abs(Number(d.debit)-Number(d.credit)))}`);
  if(problems.length||gaps.length)return {valid:false,label:[...(problems.length?[problems[0]]:[]),...gaps,...(state.warnings||[])].join(' · '),details:[...problems,...differences,...(state.warnings||[])].join('\n')};
  const dates=Object.keys(state.grouped||{}).length;return {valid:true,label:state.warnings?.[0]||'✓ Balanced',details:`${(state.warnings||[]).join(' ')} Ready to post. Debit equals Credit${dates>1?` for all ${dates} dates`:''} in every currency.`};
 }
 function install(){
  if(!byId('jeBalanceIndicator')||window.postEntryDiagnostics142Installed)return;window.postEntryDiagnostics142Installed=true;
  const original=window.calculateJournalBalance;
  window.calculateJournalBalance=function(){
   if(batchDepth261){batchDirty261=true;return;}
   try{original?.apply(this,arguments)}catch(_){}
   generalPresent261=!!byId('jeGeneralMemo')?.value.trim();const result=diagnose(),badge=byId('jeBalanceIndicator'),post=byId('btnPostJournal');if(!badge)return;
   const hidden=!started(),label=`${result.label}. ${result.details}`,kind='je-status-badge '+(result.valid?'balanced':'unbalanced');if(badge.hidden!==hidden)badge.hidden=hidden;if(badge.textContent!==result.label)badge.textContent=result.label;if(badge.title!==result.details)badge.title=result.details;if(badge.getAttribute('aria-label')!==label)badge.setAttribute('aria-label',label);if(badge.className!==kind)badge.className=kind;if(post&&post.disabled===result.valid)post.disabled=!result.valid;
   window.JournalCalculation14391?.refresh();
  };
  window.JournalRendering261={batch(fn){batchDepth261++;try{return window.JournalUndo143103?.batch?JournalUndo143103.batch(fn):fn();}finally{batchDepth261--;if(!batchDepth261&&batchDirty261){batchDirty261=false;window.calculateJournalBalance();}}}};
  const changed=event=>{const target=event.target;if(target.closest('#journalEntry98,#journalRates14383')){touched=true;if(target.getAttribute('on'+event.type)?.includes('calculateJournalBalance'))return;if(target.matches('.je-line-memo')||target.id==='jeGeneralMemo'&&!!target.value.trim()===generalPresent261)return;window.calculateJournalBalance()}};
  document.addEventListener('input',changed);document.addEventListener('change',changed);
  const reset=window.clearJournalEntry;window.clearJournalEntry=function(...args){touched=false;const result=reset.apply(this,args);touched=false;window.calculateJournalBalance();return result};
  window.calculateJournalBalance();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();

;
/* scripts/focused-v1422.js */
/* Focused v142.2 presentation and post-reset browser-cache repair. */
(function(){'use strict';
window.readQuoteStyle1422=function(f){const n=(key,min,max,fallback)=>{const value=Number(f.elements[key]?.value);return Number.isFinite(value)?Math.max(min,Math.min(max,value)):fallback};return {quoteFont:f.elements.quoteFont117.value,quoteColor:f.elements.quoteColor117.value,quoteAngle:n('quoteAngle117',-30,30,-12),quoteX:n('quoteX117',0,90,68),quoteY:n('quoteY117',0,85,52),quoteSize:n('quoteSize1422',12,44,27),quoteOutlineColor:f.elements.quoteOutlineColor1422.value,quoteOutlineWidth:n('quoteOutlineWidth1422',0,3,0),quoteShadowColor:f.elements.quoteShadowColor1422.value,quoteShadowBlur:n('quoteShadowBlur1422',0,12,0),quoteShadowOffset:n('quoteShadowOffset1422',0,6,0)};};
function stamp(value){const s=String(value||'');if(/^\d{4}-\d{2}-\d{2}/.test(s))return Date.parse(s);const m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);if(m)return Date.parse(`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`);return Date.parse(s);}
let checking=null;
async function cleanResetCache(){
 if(!ojmDb||liveProfile?.role!=='admin')return;if(checking)return checking;
 checking=(async()=>{const user=liveProfile.id;const response=await ojmDb.from('backup_audit113').select('created_at').eq('kind','operational_reset142').order('created_at',{ascending:false}).limit(1);if(response.error||liveProfile?.id!==user)return;const reset=stamp(response.data?.[0]?.created_at);if(!Number.isFinite(reset))return;
 const old=record=>{const time=stamp(record.timestamp||record.createdAt||record.created_at);return !Number.isFinite(time)||time<=reset;};
 JournalModule.voidedEntries=(JournalModule.voidedEntries||[]).filter(r=>!old(r));
 try{const saved=JSON.parse(localStorage.getItem('ojm_period_review_v1')||'{}');if(Array.isArray(saved.findings)){saved.findings=saved.findings.filter(r=>!old(r));localStorage.setItem('ojm_period_review_v1',JSON.stringify(saved));}PeriodReview.findings=(PeriodReview.findings||[]).filter(r=>!old(r));}catch(_){}
 })().finally(()=>{checking=null});return checking;
}
const previous=window.loadTransactionAudit;
window.loadTransactionAudit=async function(...args){await cleanResetCache();return previous.apply(this,args)};
})();

;
/* The assigned ledger RPC calculates balances in posting order. Reverse only the finished rows. */
window.StaffJournalView=(()=>{
  const descending=(a,b)=>String(b||'').localeCompare(String(a||''));
  function newestLine(a,b){
    return descending(a.transaction_date,b.transaction_date)||descending(a.created_at,b.created_at)||
      Number(b.line_no||0)-Number(a.line_no||0)||descending(a.id,b.id);
  }
  const ids=new Intl.Collator('en',{numeric:true});
  function compareEntry(a,b){
    const left=a.workspace_entry_no||'',right=b.workspace_entry_no||'';
    return ids.compare(left,right)||Number(a.line_no||0)-Number(b.line_no||0)||ids.compare(a.id||'',b.id||'');
  }
  function groupReceipts(rows,legacyKey){
    const parents=new Set(rows.map(l=>l.receipt_parent_id).filter(Boolean));
    const groups=new Map();
    for(const line of rows){
      const root=line.receipt_parent_id || (parents.has(line.id)?line.id:null);
      const key=JSON.stringify([line.staff_journal_id,root||legacyKey(line)]);
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(line);
    }
    for(const lines of groups.values()){
      if(parents.has(lines[0].id)||lines[0].receipt_parent_id){
        lines.sort((a,b)=>Number(!!a.receipt_parent_id)-Number(!!b.receipt_parent_id)||compareEntry(a,b));
      }
    }
    return [...groups.values()];
  }
  function activeGroups(rows,ascending=false){
    const entries=groupReceipts(rows,line=>{
      // Older double-entry receipts share an editor group. Ordinary cashbook slips
      // entered in bulk can share an editor group while owning separate numbers.
      const saved=line.editor_snapshot1437;
      const receipt=saved?.mode==='double'||saved?.receiptEditor341||saved?.splitByLine||saved?.groupedReceipt;
      return (receipt&&line.editor_group1437)||line.workspace_entry_no||line.id;
    });
    for(const lines of entries)if(!lines.some(l=>l.receipt_parent_id))lines.sort(compareEntry);
    return entries.sort((a,b)=>ascending?compareEntry(a[0],b[0]):compareEntry(b[0],a[0]));
  }
  function validSnapshot(group){
   const d=group[0]?.editor_snapshot1437;if(!Array.isArray(d?.components1437))return null;
   const dates=new Set(group.map(l=>l.transaction_date));
   const normalize=rows=>rows.map(r=>JSON.stringify([r.date,r.direction,r.fund,r.account,Number(r.amount),r.memo,r.reference||'',r.kind||'',r.fx_rate_lak||null])).sort().join('|');
   const actual=group.map(l=>({date:l.transaction_date,direction:l.direction,fund:l.fund_account_id,account:l.account_id,amount:l.amount,memo:l.memo,reference:l.reference,kind:l.entry_kind,fx_rate_lak:l.fx_rate_lak}));
   return normalize(actual)===normalize(d.components1437.filter(r=>dates.has(r.date)))?d:null;
  }
  function newestReport(a,b){
    const date=r=>r.approved_at||r.reviewed_at||r.submitted_at||r.updated_at||r.created_at||r.period_start;
    return descending(date(a),date(b))||descending(a.id||a.journal_id,b.id||b.journal_id);
  }
  function balance(value,format){
    return Number(value)<0?'('+format(Math.abs(value))+')':format(Number(value)||0);
  }
  async function ledgerPeriod(read,owner,account,period){
    let rows=[],data;
    do{
      data=await read({p_owner:owner,p_account:account,p_from:period.from,p_to:period.to,p_offset:rows.length});
      if(!data?.accounts?.some(a=>a.id===account))throw Error('This ledger account is no longer assigned.');
      if(!Array.isArray(data.rows))throw Error('The ledger rows were incomplete.');
      rows.push(...data.rows);
    }while(data.rows.length===500);
    if(new Set(rows.map(r=>r.id)).size!==rows.length)throw Error('The ledger changed while loading. Refresh the ledger.');
    return {...period,rows:rows.reverse(),opening:data.opening,closing:data.closing};
  }
  return {groupReceipts,activeGroups,validSnapshot,newestLine,newestReport,balance,ledgerPeriod};
})();

/* Only the visible workspace listens for changes. The revision contains no amounts. */
window.WorkingStanding379=(()=>{
 'use strict';
 const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const cents=n=>Math.round(Number(n||0)*100);
 let active=null;
 function projected(data,requests){
  const rows=new Map(data.accounts.map(a=>[a.id,{...a,available:cents(a.opening)+cents(a.received),out:cents(a.used),pending:[]}]));
  const seen=new Set(),replaced=new Set(),stages={draft:'Unsubmitted',returned:'Returned',submitted:'Submitted',approved:'Approved'};
  for(const line of data.lines){
   const row=rows.get(line.account);
   if(row&&stages[line.status]&&line.counted!==false&&cents(line.amount)){
    row.pending.push({...line,transaction_date:line.date,delta:cents(line.amount),label:stages[line.status]});
   }
  }
  for(const p of requests){
   if(!p?.p_key||seen.has(p.p_key))continue;
   seen.add(p.p_key);
   if(data.lines.some(l=>l.group?.startsWith(p.p_key+':')))continue;
   for(const l of data.lines){
    if(!p.p_edit_ids?.includes(l.id)||replaced.has(l.id+'/'+l.account)||l.counted===false)continue;
    replaced.add(l.id+'/'+l.account);
    const a=rows.get(l.account);
    if(a){
     a.available-=Math.max(cents(l.amount),0);a.out-=Math.max(-cents(l.amount),0);
     a.pending=a.pending.filter(item=>item.id!==l.id);
    }
   }
   for(const [index,l] of (p.p_items||[]).entries()){
    if(l.fund===l.account)continue;
    const n=cents(l.amount)*(l.direction==='in'?1:-1);
    for(const [id,delta] of [[l.fund,n],[l.account,-n]]){
     const a=rows.get(id);
     if(!a||!delta||l.date>data.asOf||(a.start?l.date<=a.start:l.date<data.asOf.slice(0,4)+'-01-01'))continue;
     a.available+=Math.max(delta,0);a.out+=Math.max(-delta,0);
     a.pending.push({id:p.p_key+':'+index,transaction_date:l.date,line_no:index+1,created_at:p.savedAt||'',
      memo:l.memo,delta,label:['attention','blocked'].includes(p.deviceStatus)?'Device save · Needs attention':'Saved on device'});
    }
   }
  }
  return [...rows.values()];
 }
 function breakdown(a,amount,date){
  const net=a.available-a.out;
  let unsubmitted=0,submitted=0;
  for(const item of a.pending){
   if(item.label==='Submitted'||item.label==='Approved')submitted+=item.delta;
   else unsubmitted+=item.delta;
  }
  const base=net-unsubmitted-submitted;
  let html='<dl class="fund-breakdown"><dt>Before pending entries</dt><dd>'+amount(base)+'</dd>'+
   '<dt>Submitted, awaiting posting</dt><dd>'+amount(submitted)+'</dd><dt>Unsubmitted, including device saves</dt><dd>'+amount(unsubmitted)+'</dd></dl>';
  if(!a.pending.length)return html;
  let running=net;
  const details=a.pending.sort(StaffJournalView.newestLine).map(item=>{
   const after=running;running-=item.delta;
   return '<li><div><b>'+escape(item.memo||item.label)+'</b><small>'+escape(date(item.transaction_date))+' · '+escape(item.label)+'</small></div>'+
    '<div><b>'+amount(item.delta)+'</b><small>Remaining '+amount(after)+'</small></div></li>';
  }).join('');
  return html+'<details data-fund-detail="'+escape(a.id)+'"><summary>Pending journal lines ('+a.pending.length+')</summary><ul class="fund-pending">'+details+'</ul></details>';
 }
 function panel(s){
  const host=s.host();if(!host||!s.current())return;
  const title=s.cashier?'Cash remaining to surrender':'Remaining funds';
  let html='<h3>'+title+'</h3>';
  if(s.data){
   const rows=projected(s.data,s.queue());
   html+='<div class="personal-metrics1437">'+rows.map(a=>{
    const amount=n=>escape(StaffJournalView.balance(n,x=>s.money(x/100,a.currency)));
    return '<article class="card currency-coded14231" data-currency-code="'+escape(a.currency)+'"><small>'+escape(a.name)+'</small><strong>'+amount(a.available-a.out)+'</strong><p>Opening and receipts '+amount(a.available)+' · Paid or handed over '+amount(a.out)+'</p>'+
      (s.data.detailVersion?breakdown(a,amount,s.date):'')+
      (a.settledThrough&&a.settled?'<p>Carried forward '+amount(cents(a.opening))+' · Handed over by '+escape(s.date(a.settledThrough))+' '+amount(cents(a.settled))+'</p>':'')+'</article>';
   }).join('')+'</div>';
   if(!rows.length)html+='<p>No tracked accounts are assigned.</p>';
  }else html+='<p role="status">'+(s.failed?'Balance unavailable.':'Loading balances…')+'</p>';
  if(s.failed&&s.data)html+='<small>Showing the last downloaded balance.</small>';
  if(s.failed)html+='<button type="button" class="je-btn je-btn-secondary" data-standing-retry>Refresh balance</button>';
  if(host._standingHtml!==html){const open=new Set([...(s.lastHost||host).querySelectorAll('[data-fund-detail][open]')].map(el=>el.dataset.fundDetail));host.innerHTML=html;host._standingHtml=html;s.lastHost=host;for(const el of host.querySelectorAll('[data-fund-detail]'))el.open=open.has(el.dataset.fundDetail);const retry=host.querySelector('[data-standing-retry]');if(retry)retry.onclick=()=>refresh(s)}
 }
 async function refresh(s){
  if(active!==s)return;
  if(!s.current()){close();return}
  if(s.openingTimer){clearTimeout(s.openingTimer);s.openingTimer=null;s.openingRead=true;}
  if(s.loading){s.again=true;return}
  s.loading=true;
  try{
   const data=await s.read();
   if(active!==s||!s.current())return;
   if(!Array.isArray(data?.accounts)||!Array.isArray(data?.lines))throw Error('Incomplete balance response');
   s.data=data;s.failed=false;await s.remember?.(data);
  }catch(error){if(active===s){s.failed=true;if(['42501','PGRST301','PGRST302'].includes(error.code))s.data=null}}
  finally{s.loading=false;if(active===s){panel(s);if(s.again){s.again=false;void refresh(s)}}}
 }
 function close(){const s=active;active=null;if(s?.openingTimer)clearTimeout(s.openingTimer);if(s?.channel)s.client.removeChannel(s.channel)}
 function open(options){
  if(active?.owner===options.owner&&active.actor===options.actor&&active.client===options.client&&active.current()){
   Object.assign(active,options);panel(active);return;
  }
  close();const s=active={...options,data:options.cached||null};panel(s);
  if(s.client.channel){
   // Establish the event boundary before taking the first snapshot. This avoids
   // two opening reads without losing a save in the subscribe/read gap.
   // One bounded fallback keeps cached/REST balances usable if the live socket
   // is slow. A later successful subscription then needs its own catch-up read.
   s.openingTimer=setTimeout(()=>{s.openingTimer=null;if(active===s){s.openingRead=true;void refresh(s)}},400);
   s.channel=s.client.channel('working-funds-'+s.owner)
    .on('postgres_changes',{event:'*',schema:'public',table:'workspace_fund_revision379',filter:'owner_id=eq.'+s.owner},()=>{if(s.subscribed)void refresh(s)})
    .subscribe(status=>{if(active!==s)return;if(status==='SUBSCRIBED'){if(s.subscribed)return;s.subscribed=true;clearTimeout(s.openingTimer);s.openingTimer=null;s.openingRead=true;void refresh(s);}else if(['CLOSED','TIMED_OUT','CHANNEL_ERROR'].includes(status)){s.subscribed=false;clearTimeout(s.openingTimer);s.openingTimer=null;s.failed=true;panel(s);if(!s.openingRead){s.openingRead=true;void refresh(s)}}});
  }else void refresh(s);
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden){close()}else window.dispatchEvent(new Event('standing-visible379'))});
 window.addEventListener('online',()=>{if(active)void refresh(active)});
 return {open,close,projected,refresh:()=>active&&refresh(active),paint:()=>active&&panel(active)};
})();

/* scripts/staff-entry14225.js */
/* Phone drafts use the existing atomic personal-journal RPC and snapshot format. */
(function (root) {
  'use strict';
  const epsilon = 0.00000001;
  const number = value => {
    const n = Number(String(value ?? '').replaceAll(',', ''));
    if (!Number.isFinite(n) || !Number.isSafeInteger(Math.round(n * 100)) || n < 0 || Math.abs(n * 100 - Math.round(n * 100)) > 0.000001) throw Error('Enter a valid, non-negative amount.');
    return n;
  };
  function assignmentMessage(rules, accounts) {
    if (rules.directions.length === 1 && rules.directions[0] === 'out') {
      const funds = accounts.filter(a => rules.fundIds.includes(a.id)).map(a => a.code + ' ' + a.name).join(' / ');
      if (funds) return 'DR and CR balance. This account allows Money Out: debit an assigned expense or category and credit ' + funds + '.';
    }
    return 'DR and CR balance. Check the assigned funds, category accounts and permitted payment directions.';
  }
  function validDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
    const day = new Date(value + 'T00:00:00Z');
    return Number.isFinite(day.getTime()) && day.toISOString().slice(0, 10) === value;
  }
  function balanceMessage(currency, debit, credit) {
    const format = n => n.toLocaleString('en-US', {maximumFractionDigits: 2});
    const gap = Math.round((debit - credit) * 100) / 100;
    return 'DR ' + format(debit) + ' / CR ' + format(credit) + ' ' + currency +
      (gap ? ' · Add ' + (gap > 0 ? 'CR ' : 'DR ') + format(Math.abs(gap)) + ' ' + currency : ' · Balanced');
  }

  // A single assigned fund payment can cover several dated expense debits.
  // Separate receipts with their own funding lines still balance independently.
  function sharedPayment(draft, lines, accounts, rules) {
    if (draft.mode !== 'double' || !rules.directions.includes('out')) return null;
    let fundLine, currency, totalCents = 0;
    const expenses = [];
    for (const line of lines) {
      const account = accounts.find(a => a.id === line.account);
      if (!account || !validDate(line.date ?? draft.date) || (currency && account.currency !== currency)) return null;
      currency = account.currency;
      const debit = number(line.debit), credit = number(line.credit);
      if (debit && !credit && rules.entryIds.includes(account.id)) {
        expenses.push(line);
        totalCents += Math.round(debit * 100);
      } else if (credit && !debit && !fundLine && rules.fundIds.includes(account.id)) {
        fundLine = line;
      } else return null;
    }
    if (!fundLine || expenses.length < 2 || expenses.some(line => line.account === fundLine.account)) return null;
    return {fundLine, expenses, totalCents, currency};
  }
  function datedPaymentParts(draft, plan, accounts, rules) {
    const {fundLine, expenses, totalCents, currency} = plan;
    const credit = number(fundLine.credit);
    if (!Number.isSafeInteger(totalCents)) throw Error('Expense total exceeds the supported range.');
    if (totalCents !== Math.round(credit * 100)) throw journalMismatch(balanceMessage(currency, totalCents / 100, credit));
    const days = new Map();
    for (const row of expenses) {
      const date = row.date ?? draft.date;
      if (!days.has(date)) days.set(date, []);
      days.get(date).push(row);
    }
    return [...days].map(([date, rows]) => {
      const slice = rows.reduce((cents, row) => cents + Math.round(number(row.debit) * 100), 0) / 100;
      const part = prepare({...draft, date, lines:[...rows, {...fundLine, date, credit:slice}]}, accounts, rules);
      part.snapshot.sharedFundCredit = {...fundLine, date:fundLine.date ?? draft.date};
      return part;
    });
  }
  function journalMismatch(message) {
    return Object.assign(Error(message), {code:'STAFF_JOURNAL_MATCH'});
  }

  // Use integer cents and a bipartite flow for compound journals. A transfer
  // account may be both a fund and a category. An earlier tentative match can
  // then need to move to leave a valid counterpart for a later line.
  function matchJournal(dr, cr, rules, accounts, record) {
    const end=dr.length+cr.length+1, graph=Array.from({length:end+1},()=>[]);
    function edge(from,to,capacity) {
      const forward={to,capacity}, back={to:from,capacity:0};
      forward.back=back;back.back=forward;
      graph[from].push(forward);graph[to].push(back);
      return forward;
    }
    dr.forEach((d,i)=>edge(0,i+1,Math.round(d.left*100)));
    cr.forEach((c,j)=>edge(dr.length+j+1,end,Math.round(c.left*100)));
    const matches=[];
    dr.forEach((d,i)=>cr.forEach((c,j)=>{
      if(d.account.id===c.account.id)return;
      const out=rules.directions.includes('out') && rules.fundIds.includes(c.account.id) && rules.entryIds.includes(d.account.id);
      const incoming=rules.directions.includes('in') && rules.fundIds.includes(d.account.id) && rules.entryIds.includes(c.account.id);
      if(out || incoming)matches.push({d,c,out,link:edge(i+1,dr.length+j+1,Math.round(Math.min(d.left,c.left)*100))});
    }));
    for (;;) {
      const via=new Map([[0,null]]), queue=[0];
      for(let i=0;i<queue.length && !via.has(end);i++) {
        for(const e of graph[queue[i]]) if(e.capacity && !via.has(e.to)){via.set(e.to,e);queue.push(e.to);}
      }
      if(!via.has(end))break;
      let amount=Infinity;
      for(let node=end;node;node=via.get(node).back.to)amount=Math.min(amount,via.get(node).capacity);
      for(let node=end;node;node=via.get(node).back.to){const e=via.get(node);e.capacity-=amount;e.back.capacity+=amount;}
    }
    if(graph[0].some(e=>e.capacity))throw journalMismatch(assignmentMessage(rules,accounts));
    for(const {d,c,out,link} of matches) if(link.back.capacity)record(d,c,out,link.back.capacity/100);
  }

  function prepare(data, accounts, rules, onAllocation) {
    const memo = String(data.memo || '').trim();
    if (!memo) throw Error('Add the General Description / Memo.');
    if (!validDate(data.date)) throw Error('Choose a transaction date.');
    const receiptDate = line => {
      // Earlier cashbook callers supplied row dates without a Multiple dates flag.
      const useRow = data.multiple || (data.multiple == null && data.mode !== 'double');
      const date = useRow ? (line.date ?? data.date) : data.date;
      if (!validDate(date)) throw Error('Choose a valid date for each receipt.');
      return date;
    };
    const permitted = new Set([...rules.fundIds, ...rules.entryIds, rules.counterpart].map(String));
    const account = id => {
      const a = accounts.find(a => String(a.id || a.code) === String(id));
      if (!a || a.isPosting === false || a.is_posting === false || a.active === false || a.isActive === false || a.is_active === false || a.currency === 'NA' || !permitted.has(String(a.id))) throw Error('Choose an account assigned to this user in Settings.');
      return a;
    };
    const items = [], rows = [], single = [], splitParts = {};
    const add = (direction, fund, affected, value, description, date = data.date, reference = data.reference || '', split) => {
      if (!rules.directions.includes(direction)) throw Error(direction === 'in' ? 'Money In is not enabled for this user.' : 'Money Out is not enabled for this user.');
      if (!rules.fundIds.includes(fund)) throw Error('Choose an assigned fund account.');
      if (!rules.entryIds.includes(affected)) throw Error('Choose a category account enabled in Settings.');
      if (fund === affected) throw Error('The fund and affected account must be different.');
      if (account(fund).currency !== account(affected).currency) throw Error('Currency mismatch: the fund and affected account must use the same currency.');
      if (data.receiptEditor341 && split?.splitGroup) splitParts[items.length] = {group:split.splitGroup, label:split.splitLabel, reference:split.reference ?? data.reference ?? ''};
      items.push({direction, fund, account: affected, amount: value, date, memo: description || memo, reference, kind: direction === 'in' ? 'collection' : 'payment'});
    };
    if (data.mode === 'double') {
      const groups = new Map();
      for (const line of data.lines || []) {
        const debit = number(line.debit), credit = number(line.credit);
        if (!line.account && !debit && !credit && !line.memo) {
          if (data.multiple && line.date) throw Error('Complete or remove the empty journal line for ' + receiptDate(line) + '.');
          continue;
        }
        const a = account(line.account);
        if ((debit > 0) === (credit > 0)) throw Error('Enter either Debit or Credit on each line, with a positive amount.');
        const date = receiptDate(line), key = onAllocation ? a.currency : date + '/' + a.currency;
        if (!groups.has(key)) groups.set(key, {date, currency:a.currency, dr:[], cr:[]});
        groups.get(key)[debit ? 'dr' : 'cr'].push({line,account: a, left: debit || credit, memo: line.memo || '', reference: line.reference, split:line.splitGroup ? line : null});
        rows.push({...(line.splitGroup ? {splitGroup:line.splitGroup,splitNumber:line.splitNumber,splitLabel:line.splitLabel} : {}), account: a.code + ' — ' + a.name, memo: line.memo || '', ...(line.reference==null?{}:{reference:line.reference}), dr: debit || '', credits: {[a.currency]: credit || ''}, date});
      }
      for (const g of groups.values()) {
        const debit = g.dr.reduce((n,l) => n + l.left, 0), credit = g.cr.reduce((n,l) => n + l.left, 0);
        if (Math.abs(debit-credit) > epsilon) throw journalMismatch((data.multiple && !onAllocation ? g.date + ' · ' : '') + 'Entry is unbalanced · ' + balanceMessage(g.currency, debit, credit));
        if(onAllocation) {
          matchJournal(g.dr,g.cr,rules,accounts,(d,c,out,value)=>{
            const category=out?d:c, fund=out?c:d;
            add(out?'out':'in',fund.account.id,category.account.id,value,[...new Set([d.memo,c.memo].filter(Boolean))].join(' · ') || memo,
              receiptDate(category.line), category.reference ?? fund.reference ?? data.reference ?? '',category.split || fund.split);
            onAllocation(d.line,c.line,category.line,value);
          });
          continue;
        }
        // Match fund payments and collections exactly as the desktop personal journal does.
        for (const d of g.dr) for (const c of g.cr) {
          if (d.left < epsilon || c.left < epsilon) continue;
          const outgoing = rules.fundIds.includes(c.account.id) && rules.entryIds.includes(d.account.id) && rules.directions.includes('out');
          const incoming = rules.fundIds.includes(d.account.id) && rules.entryIds.includes(c.account.id) && rules.directions.includes('in');
          if (d.account.id===c.account.id || (!outgoing && !incoming)) continue;
          const value = Math.min(d.left, c.left);
          add(outgoing ? 'out' : 'in', outgoing ? c.account.id : d.account.id, outgoing ? d.account.id : c.account.id, value, [...new Set([d.memo, c.memo].filter(Boolean))].join(' · ') || memo, g.date, (outgoing?d.reference??c.reference:c.reference??d.reference)??data.reference??'', outgoing ? d.split || c.split : c.split || d.split);
          d.left = Math.round((d.left-value)*100)/100; c.left = Math.round((c.left-value)*100)/100;
        }
        if ([...g.dr, ...g.cr].some(l => l.left > epsilon)) throw journalMismatch(assignmentMessage(rules, accounts));
      }
    } else {
      for (const l of data.single || []) {
        const amount = number(l.amount);
        if (!l.source && !l.affected && !amount && !l.memo) {
          if (data.multiple && l.date) throw Error('Complete or remove the empty receipt for ' + receiptDate(l) + '.');
          continue;
        }
        if (!(amount > 0)) throw Error('Enter a positive amount on each entry line.');
        const date=receiptDate(l), description=data.receiptEditor341 ? String(l.description || '').trim() || memo : l.description===undefined?memo:String(l.description).trim();
        if (!description) throw Error('Add the General Description for each entry.');
        add(l.direction, l.source, l.affected, amount, data.receiptEditor341 ? String(l.memo||'').trim() || description : [description,l.memo].filter(Boolean).join(' — '),date,l.reference??data.reference??'', l);
        single.push({...l, amount: String(amount), date, description});
      }
    }
    if (!items.length) throw Error('Enter at least one complete transaction.');
    return {items, snapshot: {...(Object.keys(splitParts).length ? {splitParts} : {}), ...(data.receiptEditor341?{receiptEditor341:true}:{}), mode: data.mode === 'double' ? 'double' : 'single', date: data.date, memo, reference: data.reference || '', multiple: !!data.multiple || items.some(item=>item.date!==data.date), rows, single, owner: '', journal: '', local: false, editIds: data.editIds || [], requestKey: data.requestKey, components1437: items}};
  }
  const api = {prepare, sharedPayment, datedPaymentParts, balanceMessage, assignmentMessage};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.StaffEntry14225 = api;
})(typeof window === 'undefined' ? globalThis : window);
;
/* scripts/phone-bridge132.js */
/* Shared sub-user helper API retained for desktop callers. The embedded phone view is retired. */
(()=>{'use strict';const $=id=>document.getElementById(id);const phone=()=>document.documentElement.dataset.device132==='phone';
const allowed=(target,verb='view')=>!!window.access113?.can(target,verb);
function run(target,verb,fn){if(!allowed(target,verb)){showCenterStatus('This action is not included in your permissions.',true);return false}return fn()}
function profile(){return typeof liveProfile==='undefined'?null:liveProfile}
function users(){const me=profile();if(!me)return [];const list=[...availableSubUsers()];
 // Keep authorized administrator self-access independent of the refreshing Home cache.
 if((me.role==='admin'&&allowed('sub-users-workspace')||window.Organization14229?.homeUsers().some(u=>String(u.id)===String(me.id)))&&!list.some(u=>String(u.id)===String(me.id)))list.push({...me,user_permissions:livePermission||{}});
 return list.filter(u=>window.Organization14229?Organization14229.mayOpen(u.id):u.id===me.id||me.role==='admin');
}
function workspaceUsers(){const all=new Map();for(const u of [...(window.Organization14229?.homeUsers()||[]),...users()])all.set(String(u.id),u);return window.Organization14229?.orderUsers([...all.values()])||[...all.values()];}

function user(id){return users().find(u=>String(u.id)===String(id))}
function selectUser(id,view='home'){if(!allowed('sub-users-workspace')||!user(id))throw Error('This user is not assigned to you.');switchTab('sub-users-workspace');openWorkspaceUser(id);v49SetView(id,view)}
function nativeTarget(n){return n?.closest('[id^=sec-]')?.id||n?.closest('.tab-content')?.id}
function nativeAllowed(n){const target=nativeTarget(n),action=window.access113?.actionFor(n)||'view';return !!target&&allowed(target,action)}
function put(id,value){const n=$(id);if(!n)throw Error('The entry form is unavailable.');n.value=value??'';n.dispatchEvent(new Event('input',{bubbles:true}));return n}
function canWriteStaff(id){return allowed('sub-users-workspace','edit')&&!!user(id)&&(profile()?.role==='admin'||String(profile()?.id)===String(id))}
function staffGroups(id){
 const groups=[];
 for(const batch of api.reports(id)){
  const map=new Map();
  for(const line of batch.lines||[]){if(line.voided_at||line.status==='voided')continue;const key=line.editor_group1437||line.id;if(!map.has(key))map.set(key,[]);map.get(key).push(line)}
  for(const lines of map.values())groups.push({batch,lines});
 }
 return groups.sort((a,b)=>String(b.lines[0].transaction_date).localeCompare(String(a.lines[0].transaction_date)));
}
function staffEditorDraft(id,lineId){
 if(!canWriteStaff(id))throw Error('Editing is not enabled for this workspace.');
 const group=staffGroups(id).find(g=>g.lines.some(l=>l.id===lineId));
 if(!group||!['draft','returned'].includes(group.batch.status))throw Error('This entry is no longer editable.');
 const first=group.lines[0],saved=first.editor_snapshot1437,rules=api.rules(id);
 const normalize=rows=>rows.map(r=>JSON.stringify([r.date,r.direction,r.fund,r.account,Number(r.amount),r.memo])).sort().join('|');
 const actual=group.lines.map(l=>({date:l.transaction_date,direction:l.direction,fund:l.fund_account_id,account:l.account_id,amount:l.amount,memo:l.memo}));
 const valid=saved?.components1437&&normalize(actual)===normalize(saved.components1437.filter(r=>r.date===first.transaction_date));
 const resolve=label=>AccountingStore.accounts.find(a=>a.code+' — '+a.name===label||String(a.id)===String(label))?.id||'';
 return {entryNo:first.workspace_entry_no||first.reference||'',mode:valid?saved.mode:'single',date:first.transaction_date,memo:valid?saved.memo:first.memo,reference:valid?saved.reference||'':first.reference||'',requestKey:'phone-'+crypto.randomUUID(),editIds:group.lines.map(l=>l.id),
  lines:valid?(saved.rows||[]).filter(r=>!saved.multiple||r.date===first.transaction_date).map(r=>({account:resolve(r.account),memo:r.memo||'',debit:r.dr||'',credit:Object.values(r.credits||{}).find(v=>Number(String(v).replaceAll(',',''))>0)||''})):[],
  single:valid&&saved.mode==='single'?(saved.single||[]).filter(r=>!saved.multiple||r.date===first.transaction_date):group.lines.map(l=>({direction:l.direction,source:l.fund_account_id,affected:l.direction==='in'?rules.counterpart:l.account_id,amount:String(l.amount),memo:l.memo||''}))};
}
async function reminderEditor14229(){const editor=document.getElementById('upcomingEditor92');if(!editor)throw Error('Reminder form is unavailable. Refresh and try again.');const marker=document.createComment('restore reminder form');editor.before(marker);const done=ui108.modal('Add reminder','<div data-reminder-editor14229></div>',[{label:'Cancel',value:false}],true),overlay=document.querySelector('.ui-overlay108:last-child');overlay.querySelector('[data-reminder-editor14229]').append(editor);editor.hidden=false;editor.dataset.edited='true';const observer=new MutationObserver(()=>{if(editor.hidden)overlay.resolve108(false)});observer.observe(editor,{attributes:true,attributeFilter:['hidden']});try{document.getElementById('recurringMemo')?.focus();await done;}finally{observer.disconnect();if(marker.parentNode){marker.before(editor);marker.remove()}editor.hidden=true;}}
// Phone reads do not depend on mounting the hidden desktop workspace.
const phoneFunds14237=new Map(),phoneLoads14237=new Map(),phoneErrors14237=new Map();let phoneClient14237=null;let phoneActor14237='',phoneReports14237=null,phoneReportsRequest14237=null;
function phoneIdentity14237(){const id=api.session();if(phoneActor14237!==id||phoneClient14237!==ojmDb){phoneActor14237=id;phoneClient14237=ojmDb;phoneFunds14237.clear();phoneLoads14237.clear();phoneErrors14237.clear();phoneReports14237=null;phoneReportsRequest14237=null;}return id;}
function phoneRead14238(request){let timer;return Promise.race([request,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('The connection is taking too long. Please try again.')),12000)})]).finally(()=>clearTimeout(timer));}
async function loadPhoneWorkspace14237(id,force=false){
 const who=phoneIdentity14237(),client=ojmDb;if(!user(id)||!allowed('sub-users-workspace'))throw Error('This workspace is not included in your access.');
 if(phoneLoads14237.has(id))return phoneLoads14237.get(id);
 if(!force&&phoneFunds14237.has(id)&&phoneReports14237)return;
 phoneErrors14237.delete(id);
 const task=(async()=>{try{
  if(!phoneReportsRequest14237&&(force||!phoneReports14237)){
   const request=phoneRead14238(client.rpc('review_inbox14229')).then(r=>{if(r.error)throw Error(r.error.message);if(who===api.session()&&ojmDb===client){if(!Array.isArray(r.data))throw Error('Entry data could not be read.');phoneReports14237=r.data;reviewStaffJournals=r.data;}});
   phoneReportsRequest14237=request;request.finally(()=>{if(phoneReportsRequest14237===request)phoneReportsRequest14237=null;}).catch(()=>{});
  }
  const [funds]=await Promise.all([phoneRead14238(client.rpc('fund_balances136',{p_owner:id,p_month:null})),phoneReportsRequest14237]);
  if(who!==api.session()||ojmDb!==client||!user(id))return;
  if(funds.error)throw Error(funds.error.message);if(!Array.isArray(funds.data))throw Error('Fund balances could not be read.');phoneFunds14237.set(id,funds.data);
 }catch(e){if(who===api.session()&&ojmDb===client)phoneErrors14237.set(id,e.message||'Loading failed.');throw e;}finally{if(who===api.session()&&ojmDb===client){phoneLoads14237.delete(id);}}})();
 phoneLoads14237.set(id,task);return task;
}
const api=window.PhoneApp132={
 async ensureUser(id){
  const who=api.session();
  if(!user(id))await phoneRead14238(window.Organization14229?.loadProfiles());
  if(who!==api.session())throw Error('Your session changed. Open the workspace again.');
  if(!allowed('sub-users-workspace')||!user(id))throw Error('This workspace is not included in your current access.');
  return true;
 },
 loadWorkspace:loadPhoneWorkspace14237,
 loadHome:()=>phoneRead14238(window.TeamHome14227?.ensureLoaded()||window.Organization14229?.loadHome()),
 homeLoaded:()=>window.TeamHome14227?.isLoaded()===true,
 workspaceState(id){phoneIdentity14237();return {loading:phoneLoads14237.has(id),error:phoneErrors14237.get(id)||'',loaded:phoneFunds14237.has(id)&&phoneReports14237!==null};},
 profile,users,workspaceUsers,allowed,documents:()=>run('document-editor105','view',()=>openDocumentEditor105()),reportHistory:id=>reportHistory1443.open(id),
 landing:()=>window.phoneLanding14225,
 numberFormat:()=>ApplicationSettings.system?.numberFormat||'1,234.56',
 decimalPlaces:()=>appDecimalPlaces(),
 reminders:()=>window.PrivateReminders14229?.ready()?RecurringStore.items:[],addReminder:()=>run('transactions-recurring','edit',reminderEditor14229),markReminderPaid:id=>run('transactions-recurring','edit',()=>markRecurringPaid(id)),pauseReminder:id=>run('transactions-recurring','edit',()=>toggleRecurringPause(id)),removeReminder:id=>run('transactions-recurring','edit',()=>removeRecurring(id)),
 teamHome:()=>window.TeamHome14227?.home(),teamHomeAllowed:()=>!!window.Organization14229?.homeAllowed(),reviewPending:j=>!!window.Organization14229?.pending(j),reviewInfo:j=>window.Organization14229?.info(j),
 session:()=>String(profile()?.id||'')+':'+String(typeof sessionEpoch1430==='undefined'?'':sessionEpoch1430),
 ready:()=>!!profile()&&!!livePermission&&(!$('loginGate')||$('loginGate').classList.contains('is-authenticated'))&&(!phone()||(window.startup14257?.interactive===true&&typeof Location69!=='undefined'&&Location69.ready&&!Location69.hydrating)),
 canWriteStaff,staffGroups,staffEditorDraft,
 validateStaff:(id,data)=>{if(!user(id)||!allowed('sub-users-workspace'))throw Error('This workspace is not accessible.');return StaffEntry14225.prepare(data,api.accounts(),api.rules(id))},
 saveStaffEditor:async(id,data)=>{
  if(!canWriteStaff(id))throw Error('Editing is not enabled for this workspace.');
  const actor=profile().id,session=api.session(),client=ojmDb,{items,snapshot}=api.validateStaff(id,data);
  const result=await window.staffSave14228({p_owner:id,p_key:data.requestKey,p_items:items,p_snapshot:snapshot,p_edit_ids:data.editIds||[]});
  if(result.error)throw Error(result.error.message+(result.error.code==='PGRST202'?' Run setup/INSTALL-DESKTOP-JOURNAL-v142.17.sql once.':''));
  if(result.queued)return {queued:true,actor};
  if(api.session()===session&&ojmDb===client)void loadPhoneWorkspace14237(id,true).catch(()=>{if(api.session()===session&&ojmDb===client)showCenterStatus('Entry saved. Refresh Entries to load the updated records.',true)});
  return {saved:true,actor};
 },
 voidStaffGroup:async(id,lineId)=>{
  if(!canWriteStaff(id)||!allowed('sub-users-workspace','void'))throw Error('Voiding is not enabled for this workspace.');
  const group=staffGroups(id).find(g=>g.lines.some(l=>l.id===lineId));if(!group||!['draft','returned'].includes(group.batch.status))throw Error('This entry is no longer editable.');
  const session=api.session(),client=ojmDb;const reason=await ui117.prompt('Reason for voiding this personal journal entry:');if(!reason?.trim())return;if(session!==api.session()||ojmDb!==client||!canWriteStaff(id))throw Error('Your access changed. Open the workspace again.');
  const result=await client.rpc('void_staff_editor1437',{p_owner:id,p_ids:group.lines.map(l=>l.id),p_reason:reason.trim()});
  if(result.error)throw Error(result.error.message);if(session===api.session()&&ojmDb===client)await loadPhoneWorkspace14237(id,true);
 },
 settingsUsers:()=>allowed('settings-users')?liveProfiles||[]:[],
 editUser:(id='',section)=>run('settings-users','edit',()=>{switchTab('settings-users');openUserAccessEditor(id);window.compactUserSettings133?.();if(section)openAccessPicker(section==='accounts'?'Account Assignment':'Module Access',section==='accounts'?'userAccountAssignmentPanel':'userModuleAccessPanel');}),
 resetOwnPassword:async()=>{const me=profile();if(!me?.email)throw Error('Your account email is unavailable.');const {error}=await ojmDb.auth.resetPasswordForEmail(me.email,{redirectTo:passwordRecoveryRedirectUrl()});if(error)throw error;showCenterStatus('Password-reset email requested. Check your inbox.');},
 accounts:()=>{const all=AccountingStore.accounts||[];if(!phone()&&['journal','transactions-all','sec-chart-accounts','sec-general-ledger','trial-balance','account-balances'].some(t=>allowed(t)))return all;if(!allowed('sub-users-workspace'))return [];const ids=new Set(users().flatMap(u=>{const r=workspaceRules(u);return [...r.fundIds,...r.entryIds,r.counterpart]}));return all.filter(a=>ids.has(a.id))},
 subAccounts:()=>{const permitted=new Set(api.accounts().map(a=>String(a.id||a.code)));return (AccountingStore.subAccounts||[]).filter(s=>permitted.has(String(s.parentId||AccountingStore.accounts.find(a=>a.code===s.parentCode)?.id||s.parentCode)))},
 accountName:id=>accountLabelOnly(id),
 rules:id=>{const u=user(id);return u?workspaceRules(u):null},
 journals:()=>allowed('journal')||allowed('transactions-all')?JournalModule.entries||[]:[],
 reports:id=>{if(id&&(!allowed('sub-users-workspace')||!user(id)))return [];phoneIdentity14237();return (reviewStaffJournals||[]).filter(j=>id?String(j.owner_id)===String(id):allowed('user-entry-review'))},
 funds:id=>{phoneIdentity14237();return user(id)?(window.localFirst14333?.staffFunds(id,phoneFunds14237.get(id))||phoneFunds14237.get(id)):undefined;},
 openUser:selectUser,
 navigate:(target)=>{if(phone()&&!['sub-users-workspace','sub-users-home14229','settings-users','document-editor105'].includes(target))return false;if(!allowed(target))return false;if(target.startsWith('sec-'))scrollToAccountModule(target);else switchTab(target);return true},
 saveStaff:async(id,data)=>run('sub-users-workspace','edit',async()=>{window.phoneResetStaff132?.();selectUser(id,'post');put('v49Date',data.date);put('v49Direction',data.direction);v49DirectionChanged(id);put('v49Fund',data.fund);v49FundChanged();put('v49Account',data.direction==='in'?data.fund:data.account);put('v49Amount',data.amount);put('v49Description',[data.memo,data.reference].filter(Boolean).join(' — '));v49ValidatePost();return v49SavePost(id)}),
 editStaff:(id,line)=>run('sub-users-workspace','edit',()=>{selectUser(id,'entries');v49EditEntry(id,line);const val=n=>$(n)?.value;return {date:val('v49Date'),direction:val('v49Direction'),fund:val('v49Fund'),account:val('v49Account'),amount:val('v49Amount'),memo:val('v49Description')}}),
 saveEditedStaff:async(id,data)=>run('sub-users-workspace','edit',async()=>{put('v49Date',data.date);put('v49Direction',data.direction);v49DirectionChanged(id);put('v49Fund',data.fund);v49FundChanged();put('v49Account',data.direction==='in'?data.fund:data.account);put('v49Amount',data.amount);put('v49Description',[data.memo,data.reference].filter(Boolean).join(' — '));v49ValidatePost();return v49SavePost(id)}),
 deleteStaff:(id,line)=>run('sub-users-workspace','void',()=>{if(!allowed('sub-users-workspace','edit')||!user(id))return false;return voidWorkspaceSingleRow(id,line)}),
 submit:async(id,month='')=>{
  if(window.offline14239?.pendingOwner(id))throw Error('Sync all pending entries for this user before submitting for review.');
  if(!canWriteStaff(id))throw Error('Submitting is not enabled for this workspace.');
  const batches=api.reports(id).filter(j=>['draft','returned'].includes(j.status)&&j.lines?.length&&(!month||String(j.period_start).startsWith(month)));
  if(!batches.length)throw Error('No saved entries are ready to submit for this selection.');
  const who=api.session(),client=ojmDb;const content='<p>Submit this period and lock its saved entries for review?</p><label>Period<select id="phoneSubmitPeriod14237">'+batches.map(j=>'<option value="'+escapeHtml(j.id)+'">'+escapeHtml(String(j.period_start).slice(0,7))+' · '+j.lines.length+' entries</option>').join('')+'</select></label>';
  const answer=ui108.modal('Submit for Review',content,[{label:'Cancel',value:false},{label:'Submit',value:true,primary:true}]);
  const select=document.getElementById('phoneSubmitPeriod14237');let selected=select.value;select.onchange=()=>selected=select.value;
  if(!await answer)return;if(who!==api.session()||ojmDb!==client||!canWriteStaff(id))throw Error('Your access changed. Open the workspace again.');
  if(!api.reports(id).some(j=>j.id===selected&&['draft','returned'].includes(j.status)))throw Error('This period is no longer ready to submit.');
  const result=await client.rpc('submit_staff_journal',{p_journal_id:selected});if(result.error)throw Error(result.error.message);if(who===api.session()&&ojmDb===client)await loadPhoneWorkspace14237(id,true);
 },
 staffHistory:(id,mode)=>{selectUser(id,'entries');openWorkspaceReview(id,mode)},
 adjust:(id,fund)=>run('sub-users-workspace','edit',()=>{selectUser(id,'accounts');v49OpenAdjustment(id,fund)}),
 compare:id=>run('user-entry-review','view',()=>{switchTab('user-entry-review');openSubmissionComparison(id)}),
 returnReport:id=>run('user-entry-review','approve',()=>returnReviewJournal(id)),
 approve:id=>run('user-entry-review','approve',()=>prepareReviewJournal(id)),
 dashboard:()=>allowed('dashboard')?({state:dashboardWarm112.state,amount:dashboardWarm112.amount}):({state:{mappings:{},month:'',currency:''},amount:()=>0}),
 map:key=>run('dashboard','view',()=>dashboardWarm112.mapDialog(key)),
 dashboardPeriod:(month,currency)=>{api.navigate('dashboard');const m=document.querySelector('[data-month112]');if(m){m.value=month;m.dispatchEvent(new Event('change',{bubbles:true}))}const c=document.querySelector('[data-currency112]');if(c){c.value=currency;c.dispatchEvent(new Event('change',{bubbles:true}))}},
 ledger:()=>allowed('sec-general-ledger')||allowed('trial-balance')||allowed('account-balances')?reportRows69():[],
 reportPeriod:(key,value)=>setReport69(key,value),
 reportState:()=>({...Accounts69}),
 export:kind=>run(kind==='ledger'?'sec-general-ledger':kind==='trial'?'trial-balance':'account-balances','export',()=>exportAccounts69(kind)),
 addAccount:()=>run('sec-chart-accounts','edit',()=>openAddAccountModal()),
 editAccount:code=>run('sec-chart-accounts','edit',()=>openEditAccountModal(code)),
 subAccount:()=>run('sec-sub-accounts','edit',()=>openAddSubAccountModal()),
 source:id=>run('sec-general-ledger','view',()=>showJournalSource69(encodeURIComponent(id))),
 prepareJournal:id=>run('journal','edit',()=>{switchTab('journal');if(id)loadEntryForEdit(id);else clearJournalEntry();showJournalEntry98(true);return api.journalDraft()}),
 journalDraft:()=>({date:$('jeTransDate')?.value,memo:$('jeGeneralMemo')?.value,lines:[...document.querySelectorAll('#jeLinesBody tr')].map(r=>({account:r.querySelector('.je-line-acc')?.value,memo:r.querySelector('.je-line-memo')?.value,debit:r.querySelector('.je-line-dr')?.value,credit:[...r.querySelectorAll('.je-line-cr')].find(n=>n.value&&Number(n.value.replaceAll(',','')))?.value||''}))}),
 postJournal:data=>run('journal','post',()=>{put('jeTransDate',data.date);put('jeGeneralMemo',data.memo);$('jeLinesBody').replaceChildren();data.lines.forEach(l=>{const a=AccountingStore.accounts.find(a=>String(a.id||a.code)===String(l.account)||a.code+' — '+a.name===l.account);if(!a)throw Error('Select an existing account for every line.');addJournalLineRow(a.code+' — '+a.name,l.memo||'',l.debit||'',{[a.currency]:l.credit||''})});calculateJournalBalance();return submitJournalEntry()}),
 exportJournal:()=>run('journal','export',()=>exportJournalCSV()),
 closing:()=>allowed('period-review')?({month:PeriodReview.selectedMonth,status:PeriodReview.status(PeriodReview.selectedMonth),findings:PeriodReview.findings.filter(f=>f.month===PeriodReview.selectedMonth),entries:periodEntries()}):({month:'',status:'unavailable',findings:[],entries:[]}),
 closingMonth:month=>{api.navigate('period-review');selectReviewPeriod(month)},
 close:()=>run('period-review','approve',()=>finishEditing69(PeriodReview.selectedMonth)),
 reopen:()=>run('period-review','edit',()=>changePeriodStatus('open')),
 finding:data=>run('period-review','edit',()=>{put('findingTransactionId',data.transaction);put('findingType',data.type);put('findingDescription',data.description);return savePeriodFinding({preventDefault(){}})}),
 schedule:id=>run('transactions-recurring','edit',()=>openScheduledEditor91(id||'')),
 nativeCards:(selector)=>[...document.querySelectorAll(selector)].map((n,i)=>({node:n,index:i})).filter(x=>allowed(nativeTarget(x.node))).map(({node:n,index:i})=>({index:i,text:n.textContent.trim(),title:n.querySelector('summary')?.textContent.trim()||n.textContent.trim(),actions:[...n.querySelectorAll('button')].map((b,j)=>({index:j,label:b.textContent.trim()||b.title,disabled:b.disabled||b.hidden||!nativeAllowed(b)}))})),
 nativeAction:(selector,i,j)=>{const b=document.querySelectorAll(selector)[i]?.querySelectorAll('button')[j];if(b&&!b.disabled&&!b.hidden&&nativeAllowed(b))b.click()},
 printStaff:id=>run('document-editor105','export',()=>reportHistory1443.open(id)),
 printSavedReport:id=>run('document-editor105','export',()=>reportHistory1443.has(id)?reportHistory1443.print(id):savedReports1434.print(id)),
 logout:()=>logoutDemoUser(),
 refresh:async()=>{if(!profile())return;await Promise.all([loadJournalFromSupabase(),loadStaffJournalsForReview()]);window.funds113?.refresh();await window.TeamHome14227?.reload()}
};
})();
;

;
/* scripts/settings-phone133.js */
/* Reflow the original permission inputs. Their values, events and save logic stay native. */
(()=>{
window.compactUserSettings133=()=>{
 if(document.documentElement.dataset.device132!=='phone')return;
 const host=document.getElementById('userPermissionGrid');
 host?.querySelectorAll('details').forEach(details=>{details.open=false;const grid=details.querySelector('.permission-grid113');if(!grid||grid.dataset.compact133)return;grid.dataset.compact133='true';const children=[...grid.children],count=Number.parseInt(grid.style.getPropertyValue('--permission-count'),10),columns=Number.isInteger(count)&&count>=0?count+1:7;for(let i=0;i<children.length;i+=columns){const group=document.createElement('div');group.className='permission-row133';children.slice(i,i+columns).forEach((node,j)=>{if(j===0)node.classList.add('permission-title133');else{const input=node.querySelector('input');const label={view:'View',edit:'Edit',export:'Export',approve:'Approve',post:'Post',void:'Void'}[input?.dataset.action113];if(input&&node.textContent.trim()==='')node.append(document.createTextNode(label||''));}group.append(node)});grid.append(group)}});
 const password=document.getElementById('userAccessPassword');if(password)password.closest('.settings-field').hidden=false;
};
})();
;
/* scripts/voucher-signatories1433.js */
/* Voucher-only signatory choices. Names label unsigned signature lines, not approvals. */
(()=>{'use strict';
const esc=v=>escapeHtml(String(v??''));
const norm=value=>String(value||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu,' ').split(/\s+/).filter(v=>v.length>1).join(' ');
const name=p=>typeof p==='string'?p:p?.name||p?.full_name||p?.email||'';
const userId=p=>p&&typeof p==='object'&&(p.userId||p.user_id||p.profileId||p.profile_id||p.authUserId)||'';
function same(a,b){if(!a||!b)return false;const ai=userId(a),bi=userId(b);if(ai&&bi&&ai===bi)return true;if(a.email&&b.email&&a.email.toLowerCase()===b.email.toLowerCase())return true;const an=norm(name(a)),bn=norm(name(b));if(an&&an===bn)return true;
 const profiles=[liveProfile,...(typeof liveProfiles!=='undefined'?liveProfiles:[])].filter(Boolean),resolve=p=>profiles.filter(x=>norm(x.full_name)===norm(name(p))||x.email&&x.email.toLowerCase()===name(p).toLowerCase()||userId(p)&&x.id===userId(p)||p.email&&x.email&&p.email.toLowerCase()===x.email.toLowerCase()).map(x=>x.id);
 const aIds=resolve(a),bIds=resolve(b);return aIds.some(id=>id&&bIds.includes(id));}
const key=r=>r.employeeId?'employee:'+r.employeeId:'name:'+norm(r.name);
function receiver(row){const e=row.employee||row;return {employeeId:row.employeeId||e.employeeId||'',name:name(e),email:e.email||'',userId:userId(e)}}
function entry(choices,receiverName,receiverId){return choices.byReceiver?.[key({name:receiverName,employeeId:receiverId})]||Object.values(choices.byReceiver||{}).find(r=>norm(r.receiver.name)===norm(receiverName));}
function validate(choices){if(![2,3].includes(choices.count))throw Error('Choose two or three signatories.');for(const row of Object.values(choices.byReceiver||{})){const r=row.receiver;if(!row.first?.trim())throw Error('Choose another signer for '+r.name+'.');if(!row.role?.trim()||row.role.length>80)throw Error('Enter the first signer’s job title.');if(same(row.first,r))throw Error(r.name+': the receiver cannot also prepare, verify or approve this voucher.');if(choices.count===3){if(!row.approver?.trim())throw Error('Choose an approver for '+r.name+'.');if(same(row.approver,r)||same(row.first,row.approver))throw Error(r.name+': use three different people for this voucher.');}}return choices;}
function html(choices,receiverName,receiverId){validate(choices);const row=entry(choices,receiverName,receiverId);if(!row)throw Error('Review signatories for '+receiverName+'.');const people=[{name:row.first,role:row.role},...(choices.count===3?[{name:row.approver,role:row.approverRole||'Director'}]:[]),{name:receiverName,role:row.receiverRole||'Employee'}];return ReportSignatories275.signatureHtml277(people,`data-print-receiver="${esc(receiverName)}" data-print-receiver-id="${esc(receiverId||row.receiver.employeeId||'')}"`,'9mm','22mm');}
async function choose(options={}){
 const actor=liveProfile?.id,db=ojmDb,isCurrent=()=>liveProfile?.id===actor&&ojmDb===db;
 const receivers=(options.receivers||[]).map(receiver).filter(r=>r.name);if(!receivers.length)throw Error('This voucher has no receiver. Reopen it from Payroll.');
 const defaults=await window.printPreferences1434?.load();
 if(!isCurrent())return null;
 const current={...liveProfile,userId:liveProfile?.id},currentName=name(current),previous=options.previous?.voucherSignatories1433?options.previous:defaults?.voucher||null,names=[...new Set([currentName,...(typeof liveProfiles!=='undefined'?liveProfiles:[]).map(name),...(Work82.employees||[]).map(e=>name(e.data))].filter(Boolean))];
 const pending=ui108.modal('Payroll voucher signatories',`<form id="voucherSignatories1433"><p>Each voucher needs two or three different people. The employee signs only as the receiver.</p><label>Number of signatories<select name="count" aria-label="Number of signatories"><option value="2" ${previous?.count!==3?'selected':''}>Two signatories</option><option value="3" ${previous?.count===3?'selected':''}>Three signatories</option></select></label><div class="voucher-sign-list1433">${receivers.map((r,i)=>{const old=previous&&entry(previous,r.name,r.employeeId),self=same(current,r);let first=old?.first??(self?(defaults?.selfFirst||''):(defaults?.otherFirst||currentName)),role=ReportSignatories275.jobRole277(old?.role||(self?'Manager':defaults?.role||'Manager'));if(same(first,r))first='';return `<fieldset data-voucher-person1433="${i}"><legend>${esc(r.name)} · Received by</legend>${self?'<p>You are the receiver. Choose another person to verify or approve this voucher.</p>':''}<div class="voucher-sign-fields1433"><label>First signer’s job title<input data-sign1433="role" list="voucherRoles277" maxlength="80" required aria-label="First signer role for ${esc(r.name)}" value="${esc(role)}"></label><label>First signer<input data-sign1433="first" list="voucherPeople1433-${i}" value="${esc(first)}" required maxlength="120" aria-label="First signer for ${esc(r.name)}" placeholder="Choose or enter another person"></label><label data-approver-field1433>Approver name<input data-sign1433="approver" list="voucherPeople1433-${i}" value="${esc(old?.approver||defaults?.approver||'')}" maxlength="120" aria-label="Approver for ${esc(r.name)}"></label><label data-approver-role277>Approver’s job title<input data-sign1433="approverRole" list="voucherRoles277" value="${esc(old?.approverRole||'Director')}" maxlength="80"></label><label>Employee’s job title<input data-sign1433="receiverRole" list="voucherRoles277" value="${esc(old?.receiverRole||'Employee')}" maxlength="80" required></label></div><datalist id="voucherPeople1433-${i}">${names.filter(n=>!same(n,r)).map(n=>`<option value="${esc(n)}"></option>`).join('')}</datalist></fieldset>`}).join('')}</div><datalist id="voucherRoles277">${['Manager','Director','Cashier','Employee'].map(role=>`<option value="${role}"></option>`).join('')}</datalist><label class="voucher-default1434"><input type="checkbox" name="saveDefaults1434">Save these signatories as my defaults</label><p data-sign-error1433 role="alert"></p></form>`,[{label:'Cancel',value:false},{label:options.actionLabel||'Print',value:true,primary:true}],true);
 const form=document.getElementById('voucherSignatories1433'),overlay=form.closest('.ui-overlay108');overlay.classList.add('voucher-sign-dialog1433');let result;
 const refresh=()=>{const three=form.elements.count.value==='3';for(const field of form.querySelectorAll('fieldset')){field.querySelector('[data-approver-field1433]').hidden=!three;field.querySelector('[data-approver-role277]').hidden=!three;field.querySelector('[data-sign1433=approver]').required=three;field.querySelector('[data-sign1433=approverRole]').required=three;}};form.elements.count.onchange=refresh;refresh();
 const submit=overlay.querySelector('footer .primary108');submit.onclick=async()=>{if(submit.disabled)return;try{if(!isCurrent()){overlay.resolve108(false);return;}if(!form.reportValidity())return;submit.disabled=true;const choices={enabled:true,voucherSignatories1433:true,count:Number(form.elements.count.value),byReceiver:{}};for(const field of form.querySelectorAll('fieldset')){const r=receivers[Number(field.dataset.voucherPerson1433)];choices.byReceiver[key(r)]={receiver:r,role:field.querySelector('[data-sign1433=role]').value,first:field.querySelector('[data-sign1433=first]').value.trim(),approver:choices.count===3?field.querySelector('[data-sign1433=approver]').value.trim():'',approverRole:field.querySelector('[data-sign1433=approverRole]').value.trim(),receiverRole:field.querySelector('[data-sign1433=receiverRole]').value.trim()};}result=validate(choices);if(form.elements.saveDefaults1434.checked){const rows=Object.values(choices.byReceiver),self=rows.find(r=>same(current,r.receiver)),other=rows.find(r=>!same(current,r.receiver));const latest=await printPreferences1434.load();if(!isCurrent()){overlay.resolve108(false);return;}await printPreferences1434.save({...latest,voucher:choices,selfFirst:self?.first||latest?.selfFirst||'',otherFirst:other?.first||latest?.otherFirst||currentName,role:other?.role||latest?.role||'Manager',approver:rows.find(r=>r.approver)?.approver||''})}if(!isCurrent()){overlay.resolve108(false);return;}overlay.resolve108(true)}catch(e){if(isCurrent())form.querySelector('[role=alert]').textContent=e.message;else overlay.resolve108(false);}finally{if(submit.isConnected)submit.disabled=false;}};
 return await pending&&isCurrent()?result:null;
}
window.voucherSignatories1433={choose,html,validate,same,receiver};
})();

;
/* scripts/payroll-print1424.js */
/* Per-print signatories and the supplied payroll voucher layout. Source payroll is read-only. */
(()=>{'use strict';
const esc=v=>escapeHtml(String(v??'')),cash=v=>formatAppNumber(Number(v)||0);
const voucherImages14370=new Map();
async function voucherImage14370(kind,configured){if(/^data:image\/(png|jpeg|webp);base64,/i.test(configured||''))return configured;const path='assets/payroll-voucher-'+kind+'1424.png';if(!voucherImages14370.has(path)){const request=fetch(path).then(async response=>{if(!response.ok)throw Error('Voucher '+kind+' image could not load.');const blob=await response.blob();return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(new Blob([blob],{type:'image/png'}))})});voucherImages14370.set(path,request);request.catch(()=>{if(voucherImages14370.get(path)===request)voucherImages14370.delete(path)})}return voucherImages14370.get(path)}
const currentName=()=>liveProfile?.full_name||liveProfile?.email||'';
window.printSignatures1424=(choices,receiver=choices.receiver,receiverId='')=>choices.reportSignatories275?ReportSignatories275.html(choices):choices.voucherSignatories1433?voucherSignatories1433.html(choices,receiver,receiverId):!choices.enabled?'':`<div data-print-signatures="1" ${receiverId?`data-print-receiver="${esc(receiver)}" data-print-receiver-id="${esc(receiverId)}"`:""} style="display:flex;gap:12mm;margin-top:22mm;break-inside:avoid">${[[choices.prepared,'Prepared by'],...(choices.payrollReport275?[]:[[receiver,'Received by']]),...(choices.approver?[[choices.approver,'Approved by']]:[])].map(([name,label])=>`<div style="flex:1;min-width:0"><div style="border-bottom:1px solid #333;height:9mm"></div><div style="font-size:10pt;margin-top:2mm">${esc(name)}</div><div style="font-size:9pt">${label}</div></div>`).join('')}</div>`;
window.choosePrintSignatories1424=options=>options?.voucherOnly1433?voucherSignatories1433.choose(options):ReportSignatories275.choose(options);

function attendanceNote(run,x){const row=run.rows.find(r=>r.employeeId===x.employeeId),records=x.attendance95||[],minutes=records.reduce((n,d)=>n+Number(d.minutes||0),0),occurrences=records.filter(d=>Number(d.minutes)>0).length;const leaves=(run.leaveSnapshot||(Work82.leaves||[]).filter(r=>r.data.status==='approved'&&r.data.month===run.month).map(r=>r.data)).filter(l=>l.employeeId===x.employeeId);const duration=minutes>=60?` (${Math.floor(minutes/60)} hours ${minutes%60} minutes)`:'';return `Late record: ${occurrences} late occurrence${occurrences===1?'':'s'}; ${minutes} total late minutes${duration}.`+(leaves.length?' '+leaves.map(l=>`${l.type}: ${formatAppDate(l.from)} to ${formatAppDate(l.to)}${l.notes?' — '+l.notes:''}`).join('; ')+'.':'')+(row?.input.note?' '+row.input.note:'')}
function voucher(run,x,choices){const rate=Number(x.rate)||1,convert=v=>Number(v||0)/rate,internal=Number(x.late||0)+Number(x.absence||0)+Number(x.penalty||0)+Number(x.other||0),advance=x.cashAdvance!=null?Number(x.cashAdvance)+Number(x.loanRecovery||0):Number(x.advance||0),rows=[['Contracted salary',x.contract,'strong'],['Internal deductions',convert(internal)],['Salary after internal deductions',convert(Number(x.contractLak||Number(x.contract)*rate)-internal),'strong']];if(x.overtime)rows.push(['Overtime',convert(x.overtime)]);if(x.allowance)rows.push(['Taxable allowance',convert(x.allowance)]);rows.push(['Personal income tax (employee share)',convert(x.employeePit)],['Social security obligation',convert(x.employeeSso)]);if(advance)rows.push(['Cash advance / loan recovery',convert(advance)]);if(x.reimbursement)rows.push(['Reimbursement',convert(x.reimbursement)]);rows.push(['Total listed deductions',convert(internal+Number(x.employeePit||0)+Number(x.employeeSso||0)+advance),'strong'],['Net payment',x.paidAmount,'net']);const [year,month]=run.month.split('-').map(Number),end=new Date(year,month,0).getDate(),period=new Date(Date.UTC(year,month-1,1)).toLocaleDateString('en-US',{month:'long',timeZone:'UTC'})+' 1-'+end+', '+year;const img=(source,fallback,alt)=>`<img class="voucher-brand1424" src="${esc(/^data:image\/(png|jpeg|webp);base64,/i.test(source||'')?source:new URL(fallback,location.href).href)}" alt="${alt}">`;
return `<article class="payroll-voucher1424">${img(PrintSettings.headerImage,'assets/payroll-voucher-header1424.png','Oon Jai company letterhead')}<div class="voucher-body1424"><strong class="voucher-business1424">OON JAI MARKETPLACE</strong><p class="voucher-company1424">${esc(BusinessSettings.current?.companyName||'Oon Jai Company Ltd.')}</p><h1>Payroll Voucher</h1>${run.isSample?'<p data-report-notice270 class="voucher-warning1424">SAMPLE — NOT FOR PAYMENT</p>':''}<p class="voucher-meta1424">Employee: ${esc(x.employee.name)}<br>Payroll period: ${esc(period)}<br>Voucher number: ${esc(run.reference||'____________________')} &nbsp; Payment date: ____________________</p><table><colgroup><col style="width:73%"><col style="width:27%"></colgroup><thead><tr><th>Payroll details</th><th>Amount in ${esc(x.currency)}</th></tr></thead><tbody>${rows.map(([label,amount,style])=>`<tr class="${style||''}"><td>${esc(label)}</td><td>${cash(amount)}</td></tr>`).join('')}</tbody></table><section class="voucher-attendance1424"><h2>Attendance note</h2><p>${esc(attendanceNote(run,x))}</p>${x.currency!=='LAK'?`<p class="voucher-rate1424">Payroll note: ${esc(x.currency)} deductions use the ${esc(run.rateDate?formatAppDate(run.rateDate):run.month)} ${esc(run.rateSource||'saved payroll')} exchange rate of ${formatAppRate(rate)} LAK per ${esc(x.currency)}.</p>`:''}</section>${printSignatures1424(choices,x.employee.name,x.employeeId)}</div>${img(PrintSettings.footerImage,'assets/payroll-voucher-footer1424.png','Oon Jai company footer')}</article>`
}
const styles=`@page{size:A4 portrait;margin:0}*{box-sizing:border-box}body{margin:0;background:#eee;font:11pt Arial,sans-serif;color:#111}.payroll-voucher1424{width:210mm;min-height:297mm;padding:9mm 15.5mm 8mm;background:#fff;display:flex;flex-direction:column;break-after:page}.payroll-voucher1424:last-child{break-after:auto}.voucher-brand1424{display:block;width:160mm;max-width:100%;height:auto;align-self:center;object-fit:contain}.voucher-body1424{margin-top:7mm;flex:1}.voucher-business1424{font-size:13pt}.voucher-company1424{margin:1mm 0 3mm}h1{font-size:22pt;margin:3mm 0 5mm}.voucher-meta1424{line-height:1.4;margin-bottom:8mm}table{border-collapse:collapse;width:100%;font-size:10.5pt}th,td{padding:1.5mm 2mm;border:1px solid #ccc;text-align:left}th{background:#d9ead3}th:last-child,td:last-child{text-align:right;white-space:nowrap}tr.strong,tr.net{font-weight:bold}tr.net{background:#d9ead3}.voucher-attendance1424{margin-top:9mm;break-inside:avoid}.voucher-attendance1424 h2{font-size:11pt;margin:0 0 1mm}.voucher-attendance1424 p{font-size:10pt;line-height:1.4;margin:0 0 1mm}.voucher-rate1424{font-size:9pt!important}.voucher-warning1424{color:#a52b22;font-weight:bold}@media screen{.payroll-voucher1424{margin:12px auto;box-shadow:0 2px 12px #0002}}@media print{body{background:white}.payroll-voucher1424{margin:0}}`;
window.payrollVoucherPreview1424=(run,x,choices)=>`<!doctype html><html><head><meta charset="utf-8"><title>Payroll Voucher</title><style>${styles}</style></head><body>${voucher(run,x,choices)}</body></html>`;
async function printVouchers(run,results,choices){
 const actor=liveProfile?.id,client=ojmDb,[headerImage,footerImage]=await Promise.all([voucherImage14370('header',PrintSettings.headerImage),voucherImage14370('footer',PrintSettings.footerImage)]);if(liveProfile?.id!==actor||ojmDb!==client)return;
 const html=results.map(x=>{const container=document.createElement('div');container.innerHTML=voucher(run,x,choices);const body=container.querySelector('.voucher-body1424');
 const apply=(selector,css)=>body.querySelectorAll(selector).forEach(n=>n.style.cssText+=';'+css);
 apply('.voucher-business1424','font-size:13pt;color:#111');apply('.voucher-company1424','margin:1mm 0 3mm;color:#111');apply('h1','font-size:22pt;margin:3mm 0 5mm;color:#111');apply('.voucher-meta1424','line-height:1.4;margin-bottom:8mm');
 apply('table','border-collapse:collapse;width:100%;font-size:10.5pt;margin:0');apply('th,td','padding:1.5mm 2mm;border:1px solid #ccc;text-align:left;color:#111');apply('th','background-color:#d9ead3');apply('th:last-child,td:last-child','text-align:right');apply('tr.strong,tr.net','font-weight:bold');apply('tr.net','background-color:#d9ead3');apply('.voucher-attendance1424','margin-top:9mm;break-inside:avoid');apply('.voucher-attendance1424 h2','font-size:11pt;margin:0 0 1mm;color:#111');apply('.voucher-attendance1424 p','font-size:10pt;line-height:1.4;margin:0 0 1mm');apply('.voucher-rate1424','font-size:9pt');apply('.voucher-warning1424','color:#a52b22;font-weight:bold');
 body.querySelectorAll('section').forEach(n=>{const div=document.createElement('div');div.style.cssText=n.style.cssText;div.append(...n.childNodes);n.replaceWith(div)});
 const signature=body.querySelector('[data-print-signatures]');if(signature){signature.dataset.printReceiver=x.employee.name;signature.dataset.printReceiverId=x.employeeId||'';}
 return body.innerHTML;
 }).join('<div data-page-break="1"></div>');
 return openDocumentEditor105({title:'Payroll Vouchers '+run.month,category:'Payroll',payrollVouchers:true,printPreview:true,payrollReceivers1433:results.map(voucherSignatories1433.receiver),voucherSignatories1433:choices,receiverName:results.length===1?results[0].employee.name:'',html,settings:{paper:'A4',orientation:'portrait',top:9,bottom:8,left:15.5,right:15.5,headerGap:7,footerGap:4,headerHeight:0,footerHeight:0,headerWidth:89.3855,footerWidth:89.3855,headerImage,footerImage,applyHeader:true,applyFooter:true,headerPlacement:'all',footerPlacement:'all',pageNumbers:false,showBusinessName:false,font:'Arial',size:11,line:1.4}});
}
function ready(){window.printPayroll82=async function(vouchers=false){try{if(!Work82.run)throw Error('Open a payroll run first.');if(Work82.run.status!=='finalized')updateRun82();const actor=liveProfile?.id,client=ojmDb,run=structuredClone(Work82.run),results=runResults82(run);if(!results.length)throw Error('This payroll has no employees to print.');const choices={enabled:true,payrollReport275:true,prepared:currentName(),receiver:'',approver:''};if(vouchers){const selected=await choosePrintSignatories1424({voucherOnly1433:true,receivers:results.map(voucherSignatories1433.receiver),actionLabel:'Open vouchers'});if(!selected||liveProfile?.id!==actor||ojmDb!==client)return;return await printVouchers(run,results,selected);}else return print82('Payroll Register',(window.printPayrollBody99?printPayrollBody99(run):payrollSummary82(results))+printSignatures1424(choices),run.month,{receiverName:choices.receiver})}catch(e){showCenterStatus(e.message,true)}}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
})()
/* Report-specific signatories are reviewed before entering the editor. */
;(()=>{'use strict';
const esc=v=>escapeHtml(String(v??''));
function legacyKey276(options={}){
 if(options.reportKey275)return String(options.reportKey275).slice(0,200);
 const title=String(options.title||'Report');
 if(/^(Payroll Calculation Report|Payroll Register)(?:\s|$)/i.test(title))return 'Payroll:calculation';
 if(options.source==='profit-tax199')return 'Tax & SSO:profit-tax';
 const type=title.replace(/\b\d{4}(?:[-/]\d{1,2}){0,2}\b/g,'').replace(/\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\b/gi,'').replace(/[\s·—–:]+$/g,'').trim();
 return (String(options.category||'Reports')+':'+(type||options.source||'Report')).slice(0,200);
}
function key(options={}){
 if(/^(Payroll Calculation Report|Payroll Register)(?:\s|$)/i.test(options.title||'')||options.reportKey275==='Payroll:calculation')return 'Payroll:calculation';
 if(options.source==='profit-tax199')return 'Tax & SSO:profit-tax';
 if(options.savedReport1434)return 'report:approved-user-report';
 if(options.source)return 'report:'+String(options.source).slice(0,190);
 return legacyKey276(options);
}
const jobRole277=role=>({'Prepared by':'Manager','Checked by':'Cashier','Verified by':'Manager','Approved by':'Director','Reviewed / approved by':'Director','Received by':'Employee'}[role]||role);
function signatureHtml277(signers,attributes='',height='14mm',margin='3mm'){
 const count=Math.max(1,signers.length),max=`calc(${100/count}% - ${(count-1)*8/count}mm)`;
 return `<div data-print-signatures="1" data-signature-layout277="1" ${attributes} style="display:flex;justify-content:center;gap:8mm;margin-top:${margin};break-inside:avoid;width:100%">${signers.map(s=>`<div style="flex:0 1 auto;display:flex;flex-direction:column;width:max-content;max-width:${max};min-width:0;text-align:center"><div data-report-signature-line275="1" style="border-bottom:1px solid #333;height:${height};width:100%"></div><div data-report-signature-name275="1" contenteditable="true" style="font-size:10pt;line-height:1.2;min-height:1.2em;padding:1mm 6.35mm 0;text-align:center;overflow-wrap:anywhere">${esc(s.name)}</div><div data-report-signature-role275="1" contenteditable="true" style="font-size:9pt;line-height:1.2;width:0;min-width:100%;text-align:center;overflow-wrap:anywhere">${esc(s.role)}</div></div>`).join('')}</div>`;
}
// Update saved presentation in place, keeping typed names, custom roles and figures.
function prepare277(model){
 if(!model?.html||model.voucher14299)return;
 if(!model.printPreview&&!model.reportSignatories275&&!model.payrollVouchers&&!['Reports','Payroll','Tax & SSO','Accounting'].includes(model.category))return;
 const root=document.createElement('div');root.innerHTML=model.html;
 const first=root.querySelector('h1')||root.querySelector('h2'),titleText=first?.textContent.trim();
 for(const title of root.querySelectorAll('h1,h2'))if(title===first||title.textContent.trim()===titleText||/^(Salary (Payment )?Voucher|Payroll Voucher|ໃບສຳຄັນຈ່າຍເງິນເດືອນ)/i.test(title.textContent.trim()))title.style.textAlign='center';
 for(const group of root.querySelectorAll('[data-print-signatures]')){
  const legacy=!group.hasAttribute('data-signature-layout277'),count=group.children.length;if(!count)continue;group.dataset.signatureLayout277='1';
  Object.assign(group.style,{display:'flex',justifyContent:'center',gap:'8mm',width:'100%'});
  const compact311=key(model)==='Payroll:calculation'&&!!root.querySelector('[data-payroll-layout311]');
  if(compact311)group.style.marginTop='1mm';
  for(const column of group.children){
   const line=column.querySelector('[data-report-signature-line275],[data-payroll-signature-line273]')||column.firstElementChild;
   const name=column.querySelector('[data-report-signature-name275],[data-payroll-signature-name273]')||column.children[1];
   const role=column.querySelector('[data-report-signature-role275]')||column.lastElementChild;
   if(!line||!name||!role||line===name||name===role||!line.style.borderBottom)continue;
   if(name.parentElement===line)line.after(name);
   Object.assign(column.style,{flex:'0 1 auto',display:'flex',flexDirection:'column',width:'max-content',maxWidth:`calc(${100/count}% - ${(count-1)*8/count}mm)`,minWidth:'0',textAlign:'center'});
   if(compact311)line.style.height='9mm';
   line.dataset.reportSignatureLine275='1';Object.assign(line.style,{display:'block',width:'100%',paddingBottom:'0'});
   name.dataset.reportSignatureName275='1';name.setAttribute('contenteditable','true');Object.assign(name.style,{display:'block',width:'auto',padding:'1mm 6.35mm 0',margin:'0',lineHeight:'1.2',fontSize:'10pt',textAlign:'center',overflowWrap:'anywhere'});
   role.dataset.reportSignatureRole275='1';role.setAttribute('contenteditable','true');Object.assign(role.style,{width:'0',minWidth:'100%',fontSize:'9pt',lineHeight:'1.2',textAlign:'center',overflowWrap:'anywhere'});
   if(legacy&&jobRole277(role.textContent.trim())!==role.textContent.trim())role.textContent=jobRole277(role.textContent.trim());
  }
 }
 model.html=root.innerHTML;
}

function html(choices){return !choices?.enabled?'':signatureHtml277(choices.signers);}
function read(model){const root=document.createElement('div');root.innerHTML=model.html||'';const group=root.querySelector('[data-print-signatures]');if(!group)return model.reportSignatories275||null;const signers=[...group.children].map(c=>({name:c.querySelector('[data-report-signature-name275],[data-payroll-signature-name273]')?.textContent.trim()??c.children[1]?.textContent.trim()??'',role:c.querySelector('[data-report-signature-role275]')?.textContent.trim()||c.lastElementChild?.textContent.trim()||''})).filter(s=>key(model)!=='Payroll:calculation'||s.role!=='Received by').slice(0,3);return signers.length?{reportSignatories275:true,enabled:true,signers}:model.reportSignatories275||null;}
function apply(options,choices){const root=document.createElement('div');root.innerHTML=options.html||'';const groups=[...root.querySelectorAll('[data-print-signatures]')];if(groups.length){groups[0].insertAdjacentHTML('beforebegin',html(choices));groups.forEach(n=>n.remove());}else root.insertAdjacentHTML('beforeend',html(choices));return {...options,html:root.innerHTML,reportKey275:key(options),reportSignatories275:choices};}
async function choose(options={}){
 const actor=liveProfile?.id,client=ojmDb,current=()=>!!actor&&liveProfile?.id===actor&&ojmDb===client;
 if(!current())return null;
 const reportKey=key(options),defaults=await window.printPreferences1434?.load();if(!current())return null;
 const previous=options.previous?.reportSignatories275?options.previous:defaults?.reports275?.[reportKey]||defaults?.reports275?.[legacyKey276(options)];
 const initial=(previous?.signers||[{name:options.prepared||liveProfile.full_name||liveProfile.email||'',role:'Manager'},...(options.approver?[{name:options.approver,role:'Director'}]:[])]).slice(0,3);
 const names=[...new Set([liveProfile.full_name,...(typeof liveProfiles!=='undefined'?liveProfiles:[]).map(p=>p.full_name),...(typeof Work82!=='undefined'?Work82.employees||[]:[]).map(e=>e.data?.name)].filter(Boolean))];
 const fields=Array.from({length:3},(_,i)=>`
  <fieldset data-signer275="${i}"><legend>Signatory ${i+1}</legend>
   <div class="signer-fields"><label>Name<input name="person${i}" maxlength="120" list="reportPeople275" value="${esc(initial[i]?.name||'')}"></label>
    <label>Job title<input name="role${i}" maxlength="80" list="reportRoles275" value="${esc(jobRole277(initial[i]?.role)||['Manager','Cashier','Director'][i])}"></label></div>
  </fieldset>`).join('');
 const pending=ui108.modal('Report signatories',`<form id="reportSignatories275">
  <div class="signer-context"><p>${esc(options.title||'Report')}</p>
   <label>Number of signatories<select name="count">${[1,2,3].map(n=>`<option value="${n}" ${n===initial.length?'selected':''}>${n} signator${n===1?'y':'ies'}</option>`).join('')}</select></label></div>
  ${fields}
  <datalist id="reportPeople275">${names.map(n=>`<option value="${esc(n)}"></option>`).join('')}</datalist>
  <datalist id="reportRoles275">${['Manager','Director','Cashier','Employee'].map(r=>`<option value="${r}"></option>`).join('')}</datalist>
  <label class="signer-default"><input type="checkbox" name="saveDefaults"> Save as default for this report</label>
  <p role="alert" aria-live="polite"></p></form>`,[{label:'Cancel',value:false},{label:options.actionLabel||'Open report',value:true,primary:true}]);
 const overlay=document.querySelector('.ui-overlay108:last-child'),form=overlay.querySelector('#reportSignatories275'),button=overlay.querySelector('footer .primary108');let result;
 overlay.classList.add('report-signers');
 const refresh=()=>form.querySelectorAll('[data-signer275]').forEach((row,i)=>{row.hidden=i>=Number(form.elements.count.value);row.querySelectorAll('input').forEach(input=>{input.disabled=row.hidden;input.required=!row.hidden;});});form.elements.count.onchange=refresh;refresh();
 button.onclick=async()=>{if(button.disabled)return;if(!current()){form.querySelector('[role=alert]').textContent='Your account changed. Open the report again.';return;}if(!form.reportValidity())return;const signers=Array.from({length:Number(form.elements.count.value)},(_,i)=>({name:form.elements['person'+i].value.trim(),role:form.elements['role'+i].value.trim()}));if(signers.some(s=>!s.name||!s.role)){form.querySelector('[role=alert]').textContent='Enter a name and role for each selected signatory.';return;}if(/Payroll:calculation/.test(reportKey)&&signers.some(s=>/^received by$/i.test(s.role))){form.querySelector('[role=alert]').textContent='Use a job title such as Manager, Director, Cashier or Employee. This report does not require a receiver.';return;}result={reportSignatories275:true,enabled:true,signers};button.disabled=true;try{if(form.elements.saveDefaults.checked){if(!window.printPreferences1434)throw Error('Saved defaults are unavailable. Uncheck Save as default to continue for this report.');const latest=await printPreferences1434.load();if(!current())return;await printPreferences1434.save({...latest,reports275:{...latest?.reports275,[reportKey]:result}});}if(current())overlay.resolve108(true);}catch(e){form.querySelector('[role=alert]').textContent=e.message;}finally{button.disabled=false;}};
 return await pending&&current()?result:null;
}
async function before(options){
 if(!options.html||!options.printPreview||options.voucher14299)return options;
 const actor=liveProfile?.id,client=ojmDb,source=options.source==='profit-tax199'?'tax-profit':options.source;
 const allowed=()=>liveProfile?.id===actor&&ojmDb===client&&(!window.access113||access113.can('document-editor105','view')&&access113.can('document-editor105','export')&&(!source||!document.getElementById(source)||access113.can(source,'view')&&access113.can(source,'export')));
 if(options.leaveRequest459)return allowed()?options:null;
 if(options.payrollVouchers){if(options.voucherSignatories1433?.voucherSignatories1433)return options;const root=document.createElement('div');root.innerHTML=options.html;const receivers=options.payrollReceivers1433||[...root.querySelectorAll('[data-print-signatures]')].map(n=>({name:n.dataset.printReceiver||options.receiverName,employeeId:n.dataset.printReceiverId||''}));const choices=await choosePrintSignatories1424({voucherOnly1433:true,receivers,previous:options.voucherSignatories1433,actionLabel:'Open vouchers'});if(!choices||!allowed())return null;const groups=[...root.querySelectorAll('[data-print-signatures]')];if(groups.length!==receivers.length)throw Error('The voucher list changed. Reopen it from Reports or Payroll.');groups.forEach((n,i)=>{const receiver=receivers[i],name=n.dataset.printReceiver||receiver?.name||options.receiverName||'',id=n.dataset.printReceiverId||receiver?.employeeId||'';const wrapper=document.createElement('div');wrapper.innerHTML=printSignatures1424(choices,name,id);const signature=wrapper.firstElementChild;if(n.style.marginTop)signature.style.marginTop=n.style.marginTop;n.replaceWith(signature);});return {...options,html:root.innerHTML,voucherSignatories1433:choices};}
 if(options.reconciliationOptions306&&options.source==='report-reconciliation'){
  const choices=options.reportSignatories275;
  if(!allowed())return null;
  if(!choices?.reportSignatories275||!Array.isArray(choices.signers)||choices.signers.length>3||choices.enabled!==!!choices.signers.length||choices.signers.some(s=>!String(s.name||'').trim()||!String(s.role||'').trim()))throw Error('Review the selected reconciliation signatories.');
  return apply(options,choices);
 }
 const choices=await choose({...options,prepared:options.reportSigner1434,approver:options.reportApprover1434,previous:options.reportSignatories275});if(!choices||!allowed())return null;return apply(options,choices);
}
window.ReportSignatories275={key,html,read,apply,choose,before,signatureHtml277,prepare277,jobRole277};
})();
;

;
/* scripts/print-preview1426.js */
/* Every application print request opens an editable copy; only the editor invokes native printing. */
(()=>{'use strict';
window.print=async function(){
 if(document.getElementById('document-editor105')?.classList.contains('active'))return documentWorkspace105.preview();
 const source=document.querySelector('.print-selected-section')||document.querySelector('.tab-content.active');if(!source)return;
 const clone=source.cloneNode(true);const originals=[source,...source.querySelectorAll('*')],copies=[clone,...clone.querySelectorAll('*')];originals.forEach((n,i)=>{if(n.hidden||n.style.display==='none')copies[i]?.remove()});
 const title=source.querySelector('h1,h2,h3')?.textContent?.trim()||'Report';
 const settings={};if(document.body.classList.contains('configured-print')){settings.applyHeader=!!document.getElementById('printUseHeader')?.checked;settings.applyFooter=!!document.getElementById('printUseFooter')?.checked}
 const html=documentWorkspace105.copySource(clone);
 document.body.classList.remove('configured-print');if(typeof restorePrintDateFilter==='function')restorePrintDateFilter();if(typeof clearSelectedPrintSection==='function')clearSelectedPrintSection();
 return openDocumentEditor105({title,category:'Reports',printPreview:true,source:source.id,html,settings});
};
window.openPrintDialog=function(){const active=document.querySelector('.tab-content.active')?.id||'';if(active.startsWith('settings-')||active==='user-entry-review'){showCenterStatus('Printing is not available in this module.',true);return}return window.print()};
document.addEventListener('keydown',e=>{if(!e.defaultPrevented&&!e.altKey&&!e.shiftKey&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='p'&&!document.getElementById('document-editor105')?.classList.contains('active')){e.preventDefault();window.print()}});
})();
;

/* scripts/drafts1427.js */
/* Per-user device drafts. These are recovery copies, never automatic ledger or payroll submissions. */
(()=>{'use strict';
const prefix='ojm_unsaved1427:'+String(window.OJM_SUPABASE_URL||location.origin)+':',selector='input,select,textarea';let owner='',state={forms:{}},restoring=false,writing=false,timer,modelTimer283,accountDirty=false,observed=new WeakMap(),ignoredForms=new WeakSet(),queued=false,warned=false;
const user=()=>typeof liveProfile!=='undefined'?liveProfile?.id||'':'';
// Account editors have a small independent recovery copy. Do not serialize open
// payroll/journal/workspace models when a user types a name or chooses a currency.
const isAccountForm=id=>id==='formAccount'||id==='formSubAccount';
const accountKey=id=>prefix+id+':account-forms272';
const safeParse=text=>JSON.parse(text,(k,v)=>['__proto__','constructor','prototype'].includes(k)?undefined:v);
const validFields=entry=>entry&&typeof entry==='object'&&entry.fields&&typeof entry.fields==='object'&&!Array.isArray(entry.fields);
// Retain previously typed supporting IDs as plain memo text when recovering an old draft.
function migrateJournalDocumentFields(entry){
 if(entry.panel!=='journal')return;
 const fields=entry.fields,ref=typeof fields['#journalDocumentRef']==='string'?fields['#journalDocumentRef'].trim():'';
 if(ref){const memo=String(fields['#jeGeneralMemo']||'');if(!memo.includes(ref))fields['#jeGeneralMemo']=[memo,ref].filter(Boolean).join(' · ');}
 delete fields['#journalDocumentRef'];delete fields['#jeVoucher14299'];
}
function read(id){
 let data={forms:{}};
 try{const saved=safeParse(localStorage.getItem(prefix+id));if(saved&&typeof saved==='object'&&!Array.isArray(saved)&&saved.forms&&typeof saved.forms==='object'&&!Array.isArray(saved.forms))data=saved}catch{}
 for(const [key,entry] of Object.entries(data.forms))if(!validFields(entry))delete data.forms[key];else migrateJournalDocumentFields(entry);
 try{const accounts=safeParse(localStorage.getItem(accountKey(id)));if(accounts?.version===1&&accounts.forms&&typeof accounts.forms==='object'&&!Array.isArray(accounts.forms)&&Object.values(accounts.forms).every(entry=>validFields(entry)&&isAccountForm(entry.id))){
  // An empty copy is intentional: a reset must not revive an older full draft.
  for(const [key,entry] of Object.entries(data.forms))if(isAccountForm(entry.id))delete data.forms[key];
  Object.assign(data.forms,accounts.forms);
 }}catch{}
 return window.accountingReset143108?.drafts(data)||data;
}
function storageWarning(){if(!warned){warned=true;showCenterStatus('Device draft storage is full or unavailable. Save or export your unfinished work before leaving.',true)}}
function persistAccounts(){
 clearTimeout(timer);timer=undefined;
 if(!accountDirty||!owner||owner!==user())return !accountDirty;
 try{const forms=Object.fromEntries(Object.entries(state.forms).filter(([,entry])=>isAccountForm(entry.id)));localStorage.setItem(accountKey(owner),JSON.stringify({version:1,forms}));accountDirty=false;warned=false;return true}catch{storageWarning();return false}
}
function scheduleAccounts(){accountDirty=true;clearTimeout(timer);const actor=owner;timer=setTimeout(()=>{if(owner===actor&&user()===actor)persistAccounts()},300)}
function persist(){if(!owner)return;const accountsSaved=persistAccounts();try{localStorage.setItem(prefix+owner,JSON.stringify(state));if(accountsSaved)warned=false}catch{storageWarning()}}
function allowed(n){if(n.matches?.('#hrContractEmployee14307,#hrEmployee99,#hrCalendarMonth14306,#hrAttendanceMonth101'))return false;if(window.personalJournal1437?.active&&n.closest?.('#journalEntry98'))return false;return n.isConnected&&n.matches?.(selector)&&!n.disabled&&!n.readOnly&&!['password','file','hidden','submit','button','reset'].includes(n.type)&&!/(password|secret|token|verify|recovery)/i.test(n.name+' '+n.id)&&!n.closest('#recCreate117,#loginGate,#settings-recovery113,#modalUserAccess,#modalAccessPicker,#document-editor105,.ui-overlay108,.auth-settings105')}
function context(n){const form=n.closest('form'),panel=n.closest('.tab-content'),modal=n.closest('.modal-backdrop');if(!panel&&!modal)return null;const id=form?.id||form?.dataset.settingsGroup||modal?.id||panel?.id;if(!id)return null;let record='';if(form?.id==='employeeForm82'){record=form.dataset.draftRecord1427||(Work82.employee?.id||'new');form.dataset.draftRecord1427=record;}else if(/runMeta/.test(id))record=Work82.run?.month||'';else if(panel?.id==='sub-users-workspace')record=typeof activeSubUserId!=='undefined'?activeSubUserId||'':'';else if(form){record=[...form.querySelectorAll('input[type=hidden]')].filter(x=>/(^id$|recordId|editId|employeeId)/i.test(x.name||x.id)).map(x=>x.value).join(':')}
return {key:(panel?.id||modal?.id||'')+'|'+id+'|'+record,root:form||modal||panel,panel:panel?.id||'',id,record}}
function fieldKey(n,root,fields){if(n.id)return '#'+n.id;const base=n.name?'name:'+n.name:n.dataset.row95!==undefined?'pay:'+n.dataset.row95+':'+n.dataset.field95:n.dataset.attRow95!==undefined?'attendance:'+n.dataset.attRow95+':'+n.dataset.date95:null;if(!base)return null;const same=(fields||[...root.querySelectorAll(selector)]).filter(x=>x.name===n.name&&x.type===n.type);return base+(n.type==='radio'?':'+n.value:same.length>1?':'+same.indexOf(n):'')}
function value(n){return n.type==='checkbox'||n.type==='radio'?n.checked:n.multiple?[...n.selectedOptions].map(o=>o.value):n.value}
function set(n,v){if(n.type==='checkbox'||n.type==='radio')n.checked=!!v;else if(n.multiple&&Array.isArray(v))[...n.options].forEach(o=>o.selected=v.includes(o.value));else n.value=v??''}
function ownerReady(){const id=user();if(!id)return false;if(owner===id)return true;clearTimeout(modelTimer283);modelTimer283=undefined;clearTimeout(timer);timer=undefined;accountDirty=false;const previous=owner;owner=id;state=read(id);state.forms||={};observed=new WeakMap();if(previous){for(const n of document.querySelectorAll(selector))if(allowed(n)&&context(n))set(n,n.type==='checkbox'||n.type==='radio'?n.defaultChecked:n.defaultValue??'')}
restoring=true;try{if(previous){Work82.employee=null;Work82.run=null;Work82.runRecord=null;window.payroll95?.restoreDraftState1427?.({open:{},drafts:{},leaveOpen:false,leaveDirty:false,leaveDraft:null},id);if(typeof resetJournalLinesForm==='function')resetJournalLinesForm()}restoreModels();}finally{restoring=false}return true}
function snapshotModels(){if(!owner||owner!==user()||restoring)return;const employee=document.getElementById('employeeForm82');if(employee&&Work82.employee&&(employee.dataset.draftRecord1427||'new')===(Work82.employee.id||'new')&&Object.keys(state.forms).some(k=>k.includes('|employeeForm82|'))){const data={...(Work82.employee.data||{})};for(const n of employee.querySelectorAll(selector))if(allowed(n)&&n.name)data[n.name]=value(n);Work82.employee={...Work82.employee,data};state.employee=structuredClone(Work82.employee)}
if(typeof Work82!=='undefined'&&Work82.owner===owner){if(Work82.run?.status==='draft')state.run={run:structuredClone(Work82.run),record:structuredClone(Work82.runRecord)};else delete state.run;state.payrollUI=window.payroll95?.draftState1427?.()}
if(typeof Finance82!=='undefined'&&Object.keys(state.forms).some(k=>k.includes('finance')))state.finance=structuredClone(Finance82);
if(typeof workspacePendingRows!=='undefined')state.workspace={pending:structuredClone(workspacePendingRows),edits:structuredClone(workspaceRowEdits)};
const lines=document.getElementById('jeLinesBody');if(lines&&lines.closest('.tab-content.active')&&!window.personalJournal1437?.active&&Object.keys(state.forms).some(k=>k.startsWith('journal|')))state.journal={...snapshotJournal69(),editing:JournalModule.editingEntryId,pendingLines:JournalModule.pendingLines,mode14232:window.entry1430?.mode,single14232:window.entry1430?.read(),retained14232:window.entry1430?.retained};
state.updatedAt=Date.now();}
// Geometry is captured at the leave boundary, before renderers dirty layout.
function snapshotLocation(){state.view=document.querySelector('.tab-content.active')?.id||state.view;state.scroll=typeof appWorkspaceScroller==='function'?appWorkspaceScroller()?.scrollTop||0:0;}
function restoreModels(){if(!owner||owner!==user())return;if(typeof Work82!=='undefined'){if(state.employee)Work82.employee=structuredClone(state.employee);if(state.run){Work82.run=structuredClone(state.run.run);Work82.runRecord=structuredClone(state.run.record)}Work82.owner=owner;window.payroll95?.restoreDraftState1427?.(state.payrollUI,owner)}if(state.finance&&typeof Finance82!=='undefined')Object.assign(Finance82,structuredClone(state.finance));if(typeof workspacePendingRows!=='undefined'){for(const k of Object.keys(workspacePendingRows))delete workspacePendingRows[k];for(const k of Object.keys(workspaceRowEdits))delete workspaceRowEdits[k];Object.assign(workspacePendingRows,state.workspace?.pending||{});Object.assign(workspaceRowEdits,state.workspace?.edits||{})}if(state.journal&&document.getElementById('jeLinesBody')){if(state.journal.mode14232)window.entry1430?.restore('double',[]);restoreJournal69(state.journal);if(state.journal.mode14232)window.entry1430?.restore(state.journal.mode14232,state.journal.single14232,state.journal.retained14232);JournalModule.editingEntryId=state.journal.editing;JournalModule.pendingLines=state.journal.pendingLines}}
function capture(n,accountOnly=false){if(restoring||!allowed(n)||!ownerReady())return;const c=context(n);if(!c||ignoredForms.has(c.root))return;const entry=state.forms[c.key]||{fields:{},panel:c.panel,id:c.id,record:c.record};const fields=[...c.root.querySelectorAll(selector)];for(const x of fields){if(!allowed(x))continue;const key=fieldKey(x,c.root,fields);if(key)entry.fields[key]=value(x);observed.set(x,c.key)}entry.updatedAt=Date.now();state.forms[c.key]=entry;if(accountOnly){scheduleAccounts();return}scheduleModels283();}
function restoreFields(){if(restoring||!ownerReady())return;restoring=true;const fields=new Map();try{for(const n of new Set([...document.querySelectorAll('.tab-content.active,.modal-backdrop,dialog[open]')].flatMap(root=>[...root.querySelectorAll(selector)]))){if(!allowed(n))continue;const c=context(n);if(!c||observed.get(n)===c.key)continue;if(!fields.has(c.root))fields.set(c.root,[...c.root.querySelectorAll(selector)]);const key=fieldKey(n,c.root,fields.get(c.root)),entry=state.forms[c.key];if(key&&entry&&Object.hasOwn(entry.fields,key))set(n,entry.fields[key]);observed.set(n,c.key)}}finally{restoring=false}}
// Capture fields immediately, but copy large models once after a typing burst.
function scheduleModels283(){clearTimeout(modelTimer283);const actor=owner;modelTimer283=setTimeout(()=>{modelTimer283=undefined;if(owner===actor&&user()===actor){snapshotModels();persist()}},300)}
function flush(){clearTimeout(modelTimer283);modelTimer283=undefined;clearTimeout(timer);if(owner!==user()||!owner)return;snapshotLocation();snapshotModels();persist()}
function forget(id,record){if(!ownerReady())return;if(!isAccountForm(id)){clearTimeout(modelTimer283);modelTimer283=undefined;snapshotModels();}for(const n of document.querySelectorAll(selector)){const c=context(n);if(c&&c.id===id&&(record===undefined||c.record===record))ignoredForms.add(c.root)}for(const [key,entry] of Object.entries(state.forms))if(entry.id===id&&(record===undefined||entry.record===record))delete state.forms[key];if(id==='employeeForm82')delete state.employee;if(isAccountForm(id)){accountDirty=true;persistAccounts();return}persist()}
function scheduleRestore(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;restoreFields()})}
function onEdit(e){const c=context(e.target);if(e.isTrusted&&c)ignoredForms.delete(c.root);if(c&&isAccountForm(c.id)){capture(e.target,true);return}capture(e.target)}
function ready(){document.addEventListener('input',onEdit);document.addEventListener('change',onEdit);
// Preserve the latest keystroke at leave/save boundaries, even before the debounce.
document.addEventListener('focusout',e=>{const c=context(e.target);if(c&&!c.root.contains(e.relatedTarget)){if(isAccountForm(c.id))persistAccounts();else flush()}});
document.addEventListener('submit',e=>{if(isAccountForm(e.target.id))persistAccounts();else flush()},true);
document.addEventListener('reset',e=>{const n=e.target.querySelector(selector),c=n&&context(n);if(c)forget(c.id,c.record)});
document.addEventListener('change',async e=>{const n=e.target;if(n.name!=='photoFile'||!n.closest('#employeeForm82')||!n.files?.[0]||!ownerReady())return;const id=owner,file=n.files[0],employee=Work82.employee;if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8*1024*1024)return;try{const bitmap=await createImageBitmap(file),canvas=document.createElement('canvas'),scale=Math.min(1,320/Math.max(bitmap.width,bitmap.height));canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close?.();if(id!==user()||!employee||employee!==Work82.employee||!n.isConnected)return;Work82.employee.data={...(Work82.employee.data||{}),photoData:canvas.toDataURL('image/jpeg',.82)};capture(n.closest('form').querySelector('[name=name]'));state.employee=structuredClone(Work82.employee);persist()}catch{showCenterStatus('The employee photo could not be kept in the device draft. Save the employee before leaving.',true)}});
// Capture before the existing renderers replace fields, then restore into their new controls.
const render=window.renderWork82;window.renderWork82=function(...args){if(ownerReady())snapshotModels();const result=render.apply(this,args);restoreFields();return result};
const hydrate=window.hydrateSupabaseSession;window.hydrateSupabaseSession=async function(session){flush();const result=await hydrate.apply(this,arguments);if(user()&&user()===session?.user?.id){ownerReady();restoring=true;try{restoreModels()}finally{restoring=false}if(!window.startup14257?.restoring&&state.view&&(Object.keys(state.forms).length||state.employee||state.run||state.journal||Object.values(state.workspace?.pending||{}).some(rows=>rows.length))&&document.getElementById(state.view)&&canAccessAppTarget(state.view))switchTab(state.view);renderWork82();restoreFields();if(!window.startup14257?.restoring)requestAnimationFrame(()=>{if(appWorkspaceScroller())appWorkspaceScroller().scrollTop=state.scroll||0})}return result};
const logout=window.logoutDemoUser;window.logoutDemoUser=function(...args){flush();return logout.apply(this,args)};
const sw=window.switchTab;window.switchTab=function(...args){flush();const result=sw.apply(this,args);restoreFields();return result};
const save=window.saveWork82;window.saveWork82=async function(kind,data,record){const actor=user();const result=await save.apply(this,arguments);if(actor!==user())return result;if(kind==='employees'){forget('employeeForm82',record?.id||'new');delete state.employee}else if(kind==='leaves')forget('leaveForm82');else if(kind==='runs'){forget('runMeta95',data.month);forget('runMeta82',data.month);delete state.run}else if(kind==='reports'){forget('financeForm82');forget('subReportForm82');delete state.finance}persist();return result};
const reset=window.resetJournalLinesForm;window.resetJournalLinesForm=function(...args){if(owner&&owner===user()&&!restoring&&!window.DriveDrafts143128?.editing){clearTimeout(modelTimer283);modelTimer283=undefined;snapshotModels();for(const [k,e] of Object.entries(state.forms))if(e.panel==='journal')delete state.forms[k];delete state.journal;persist()}return reset.apply(this,args)};
const saveSettings=window.saveSettingsGroup;window.saveSettingsGroup=async function(event){const form=event.currentTarget,group=form.dataset.settingsGroup,actor=user();const result=await saveSettings.apply(this,arguments);if(result!==false&&actor===user()&&Object.entries(collectSettingsForm(form)).every(([k,v])=>String(ApplicationSettings[group]?.[k])===String(v)))forget(form.id||group);return result};document.querySelectorAll('form[data-settings-group]').forEach(f=>f.onsubmit=window.saveSettingsGroup);
// Keep Cancel/New Employee separate from successful saving: an abandoned draft can be resumed.
const openEmployee=window.openEmployee82;window.openEmployee82=function(id=''){ownerReady();const entry=state.forms['payroll-employees|employeeForm82|'+(id||'new')];const result=openEmployee.apply(this,arguments);if(entry)restoreFields();return result};
new MutationObserver(records=>{if(records.some(r=>r.type==='attributes'?r.target.matches?.('.tab-content.active'):[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches(selector)||n.querySelector(selector)))))scheduleRestore()}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});window.addEventListener('pagehide',flush);window.addEventListener('beforeunload',flush);document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();else restoreFields()});window.addEventListener('focus',restoreFields);
window.drafts1427={flush,restore:()=>{ownerReady();restoreModels();renderWork82();restoreFields()},forget};restoreFields();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
})();

;
/* scripts/focused1427.js */
/* Only the requested recovery placement and table heading alignment. */
(()=>{'use strict';let cards=[];
window.placeRecoveryTools1427=host=>{for(const card of cards)host.append(card)};
function align(root){if(root.nodeType!==1&&root!==document)return;const nodes=[...(root.matches?.('table th,table thead td,[role=columnheader]')?[root]:[]),...root.querySelectorAll('table th,table thead td,[role=columnheader]')];nodes.forEach(n=>{n.style.setProperty('text-align',n.matches('table.attendance-grid99 thead th:not(:first-child)')?'center':'left','important');n.style.setProperty('font-weight','700','important')})}
function ready(){align(document);new MutationObserver(records=>{for(const r of records)for(const n of r.addedNodes)align(n)}).observe(document.body,{childList:true,subtree:true});const backup=document.querySelector('#settingsBackupInput')?.closest('.settings-section-card'),password=document.querySelector('.auth-settings105');cards=[backup,password].filter(Boolean);cards.forEach(n=>n.remove());const host=document.getElementById('settings-recovery113');if(host?.querySelector('#vaultForm113'))placeRecoveryTools1427(host);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
})();

;
/* scripts/account-picker1428.js */
/* Theme-matched account pickers. Original values and change handlers stay authoritative. */
(()=>{'use strict';let active=null,serial=0;const bound=new WeakSet(),selectInputs=new WeakMap(),inputSources=new WeakMap(),histories=new WeakMap(),clearers=new WeakMap();
const tabletPicker=()=>document.documentElement.dataset.device132==='tablet'||/iPad/i.test(navigator.userAgent)||/Mac/i.test(navigator.platform)&&navigator.maxTouchPoints>1;
const accounts=()=>{try{return typeof AccountingStore!=='undefined'?AccountingStore.accounts||[]:parent.PhoneApp132?.accounts()||[]}catch{return []}};
const group=a=>window.AccountGroups14253?.type(a)||String(a?.type||a?.account_type||'').toUpperCase();
const groupName=key=>({DRAWING:'Drawings',EXPENSE:'Expenses',ASSET:'Assets',LIABILITY:'Liabilities',EQUITY:'Equity',REVENUE:'Revenue',SYSTEM:'System'})[key]||key;
function markType(node,value){const kind=group(accountForChoice(value));if(kind)node.dataset.accountType14277=kind;else delete node.dataset.accountType14277;
}
function isAccountSelect(n){return !n.multiple&&n.size<=1&&!n.matches('[data-simple=direction],[data-team-field],[data-plain14285]');}
function legacyAccountSelect(n){if(!/(account|fund|category)/i.test(n.id+' '+n.name))return false;const ids=new Set(accounts().flatMap(a=>[String(a.id),String(a.code),a.code+' — '+a.name]));return [...n.options].some(o=>o.value&&ids.has(o.value))}
// Labels are presentation only; option values and account codes stay authoritative.
// Enhancement reads the same option values repeatedly across unrelated selects.
// Share lookups only during this synchronous pass; never cache across edits,
// background account refreshes, permission changes or subsequent navigation.
let enhancementChoices=null;
function withChoices(fn){const previous=enhancementChoices;if(!previous)enhancementChoices=new Map();try{return fn()}finally{enhancementChoices=previous}}
function accountForChoice(value){if(!enhancementChoices)return resolveAccountForChoice(value);if(!enhancementChoices.has(value))enhancementChoices.set(value,resolveAccountForChoice(value));return enhancementChoices.get(value)}
function resolveAccountForChoice(value){if(!value)return null;const key=String(value).split('|')[0];let subs=[];try{subs=typeof AccountingStore!=='undefined'?AccountingStore.subAccounts||[]:parent.PhoneApp132?.subAccounts?.()||[]}catch{}const chart=accounts(),sub=subs.find(a=>String(a.id||a.code)===key);if(sub){const parentAccount=chart.find(a=>a.id===sub.parentId||a.code===sub.parentCode);return chart.find(a=>String(a.id)===String(sub.postingAccountId14285))||{...sub,type:parentAccount?.type,baseType:parentAccount?.baseType,currency:sub.currency||parentAccount?.currency||parentAccount?.currency_code}}return chart.find(a=>String(a.id)===key||String(a.code)===key)||(typeof getSelectedAccountInfo==='function'?getSelectedAccountInfo(value):null)}
function pickerCurrency(account){
 return account?.isPosting===false||account?.is_posting===false?'PARENT':account?.currency_code||account?.currency||'';
}
function choiceSymbol14231(code){if(/^(NA|N\/A|PARENT|__PARENT__)$/i.test(String(code||'')))return '▦';return typeof currencySymbolV6==='function'?currencySymbolV6(code):({LAK:'₭',USD:'$',THB:'฿',EUR:'€'}[code]||code)}
function syncJournalClear(input,source){
 if(!source.closest('#journalEntry98')||!input.matches('.je-line-acc,.account-search1428'))return;
 const wrap=input.closest('.account-input-wrap,.account-choice14231');
 if(!wrap)return;
 let button=wrap.querySelector('.journal-account-clear');
 if(!button){
  button=document.createElement('button');
  button.type='button';button.className='journal-account-clear';
  button.textContent='×';button.setAttribute('aria-label','Clear selected account');
  button.addEventListener('pointerdown',e=>e.preventDefault());
  button.onclick=e=>{
   e.preventDefault();
   if(source.disabled||input.disabled||source.readOnly&&!input.hasAttribute('data-tablet-choice143264'))return;
   window.JournalUndo143103?.checkpoint();
   pickerBefore(input,source);close();
   source.value='';input.value='';delete input.dataset.pickerDraft1444;
   input.setCustomValidity('');
   source.dispatchEvent(new Event('input',{bubbles:true}));
   source.dispatchEvent(new Event('change',{bubbles:true}));
   selectedBadge14231(input,source);
   pickerRecord(input,source);window.JournalUndo143103?.record();
  };
  wrap.append(button);
 }
 const hidden=!source.value||input.disabled||source.disabled||input.hidden;
 if(button.hidden!==hidden)button.hidden=hidden;
}
function selectedBadge14231(input,source){const financial=source.tagName==='SELECT'?[...source.options].some(o=>accountForChoice(o.value)):!!source.dataset.accountList1428&&choices(source).some(o=>accountForChoice(o.value));if(!financial){if(input.matches('.je-line-acc'))syncJournalClear(input,source);return;}const existing=input.closest('.account-input-wrap')?.querySelector('.currency-symbol-badge');let badge=existing,wrap=input.closest('.account-choice14231');if(!badge&&!wrap){wrap=document.createElement('span');wrap.className='account-choice14231';input.before(wrap);wrap.append(input);input.dataset.accountSelected14231='';badge=document.createElement('span');badge.className='currency-symbol-badge account-selected-badge14231';wrap.prepend(badge)}else if(!badge)badge=wrap.querySelector('.account-selected-badge14231');const account=input.dataset.pickerDraft1444==='true'?null:accountForChoice(source.value),code=pickerCurrency(account);markType(input,account?.id||account?.code||'');badge.dataset.currencyCode=code;badge.title=code==='PARENT'?'Parent account':code||'Choose an account';badge.setAttribute('aria-label',badge.title);const symbol=code?choiceSymbol14231(code):'¤';if(badge.textContent!==symbol)badge.textContent=symbol;if(wrap){if(wrap.hidden!==input.hidden)wrap.hidden=input.hidden;wrap.classList.toggle('disabled14231',input.disabled)}syncJournalClear(input,source)}
function choiceLabel(value,fallback){const a=accountForChoice(value);if(!a)return fallback;const symbol=choiceSymbol14231(pickerCurrency(a));let name=String(a.name||'');const currency=pickerCurrency(a);const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');if(currency)name=name.replace(new RegExp('(?:\\s*[-—–·]\\s*|\\s+)'+escape(currency)+'$','i'),'').replace(new RegExp('\\s*\\('+escape(currency)+'\\)\\s*$','i'),'').trim();if(symbol&&symbol!==currency)name=name.replace(new RegExp('^'+escape(symbol)+'\\s*|\\s*'+escape(symbol)+'$','g'),'').trim();return (a.code?a.code+' — ':'')+name;}
function displayChoice(source,value,fallback){return source.tagName!=='SELECT'||!!accountForChoice(value)||legacyAccountSelect(source)||source.matches('[data-inline-field117=account],[data-inline-field117=fund],.staff-entry-account')?choiceLabel(value,fallback):fallback;}
function selectedLabel(source){const option=source.selectedOptions[0];let label=source.value?displayChoice(source,source.value,option?.textContent.trim()||''):'';if(/^staff(?:Fund|Category|Account)/.test(source.id)){const a=accountForChoice(source.value);if(a)label=label.replace(a.code+' — ','')}return label;}
function currencyChoice14231(value,label){const a=accountForChoice(value);return pickerCurrency(a)||(['LAK','USD','THB','EUR'].includes(value)?value:label.match(/\b(LAK|USD|THB|EUR)\b/)?.[1]||'')}
function choices(source){if(source.tagName==='SELECT')return [...source.options].filter(o=>!o.disabled&&!o.hidden&&!o.closest('optgroup')?.disabled).map(o=>({value:o.value,label:displayChoice(source,o.value,o.textContent.trim()),currency:currencyChoice14231(o.value,o.textContent.trim())}));const list=document.getElementById(source.dataset.accountList1428);return [...(list?.options||[])].filter(o=>!o.disabled&&(!window.personalJournal1437?.active||!source.matches('.je-line-acc')||personalJournal1437.allowed(getSelectedAccountInfo(o.value)))).map(o=>({value:o.value,label:choiceLabel(o.value,o.value+(o.label&&o.label!==o.value?' · '+o.label:'')),currency:currencyChoice14231(o.value,o.label||'')}))}
function close(restore=false){if(!active)return;const {input,source,box,initial}=active;box.remove();input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');if(source.tagName==='SELECT'&&restore){delete input.dataset.pickerDraft1444;input.setCustomValidity('');input.value=selectedLabel(source)}else if(restore){input.value=initial;input.dispatchEvent(new Event('input',{bubbles:true}))}markType(input,source.value);active=null}
function position(){if(!active)return;const {input,source,box}=active,field=(window.desktopScale14320?.rect(input)||input.getBoundingClientRect()),r=field.width?field:(input.closest('label')?window.desktopScale14320?.rect(input.closest('label'))||input.closest('label').getBoundingClientRect():null);if(!input.isConnected||!r?.width){close();return}
 const vv=tabletPicker()?window.visualViewport:null,left=vv?.offsetLeft||0,top=(vv?.offsetTop||0)+8,right=left+(vv?.width||window.desktopScale14320?.width||innerWidth),bottom=(vv?.offsetTop||0)+(vv?.height||window.desktopScale14320?.height||innerHeight)-8;
 const below=Math.max(0,bottom-r.bottom-4),above=Math.max(0,r.top-top-4),down=below>=200||below>=above,room=down?below:above;
 box.style.width=Math.min(right-left-16,Math.max(r.width,280))+'px';box.style.maxHeight=Math.max(0,Math.min(290,room,bottom-top))+'px';box.style.left=Math.max(left+8,Math.min(r.left,right-box.offsetWidth-8))+'px';
 const y=down?r.bottom+4:r.top-box.offsetHeight-4;box.style.top=Math.max(top,Math.min(y,bottom-box.offsetHeight))+'px';}

function pickerState(input,source){return {value:source.value,text:input.value,draft:input.dataset.pickerDraft1444==='true'}}
function pickerBefore(input,source){const current=pickerState(input,source),h=histories.get(input);if(!h||JSON.stringify(h.last)!==JSON.stringify(current))histories.set(input,{last:current,undo:[],redo:[]})}
function pickerRecord(input,source){let h=histories.get(input);if(!h){pickerBefore(input,source);return}const next=pickerState(input,source);if(JSON.stringify(next)===JSON.stringify(h.last))return;h.undo.push(h.last);if(h.undo.length>100)h.undo.shift();h.redo=[];h.last=next;}
function choose(index,refocus=true){const current=active,option=current?.shown[index];if(!option)return;const {source,input}=current;if(!source.isConnected||source.disabled||!choices(source).some(o=>o.value===option.value)){close(true);return}window.JournalUndo143103?.checkpoint();pickerBefore(input,source);delete input.dataset.pickerDraft1444;input.setCustomValidity('');source.value=option.value;if(source!==input)input.value=option.label;close();source.dispatchEvent(new Event('input',{bubbles:true}));source.dispatchEvent(new Event('change',{bubbles:true}));selectedBadge14231(input,source);if(tabletPicker()&&source.matches('.inline-cell117'))window.workspaceCellCommit14233?.(source.dataset.inlineUser117,source.dataset.inlineRow117);pickerRecord(input,source);window.JournalUndo143103?.record();if(window.JournalCells143116?.chosen(input))return;if(refocus)input.focus({preventScroll:true});}
function highlight(index){if(!active||!active.shown.length)return;active.index=(index+active.shown.length)%active.shown.length;active.box.querySelectorAll('[role=option]').forEach((n,i)=>{n.setAttribute('aria-selected',String(i===active.index));if(i===active.index){active.input.setAttribute('aria-activedescendant',n.id);const list=n.closest('.account-options14266')||active.box,r=n.getBoundingClientRect(),v=list.getBoundingClientRect();if(r.top<v.top)list.scrollTop+=r.top-v.top;else if(r.bottom>v.bottom)list.scrollTop+=r.bottom-v.bottom}})}
function draw(query=''){return withChoices(()=>drawChoices(query))}
function drawChoices(query=''){if(!active)return;active.query=query;const tokens=query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);active.shown=choices(active.source).filter(o=>(!active.kind||group(accountForChoice(o.value))===active.kind)&&tokens.every(t=>(o.label+' '+o.value).toLocaleLowerCase().includes(t)));if(!tokens.length&&active.initial){const selected=accountForChoice(active.initial),i=active.shown.findIndex(o=>o.value===active.initial||selected&&accountForChoice(o.value)?.id===selected.id);if(i>0)active.shown.unshift(active.shown.splice(i,1)[0])}active.index=-1;const {box}=active,list=box.querySelector('.account-options14266')||box;list.replaceChildren();if(!active.shown.length){const empty=document.createElement('div');empty.className='account-empty1428';empty.textContent=active.source.matches('[data-simple=affected]')&&!choices(active.source).some(o=>o.value)?'No assigned category accounts for this main account and direction. Check its currency or the user’s account settings.':'No matching choices';list.append(empty)}else active.shown.forEach((o,i)=>{const row=document.createElement('div');row.id=box.id+'-'+i;row.className='account-option1428';row.setAttribute('role','option');row.setAttribute('aria-selected','false');markType(row,o.value);if(o.currency){const badge=document.createElement('span');badge.className='currency-tag';badge.dataset.currencyCode=o.currency;badge.textContent=choiceSymbol14231(o.currency);badge.title=o.currency==='PARENT'?'Parent account':o.currency;badge.setAttribute('aria-label',badge.title);row.append(badge)}const label=document.createElement('span');label.textContent=o.label;row.append(label);row.onpointerdown=e=>{if(e.pointerType!=='touch')e.preventDefault()};row.onclick=()=>choose(i,!tabletPicker());list.append(row)});position()}
function addTypeRail(box,source){const available=choices(source).filter(o=>o.value&&accountForChoice(o.value)),types=[...new Set(available.map(o=>group(accountForChoice(o.value))).filter(Boolean))];if(available.length<=12||types.length<2)return;const rail=document.createElement('div');rail.className='account-type-rail14277';rail.setAttribute('role','group');rail.setAttribute('aria-label','Filter account types');const symbols={DRAWING:'↗',EXPENSE:'▤',ASSET:'▣',LIABILITY:'≋',EQUITY:'◈',REVENUE:'↙',SYSTEM:'⚙'};for(const key of ['',...types]){const button=document.createElement('button');button.type='button';button.textContent=symbols[key]||'●';button.setAttribute('aria-label',key?groupName(key):'All account types');button.title=key?groupName(key):'All account types';button.setAttribute('aria-pressed',String(!key));button.onclick=()=>{active.kind=key;for(const item of rail.children)item.setAttribute('aria-pressed',String(item===button));draw(active.query||'');};rail.append(button)}box.prepend(rail)}
function open(input,source,all=true){return withChoices(()=>openChoices(input,source,all))}
function openChoices(input,source,all=true){if(source.disabled||(source.readOnly&&!tabletPicker()))return;if(active?.input!==input){close();const box=document.createElement('div');box.id='account-list1428-'+(++serial);box.className='account-list1428';box.setAttribute('role',tabletPicker()?'group':'listbox');box.setAttribute('aria-label','Choose an option');const list=document.createElement('div');list.className='account-options14266';list.setAttribute('role','listbox');box.append(list);(input.closest('dialog[open]')||document.body).append(box);active={input,source,box,initial:source.value,shown:[],index:-1,kind:''};box.addEventListener('pointerdown',()=>{if(active?.box===box)active.touching=true});for(const event of ['pointerup','pointercancel'])box.addEventListener(event,()=>{const current=active;setTimeout(()=>{if(current===active&&current)current.touching=false},200)});addTypeRail(box,source);input.setAttribute('aria-controls',box.id)}input.setAttribute('aria-expanded','true');draw(all?'':input.value);window.tabletJournal14266?.reveal()}
function bind(input,source){if(bound.has(input))return;bound.add(input);if(window.PhoneAccountPicker14227?.handles(source)){PhoneAccountPicker14227.bind(input,source,choices,selectedLabel);return}const tablet=tabletPicker();if(tablet&&(source.tagName==='SELECT'||input.matches('.je-line-acc'))){input.readOnly=true;input.inputMode='none';input.setAttribute('aria-readonly','true');if(input.matches('.je-line-acc'))input.placeholder='Choose account…'}input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete',tablet?'none':'list');input.setAttribute('aria-haspopup','listbox');input.setAttribute('aria-expanded','false');input.autocomplete='off';if(source.closest('#journalEntry98')){input.type='search';window.markJournalInput143127?.(input);window.markJournalInput143127?.(source);input.setAttribute('data-1p-ignore','true');input.setAttribute('data-lpignore','true');input.setAttribute('data-form-type','other');input.setAttribute('autocapitalize','off');input.spellcheck=false;}
// A native button cannot enter text editing or request the iPad keyboard.
// Retain the same element/value so journal data readers and change handlers
// remain authoritative; readonly alone still left a text focus target.
if(tablet&&(source.tagName==='SELECT'||input.matches('.je-line-acc'))){input.type='button';input.dataset.tabletChoice143264='';input.title=input.getAttribute('aria-label')||'Choose account';input.setAttribute('aria-label',input.title);}
input.addEventListener('click',e=>{if(tablet){if(document.activeElement!==input)document.activeElement?.blur?.();if(active?.input===input)close();else open(input,source,true)}else open(input,source,true)});
const editing=()=>{if(source!==input){input.dataset.pickerDraft1444='true';source.selectedIndex=-1;input.setCustomValidity(input.value.trim()?'Choose a matching option from the list.':'')}};
const clearChoice=()=>{if(tablet||source.disabled||source.readOnly)return;window.JournalUndo143103?.checkpoint();pickerBefore(input,source);open(input,source,true);input.value='';editing();input.dispatchEvent(new Event('input',{bubbles:true}));selectedBadge14231(input,source);open(input,source,true);pickerRecord(input,source);window.JournalUndo143103?.record()};
clearers.set(input,clearChoice);
let touchStart=null,lastTap=null,lastClear=0;
input.addEventListener('blur',()=>{touchStart=lastTap=null});
input.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!tabletPicker()&&e.isPrimary)touchStart={x:e.clientX,y:e.clientY};});
input.addEventListener('pointercancel',()=>{touchStart=lastTap=null});
input.addEventListener('pointerup',e=>{if(e.pointerType!=='touch'||!touchStart)return;const start=touchStart;touchStart=null;if(Math.hypot(e.clientX-start.x,e.clientY-start.y)>12){lastTap=null;return}const now=performance.now();if(lastTap&&now-lastTap.time<350&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<24){e.preventDefault();clearChoice();lastClear=now;lastTap=null}else lastTap={time:now,x:e.clientX,y:e.clientY};});
input.addEventListener('dblclick',e=>{if(input.closest('#jeLinesBody'))return;e.preventDefault();if(performance.now()-lastClear>400)clearChoice()});
input.addEventListener('input',e=>{if(e.isTrusted||window.JournalCells143116?.editing(input)){editing();open(input,source,false);pickerRecord(input,source)}});
const undo=e=>{const redo=e.shiftKey||e.key?.toLowerCase()==='y'||e.inputType==='historyRedo';e.preventDefault();e.stopPropagation();const h=histories.get(input);if(!h)return;pickerRecord(input,source);const from=redo?h.redo:h.undo,to=redo?h.undo:h.redo,saved=from.pop();if(!saved)return;to.push(pickerState(input,source));close();source.value=saved.value;if(source!==input){input.value=saved.text;if(saved.draft){source.selectedIndex=-1;input.dataset.pickerDraft1444='true'}else delete input.dataset.pickerDraft1444;input.setCustomValidity(saved.draft&&saved.text?'Choose a matching option from the list.':'')}source.dispatchEvent(new Event('input',{bubbles:true}));source.dispatchEvent(new Event('change',{bubbles:true}));selectedBadge14231(input,source);h.last=pickerState(input,source);};
input.addEventListener('focus',()=>pickerBefore(input,source));input.addEventListener('beforeinput',e=>{if(!['historyUndo','historyRedo'].includes(e.inputType))pickerBefore(input,source)});
input.addEventListener('beforeinput',e=>{if(['historyUndo','historyRedo'].includes(e.inputType))undo(e)});input.addEventListener('keydown',e=>{if(e.isComposing)return;if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())){undo(e);return}if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(active?.input!==input)open(input,source,true);highlight((active?.index??-1)+(e.key==='ArrowDown'?1:-1))}else if(e.key==='Enter'&&active?.input===input){e.preventDefault();if(active.index>=0)choose(active.index);else if(active.shown.length===1)choose(0)}else if(e.key==='Escape'&&active?.input===input){e.preventDefault();e.stopPropagation();close(true)}else if(e.key==='Tab')close()});input.addEventListener('blur',()=>setTimeout(()=>{if(active?.input===input&&!active.touching&&!active.box.contains(document.activeElement)){if(source!==input&&input.dataset.pickerDraft1444==='true'){const matches=active.shown.filter(o=>[o.label,o.value].some(v=>v.toLowerCase()===input.value.trim().toLowerCase()));if(matches.length===1){choose(active.shown.indexOf(matches[0]),false);return}}close()}},160));}
function accountChecks14231(root=document){root.querySelectorAll('label input[type="checkbox"]').forEach(n=>{const account=accountForChoice(n.value);if(!account)return;const label=n.closest('label');if(label.querySelector('.currency-symbol-badge,.currency-tag'))return;const currency=pickerCurrency(account),badge=document.createElement('span');badge.className='currency-symbol-badge account-checkbox-badge14231';badge.dataset.currencyCode=currency;badge.title=currency;badge.textContent=choiceSymbol14231(currency);n.after(badge);const name=label.querySelector('strong')||[...label.querySelectorAll('span')].find(x=>x!==badge);if(name&&!name.children.length)name.textContent=choiceLabel(n.value,name.textContent);const detail=label.querySelector('small');if(detail)detail.textContent=detail.textContent.replace(new RegExp('\\s*·?\\s*'+String(currency||'').replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$','i'),'').trim()})}
function enhance(root=document){const previous=enhancementChoices;enhancementChoices=new Map();try{return enhanceControls(root)}finally{enhancementChoices=previous}}
function enhanceControls(root){accountChecks14231(root);const inputs=[...(root.matches?.('input[list]')?[root]:[]),...root.querySelectorAll('input[list]')];for(const input of inputs){if(input.matches('[data-plain14285]'))continue;input.dataset.accountList1428=input.getAttribute('list');input.removeAttribute('list');bind(input,input);selectedBadge14231(input,input)}const selects=[...(root.matches?.('select')?[root]:[]),...root.querySelectorAll('select')];for(const source of selects){if(!isAccountSelect(source))continue;let input=selectInputs.get(source);if(!input){input=document.createElement('input');input.type='text';if(source.closest('#report-cf .r79-filters'))input.dataset.cashControl14231='';input.className='account-search1428 '+source.className.replace(/\b(?:account-source1428|inline-cell117)\b/g,'');input.placeholder=source.querySelector('option[value=""]')?.textContent.trim()||'Type to search…';input.dataset.selectSource1434=source.id||'';if(source.id)input.id=source.id+'Search1434';input.setAttribute('aria-label',source.getAttribute('aria-label')||source.closest('label')?.childNodes[0]?.textContent?.trim()||'Choose account');source.classList.add('account-source1428');for(const [key,value] of [['width','1px'],['min-width','0px'],['max-width','1px'],['height','1px'],['min-height','0px']])source.style.setProperty(key,value,'important');source.tabIndex=-1;source.setAttribute('aria-hidden','true');for(const [key,value] of Object.entries(source.dataset))if(key.startsWith('inline'))input.dataset[key]=value;source.after(input);if(tabletPicker()&&source.id){for(const label of [...source.labels||[]])if(label.htmlFor===source.id)label.htmlFor=input.id;}selectInputs.set(source,input);inputSources.set(input,source);source.addEventListener('change',e=>{if(e.isTrusted){delete input.dataset.pickerDraft1444;input.setCustomValidity('');input.value=selectedLabel(source)}});source.addEventListener('invalid',e=>{e.preventDefault();input.focus();input.setCustomValidity(source.validationMessage);input.reportValidity()});bind(input,source)}if(input.disabled!==source.disabled)input.disabled=source.disabled;const hidden=source.hidden||source.style.display==='none';if(input.hidden!==hidden)input.hidden=hidden;if(active?.input!==input&&input.dataset.pickerDraft1444!=='true'&&document.activeElement!==input)input.value=selectedLabel(source);selectedBadge14231(input,source);}}
window.dropdown1434={enhance,close,edit:source=>{enhance(source.parentElement);const input=selectInputs.get(source)||source;input.focus({preventScroll:true});clearers.get(input)?.();},accountLabel:choiceLabel,focus:source=>{enhance(source.parentElement);(selectInputs.get(source)||source).focus({preventScroll:true})},open:source=>{enhance(source.parentElement);const input=selectInputs.get(source);if(input&&!source.disabled){input.focus({preventScroll:true});open(input,source,true)}},source:input=>inputSources.get(input)};
// The first touch can beat the mutation observer after login or Add. Turn a
// new account text field into its native button before Safari's default focus.
document.addEventListener('pointerdown',e=>{if(!tabletPicker())return;const n=e.target;if(n.matches?.('input.je-line-acc[list]'))enhance(n);},true);
document.addEventListener('pointerdown',e=>{if(active&&e.target!==active.input&&!active.box.contains(e.target))close()});window.addEventListener('resize',position);window.visualViewport?.addEventListener('resize',position);window.visualViewport?.addEventListener('scroll',position);document.addEventListener('scroll',e=>{if(active&&!active.box.contains(e.target))position()},true);
// Retained controls are enhanced when their own subtree changes, not on every
// sidebar, banner, status message or unrelated table update in the document.
function ready(){enhance();let queued=false;const roots=new Set();
 const add=root=>{if(root?.nodeType===1)roots.add(root)};
 new MutationObserver(records=>{
  for(const r of records){if(r.target.closest?.('.account-list1428'))continue;
   const select=r.target.closest?.('select');if(select)add(select);
   if(r.target.closest?.('datalist')){for(const input of document.querySelectorAll('input[data-account-list1428]'))add(input.parentElement)}
   if(r.type==='attributes')add(r.target);
   else for(const n of r.addedNodes)add(n.closest?.('label')||n);
  }
  if(queued||(!roots.size&&!active))return;queued=true;
  requestAnimationFrame(()=>{queued=false;const batch=[...roots].filter(r=>r.isConnected),pendingRoots=new Set(batch);roots.clear();
   for(const root of batch){let parent=root.parentNode;while(parent&&!pendingRoots.has(parent))parent=parent.parentNode;if(!parent)enhance(root);}
   if(active){if(!active.input.isConnected)close();else position()}
  });
 }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','hidden']});document.addEventListener('change',()=>withChoices(()=>{for(const source of document.querySelectorAll('.tab-content.active select.account-source1428,dialog[open] select.account-source1428,.ui-overlay108 select.account-source1428,.modal-backdrop.active select.account-source1428,main.screen:not(.hidden) select.account-source1428')){const input=selectInputs.get(source);if(input&&active?.input!==input&&input.dataset.pickerDraft1444!=='true'){if(document.activeElement!==input)input.value=selectedLabel(source);markType(input,source.value)}}}))}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
})()
;
;

/* scripts/payroll-template1431.js */
/* User-approved journal layout. Values come from payroll, never from the example amounts. */
(()=>{'use strict';
const decimalMoney = new Intl.NumberFormat('en-US', {useGrouping:false, maximumFractionDigits:2});
const round=n=>Number(decimalMoney.format(Number(n)));
// Use the decimal values stored in payroll. Sum before conversion for a grouped
// journal line, or pass one employee's amount for a separate settlement.
function decimalParts(value){
 const [mantissa, exponent = '0'] = String(value).toLowerCase().split('e');
 const [whole, fraction = ''] = mantissa.split('.');
 return {units:BigInt(whole + fraction), scale:fraction.length - Number(exponent)};
}
function roundedTotal(amounts, rate = 1){
 if(!Number.isFinite(rate) || rate <= 0 || amounts.some(n=>!Number.isFinite(n)))return NaN;
 const divisor = decimalParts(rate);
 let total = 0n, scale = 0;
 for(const amount of amounts){
  const part = decimalParts(amount);
  if(part.scale > scale){
   total *= 10n ** BigInt(part.scale - scale);
   scale = part.scale;
  }
  total += part.units * 10n ** BigInt(scale - part.scale);
 }
 const shift = divisor.scale + 2 - scale;
 const numerator = (total < 0n ? -total : total) * 10n ** BigInt(Math.max(0,shift));
 const denominator = divisor.units * 10n ** BigInt(Math.max(0,-shift));
 const cents = numerator / denominator + (2n * (numerator % denominator) >= denominator ? 1n : 0n);
 if(cents > BigInt(Number.MAX_SAFE_INTEGER))return NaN;
 return Number(total < 0n ? -cents : cents) / 100;
}
const eligible=()=>AccountingStore.accounts.filter(a=>a.id&&a.active!==false&&a.is_active!==false&&a.isPosting!==false&&a.is_posting!==false&&a.currency&&a.currency!=='NA'&&a.displayCurrency!=='—');
const norm=s=>String(s||'').toLowerCase().replace(/[–—-]/g,' ').replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim();
const fields={contractLak:'Contracted salary',gross:'Gross salary',taxable:'Adjusted salary for PIT',employeePit:'Employee PIT share',employerPit:'Company PIT share',pit:'Total PIT (employee + company)',employeeSso:'Employee SSO',employerSso:'Company SSO',totalSso:'Total SSO',net:'Net salary before recoveries',adjusted:'Final net payment',cashAdvance:'Salary advance recovery',loanRecovery:'Loan / MOU recovery',reimbursement:'Reimbursement',internal:'Internal deductions',allowance:'Allowance',overtime:'Overtime',rounding:'Currency rounding difference'};
function exact(code,currency,names=[]){const list=eligible().filter(a=>a.currency===currency);return list.find(a=>String(a.code)===code&&(!names.length||names.some(n=>norm(a.name)===norm(n))))?.id||((()=>{const matched=list.filter(a=>names.some(n=>norm(a.name)===norm(n)));return matched.length===1?matched[0].id:''})());}
function employeeAccount(employee){
 if(employee.payrollAccountId)return employee.payrollAccountId;
 const name=norm(employee.name).split(' ').filter(x=>x.length>1).join(' ');
 const matches=eligible().filter(a=>a.currency===employee.currency&&norm(a.name).replace(/^staff clearing /,'').replace(/ (usd|lak|thb)$/,'')===name);
 return matches.length===1?matches[0].id:'';
}
function settingsAccount(value,code,names){
 if(value==null)return exact(code,'LAK',names);
 const text=String(value).trim(),accounts=eligible().filter(a=>a.currency==='LAK');
 const matches=accounts.filter(a=>a.id===text||String(a.code)===text||norm(a.name)===norm(text)||norm(a.code+' '+a.name)===norm(text));
 return matches.length===1?matches[0].id:'';
}
function journalDate(run,template=run.payrollTemplate1429){
 const saved=template?.journalDate;
 if(template&&Object.hasOwn(template,'journalDate')){if(!/^\d{4}-\d{2}-\d{2}$/.test(saved)||new Date(saved+'T12:00:00Z').toISOString().slice(0,10)!==saved)throw Error('Choose a valid payroll journal date.');return saved;}
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(run.month||''))throw Error('Choose a valid payroll month.');
 const [year,month]=run.month.split('-').map(Number);return new Date(Date.UTC(year,month,0)).toISOString().slice(0,10);
}
function defaultTemplate(run){
 const rows=run.rows||[],currencies=[...new Set(rows.map(r=>r.employee.currency))].sort((a,b)=>(a==='LAK'?1:b==='LAK'?-1:a==='USD'?-1:b==='USD'?1:a.localeCompare(b)));
 const t={name:'Oon Jai payroll journal',version:143275,journalDate:journalDate(run),employeeAccounts:{},lines:[]};
 rows.forEach(r=>t.employeeAccounts[r.employeeId]=employeeAccount(r.employee));
 const tax=(run.status==='finalized'?run.settingsSnapshot:ApplicationSettings)?.tax||ApplicationSettings.tax||{};
 const pitExpense=exact('5211','LAK',['PIT Expense','OJM- PITx Expense']),pitPayable=settingsAccount(tax.pitAccount,'2111',['PIT Payable','OJM- PITx Payable']),ssoExpense=exact('5212','LAK',['SSO Expense']),ssoPayable=settingsAccount(tax.ssoAccount,'2112',['SSO Payable','OJM- SSO Payable']);
 const rule=(account,side,basis,currency,scope,memo,expectedCurrency=currency)=>({account,side,basis,employees:currency,scope,memo,expectedCurrency,manual:''});
 for(const c of currencies){
  const group=rows.filter(r=>r.employee.currency===c),sso=group.some(r=>r.employee.sso),foreign=c!=='LAK';
  const directSalary=window.JournalCompletion258?.registry(eligible()).replacement.get({USD:'9231',THB:'9232'}[c]);
  const salary=directSalary?.id||exact({USD:'9231',LAK:'5311',THB:'9232'}[c]||'',c);
  const start=t.lines.length;
  t.lines.push(rule(salary,'DR','gross',c,'total','Gross salaries · '+c),rule('$employee','CR','adjusted',c,'each','Final salary'));
  t.lines.push(rule('$employee','CR','cashAdvance',c,'each','Entitlement allocated to advance recovery'),rule('$employee','CR','loanRecovery',c,'each','Entitlement allocated to loan recovery'));
  // Non-zero reimbursements need their own expense mapping, never an invented salary offset.
  if(group.some(r=>Number(r.input?.reimbursement)>0)||run.results?.some(x=>x.currency===c&&Number(x.reimbursement)>0))t.lines.push(rule('','DR','reimbursement',c,'each','Reimbursement'));
  if(foreign){
   const taxBridge=exact(c==='USD'?'9042':'',c,['Payroll Tax Bridge – '+c,'X-Payroll Tax Bridge '+c]);
   t.lines.push(rule(taxBridge,'CR','employeePit',c,'total','Employee PIT withholding'));
   if(sso)t.lines.push(rule(taxBridge,'CR','employeeSso',c,'total','Employee SSO withholding'));
   for(const r of t.lines.slice(start))r.conversionSource274=true;
   const derived=(account,kind,memo)=>({...rule(account,'AUTO','rounding',c,'total',memo,kind==='quantity'?c:'LAK'),derived274:kind});
   if(!directSalary)t.lines.push(rule(exact('5311','LAK'),'DR','gross',c,'total','Salary expense · '+c+' payroll','LAK'),derived(exact('9290','LAK'),'salaryOffset','Salary mapping · converted value'));
   for(const row of group)if(!directSalary&&(Number(row.input?.reimbursement)>0||run.results?.some(x=>x.employeeId===row.employeeId&&Number(x.reimbursement)>0))){
    for(const [kind,memo] of [['reimbursementExpense','Reimbursement expense'],['reimbursementOffset','Reimbursement mapping · converted value']])t.lines.push({...derived('',kind,memo),employees:'employee:'+row.employeeId,scope:'each'});
   }
   t.lines.push(derived(exact('9041','LAK'),'taxBridge','Employee withholding · converted value'));
   t.lines.push(rule(pitExpense,'DR','employerPit',c,'total','PIT · company share','LAK'),rule(pitPayable,'CR','pit',c,'total','PIT · employee and company payable','LAK'));
   if(sso)t.lines.push(rule(ssoPayable,'CR','employeeSso',c,'total','Employee SSO payable','LAK'));
   t.lines.push(derived(exact({USD:'9011',THB:'9012'}[c]||'',c),'quantity','Payroll conversion rounding · '+c),derived(exact('9010','LAK'),'quantityValue','Payroll conversion rounding · LAK bridge'),derived(exact('5420','LAK'),'roundingExpense','Payroll conversion rounding · LAK'));
  }else{
   if(sso)t.lines.push(rule(ssoPayable,'CR','employeeSso',c,'total','Local workers SSO withholding'));
   t.lines.push(rule(pitPayable,'CR','employeePit',c,'total','Local workers PIT · employee withholding'),rule(pitExpense,'DR','employerPit',c,'total','Local workers PIT · company share'),rule(pitPayable,'CR','employerPit',c,'total','Local workers PIT · company share payable'));
  }
  if(sso)t.lines.push(rule(ssoExpense,'DR','employerSso',c,'total','Company SSO share','LAK'),rule(ssoPayable,'CR','employerSso',c,'total','Company SSO payable','LAK'));
  for(const r of t.lines.slice(start))r.groupCurrency275=c;
 }
 return upgrade308(t);
}
// Upgrade only generated arithmetic rows. Preserve custom accounts, manual
// amounts, dates and employee mappings; never rewrite a saved payroll result.
function upgrade308(template,historicalAccounts=[]){
 const t={...template,employeeAccounts:{...template.employeeAccounts},lines:template.lines.map(r=>({...r}))};
 t.lines=t.lines.flatMap(r=>{
  if(['taxConversionRounding308','pitRoundingPayable308','pitRoundingOffset308'].includes(r.derived274))return [];
  if(r.derived274==='taxBridge')return [{...r,memo:'Employee withholding · converted value'}];
  if(r.basis==='pit'&&r.side==='CR'&&r.scope==='total'&&r.expectedCurrency==='LAK'&&String(r.manual??'').trim()==='')return [{...r,basis:'employeePit',memo:'PIT · employee share payable'},{...r,basis:'employerPit',memo:'PIT · company share payable'}];
  return [r];
 });
 const chart=eligible(),registry=window.JournalCompletion258?.registry(chart);
 if(registry?.replacement.size){
  // Historical identities identify only the source rule. Posting targets always come from the eligible chart.
  const account=r=>chart.find(a=>a.id===r.account)||historicalAccounts.find(a=>a.id===r.account);
  for(const gross of t.lines.filter(r=>r.basis==='gross'&&r.conversionSource274)){
   const group=gross.groupCurrency275||gross.employees,old=account(gross),direct=registry.replacement.get(String(old?.code));
   if(!direct||!['5316','5317'].includes(String(direct.code)))continue;
   const groupRules=t.lines.filter(r=>(r.groupCurrency275||r.employees)===group);
   const offsets=groupRules.filter(r=>r.derived274==='salaryOffset');
   const localGross=groupRules.filter(r=>r.basis==='gross'&&r.expectedCurrency==='LAK');
   if(offsets.length!==1||account(offsets[0])?.code!=='9290'||localGross.length!==1||
      account(localGross[0])?.code!=='5311'||localGross[0].side!=='DR'||gross.side!=='DR'||
      [gross,localGross[0],offsets[0]].some(r=>String(r.manual??'').trim()!==''))continue;
   gross.account=direct.id;
   t.lines=t.lines.filter(r=>r!==localGross[0]&&r!==offsets[0]);
  }
  for(const r of t.lines.filter(r=>r.basis==='reimbursement'&&r.conversionSource274)){
   const replacement=registry.replacement.get(String(account(r)?.code));
   if(replacement&&registry.direct.get(replacement.id)?.offsetCode==='9290')r.account=replacement.id;
  }
 }
 const local=t.lines.filter(r=>r.groupCurrency275==='LAK');
 if(local.some(r=>r.basis==='gross'&&r.side==='DR')&&local.some(r=>r.basis==='adjusted'&&r.side==='CR')&&
    !t.lines.some(r=>r.basis==='rounding'&&(r.groupCurrency275==='LAK'||!r.derived274&&r.expectedCurrency==='LAK'))){
  t.lines.push({account:exact('5420','LAK'),side:'AUTO',basis:'rounding',employees:'LAK',scope:'total',memo:'LAK payroll line rounding',
   expectedCurrency:'LAK',groupCurrency275:'LAK',derived274:'localPayrollRounding',manual:''});
 }
 t.version=143309;return t;
}
function isStarter(t){return t?.lines?.length===2&&t.lines[0].account===''&&t.lines[0].basis==='gross'&&t.lines[1].account==='$employee'&&t.lines[1].basis==='adjusted';}
function selected(results,filter){return results.filter(x=>!filter||filter==='all'||x.currency===filter||filter==='employee:'+x.employeeId);}
function amountLak(x,basis){
 const v=k=>Number(x[k]||0);
 if(basis==='pit')return round(v('employeePit')+v('employerPit'));
 if(basis==='totalSso')return round(v('employeeSso')+v('employerSso'));
 if(basis==='internal')return ['late','absence','penalty','other'].reduce((n,k)=>n+v(k),0);
 return v(basis);
}
function evaluate(run,template){
 const results=run.status==='finalized'?run.results:payroll95.results(run);
 if(!results?.length)throw Error('This payroll has no calculated employees.');
 if(!template?.lines?.length)throw Error('Add at least two payroll template lines.');
 const lines=[],issues=[],rules=template.lines,conversionInputs=[],localInputs=[];
 const employees=new Map((run.rows||[]).map(row=>[row.employeeId,row.employee])),accounts=new Map(eligible().map(a=>[a.id,a]));
 const registry=window.JournalCompletion258?.registry([...accounts.values()]);
 const report=m=>{if(!issues.includes(m))issues.push(m);};
 const accountFor=(r,x)=>{
  const e=employees.get(x.employeeId)||x.employee||{};
  const id=r.account==='$employee'?(Object.hasOwn(template.employeeAccounts||{},x.employeeId)?template.employeeAccounts[x.employeeId]:e.payrollAccountId):r.account;
  const a=accounts.get(id),currency=r.account==='$employee'?x.currency:r.expectedCurrency||a?.currency||x.currency;
  if(!a)report('Choose '+currency+' account: '+(r.account==='$employee'?e.name||x.employeeId:r.memo||fields[r.basis]));
  else if(registry?.replacement.has(String(a.code)))report('Review this payroll rule for '+a.code+' and its LAK counterparts. Choose '+registry.replacement.get(String(a.code)).code+' for the direct foreign posting.');
  else if(r.account==='$employee'&&a.currency!==x.currency)report((e.name||'Employee')+' clearing account must use '+x.currency+'.');
  else if(r.expectedCurrency&&a.currency!==r.expectedCurrency)report((r.memo||fields[r.basis])+' requires '+r.expectedCurrency+'.');
  return a||{id:'',code:'',name:'Choose account · '+(r.account==='$employee'?e.name||x.employeeId:r.memo||fields[r.basis]),currency};
 };
 function push(r,a,value,x,ruleIndex,sourceLak274=null,rawLak=sourceLak274){
  if(!Number.isFinite(value)||!Number.isFinite(round(value))){report('Payroll amount exceeds the supported range.');return;}
  if(r.groupCurrency275==='LAK'&&!r.derived274&&r.basis!=='rounding'&&a.currency==='LAK')
   localInputs.push({source:rawLak,posted:round(value),sign:r.side==='DR'?1:-1});
  if(r.conversionSource274)conversionInputs.push({account:a,side:r.side,amount:round(value),ruleIndex,employeeId275:x.employeeId,sourceLak274,rawLak});
  if(!value)return;
  const e=employees.get(x.employeeId)||x.employee||{};
  lines.push({account:a,amount:round(value),side:r.side,memo:r.manualMemo??((r.scope==='each'?(e.name||x.employeeId)+' · ':'')+(r.memo||fields[r.basis])+' · '+run.reference),ruleIndex,employeeId275:x.employeeId,sourceLak274,fx_rate_lak:a.currency==='LAK'?1:Number(run.rates?.[a.currency]),book_rate_lak:null});
 }
 rules.forEach((r,ruleIndex)=>{
  if(r.basis==='rounding'||r.derived274)return;
  if(!fields[r.basis]){report('Choose a payroll amount for line '+(ruleIndex+1)+'.');return;}
  if(!['DR','CR'].includes(r.side)){report('Choose DR or CR for line '+(ruleIndex+1)+'.');return;}
  if(!['each','total'].includes(r.scope)){report('Choose a grouping for line '+(ruleIndex+1)+'.');return;}
  if(r.account==='$employee'&&r.scope==='total'){report('Employee clearing accounts require Per employee grouping.');return;}
  const chosen=selected(results,r.employees),groups=new Map(),manual=String(r.manual??'').trim();
  if(manual!==''&&(!Number.isFinite(Number(manual))||Number(manual)<0)){report('Enter a non-negative manual amount for line '+(ruleIndex+1)+'.');return;}
  for(const x of chosen){
   const lak=amountLak(x,r.basis);if(!Number.isFinite(lak)||lak<0){report('Review '+fields[r.basis]+' for '+(x.employee?.name||x.employeeId)+'.');continue;}
   if(manual===''&&lak===0||manual!==''&&Number(manual)===0)continue;
   const a=accountFor(r,x),rate=a.currency==='LAK'?1:Number(run.rates?.[a.currency]);
   if(!Number.isFinite(rate)||rate<=0){report('Enter the saved LAK exchange rate for '+a.currency+' in Payroll.');continue;}
   if(a.currency!=='LAK'&&!run.rateSource?.trim()){report('Enter the exchange-rate source in Payroll.');continue;}

   if(r.scope==='total'){
    const key=a.id||a.currency;const g=groups.get(key)||{a,x,rate,amounts:[]};g.amounts.push(lak);groups.set(key,g);
   }else push(r,a,manual!==''?Number(manual):roundedTotal([lak],rate),x,ruleIndex,manual===''?lak:null);
  }
  for(const g of groups.values())push(r,g.a,manual!==''?Number(manual):roundedTotal(g.amounts,g.rate),g.x,ruleIndex,manual===''?roundedTotal(g.amounts):null,manual===''?g.amounts.reduce((n,v)=>n+v,0):null);
 });
 // Only conversion-size differences may use the explicit rounding row. Never hide
 // a missing withholding or expense behind a balancing amount.
 const rounded=new Set();
 rules.forEach((r,ruleIndex)=>{
  if(r.basis!=='rounding'||r.derived274)return;
  const chosen=selected(results,r.employees),c=r.expectedCurrency||accounts.get(r.account)?.currency||r.employees;
  if(rounded.has(c)){report('Use only one rounding line per currency.');return;}rounded.add(c);
  const gap=round(lines.filter(l=>l.account.currency===c).reduce((n,l)=>n+(l.side==='DR'?l.amount:-l.amount),0));
  if(!gap)return;
  if(Math.abs(gap)>Math.max(.01,chosen.length*.01)+.000001){report(c+' difference '+Math.abs(gap).toFixed(2)+' exceeds a rounding adjustment. Review the template lines.');return;}
  if(!chosen.length)return;
  const a=accountFor(r,chosen[0]),side=gap>0?'CR':'DR';
  if(r.side!=='AUTO'&&r.side!==side){report('Rounding line must use '+side+' for '+c+'.');return;}
  push({...r,side},a,Math.abs(gap),chosen[0],ruleIndex);
 });
 // The LAK tax bridge mirrors the rounded foreign withholding at its saved rate.
 // Keep one net salary conversion rounding amount so both bridge currencies clear.
 // Every conversion adjustment is derived from the saved LAK amounts and their
 // rounded foreign quantities. An edited/missing business row cannot become FX.
 const groupCurrency=r=>r.groupCurrency275||r.employees;
 for(const c of new Set(rules.filter(r=>r.derived274).map(groupCurrency))){
  if(c==='LAK'){
   const index=rules.findIndex(r=>r.derived274==='localPayrollRounding'),employee=selected(results,c)[0];
   // A rounding line is allowed only when the unrounded source already balances.
   // Calculate the difference attributable to rounding each posting line.
   if(index>=0&&employee&&localInputs.length&&localInputs.every(l=>Number.isFinite(l.source))){
    if(roundedTotal(localInputs.map(l=>l.sign*l.source))!==0){
     report('The LAK payroll source amounts must balance before line rounding. Review earnings, deductions and employee clearing.');
     continue;
    }
    const correction=-roundedTotal(localInputs.map(l=>l.sign*l.posted));
    if(correction){const r=rules[index];push({...r,side:correction>0?'DR':'CR'},accountFor(r,employee),Math.abs(correction),employee,index);}
   }
   continue;
  }
  const chosen=selected(results,c),rate=Number(run.rates?.[c]),source=conversionInputs.filter(l=>l.account.currency===c);
  const signed=l=>l.side==='DR'?l.amount:-l.amount;
  const original=roundedTotal(source.map(l=>(l.side==='DR'?1:-1)*Number(l.rawLak)));
  if(!source.length)continue;
  if(!(rate>0)||source.some(l=>l.sourceLak274===null)||original!==0){report(c+' payroll source amounts must match the saved calculations before conversion rounding. Review edited or missing business rows.');continue;}
  const reimbursements=source.filter(l=>rules[l.ruleIndex].basis==='reimbursement');
  for(const l of reimbursements){
   if(registry&&window.JournalCompletion258.type(l.account)==='EXPENSE'&&!window.JournalCompletion258.technical(l.account)&&l.side==='DR')continue;
   const mapping=registry?.maps.get(l.account.id),pair=rules.filter(r=>groupCurrency(r)===c&&r.employees==='employee:'+l.employeeId275&&/^reimbursement/.test(r.derived274||''));
   if(!mapping?.actual||!mapping?.offset||mapping.offsetCode!=='9290'||!/^5/.test(mapping.actual.code)||pair.length!==2||new Set(pair.map(r=>r.derived274)).size!==2||l.side!=='DR'){
    report('Choose a supported foreign expense mapping for each reimbursement; use the default journal to include its LAK counterparts.');continue;
   }
   for(const r of pair){const expense=r.derived274==='reimbursementExpense',a=expense?mapping.actual:mapping.offset,v=expense?l.sourceLak274:round(l.amount*rate);push({...r,side:expense?'DR':'CR'},a,v,chosen.find(x=>x.employeeId===l.employeeId275),rules.indexOf(r));}
  }
  const qty=round(source.reduce((n,l)=>n+signed(l),0));
  if(Math.abs(qty)>source.length*.005+.000001){report(c+' difference exceeds the calculated conversion rounding.');continue;}
  const converted=bases=>round(source.filter(l=>bases.includes(rules[l.ruleIndex].basis)).reduce((n,l)=>n+round(signed(l)*rate),0));
  const entitlement=source.filter(l=>['adjusted','cashAdvance','loanRecovery'].includes(rules[l.ruleIndex].basis));
  const directCosts=source.filter(l=>registry&&window.JournalCompletion258.type(l.account)==='EXPENSE'&&!window.JournalCompletion258.technical(l.account)&&['gross','reimbursement'].includes(rules[l.ruleIndex].basis));
  const costRounding=directCosts.reduce((n,l)=>n+l.sourceLak274-round(l.amount*rate),0);
  const residual=round(entitlement.reduce((n,l)=>n+round(l.amount*rate)-l.sourceLak274,costRounding));
  const values={salaryOffset:-converted(['gross']),taxBridge:-converted(['employeePit','employeeSso']),quantity:-qty,quantityValue:round(qty*rate),roundingExpense:residual};
  for(const [i,r] of rules.entries())if(r.derived274&&groupCurrency(r)===c){const v=values[r.derived274];if(v)push({...r,side:v>0?'DR':'CR'},accountFor(r,chosen[0]),Math.abs(v),chosen[0],i);}
  const local=round(lines.filter(l=>l.account.currency==='LAK'&&groupCurrency(rules[l.ruleIndex])===c).reduce((n,l)=>n+signed(l),0));
  if(local!==0)report(c+' LAK mapping rows differ from the saved payroll by '+Math.abs(local)+'. Review the accounts and amounts; no balancing adjustment was invented.');
 }
 // PIT payable is the sum of the equal rounded shares. Do not generate
 // an offsetting pair to restore the unallocated tax-assessment cent.
 // Keep rule order, including the small foreign rounding row beside the bridge.
 lines.sort((a,b)=>a.ruleIndex-b.ruleIndex);
 const balances=Object.create(null);for(const l of lines){const b=balances[l.account.currency]||={debit:0,credit:0};b[l.side==='DR'?'debit':'credit']=round(b[l.side==='DR'?'debit':'credit']+l.amount);}
 for(const b of Object.values(balances)){b.difference=round(b.debit-b.credit);if(!Number.isFinite(b.debit)||!Number.isFinite(b.credit)||!Number.isFinite(b.difference))report('Payroll totals exceed the supported range.');}
 const base=round(lines.reduce((n,l)=>n+(l.side==='DR'?1:-1)*round(l.amount*l.fx_rate_lak),0));
 if(!Number.isFinite(base)||base!==0)report('Recorded LAK values must balance. Review the payroll conversion rates and rows.');
 return {lines,issues,balances};
}
function buildLines(run,t){const e=evaluate(run,upgrade308(t));if(e.issues.length)throw Error(e.issues.join('\n'));if(Object.values(e.balances).some(b=>b.difference))throw Error('Payroll journal must balance separately in every currency. Review the template.');if(e.lines.length<2)throw Error('The template needs at least two non-zero posting lines.');return e.lines;}
window.payrollTemplate1431={fields,roundedTotal,eligible,defaultTemplate,isStarter,evaluate,buildLines,journalDate,upgrade308};
})()
;

;
/* scripts/payroll-journal1429.js */
/* Payroll templates and separate payroll / journal references. No automatic posting. */
(function(){'use strict';
const $=id=>document.getElementById(id),esc=v=>escapeHtml(String(v??''));let preparing=null,posting=false,queued=false;
const eligible=()=>AccountingStore.accounts.filter(a=>a.active!==false&&a.is_active!==false&&a.isPosting!==false&&a.currency&&a.currency!=='NA'&&a.displayCurrency!=='—');
function guard1429(){const actor=liveProfile?.id,client=ojmDb;return()=>{if(!actor||liveProfile?.id!==actor||client!==ojmDb)throw Error('Account changed. Reopen payroll before continuing.')}}
const tag=id=>'[Payroll:'+id+']';
const rowsFor=record=>JournalModule.entries.filter(e=>!e.staged136&&!e.local14333&&!e.pendingSync&&(!e.status||e.status==='posted')&&(e.dbEntryId===record.data.journalLink1429?.journalId||e.generalMemo?.includes(tag(record.id))));
window.payrollJournalReference1429=record=>record.data.correction277?.journalReference||record.data.journalLink1429?.journalReference||rowsFor(record)[0]?.id||'';
window.payrollPosted1429=record=>record.data.status==='finalized'&&!record.data.isSample&&!record.data.correction277?.pending&&(!!record.data.journalLink1429?.journalId||!!record.data.correction277?.journalId||rowsFor(record).length>0);
function activate(record){Work82.runs=[record,...Work82.runs.filter(r=>r.id!==record.id)];const saved=payroll95.draftState1427?.();if(saved){saved.drafts||={};if(!saved.drafts[record.data.month]||saved.drafts[record.data.month].record?.id===record.id){saved.drafts[record.data.month]={run:structuredClone(saved.drafts[record.data.month]?.run?{...saved.drafts[record.data.month].run,journalLink1429:record.data.journalLink1429,correction277:record.data.correction277}:record.data),record:structuredClone(record)};payroll95.restoreDraftState1427(saved,liveProfile.id)}}if(Work82.runRecord?.id===record.id){Work82.runRecord=record;Work82.run=structuredClone(Work82.run?{...Work82.run,journalLink1429:record.data.journalLink1429,correction277:record.data.correction277}:record.data)}}
async function fresh(id){const check=guard1429();const r=await ojmDb.from('payroll_runs').select('*').eq('id',id);check();if(r.error)throw Error(r.error.message);const record=r.data?.[0];if(!record)throw Error('Saved payroll could not be found. Reload Payroll.');return record}
async function findPosted(record){const check=guard1429();const link=!record.data.correction277?.pending&&record.data.correction277?.journalId?record.data.correction277:record.data.journalLink1429;let q=ojmDb.from('journal_entries').select('id,entry_no,status,memo').eq('status','posted');q=link?.journalId?q.eq('id',link.journalId):q.ilike('memo','%'+tag(record.id)+'%');const r=await q;check();if(r.error)throw Error(r.error.message);const list=r.data||[];if(list.length>1)throw Error('More than one posted journal references this payroll. Review the journal before linking.');return list[0]||null}
async function confirmLink(record,entry){const check=guard1429();if((record.data.journalLink1429?.journalId===entry.id&&record.data.journalLink1429?.status==='posted')||(!record.data.correction277?.pending&&record.data.correction277?.journalId===entry.id)){activate(record);return record;}const r=await ojmDb.rpc('link_payroll_journal277',{p_run_id:record.id,p_expected_version:record.version,p_entry_id:entry.id});check();if(r.error)throw Error(r.error.message);activate(r.data);window.dispatchEvent(new Event('save-state14234'));return r.data}
function canEdit(record){return record.data.status==='finalized'&&!record.data.isSample;}
async function editPayroll(id){return runAction82(async()=>{const check=guard1429(),view=document.querySelector('.tab-content.active')?.id,run=Work82.run,record=await fresh(id);check();const policy=await ojmDb.rpc('payroll_journal_context277',{p_run_id:id});check();if(policy.error)throw Error(policy.error.message);let reason='';if(!policy.data.period_open){reason=await ui117.prompt('This accounting month is closed. Describe the payroll problem and correction for Audit Logs. The original journal will stay unchanged.');if(reason===null)return;if(!reason.trim())throw Error('Enter the closed-month correction explanation.');}check();const result=await ojmDb.rpc('reopen_payroll277',{p_run_id:id,p_expected_version:record.version,p_reason:reason.trim()});check();if(result.error)throw Error(result.error.message);const saved=result.data;Work82.runs=[saved,...Work82.runs.filter(r=>r.id!==id)];const cache=payroll95.draftState1427?.();if(cache){cache.drafts||={};cache.drafts[saved.data.month]={run:structuredClone(saved.data),record:structuredClone(saved)};payroll95.restoreDraftState1427(cache,liveProfile.id);}if(Work82.run===run&&document.querySelector('.tab-content.active')?.id===view)openRun82(id);window.dispatchEvent(new Event('save-state14234'));showCenterStatus('Payroll reopened for editing. Close it again when your review is complete.');})}
async function safeOpenTemplate(){try{return await openTemplate();}catch(e){showCenterStatus(e.message||String(e),true);}}
let openRequest=0;
async function openSaved(id=Work82.runRecord?.id){
 const request=++openRequest,check=guard1429(),panel=document.querySelector('.tab-content.active'),initialRun=Work82.run;
 const current=()=>{check();return request===openRequest&&panel===document.querySelector('.tab-content.active')&&initialRun===Work82.run;};
 try{
  if(!admin82())throw Error('Administrator access is required.');
  const record=Work82.runs.find(r=>r.id===id)||(Work82.runRecord?.id===id?Work82.runRecord:null);
  if(!record||record.data.status!=='finalized')throw Error('Use Save & Close Payroll in Entries before preparing the journal.');
  await prepare(record,current);
 }catch(e){if(request!==openRequest||panel!==document.querySelector('.tab-content.active'))return;
  showCenterStatus(e.message||String(e),true);
  // Exceptional corrections and incomplete mappings retain an explicit repair route.
  if(e.payrollReview&&panel&&!panel.querySelector('[data-payroll-review]')){
   const button=document.createElement('button');button.type='button';button.dataset.payrollReview='';
   button.textContent='Review payroll journal setup';button.onclick=()=>{openRun82(id);if(Work82.runRecord?.id===id)safeOpenTemplate()};
   panel.querySelector('.work82>header .actions82')?.append(button);
  }
 }
}
function viewJournal(record){const rows=rowsFor(record),reference=record.data.correction277?.journalReference||record.data.journalLink1429?.journalReference||rows[0]?.id;if(!reference){showCenterStatus('Reopen Payroll journal to retrieve its confirmed journal ID.',true);return}switchTab('journal');showJournalEntry98(false,false);const search=$('journalSearch')||document.querySelector('#journal input[type=search]');if(search){search.value=reference;search.dispatchEvent(new Event('input',{bubbles:true}))}showCenterStatus('Payroll '+record.data.reference+' → Journal '+reference)}
function renderLinks(){if(preparing&&preparing.owner!==liveProfile?.id){preparing=null;showPrepared()}if(!preparing&&liveProfile){try{const pending=JSON.parse(sessionStorage.getItem('ojm_prepared_payroll1429_'+liveProfile.id)||'null');if(pending&&$('jeGeneralMemo')?.value.includes(pending.marker||tag(pending.id))){preparing=pending;showPrepared()}}catch{}}const host=$('payroll-entries')?.querySelector('.desktop82 .work82'),actions=host?.querySelector('header .actions82');
 if(actions&&!actions.querySelector('[data-payroll-template1429]')){
  const b=document.createElement('button');b.type='button';b.dataset.payrollTemplate1429='';b.textContent='Payroll journal';b.onclick=()=>openSaved();actions.prepend(b);
 }
 if(actions&&Work82.run?.status==='finalized'&&Work82.runRecord&&!actions.querySelector('[data-payroll-edit281]')){
  const b=document.createElement('button');b.type='button';b.dataset.payrollEdit281='';b.textContent='Edit payroll';const id=Work82.runRecord.id;b.onclick=()=>editPayroll(id);actions.append(b);
 }
 const header=$('jeHeaderRow');header&&[...header.cells].forEach(th=>{const t=th.textContent.trim();if(t==='Account')th.dataset.column1429='account';if(/Memo|Reference/.test(t))th.dataset.column1429='memo'});
 const add=document.querySelector('#journalEntry98 .je-actions-bar [onclick="addJournalLineRow()"]');if(add){add.hidden=false;if(add.textContent!=='+ Add')add.textContent='+ Add';const reset=document.querySelector('#journalEntry98 [onclick="clearJournalEntry()"]');if(reset&&reset.nextElementSibling!==add)reset.after(add)}
}
function schedule(){if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;renderLinks()})}}
function options(items,value){return items.map(([v,t])=>`<option value="${esc(v)}" ${String(v)===String(value)?'selected':''}>${esc(t)}</option>`).join('')}
function buildLines(run,template){return payrollTemplate1431.buildLines(run,template)}

function journalLines277(target,context){
 if(context?.mode!=='adjustment')return target;
 const amounts=new Map(),add=(account,currency,amount,fx,book,memo)=>{const key=JSON.stringify([account.id,currency,currency==='LAK'?1:Number(fx)||null,Number(book)||null]);const item=amounts.get(key)||{account,amount:0,fx_rate_lak:fx,book_rate_lak:book,memo};item.amount+=Math.round(Number(amount)*100);amounts.set(key,item);};
 for(const l of target)add(l.account,l.account.currency,(l.side==='DR'?1:-1)*l.amount,l.fx_rate_lak,l.book_rate_lak,'Payroll adjustment · '+l.account.name);
 for(const entry of context.ledger||[])for(const l of entry.lines||[]){const account=AccountingStore.accounts.find(a=>a.id===l.account_id);if(!account)throw Error('Load the original payroll journal accounts before preparing its adjustment.');if(account.active===false||account.is_active===false)throw Error('The original payroll uses an inactive account. Review its correction account before preparing an adjustment.');if(l.currency_code!=='LAK'&&!Number(l.fx_rate_lak))throw Error('The original foreign-currency journal has no saved exchange rate. Review its payroll adjustment manually.');add(account,l.currency_code,Number(l.credit)-Number(l.debit),l.fx_rate_lak,l.book_rate_lak,'Payroll adjustment · '+account.name);}
 return [...amounts.values()].filter(l=>l.amount).map(l=>({...l,side:l.amount>0?'DR':'CR',amount:Math.abs(l.amount)/100}));
}
function rateEvidence286(run){
 const source=(window.payrollRateSource287?.(run)??run.rateSource??'').trim();
 const date=run.rateDate?formatAppDate(run.rateDate):'';
 const quote=source.match(/^\[([^\]]+)\]\((https?:\/\/[^\s()]+)\)$/i);
 const sourceName=quote?quote[1]:source;
 const bankQuote=/^BCEL EFT(?: buying)?(?: rate)?$/i.test(sourceName);
 const label=bankQuote?'BCEL EFT rate':source||'Exchange rate';
 const rates=Object.entries(run.rates||{}).filter(([code,n])=>code!=='LAK'&&Number(n)>0&&Number.isFinite(Number(n))).map(([code,n])=>'₭'+formatAppRate(n)+'/'+({USD:'$',THB:'฿',EUR:'€'}[code]||code));
 if(!rates.length&&!source)return '';
 const heading=label+(date?': '+date:'');
 return [quote&&bankQuote?'['+heading+']('+quote[2]+')':heading,...rates].join(' · ');
}
window.payrollRateEvidence=rateEvidence286;
async function postingTemplate(run){
 const saved=run.payrollTemplate1429;
 if(!saved?.lines?.length||payrollTemplate1431.isStarter(saved))return payrollTemplate1431.upgrade308(payrollTemplate1431.defaultTemplate(run));
 // The normal chart omits retired accounts. Resolve only the stored identities needed by the legacy salary/reimbursement conversion.
 const candidates=saved.lines.filter(r=>r.derived274==='salaryOffset'||r.conversionSource274&&['gross','reimbursement'].includes(r.basis));
 const ids=[...new Set(candidates.map(r=>r.account).filter(id=>/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)))];
 const missing=ids.filter(id=>!AccountingStore.accounts.some(a=>a.id===id));
 if(!missing.length)return payrollTemplate1431.upgrade308(saved);
 const check=guard1429(),result=await ojmDb.from('accounts').select('id,code').in('id',missing).eq('is_active',false);
 check();
 if(result.error)throw Error('Could not check retired payroll accounts. Reopen the payroll journal to retry. '+result.error.message);
 return payrollTemplate1431.upgrade308(saved,result.data||[]);
}
async function journalPlan277(record){
 const check=guard1429();let context={mode:'initial',record};
 if(record.data.correction277?.pending){const r=await ojmDb.rpc('payroll_journal_context277',{p_run_id:record.id});check();if(r.error)throw Error(r.error.message);context=r.data;if(context.record.version!==record.version)throw Error('Payroll changed. Reopen its journal before preparing.');if(context.needs_report)throw Error('The payroll month is now closed. Reopen Payroll journal to add the correction explanation.');}
 const run=record.data,template=await postingTemplate(run);check();
 let date=payrollTemplate1431.journalDate(run,template);
 if(context.mode==='adjustment'&&typeof PeriodReview!=='undefined'&&PeriodReview.status(date.slice(0,7))!=='open')date=today82();
 const targetLines=buildLines(run,template),lines=journalLines277(targetLines,context),noChange=context.mode==='adjustment'&&lines.length===0&&context.ledger?.length>0;
 if(context.mode!=='adjustment'&&date.slice(0,7)!==record.data.month)throw Error('Choose a journal date in this payroll month.');
 if(typeof PeriodReview!=='undefined'&&(PeriodReview.status(date.slice(0,7))!=='open'||PeriodReview.periods[date.slice(0,7)]?.reopenedAt))throw Error('Choose a journal date in an open accounting month outside a book-correction session.');
 if(!noChange&&lines.length<2)throw Error('There is no monetary adjustment to post. Review the correction before journaling.');
 const marker=context.mode==='adjustment'?'[PayrollAdjustment:'+record.id+':'+context.correction_id+']':tag(record.id);
 const evidence=rateEvidence286(record.data);
 return {record,context,lines,targetLines,noChange,date,marker,memo:record.data.reference+' · Payroll '+(context.mode==='adjustment'?'adjustment for ':'')+record.data.month+(evidence?'\n'+evidence:'')};
}
function postingOptions277(){return {p_prefix:String(ApplicationSettings.accounting?.journalPrefix||businessInitials()||'OJM').trim(),p_digits:Math.max(3,Math.min(9,Number(ApplicationSettings.accounting?.journalDigits)||6))};}
function correctionPayload277(plan){return {p_correction_id:plan.context.correction_id||null,p_expected_mode:plan.context.mode,p_expected_journal_hash:plan.context.ledger_hash||null,p_target_lines:plan.noChange?plan.targetLines.map(l=>({account_id:l.account.id,currency_code:l.account.currency,debit:l.side==='DR'?l.amount:0,credit:l.side==='CR'?l.amount:0,fx_rate_lak:l.fx_rate_lak,book_rate_lak:l.book_rate_lak})):null};}
async function postPlan277(plan){const check=guard1429();const result=await ojmDb.rpc('post_payroll_journal277',{p_run_id:plan.record.id,p_expected_version:plan.record.version,p_transaction_date:plan.date,p_memo:plan.memo+' '+plan.marker,p_lines:plan.lines.map(l=>({account_id:l.account.id,description:l.memo,currency_code:l.account.currency,debit:l.side==='DR'?l.amount:0,credit:l.side==='CR'?l.amount:0,fx_rate_lak:l.fx_rate_lak,book_rate_lak:l.book_rate_lak})),...postingOptions277(),...correctionPayload277(plan)});check();if(result.error)throw Error(result.error.message);if(!result.data?.entry_id||!result.data.record)throw Error('Posting confirmation is incomplete. Reopen Payroll journal to check its confirmation before retrying.');activate(result.data.record);window.dispatchEvent(new Event('save-state14234'));return result.data;}

async function saveTemplate(template){const check=guard1429(),run=Work82.run;if(!admin82())throw Error('Administrator access is required.');if(!Work82.run)throw Error('Open a payroll first.');updateRun82();const data={...structuredClone(Work82.run),payrollTemplate1429:template};const saved=await saveWork82('runs',data,Work82.runRecord);check();if(Work82.run!==run)throw Error('Payroll changed while the journal template was saving. Reopen the saved payroll.');Work82.runRecord=saved;Work82.run=structuredClone(saved.data);activate(saved);const cache=payroll95.draftState1427?.();if(cache){cache.drafts||={};cache.drafts[saved.data.month]={run:structuredClone(Work82.run),record:structuredClone(saved)};payroll95.restoreDraftState1427(cache,liveProfile.id)}window.dispatchEvent(new Event('save-state14234'));return saved}
async function openTemplate(){const check=guard1429();
 if(!admin82()||!Work82.run){showCenterStatus('Open a payroll as administrator first.',true);return;}
 const beforeOpen=Work82.run,beforeView=document.querySelector('.tab-content.active')?.id;
 const stillOpening=()=>{check();return Work82.run===beforeOpen&&document.querySelector('.tab-content.active')?.id===beforeView;};
 // Reopening checks the server receipt, including an interrupted posting response.
 // This replaces the manual Refresh posting status control without a workspace sync.
 if(Work82.runRecord&&Work82.run.status==='finalized'){
  const record=await fresh(Work82.runRecord.id);if(!stillOpening())return;
  const entry=record.data.correction277?.pending?null:await findPosted(record);if(!stillOpening())return;
  if(entry){const linked=await confirmLink(record,entry),activeRun=Work82.run;await loadJournalFromSupabase();check();if(Work82.run===activeRun&&document.querySelector('.tab-content.active')?.id===beforeView)viewJournal(linked);return;}
  if(record.version!==Work82.runRecord.version)throw Error('Saved payroll changed. Use Reload Records in Payroll Entries before opening its journal.');
 }
 let correctionContext277=null;
 if(Work82.runRecord&&Work82.run.status==='finalized'&&Work82.run.correction277?.pending){let result=await ojmDb.rpc('payroll_journal_context277',{p_run_id:Work82.runRecord.id});check();if(Work82.run!==beforeOpen)return;if(result.error)throw Error(result.error.message);correctionContext277=result.data;if(correctionContext277.record.version!==Work82.runRecord.version)throw Error('Payroll changed. Reload Salary History before opening its journal.');if(correctionContext277.needs_report){const reason=await ui117.prompt('The accounting month has closed. Describe the payroll correction for Audit Logs before preparing its adjustment.');check();if(Work82.run!==beforeOpen||reason===null)return;if(!reason.trim())throw Error('A closed-month correction needs an explanation.');result=await ojmDb.rpc('document_payroll_correction277',{p_run_id:Work82.runRecord.id,p_expected_version:Work82.runRecord.version,p_reason:reason.trim()});check();if(Work82.run!==beforeOpen)return;if(result.error)throw Error(result.error.message);activate(result.data);correctionContext277.record=result.data;correctionContext277.needs_report=false;}}

 const expand=t=>({...t,lines:t.lines.flatMap(r=>r.scope==='each'?Work82.run.rows.filter(x=>!r.employees||r.employees==='all'||r.employees===x.employee.currency||r.employees==='employee:'+x.employeeId).map(x=>({...r,employees:'employee:'+x.employeeId})): [{...r}])});
 const templateRun=Work82.run,reviewed=await postingTemplate(templateRun);check();
 if(Work82.run!==templateRun||document.querySelector('.tab-content.active')?.id!==beforeView)return;
 let template=expand(reviewed);
 if(correctionContext277?.mode==='adjustment'&&typeof PeriodReview!=='undefined'&&PeriodReview.status(template.journalDate?.slice(0,7))!=='open')template.journalDate=today82();
 ui108.modal(correctionContext277?.mode==='adjustment'?'Payroll adjustment':'Payroll journal',`<div class="pay-journal1432"><p><strong>${esc(Work82.run.reference)}</strong> · Edit the journal directly. Automatic amounts follow this payroll’s saved calculations; PIT expense is the company share. This journal accrues salary; cash payment and advance clearing are reviewed separately.</p><div class="pay-date274"><label>Journal date <input id="payJournalDate274" type="date" value="${esc(payrollTemplate1431.journalDate(Work82.run,template))}"></label><span>Payroll rate: ${esc(Object.entries(Work82.run.rates||{}).filter(([c])=>c!=='LAK').map(([c,r])=>formatAppRate(r)+' LAK / 1 '+c).join(', ')||'LAK')} · ${esc(Work82.run.rateDate?formatAppDate(Work82.run.rateDate):'')} · ${(window.journalMemoHtml143187||esc)((window.payrollRateSource287?.(Work82.run)??Work82.run.rateSource)||'')}</span></div><div class="template-tools1429"><button type="button" id="payPrepare1429">Prepare in Transactions</button><button type="button" id="payPostDirect277">${correctionContext277?.mode==='replace'?'Save changes to Active Journal':'Post to Active Journal'}</button></div><p class="template-error1429" id="payTemplateError1429" role="status" aria-live="polite">${Work82.run.status==='finalized'?'Review the journal below. Your journal edits are saved when you prepare or post.':'Payroll is a draft. Use Save & Close Payroll in Payroll Entries, then open Payroll journal here.'}</p><div id="payBalances1432" class="pay-balances1431" aria-live="polite"></div><div class="table-container"><table class="je-table pay-lines1432"><colgroup><col style="width:30%"><col style="width:34%"><col style="width:7%"><col style="width:12%"><col style="width:12%"><col style="width:5%"></colgroup><thead><tr><th>Account</th><th>Description / Reference</th><th>Currency</th><th>Debit</th><th>Credit</th><th></th></tr></thead><tbody id="payJournalLines1432"></tbody></table></div><div id="payCorrectionPreview277"></div><p id="payIssues1432" class="template-error1429" aria-live="polite"></p><p>${Work82.run.status==='finalized'?'Review here and choose Post to Active Journal, or Prepare in Transactions for further editing.':'Save & Close Payroll first, then return to Payroll journal on the same screen.'}</p><details><summary>Link an already posted journal</summary><p>Select the journal that records this payroll after reviewing its accounts and amounts.</p><select id="payExistingJournal1429" aria-label="Existing posted journal"><option value="">Choose journal ID</option>${options([...new Map(JournalModule.entries.filter(e=>e.dbEntryId&&!e.staged136&&!e.local14333&&!e.pendingSync&&(!e.status||e.status==='posted')&&e.date?.slice(0,7)===Work82.run.month).map(e=>[e.dbEntryId,[e.dbEntryId,e.id+' · '+formatAppDate(e.date)+' · '+e.generalMemo]])).values()],'')}</select><button type="button" id="payLinkExisting1429">Link selected journal</button></details></div>`,[{label:'Close',value:false}],true);
 const overlay=$('payJournalLines1432').closest('.ui-overlay108');overlay.classList.add('pay-dialog1432');overlay.querySelector('.ui-dialog108').style.maxWidth='1250px';
 $('payJournalDate274').onchange=e=>{template.journalDate=e.target.value;};
 const openedRun=Work82.run;let currentRun=openedRun,busy=false;
 const status=(message,failed=false)=>{const n=overlay.querySelector('#payTemplateError1429');if(n){n.textContent=message;n.dataset.error276=String(failed);n.scrollIntoView?.({block:'nearest'});}};
 const error=e=>status(e.message||String(e),true);
 const current=()=>{check();if(Work82.run!==currentRun)throw Error('The open payroll changed. Close this window and reopen Payroll journal.');return overlay.isConnected;};
 const action=async(message,fn)=>{if(busy)return;busy=true;const controls=[...overlay.querySelectorAll('.pay-journal1432 button,.pay-journal1432 input,.pay-journal1432 select')].map(n=>[n,n.disabled]);try{if(!current())return;controls.forEach(([n])=>n.disabled=true);status(message);await fn();}catch(e){error(e);}finally{controls.forEach(([n,disabled])=>{if(n.isConnected)n.disabled=disabled;});busy=false;}};
 const save=async()=>{const record=await saveTemplate(structuredClone(template));currentRun=Work82.run;return record;};
 function row(line,index){const r=template.lines[index],tr=document.createElement('tr');tr.dataset.rule1432=index;const derived=!!r.derived274;
  tr.innerHTML=`<td><select name="payrollAccount1432" ${derived?'disabled':''} aria-label="Posting account"><option value="">Choose account</option>${options(eligible().map(a=>[a.id,a.code+' — '+a.name+' ('+a.currency+')']),line.account?.id||'')}</select></td><td><input data-journal1432="memo" aria-label="Description / Reference" value="${esc(line.memo||'')}"></td><td data-row-currency1432>${esc(line.account?.currency||r.expectedCurrency||'')}</td><td><input data-journal1432="DR" ${derived?'readonly':''} type="number" min="0" step="0.01" aria-label="Debit" value="${line.side==='DR'?line.amount:''}"></td><td><input data-journal1432="CR" ${derived?'readonly':''} type="number" min="0" step="0.01" aria-label="Credit" value="${line.side==='CR'?line.amount:''}"></td><td><button type="button" data-row-remove1432 ${derived?'disabled':''} aria-label="Remove journal line">×</button></td>`;
  $('payJournalLines1432').append(tr);
 }
 function evaluate(){return payrollTemplate1431.evaluate(Work82.run,template)}
 function balances(){try{const result=evaluate();for(const tr of [...$('payJournalLines1432').rows]){const index=Number(tr.dataset.rule1432);if(template.lines[index]?.derived274&&!result.lines.some(l=>l.ruleIndex===index))tr.remove();}for(const line of result.lines){let tr=$('payJournalLines1432').querySelector('[data-rule1432="'+line.ruleIndex+'"]');if(!tr){row(line,line.ruleIndex);tr=$('payJournalLines1432').lastElementChild;const after=[...$('payJournalLines1432').rows].find(r=>Number(r.dataset.rule1432)>line.ruleIndex);if(after)after.before(tr);}if(template.lines[line.ruleIndex].derived274){tr.querySelector('select').value=line.account?.id||'';tr.querySelector('[data-row-currency1432]').textContent=line.account?.currency||'';}if(String(template.lines[line.ruleIndex].manual??'')==='')for(const side of ['DR','CR']){const input=tr.querySelector('[data-journal1432="'+side+'"]');if(input!==document.activeElement)input.value=line.side===side?line.amount:'';}}$('payBalances1432').innerHTML=Object.entries(result.balances).map(([c,b])=>`<span class="${b.difference?'unbalanced1431':''}"><strong>${esc(c)}</strong> · DR ${formatAppNumber(b.debit)} · CR ${formatAppNumber(b.credit)} · ${b.difference?'Difference '+formatAppNumber(Math.abs(b.difference)):'Balanced'}</span>`).join('');$('payIssues1432').textContent=result.issues.join('\n');const preview=$('payCorrectionPreview277');if(correctionContext277?.mode==='adjustment'){const adjustment=journalLines277(result.lines,correctionContext277);$('payPostDirect277').textContent=adjustment.length?'Post to Active Journal':'Save correction report';preview.innerHTML='<h3>Payroll adjustment to post</h3><p>The table above is the corrected full payroll journal. Only these differences will be posted; the closed journal stays unchanged.</p><table><thead><tr><th>Account</th><th>Currency</th><th>Debit</th><th>Credit</th></tr></thead><tbody>'+adjustment.map(l=>'<tr><td>'+esc(l.account.code+' — '+l.account.name)+'</td><td>'+esc(l.account.currency)+'</td><td>'+esc(l.side==='DR'?formatAppNumber(l.amount):'')+'</td><td>'+esc(l.side==='CR'?formatAppNumber(l.amount):'')+'</td></tr>').join('')+'</tbody></table>';}else if(correctionContext277?.mode==='replace')preview.textContent='Saving this correction updates the existing journal after your confirmation. Its journal ID is retained.';return result}catch(e){$('payIssues1432').textContent=e.message;return null}}
 function draw(){const result=balances();$('payJournalLines1432').replaceChildren();for(const l of result?.lines||[])row(l,l.ruleIndex);}
 let queued=false;function changed(){if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;if(overlay.isConnected)balances()})}}
 overlay.addEventListener('input',e=>{const tr=e.target.closest('[data-rule1432]');if(!tr)return;const r=template.lines[Number(tr.dataset.rule1432)],field=e.target.dataset.journal1432;if(field==='memo')r.manualMemo=e.target.value;if((field==='DR'||field==='CR')&&!r.derived274){r.side=field;r.manual=e.target.value||'0';if(r.basis==='rounding')r.basis='gross';tr.querySelector('[data-journal1432="'+(field==='DR'?'CR':'DR')+'"]').value='';}changed();});
 overlay.addEventListener('change',e=>{const tr=e.target.closest('[data-rule1432]');if(!tr||e.target.tagName!=='SELECT')return;const r=template.lines[Number(tr.dataset.rule1432)],a=eligible().find(a=>a.id===e.target.value);r.account=e.target.value;if(a)r.expectedCurrency=a.currency;tr.querySelector('[data-row-currency1432]').textContent=a?.currency||r.expectedCurrency||'';if(String(r.manual??'')===''){const l=evaluate().lines.find(l=>l.ruleIndex===Number(tr.dataset.rule1432));if(l)for(const side of ['DR','CR'])tr.querySelector('[data-journal1432="'+side+'"]').value=l.side===side?l.amount:'';}changed();});
 overlay.addEventListener('click',e=>{const remove=e.target.closest('[data-row-remove1432]');if(!remove)return;const tr=remove.closest('tr'),r=template.lines[Number(tr.dataset.rule1432)];r.manual='0';if(r.basis==='rounding')r.basis='gross';tr.remove();changed();});
 $('payPrepare1429').onclick=()=>action('Preparing payroll journal…',async()=>{if(Work82.run.status!=='finalized')throw Error('Payroll is still a draft. Use Save & Close Payroll in Payroll Entries, then open Payroll journal on the same screen.');buildLines(Work82.run,template);const record=await save();if(!current())return;const result=await prepare(record,current);if(!overlay.isConnected)return;overlay.resolve108?.();if(result!=='posted')showCenterStatus('Payroll journal prepared in Transactions. Review it, then use Post Payroll Journal to post.');});
 $('payPostDirect277').onclick=()=>action('Reviewing payroll journal…',async()=>{if(Work82.run.status!=='finalized')throw Error('Use Save & Close Payroll in Payroll Entries first, then open Payroll journal here.');buildLines(Work82.run,template);const record=await save();if(!current())return;const plan=await journalPlan277(record);if(!current())return;const verb=plan.noChange?'Save this correction report without changing any journal':plan.context.mode==='replace'?'Save these changes to the existing Active Journal entry':plan.context.mode==='adjustment'?'Post this separate payroll adjustment to Active Journal':'Post this payroll to Active Journal';if(!await ui117.confirm(verb+' dated '+formatAppDate(plan.date)+'? Review the displayed accounts, debits and credits before confirming.'))return;if(!current())return;const answer=await postPlan277(plan);currentRun=Work82.run;if(!overlay.isConnected)return;status((answer.mode==='replace'?'Journal updated: ':'Journal posted: ')+(answer.entry_no||answer.entry_id));try{await loadJournalFromSupabase();}catch(e){if(current())status('Journal '+(answer.entry_no||answer.entry_id)+' is posted. The journal list could not refresh: '+(e.message||String(e)),true);return;}if(!current())return;overlay.resolve108?.();if(!answer.report_only)viewJournal(answer.record);showCenterStatus(answer.report_only?'Correction report saved. No journal was changed.':'Payroll journal '+(answer.entry_no||answer.entry_id)+' confirmed in Active Journal.');schedule();});
 draw();
$('payLinkExisting1429').onclick=async()=>{try{check();if(!overlay.isConnected)return;if(Work82.run.isSample)throw Error('Sample payroll cannot be linked to an actual journal.');if(Work82.run.status!=='finalized'||!Work82.runRecord)throw Error('Close this payroll first.');const id=$('payExistingJournal1429').value;if(!id)throw Error('Choose an existing journal.');const record=await fresh(Work82.runRecord.id);if(record.data.status!=='finalized'||record.data.isSample)throw Error('Only closed actual payroll can link a journal.');const already=await findPosted(record);if(already&&already.id!==id)throw Error('This payroll is already linked to '+already.entry_no);if(Work82.runs.some(r=>r.id!==record.id&&r.data.journalLink1429?.journalId===id))throw Error('This journal is already linked to another payroll.');const r=await ojmDb.from('journal_entries').select('id,entry_no,status,memo').eq('id',id).eq('status','posted');check();if(r.error)throw Error(r.error.message);if(!r.data?.[0])throw Error('The selected journal is no longer posted.');if(!await ui117.confirm('Link '+(r.data[0].entry_no||id)+' to '+record.data.reference+' ('+record.data.month+')? Confirm that this journal records this payroll’s accounts and amounts.'))return;check();if(!overlay.isConnected)return;await confirmLink(record,r.data[0]);schedule();overlay.resolve108?.();showCenterStatus('Payroll reference linked to journal '+r.data[0].entry_no)}catch(e){error(e)}};}
async function prepare(record,canContinue=()=>true){
 const check=guard1429(),openingPanel=document.querySelector('.tab-content.active'),request=openRequest;
 if(record.data.isSample)throw Error('Sample payroll cannot be posted.');
 const current=await fresh(record.id);if(!canContinue())return;
 if(current.data.status!=='finalized'||current.data.isSample)throw Error('Close actual payroll before preparing a journal.');
 const posted=current.data.correction277?.pending?null:await findPosted(current);if(!canContinue())return;
 if(posted){
  if(!rowsFor(current).length){await loadJournalFromSupabase();if(!canContinue())return;}
  const linked=await confirmLink(current,posted);check();
  if(request===openRequest&&openingPanel===document.querySelector('.tab-content.active'))viewJournal(linked);
  return 'posted';
 }
 if(['posting','uncertain'].includes(current.data.journalLink1429?.status))throw Error('A posting request is already pending. Reopen Payroll journal to check its confirmation.');
 let plan;
 try{plan=await journalPlan277(current);if(plan.noChange)throw Error('No amounts changed. Review the payroll correction to save its report.');}
 catch(e){e.payrollReview=true;throw e;}
 if(!canContinue())return;
 const {date,lines}=plan;
 if(preparing?.id===current.id&&preparing.version===current.version){switchTab('journal');showJournalEntry98(true,false);showPrepared();return;}
 if(JournalModule.editingEntryId||$('jeGeneralMemo')?.value.trim()||[...document.querySelectorAll('#jeLinesBody input')].some(n=>!n.classList.contains('je-line-date')&&n.value.trim())||window.personalJournal1437?.active||(window.entry1430?.mode==='single'&&window.entry1430.read().some(r=>r.source||r.affected||r.amount||r.memo)))throw Error('An unfinished journal is open. Save or reset that entry before preparing payroll.');
 switchTab('journal');showJournalEntry98(true,false);window.entry1430?.setMode('double');
 setJournalDateMode(false);$('jeTransDate').value=date;$('jeGeneralMemo').value=plan.memo;$('jeLinesBody').replaceChildren();
 window.JournalFX14383?.restore(current.data.rates||{});
 const fill=()=>{for(const l of lines){
  addJournalLineRow(l.account.code+' — '+l.account.name,l.memo,l.side==='DR'?String(l.amount):'',{[l.account.currency]:l.side==='CR'?String(l.amount):''});
  const row=$('jeLinesBody').lastElementChild;
  // A blank book rate uses the payroll valuation. Preserve it when account averages load.
  row.dataset.savedRate291='1';delete row.dataset.averageBookRate;
  row.dataset.fxRate14383=l.fx_rate_lak;row.dataset.bookRate14383=l.book_rate_lak||'';
  const field=row.querySelector('.je-line-date');if(field)field.value=date;
 }calculateJournalBalance();};
 preparing={id:current.id,version:current.version,month:current.data.month,correctionId:plan.context.correction_id||null,mode:plan.context.mode,ledgerHash:plan.context.ledger_hash||null,marker:plan.marker,owner:liveProfile.id,reference:current.data.reference,rateSource:current.data.rateSource,rateDate:current.data.rateDate};
 try{if(window.JournalRendering261)JournalRendering261.batch(fill);else fill();}
 catch(e){clearJournalEntry();throw e;}
 sessionStorage.setItem('ojm_prepared_payroll1429_'+preparing.owner,JSON.stringify(preparing));
 showPrepared();$('jeGeneralMemo').dispatchEvent(new Event('input',{bubbles:true}));window.drafts1427?.flush();window.dispatchEvent(new Event('save-state14234'));
}
function showPrepared(){let banner=$('payrollPostBanner1429');if(!preparing||preparing.owner!==liveProfile?.id){banner?.remove();const b=$('btnPostJournal');if(b?.dataset.payroll1429){b.textContent='Post Entry';delete b.dataset.payroll1429}return}if(!banner){banner=document.createElement('div');banner.id='payrollPostBanner1429';banner.className='payroll-post-banner1429';$('journalEntry98')?.prepend(banner)}banner.textContent='Payroll '+preparing.reference+(preparing.mode==='replace'?' → Update the existing journal after review. ':preparing.mode==='adjustment'?' → Separate payroll adjustment. Original journal retained. ':' → Journal ID assigned on successful posting. ')+ 'Review all accounts and amounts. Foreign lines use the saved payroll rate unless you enter a separate book rate.';const b=$('btnPostJournal');if(b){b.textContent=preparing.mode==='replace'?'Save Payroll Journal Changes':preparing.mode==='adjustment'?'Post Payroll Adjustment':'Post Payroll Journal';b.dataset.payroll1429='1'}}
function editorSnapshot1429(){return JSON.stringify({journal:snapshotJournal69(),memo:$('jeGeneralMemo')?.value,date:$('jeTransDate')?.value,multiple:$('jeMultipleDates')?.checked,mode:window.entry1430?.mode,single:window.entry1430?.read?.(),editing:JournalModule.editingEntryId})}
function installPosting1429(){const submitBefore=window.submitJournalEntry;window.submitJournalEntry=async function(...args){
 if(!preparing){try{const saved=JSON.parse(sessionStorage.getItem('ojm_prepared_payroll1429_'+liveProfile?.id)||'null');if(saved&&$('jeGeneralMemo')?.value.includes(saved.marker||tag(saved.id)))preparing=saved}catch{}}
 if(!preparing)return submitBefore.apply(this,args);if(posting)return;posting=true;
 const pending={...preparing},check=guard1429(),memo=$('jeGeneralMemo').value.trim();let committed=false,editorBefore;
 try{
  editorBefore=editorSnapshot1429();if(!admin82()||pending.owner!==liveProfile.id)throw Error('Sign in as the payroll administrator.');
  if(JournalModule.editingEntryId||pendingWorkspacePostJournalId||pendingWorkspacePostOwnerId||PeriodReview.pendingAdjustment)throw Error('Finish the current journal correction or submission review first.');
  const state=collectLiveJournalGroups(),raw=getMultiDateJournalState();if(state.errors.length||raw.errors.length)throw Error(state.errors[0]||raw.errors[0]);
  if(state.differences.length)throw Error('Debit and credit must balance separately for each currency.');
  const groups=Object.entries(state.grouped).filter(([,g])=>g.lines.length);if(groups.length!==1||groups[0][1].lines.length<2)throw Error('Use one posting date and at least two balanced lines.');
  const [date,group]=groups[0];if(PeriodReview.status(date.slice(0,7))!=='open'||PeriodReview.periods[date.slice(0,7)]?.reopenedAt)throw Error('Post payroll in an open period outside a book-correction session.');
  const marker=pending.marker||tag(pending.id);
  if(!Number.isInteger(pending.version))throw Error('Prepare this payroll again to confirm its latest saved version.');
  const payload={p_run_id:pending.id,p_expected_version:pending.version,p_correction_id:pending.correctionId||null,p_expected_mode:pending.mode||'initial',p_expected_journal_hash:pending.ledgerHash||null,p_transaction_date:date,p_memo:memo.includes(marker)?memo:(memo+' '+marker).trim(),p_lines:group.lines.map(l=>({account_id:l.account.id,description:l.memo,currency_code:l.currency,debit:Number(l.debit||0),credit:Number(l.credit||0),fx_rate_lak:l.fx_rate_lak,book_rate_lak:l.book_rate_lak})),p_prefix:String(ApplicationSettings.accounting?.journalPrefix||businessInitials()||'OJM').trim(),p_digits:Math.max(3,Math.min(9,Number(ApplicationSettings.accounting?.journalDigits)||6))};
  check();const result=await ojmDb.rpc('post_payroll_journal277',payload);if(result.error)throw result.error;committed=true;check();
  const answer=result.data;if(!answer?.entry_id||!answer.record)throw Error('Posting confirmation is incomplete. Reopen Payroll journal to check its confirmation before retrying.');activate(answer.record);
  const unchanged=preparing?.id===pending.id&&editorSnapshot1429()===editorBefore;
  if(preparing?.id===pending.id){sessionStorage.removeItem('ojm_prepared_payroll1429_'+pending.owner);preparing=null;}if(unchanged)clearJournalEntry();showPrepared();
  window.dispatchEvent(new Event('save-state14234'));await loadJournalFromSupabase();check();
  showCenterStatus('Payroll '+pending.reference+(answer.already_posted?' was already saved as ':answer.mode==='replace'?' journal updated as ':' posted as ')+(answer.entry_no||answer.entry_id)+'. View it in Active Journal; Salary History retains the payroll.');
 }catch(e){showCenterStatus((committed?'Journal is posted; reopen Payroll journal to view its confirmation. ':'')+(e.message||String(e)),true)}finally{posting=false;schedule()}
};
const clearBefore=window.clearJournalEntry;window.clearJournalEntry=function(...args){preparing=null;if(liveProfile)sessionStorage.removeItem('ojm_prepared_payroll1429_'+liveProfile.id);showPrepared();return clearBefore.apply(this,args)};
}
if(document.readyState==='loading')window.addEventListener('DOMContentLoaded',installPosting1429,{once:true});else installPosting1429();
function restorePrepared(saved){
 preparing=saved?.owner===liveProfile?.id&&saved?.id?{...saved}:null;
 showPrepared();
}
window.payrollJournal1429={snapshot:()=>preparing&&preparing.owner===liveProfile?.id?{...preparing}:null,restore:restorePrepared,journalLines277,journalPlan277,openTemplate:safeOpenTemplate,openSaved,editPayroll,canEdit,buildLines,prepare,viewJournal,findPosted};
new MutationObserver(records=>{if(records.some(r=>r.target.closest?.('#payroll-entries,#journalEntry98')||[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches('#payroll-entries,#journalEntry98')||n.querySelector('#payroll-entries,#journalEntry98')))))schedule()}).observe(document.body,{childList:true,subtree:true});window.addEventListener('page113',schedule);schedule();
})()
;

;
/* scripts/entry1430.js */
/* Simple entry is an editor for the existing balanced journal, never a second ledger. */
(()=>{'use strict';
const $=id=>document.getElementById(id);let mode='double',building=false,owner='',lastSingle=null;
const esc=v=>escapeHtml(String(v??''));
const accounts=()=>AccountingStore.accounts.filter(a=>a.id&&a.isPosting!==false&&a.is_posting!==false&&a.active!==false&&a.is_active!==false&&a.currency&&a.currency!=='NA'&&a.displayCurrency!=='—'&&(!window.personalJournal1437?.active||personalJournal1437.allowed(a)));
const account=id=>accounts().find(a=>a.id===id);
const label=a=>a.code+' — '+a.name;
const amount=s=>{const raw=String(s??'').trim().replaceAll(',','');return raw?Number(raw):0;};
function choices1438(role,direction,source){
 const rules=window.personalJournal1437?.rules;if(!rules)return accounts();
 const ids=role==='source'?rules.fundIds:rules.entryIds;
 const currency=accounts().find(a=>a.id===source)?.currency;
 return accounts().filter(a=>ids.includes(a.id)&&(role==='source'||!currency||a.currency===currency));
}
function options(selected='',role,direction='out',source=''){
 const list=choices1438(role,direction,source);
 if(window.personalJournal1437?.active&&role==='source'&&!selected&&list.length===1)selected=list[0].id;
 return '<option value="">Choose account</option>'+list.map(a=>'<option value="'+esc(a.id)+'" '+(a.id===selected?'selected':'')+'>'+esc(label(a)+' · '+a.currency)+'</option>').join('');
}
function restrictRow1438(n){
 const rules=window.personalJournal1437?.rules;if(!rules)return;
 const dir=n.querySelector('[data-simple=direction]'),old=dir.value;
 const html=rules.directions.map(d=>'<option value="'+d+'">Money '+(d==='in'?'In':'Out')+'</option>').join('');
 if(dir.innerHTML!==html){dir.innerHTML=html;dir.value=rules.directions.includes(old)?old:rules.directions[0]||'';}
 for(const role of ['source','affected']){const field=n.querySelector('[data-simple='+role+']'),source=n.querySelector('[data-simple=source]').value;
 const list=choices1438(role,dir.value,source),selected=list.some(a=>a.id===field.value)?field.value:'';
 const html=options(selected,role,dir.value,source);if(field.innerHTML!==html)field.innerHTML=html;
 }
}
function directionToggle(n){
 const select=n.querySelector('[data-simple=direction]');let button=n.querySelector('.direction-toggle1439');
 if(!button){button=document.createElement('button');button.type='button';button.className='je-btn direction-toggle1439';button.setAttribute('role','switch');select.hidden=true;select.after(button);button.onclick=()=>{const options=[...select.options].filter(o=>!o.disabled);if(select.disabled||options.length<2)return;select.value=options[(options.findIndex(o=>o.value===select.value)+1)%options.length].value;select.dispatchEvent(new Event('change',{bubbles:true}));directionToggle(n);};}
 button.textContent=select.value==='in'?'Money In':'Money Out';button.dataset.direction=select.value;button.setAttribute('aria-label','Money In');button.setAttribute('aria-checked',String(select.value==='in'));button.title='Switch between Money In and Money Out';button.disabled=select.disabled||select.options.length<2;
}
function read(){return [...$('simpleRows1430').children].map(r=>({direction:r.querySelector('[data-simple=direction]').value,source:r.querySelector('[data-simple=source]').value,affected:r.querySelector('[data-simple=affected]').value,amount:r.querySelector('[data-simple=amount]').value,memo:r.querySelector('[data-simple=memo]').value,date:r.querySelector('[data-simple=date]').value}));}
function add(row={}){
 const n=document.createElement('div');n.className='simple-row1430';
 n.innerHTML='<label class="simple-date1430">Date<input class="je-input" type="date" data-simple="date" value="'+esc(row.date||$('jeTransDate').value)+'"></label>'+
 '<label>Direction<select class="je-select" data-simple="direction"><option value="out">Money Out</option><option value="in">Money In</option></select></label>'+
 '<label>Source / payment account<select class="je-select" name="sourceAccount1430" data-simple="source" aria-label="Source / payment account">'+options(row.source,'source',row.direction||'out')+'</select></label>'+
 '<label>Affected / category account<select class="je-select" name="affectedAccount1430" data-simple="affected" aria-label="Affected / category account">'+options(row.affected,'affected',row.direction||'out',row.source)+'</select></label>'+
 '<label>Amount<span class="simple-amount1444"><small data-currency1430></small><input class="je-input num" inputmode="decimal" data-simple="amount" value="'+esc(row.amount||'')+'" placeholder="0.00"></span></label>'+
 '<label>Line memo / reference<input class="je-input" data-simple="memo" value="'+esc(row.memo||'')+'" placeholder="Uses the general memo"></label>';
 n.querySelector('[data-simple=direction]').value=row.direction||'out';
 $('simpleRows1430').append(n);restrictRow1438(n);directionToggle(n);window.dropdown1434?.enhance(n);return n;
}
function saveDraft(){$('jeGeneralMemo').dispatchEvent(new Event('input',{bubbles:true}));}
function sync(){
 if(mode!=='single'||building)return;if(lastSingle?.unmapped){$('simpleEntry1430').dataset.error='These complete lines are retained in Double Entry. Switch back to review or post.';return;}building=true;
 for(const n of $('simpleRows1430').children){restrictRow1438(n);directionToggle(n);}
 const errors=[],rows=read(),body=$('jeLinesBody'),byId=new Map(accounts().map(a=>[a.id,a]));try{body.replaceChildren();
 rows.forEach((row,i)=>{
  const source=byId.get(row.source),affected=byId.get(row.affected),value=amount(row.amount),used=(window.personalJournal1437?.active?'':row.source)||row.affected||row.amount||row.memo;
  $('simpleRows1430').children[i].querySelector('[data-currency1430]').textContent=currencySymbolV6(source?.currency||affected?.currency||'');
  if(!used)return;
  if(!source||!affected)errors.push('Row '+(i+1)+': choose both accounts.');
  if(source&&affected&&source.id===affected.id)errors.push('Row '+(i+1)+': choose two different accounts.');
  if(source&&affected&&source.currency!==affected.currency)errors.push('Row '+(i+1)+': both accounts must use the same currency. Use Double Entry for currency bridging.');
  if(!Number.isFinite(value)||value<=0)errors.push('Row '+(i+1)+': enter an amount greater than zero.');
  const date=$('jeMultipleDates').checked?row.date:$('jeTransDate').value;
  if(!date)errors.push('Row '+(i+1)+': choose a date.');
  const debit=row.direction==='in'?source:affected,credit=row.direction==='in'?affected:source;
  for(const [a,side] of [[debit,'dr'],[credit,'cr']]){
   // Keep incomplete inputs in the canonical draft too, so switching modes or
   // reloading cannot silently discard an unfinished row.
   addJournalLineRow(a?label(a):'',row.memo,'',{});
   const line=body.lastElementChild,input=line.querySelector('.je-line-'+side);
   if(input)input.value=Number.isFinite(value)?(row.amount?String(value):''):row.amount;
   if(side==='cr'&&a&&input)input.dataset.currency=a.currency;
   const dateInput=line.querySelector('.je-line-date');if(dateInput)dateInput.value=date;
  }
 });
 if(!body.children.length){addJournalLineRow();addJournalLineRow();}
 }finally{building=false;}
 $('simpleEntry1430').dataset.error=errors[0]||'';
 window.calculateJournalBalance();
 const preview=$('simplePreview1430'),lines=[...body.rows].filter(r=>r.querySelector('.je-line-acc')?.value);
 preview.textContent=errors[0]||(lines.length?lines.map(r=>{const a=getSelectedAccountInfo(r.querySelector('.je-line-acc').value),dr=amount(r.querySelector('.je-line-dr').value),cr=amount(r.querySelector('.je-line-cr').value);return (dr?'DR ':'CR ')+(a?.name||'')+' · '+(a?.currency||'')+' '+formatAppNumber(dr||cr)}).join('  |  '):'Money Out credits the source account and debits the affected account. Money In reverses the two.');
 preview.classList.toggle('invalid1430',!!errors.length);
}
function pairs(){
 const rows=[...$('jeLinesBody').rows].filter(r=>[...r.querySelectorAll('.je-line-acc,.je-line-dr,.je-line-cr,.je-line-memo')].some(n=>n.value.trim()&&!['0','0.00'].includes(n.value)));
 if(!rows.length)return [];
 // Include the empty counterpart of an unfinished draft rather than treating
 // a selected account as a complex journal.
 if(rows.length%2){const blank=document.createElement('tr');blank.innerHTML='<td><input class="je-line-acc"><input class="je-line-dr"><input class="je-line-cr"><input class="je-line-memo"><input class="je-line-date"></td>';rows.push(blank)}
 const result=[];
 for(let i=0;i<rows.length;i+=2){
  if(rows.slice(i,i+2).some(r=>[...r.querySelectorAll('.je-line-cr')].slice(1).some(n=>amount(n.value)!==0)))return null;
  const parts=rows.slice(i,i+2).map(r=>({a:getSelectedAccountInfo(r.querySelector('.je-line-acc')?.value),dr:amount(r.querySelector('.je-line-dr')?.value),cr:amount(r.querySelector('.je-line-cr')?.value),memo:r.querySelector('.je-line-memo')?.value||'',date:r.querySelector('.je-line-date')?.value||$('jeTransDate').value}));
  if(parts.some(r=>!Number.isFinite(r.dr)||!Number.isFinite(r.cr)||r.dr<0||r.cr<0))return null;
  const hasValues=parts.some(r=>r.dr||r.cr);
  const d=parts.find(r=>r.dr>0&&!r.cr)||(!hasValues?parts[0]:null),c=parts.find(r=>r.cr>0&&!r.dr)||(!hasValues?parts[1]:null);
  const debit=d||parts.find(r=>r!==c),credit=c||parts.find(r=>r!==d);
  if(!debit||!credit||debit===credit||parts.some(r=>r.dr&&r.cr)||(debit.a&&credit.a&&(debit.a.id===credit.a.id||debit.a.currency!==credit.a.currency))||(debit.dr&&credit.cr&&Math.abs(debit.dr-credit.cr)>.0000001)||debit.memo&&credit.memo&&debit.memo!==credit.memo||($('jeMultipleDates').checked&&debit.date&&credit.date&&debit.date!==credit.date))return null;
  const da=debit.a,ca=credit.a,value=debit.dr||credit.cr,memo=debit.memo||credit.memo,date=debit.date||credit.date;
  const rules=window.personalJournal1437?.rules,previous=lastSingle?.single?.[i/2];
  let incoming=previous?.direction==='in'&&(!da||previous.source===da.id)||da?.type==='ASSET'&&ca?.type!=='ASSET';
  if(rules){const outgoing=rules.directions.includes('out')&&(!ca||rules.fundIds.includes(ca.id))&&(!da||rules.entryIds.includes(da.id)),inc=rules.directions.includes('in')&&(!da||rules.fundIds.includes(da.id))&&(!ca||rules.entryIds.includes(ca.id));if(!outgoing&&!inc)return null;incoming=inc&&!outgoing;}
  result.push({direction:incoming?'in':'out',source:(incoming?da:ca)?.id||'',affected:(incoming?ca:da)?.id||'',amount:value?String(value):'',memo,date});
 }
 return result;
}
function display(){
 const single=mode==='single',toggle=$('jeEntryMode1430');toggle.value=mode;toggle.dataset.mode=mode;toggle.hidden=!!window.personalJournal1437?.active;
 const methods=$('personalEntryMethods');
 methods.hidden=!window.personalJournal1437?.offersBothMethods;
 if(!methods.hidden)for(const button of methods.querySelectorAll('button')){
  const selected=button.dataset.personalMethod===mode;
  button.setAttribute('aria-pressed',String(selected));
  button.classList.toggle('je-btn-emerald',selected);
  button.classList.toggle('je-btn-secondary',!selected);
 }
 for(const n of document.querySelectorAll('[data-workspace-mode243]')){n.hidden=!window.personalJournal1437?.active;n.setAttribute('aria-checked',String(n.dataset.workspaceMode243===mode));}
 toggle.querySelector('[data-entry-mode-label1430]').textContent=single?'Full Double Entry':'Simplified Double Entry';$('jeOptions14389').title='Entry options · '+(single?(window.personalJournal1437?.active?'Single Entry (Cashbook)':'Simplified Double Entry'):'Double Entry');
 $('simpleEntry1430').hidden=!single;$('jeLinesBody').closest('.table-container').hidden=single;
 $('journalEntry98').classList.toggle('single-entry1430',single);$('simpleEntry1430').querySelectorAll('input,select,button').forEach(n=>{n.disabled=!!lastSingle?.unmapped;});
 $('journalEntry98').querySelector('.je-title').textContent=window.personalJournal1437?.active&&single?'Post Cashbook Transaction':single?'Post Simplified Double-Entry Transaction':'Post Double-Entry Transaction';
}
function signature(){return JSON.stringify(canonicalRows14232().map(r=>({account:r.account,memo:r.memo,date:r.date,dr:amount(r.dr),credits:r.credits.map(c=>({currency:c.currency,value:amount(c.value)}))})));}
function canonicalRows14232(){return [...$('jeLinesBody').rows].map(r=>({account:r.querySelector('.je-line-acc')?.value||'',memo:r.querySelector('.je-line-memo')?.value||'',date:r.querySelector('.je-line-date')?.value||$('jeTransDate').value,dr:r.querySelector('.je-line-dr')?.value||'',credits:[...r.querySelectorAll('.je-line-cr')].map(n=>({currency:n.dataset.currency||'',value:n.value}))}));}
function restoreCanonical14232(rows){building=true;$('jeLinesBody').replaceChildren();for(const saved of rows){addJournalLineRow(saved.account,saved.memo,saved.dr,{});const r=$('jeLinesBody').lastElementChild;for(const credit of saved.credits){const n=[...r.querySelectorAll('.je-line-cr')].find(n=>n.dataset.currency===credit.currency)||r.querySelector('.je-line-cr');if(n)n.value=credit.value}const date=r.querySelector('.je-line-date');if(date)date.value=saved.date}building=false;calculateJournalBalance();}
function loosePairs14232(){const rows=canonicalRows14232();return rows.filter(r=>r.account||r.dr||r.credits.some(x=>x.value)||r.memo).map(r=>{const a=getSelectedAccountInfo(r.account),debit=amount(r.dr),credit=r.credits.find(x=>amount(x.value)>0);return {direction:debit?'in':'out',source:debit?a?.id||'':'',affected:credit?a?.id||'':'',amount:r.dr||credit?.value||'',memo:r.memo,date:r.date}});}
function setMode(next){
 if(next===mode||!['single','double'].includes(next))return;
 if(next==='double'){
  if(lastSingle?.unmapped){if(JSON.stringify(read())!==lastSingle.simple){$('simplePreview1430').textContent='The full double-entry details were retained. Review these lines before posting.';}restoreCanonical14232(lastSingle.rows);}else sync();
  lastSingle={single:read(),signature:signature()};mode='double';display();saveDraft();return;
 }
 const original=canonicalRows14232(),paired=pairs(),same=lastSingle?.signature===signature();
 const list=same?lastSingle.single:paired;
 $('simpleRows1430').replaceChildren();(list?.length?list:paired===null?loosePairs14232():[{}]).forEach(add);
 mode='single';display();
 if(paired===null&&!same){lastSingle={unmapped:true,rows:original,simple:JSON.stringify(read())};display();$('simpleEntry1430').dataset.error='These journal lines need Double Entry. Their complete details are retained; switch back to edit or post.';$('simplePreview1430').textContent=$('simpleEntry1430').dataset.error;calculateJournalBalance();}
 else{lastSingle=null;sync();}
 saveDraft();
}
function refreshAccounts(){for(const n of $('simpleRows1430').querySelectorAll('select[data-simple=source],select[data-simple=affected]')){const selected=n.value,r=n.closest('.simple-row1430');n.innerHTML=options(selected,n.dataset.simple,r.querySelector('[data-simple=direction]').value,r.querySelector('[data-simple=source]').value);}window.dropdown1434?.enhance($('simpleEntry1430'));if(mode==='single')sync();}
function insertAfter(index){
 if(mode!=='single'||lastSingle?.unmapped)return null;
 const rows=$('simpleRows1430'),anchor=rows.children[index]||rows.lastElementChild,node=add();
 if(anchor&&anchor!==node)anchor.after(node);
 sync();saveDraft();return node;
}
function deleteAt(index){
 if(mode!=='single'||lastSingle?.unmapped)return null;
 const rows=$('simpleRows1430'),selected=rows.children[index];if(!selected)return null;
 const next=selected.nextElementSibling||selected.previousElementSibling;
 selected.remove();if(!rows.children.length)add();sync();saveDraft();return next?.isConnected?next:rows.firstElementChild;
}
function ready(){
 const card=$('journalEntry98');if(!card)return;
 const group=document.createElement('div');group.className='entry-mode1430 je-field-group';group.innerHTML='<button type="button" id="jeOptions14389" class="je-btn je-btn-secondary" aria-label="Entry options" aria-haspopup="menu" aria-expanded="false" aria-controls="jeOptionsMenu14389">☰ <span>Entry options</span></button><div id="jeOptionsMenu14389" class="entry-options14389" role="menu" aria-label="Entry options" hidden><button type="button" id="jeEntryMode1430" role="menuitem"><span data-entry-mode-label1430>Single Entry</span></button><button type="button" data-workspace-mode243="single" role="menuitemradio" hidden>Single Entry (Cashbook)</button><button type="button" data-workspace-mode243="double" role="menuitemradio" hidden>Double Entry</button></div>';
 card.querySelector('.je-meta-grid').append(group);
 const panel=document.createElement('section');panel.id='simpleEntry1430';panel.hidden=true;panel.innerHTML='<div id="simpleRows1430"></div><p id="simplePreview1430" role="status"></p>';
 card.querySelector('.table-container').before(panel);add();
 $('jeEntryMode1430').onclick=()=>setMode(mode==='single'?'double':'single');
 function choosePersonalMethod(next){setMode(next);window.personalJournal1437?.chooseMode(mode)}
 for(const n of group.querySelectorAll('[data-workspace-mode243]'))n.onclick=()=>choosePersonalMethod(n.dataset.workspaceMode243);
 for(const n of $('personalEntryMethods').querySelectorAll('button'))n.onclick=()=>choosePersonalMethod(n.dataset.personalMethod);
 const options=$('jeOptions14389'),menu=$('jeOptionsMenu14389');
 for(const button of card.querySelectorAll('.je-header-actions>button[onclick]')){button.setAttribute('role','menuitem');menu.append(button);}
 const closeOptions=(focus=false)=>{menu.hidden=true;options.setAttribute('aria-expanded','false');if(focus)options.focus()};
 const openOptions=()=>{menu.hidden=false;options.setAttribute('aria-expanded','true');const box=options.getBoundingClientRect();menu.style.left=Math.max(8,Math.min(box.right-menu.offsetWidth,innerWidth-menu.offsetWidth-8))+'px';menu.style.top=Math.max(8,Math.min(box.bottom+4,innerHeight-menu.offsetHeight-8))+'px';menu.querySelector('button:not(:disabled):not([hidden])')?.focus()};
 options.onclick=()=>menu.hidden?openOptions():closeOptions();
 menu.addEventListener('click',e=>{if(e.target.closest('button'))closeOptions()});
 document.addEventListener('click',e=>{if(!menu.hidden&&!group.contains(e.target))closeOptions()});
 document.addEventListener('keydown',e=>{if(menu.hidden)return;if(e.key==='Escape'){e.preventDefault();closeOptions(true)}else if(e.key==='Tab')closeOptions();else if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();const items=[...menu.querySelectorAll('button:not(:disabled):not([hidden])')],i=items.indexOf(document.activeElement);items[e.key==='Home'?0:e.key==='End'?items.length-1:(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus()}});
 window.addEventListener('resize',()=>closeOptions());window.addEventListener('page113',()=>closeOptions());
 for(const type of ['input','change'])panel.addEventListener(type,()=>{sync();saveDraft();});
 panel.addEventListener('click',e=>{if(document.documentElement.dataset.device132!=='tablet'||e.target.closest('input,button'))return;const source=e.target.closest('label')?.querySelector('select[data-simple=source],select[data-simple=affected]');if(source&&!source.disabled){e.preventDefault();window.dropdown1434?.open(source)};});
 for(const id of ['jeTransDate','jeMultipleDates'])$(id).addEventListener('change',sync);
 const calc=window.calculateJournalBalance;window.calculateJournalBalance=function(...args){const result=calc.apply(this,args),error=mode==='single'&&panel.dataset.error;if(error){$('btnPostJournal').disabled=true;const b=$('jeBalanceIndicator');b.textContent=error;b.title=error;b.className='je-status-badge unbalanced';}return result;};
 const post=window.submitJournalEntry;window.submitJournalEntry=async function(...args){const invalid=card.querySelector('.account-search1428:invalid');if(invalid){invalid.focus();invalid.reportValidity();return;}if(mode==='single'){sync();if(panel.dataset.error){showAppNotification('Check Entry',panel.dataset.error,true);return;}}return post.apply(this,args);};
 card.addEventListener('click',e=>{if(mode==='single'&&e.target.closest('[onclick="addJournalLineRow()"]')){e.preventDefault();e.stopImmediatePropagation();if(lastSingle?.unmapped){showCenterStatus('Switch to Double Entry to edit the retained journal lines.',true);return;}add();sync();saveDraft();}},true);
 const reset=window.clearJournalEntry;window.clearJournalEntry=function(...args){lastSingle=null;const result=reset.apply(this,args);$('simpleRows1430').replaceChildren();add();panel.dataset.error='';if(mode==='single')sync();display();return result;};
 const addLine=window.addJournalLineRow;window.addJournalLineRow=function(...args){if(mode==='single'&&!building&&args[0]){mode='double';display();}return addLine.apply(this,args);};
 const refs=window.loadReferenceDataFromSupabase;window.loadReferenceDataFromSupabase=async function(...args){const who=liveProfile?.id,client=ojmDb,r=await refs.apply(this,args);if(r!==false&&liveProfile?.id===who&&ojmDb===client)refreshAccounts();return r;};
 const hydrate=window.hydrateSupabaseSession;window.hydrateSupabaseSession=async function(...args){const r=await hydrate.apply(this,args);if(liveProfile&&owner!==liveProfile.id){owner=liveProfile.id;lastSingle=null;mode='double';panel.dataset.error='';$('simpleRows1430').replaceChildren();add();display();window.drafts1427?.restore();}return r;};
 const dateMode=window.setJournalDateMode;window.setJournalDateMode=function(...args){const r=dateMode.apply(this,args);sync();return r;};
 card.hidden=false;display();
 window.entry1430={setMode,sync,read,insertAfter,deleteAt,get mode(){return mode;},get retained(){return lastSingle?.unmapped?JSON.parse(JSON.stringify(lastSingle)):null},restore(savedMode,rows,retained){lastSingle=retained||null;mode=savedMode==='single'?'single':'double';$('simpleRows1430').replaceChildren();(rows?.length?rows:[{}]).forEach(add);panel.dataset.error='';display();if(retained){restoreCanonical14232(retained.rows);sync()}else if(mode==='single')sync();}};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();
;
/* scripts/workspace-config123.js */
/* Accounting destinations stay inside this independent application. */
window.OJM_WORKSPACE_URLS ||= {accounting:new URL('./',location.href).href};
(()=>{'use strict';const key='ojm_workspace_urls14234';
function read(){try{return {accounting:JSON.parse(localStorage.getItem(key)||'{}').accounting||window.OJM_WORKSPACE_URLS.accounting}}catch{return window.OJM_WORKSPACE_URLS}}
function checked(value,target){if(!String(value||'').trim())throw Error('Set the published '+target+' URL in Workspace links.');if(location.protocol==='file:'&&!/^https?:\/\//i.test(value))throw Error('Set the full published '+target+' URL in Workspace links.');const url=new URL(value,location.href);if(!['https:','http:'].includes(url.protocol)||url.username||url.password)throw Error('Use a published HTTP or HTTPS website URL.');return url;}
function resolve(target,fallback){if(target!=='accounting')throw Error('Unknown Accounting destination.');const value=read().accounting||fallback||window.OJM_WORKSPACE_URLS.accounting;return checked(value,'Accounting');}
async function configure(){if(liveProfile?.role!=='admin')return;const actor=liveProfile.id,current=read(),esc=v=>escapeHtml(String(v||''));const pending=ui108.modal('Workspace links','<form id="workspaceLinks14293">'+[['accounting','Accounting']].map(([key,label])=>'<label>'+label+'<input type="url" name="'+key+'" value="'+esc(current[key])+'" placeholder="https://…" ></label>').join('')+'<p role="status"></p><button type="submit" class="je-btn je-btn-emerald">Save links</button></form>',[{label:'Close',value:false}],true);const overlay=document.querySelector('.ui-overlay108:last-child');overlay.classList.add('workspace-links14293');const form=overlay.querySelector('form');form.onsubmit=e=>{e.preventDefault();try{if(liveProfile?.id!==actor||liveProfile.role!=='admin')throw Error('Your account changed.');const values=Object.fromEntries(new FormData(form));for(const [target,value]of Object.entries(values)){if(value.trim()||target==='accounting')checked(value,target);values[target]=value.trim()}localStorage.setItem(key,JSON.stringify(values));overlay.resolve108(true);showCenterStatus('Workspace links saved.')}catch(error){form.querySelector('[role=status]').textContent=error.message}};return await pending;}
window.workspaceDestinations14234={resolve,configure};})();

;
/* scripts/workspace-links123.js */
/* Accounting account switching and active-account eligibility. */
(()=>{'use strict';const $=id=>document.getElementById(id);
function close(){$('workspaceApps1432')?.remove()}
function menu(){if(!liveProfile||liveProfile.role!=='admin')return;if($('workspaceApps1432'))return close();$('switchWorkspace136')?.remove();const box=document.createElement('section');box.id='workspaceApps1432';box.setAttribute('aria-label','Switch workspace or account');box.innerHTML='<h3>Switch workspace</h3><button type="button" aria-pressed="true" data-stay123>Oon Jai Accounting</button><button type="button" data-links14234>Workspace links…</button><p role="alert"></p><button type="button" data-users123>Switch user account…</button>';document.body.append(box);box.querySelector('[data-links14234]').onclick=()=>workspaceDestinations14234.configure();box.querySelector('[data-stay123]').onclick=close;box.querySelector('[data-users123]').onclick=async()=>{try{await window.documentWorkspace105?.flush?.();close();window.workspace138?.menu()}catch(e){box.querySelector('[role=alert]').textContent=e.message}}}
const original=window.loadLiveProfile;
window.loadLiveProfile=async function(user){await original(user);if(liveProfile?.id!==user?.id)return;if(liveProfile?.role==='admin')return;const db=ojmDb;const gate=await db.rpc('accounting_workspace_allowed123');if(liveProfile?.id!==user?.id||ojmDb!==db)return;if(gate.error)throw Error('Account access check unavailable. Please try again.');if(gate.data!==true)throw Error('This Accounting account is inactive. Contact the administrator.');};
function sync(){const b=$('switchAccount110');if(b){const hide=!liveProfile||liveProfile.role!=='admin';if(b.hidden!==hide)b.hidden=hide}if(liveProfile?.role!=='admin')close()}
function ready(){document.addEventListener('click',e=>{if(!e.target.closest('#switchAccount110'))return;e.preventDefault();e.stopImmediatePropagation();if(liveProfile?.role==='admin')menu()},true);document.addEventListener('pointerdown',e=>{if(!e.target.closest('#workspaceApps1432,#switchAccount110'))close()});document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});let queued=false;const gate=$('loginGate');if(gate)new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;sync()})}).observe(gate,{attributes:true,attributeFilter:['class','style']});sync()}
window.workspaceLinks123={menu,sync};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();

;
/* scripts/workflows1434.js */
/* Account workflow, saved preferences, audit actions and activity-based sessions. */
(()=>{'use strict';
const esc=v=>escapeHtml(String(v??''));
const withoutRetiredSlip552=value=>{if(!value||typeof value!=='object')return value;const {cashSlip277,...rest}=value;return rest};
window.printPreferences1434={
 async load(){const id=liveProfile?.id;if(!id)return null;let local;try{local=withoutRetiredSlip552(JSON.parse(localStorage.getItem('ojm-print-defaults1434:'+id)||'null'));if(local)localStorage.setItem('ojm-print-defaults1434:'+id,JSON.stringify(local))}catch{}try{const r=await ojmDb.from('user_print_preferences1434').select('data').eq('owner_id',id).maybeSingle();if(liveProfile?.id!==id)return null;if(!r.error&&r.data?.data){try{localStorage.setItem('ojm-print-defaults1434:'+id,JSON.stringify(withoutRetiredSlip552(r.data.data)))}catch{}return withoutRetiredSlip552(r.data.data)}}catch{}return local},
 async save(data){data=withoutRetiredSlip552(data);const id=liveProfile?.id;if(!id)throw Error('Sign in before saving defaults.');const r=await ojmDb.from('user_print_preferences1434').upsert({owner_id:id,data,updated_at:new Date().toISOString()},{onConflict:'owner_id'});if(r.error)throw Error('Defaults could not be saved: '+r.error.message+'. Install setup/INSTALL-WORKFLOWS-v142.14.sql if needed.');if(liveProfile?.id===id)localStorage.setItem('ojm-print-defaults1434:'+id,JSON.stringify(data))}
};
// Inactivity logout removed. Manual sign-out and authentication revocation remain in the auth flow.
window.bindSessionActivity1434=()=>{};
window.openAuditCleanup313=async function(item=null,month=''){
 const actor=liveProfile?.id,db=ojmDb,current=()=>liveProfile?.id===actor&&ojmDb===db&&!window.workspaceRequest138?.target;
 if(liveProfile?.role!=='admin'||!current())return showCenterStatus('Administrator access required.',true);
 if(window.offlineAudit143174?.offline())return showCenterStatus('Connect to delete audit logs. No records have been deleted.',true);
 const selected=/^\d{4}-\d{2}$/.test(month)?month:(window.auditPage143198?.state().month||new Date().toISOString().slice(0,7));
 const options=(item?'<option value="record">This audit log</option><option value="entry">All logs for this record</option>':'')+'<option value="month">Reviewed month (Orange only)</option>';
 const pending=ui108.modal('Clear reviewed Orange logs',`<form id="auditCleanup313"><div class="audit-cleanup-fields313"><label>Delete by<select name="scope">${options}</select></label><label data-period="month">Month<input type="month" name="month" value="${esc(selected)}" required></label></div><p data-count role="status">Checking logs…</p><p>Orange logs can be cleared after review; the deletion is recorded. Red logs retain closed-book amount changes, reclassifications and deletions. Journals and journal numbers remain unchanged.</p><p role="alert"></p><button type="button" data-refresh hidden>Refresh count</button><div class="actions82"><button type="button" data-cancel>Cancel</button><button type="submit" class="je-btn je-btn-danger" disabled>Delete logs</button></div></form>`,[]);
 const root=document.querySelector('.ui-overlay108:last-child'),form=root?.querySelector('#auditCleanup313');if(!form)return;
 let generation=0,preview=null,args=null,saving=false;
 const submit=form.querySelector('[type=submit]'),message=form.querySelector('[role=alert]'),count=form.querySelector('[data-count]');
 const inputArgs=()=>{const s=form.elements.scope.value;const period=s==='month'?form.elements.month.value+'-01':selected+'-01';return {p_scope:s,p_period:period,p_source:item?.auditSource1434||'audit_log',p_id:item?String(item.id):null};};
 async function refresh(){
  if(saving)return;const g=++generation;preview=null;submit.disabled=true;message.textContent='';form.querySelector('[data-refresh]').hidden=true;const s=form.elements.scope.value;
  for(const label of form.querySelectorAll('[data-period]')){label.hidden=!label.dataset.period.split(' ').includes(s);for(const input of label.querySelectorAll('input,select'))input.disabled=label.hidden;}
  if(!form.checkValidity()){count.textContent='Choose a valid period.';return;}
  count.textContent='Checking logs…';args=inputArgs();
  try{const r=await db.rpc('audit_cleanup313',args);if(!current()||!root.isConnected||g!==generation)return;if(r.error)throw r.error;if(!Number.isInteger(r.data?.count)||typeof r.data.expected!=='string')throw Error('Log cleanup service is unavailable.');preview=r.data;count.textContent=preview.count+' Orange audit log'+(preview.count===1?'':'s')+' can be cleared after review.';submit.textContent='Clear '+preview.count+' Orange log'+(preview.count===1?'':'s');submit.disabled=!preview.count;}catch(e){if(current()&&g===generation&&root.isConnected){count.textContent='';message.textContent=e.message;form.querySelector('[data-refresh]').hidden=false;}}
 }
 form.onchange=()=>void refresh();form.querySelector('[data-refresh]').onclick=()=>void refresh();form.querySelector('[data-cancel]').onclick=()=>{if(!saving){generation++;root.resolve108(false);}};
 form.onsubmit=async e=>{e.preventDefault();if(saving||!preview||!current()||JSON.stringify(inputArgs())!==JSON.stringify(args))return;const expected=preview.expected;saving=true;submit.disabled=true;form.querySelector('[data-cancel]').disabled=true;message.textContent='';count.textContent='Deleting logs…';
  try{const r=await db.rpc('audit_cleanup313',{...args,p_confirm:true,p_expected:expected});if(r.error)throw r.error;if(!current())return;if(!Number.isInteger(r.data?.deleted))throw Error('Deletion reply was incomplete. Refresh the log list to confirm.');generation++;root.resolve108(true);const s=window.auditPage143198?.state();s?.details.clear();if(s){s.offset=0;s.loaded=false;}await window.offlineAudit143174?.rememberAudit([]);await loadTransactionAudit();if(current())showCenterStatus(r.data.deleted+' audit logs deleted.');}
  catch(e){if(current()&&root.isConnected){message.textContent=e.message;count.textContent='Check the current list before retrying.';preview=null;form.querySelector('[data-refresh]').hidden=false;}}
  finally{saving=false;if(root.isConnected){form.querySelector('[data-cancel]').disabled=false;submit.disabled=true;}}
 };
 void refresh();await pending;generation++;
};
window.deleteAuditMonth1434=month=>window.openAuditCleanup313(null,month);
window.deleteAuditRecord1434=item=>window.openAuditCleanup313(item);
window.openVoidedJournalDeletion143174=async function(){
 const actor=liveProfile?.id,db=ojmDb,current=()=>actor===liveProfile?.id&&db===ojmDb&&!window.workspaceRequest138?.target;
 if(liveProfile?.role!=='admin'||!current())return showCenterStatus('Administrator access required.',true);
 if(window.offlineAudit143174?.offline())return showCenterStatus('Connect to review voided journals before deleting.',true);
 const modal=ui108.modal('Voided journals','<p>Choose a voided manual journal to delete permanently. Its original entry and linked Orange logs will be archived and removed only after database confirmation. Closed books and linked reports stay protected.</p><div data-voided-list role="status">Loading voided journals…</div><p role="alert"></p>',[{label:'Close',value:false}],true);
 const root=document.querySelector('.ui-overlay108:last-child'),list=root?.querySelector('[data-voided-list]'),alert=root?.querySelector('[role=alert]');
 try{const r=await db.from('journal_entries').select('id,entry_no,transaction_date,status,source').eq('status','voided').eq('source','manual').order('created_at',{ascending:false}).limit(100);
  if(!current()||!root?.isConnected)return;if(r.error)throw r.error;
  list.replaceChildren();if(!r.data?.length){list.textContent='No voided manual journals are available.';return;}
  for(const entry of r.data){const row=document.createElement('div'),button=document.createElement('button');row.className='voided-delete-row143174';button.type='button';button.className='je-btn je-btn-danger';button.textContent='Delete '+entry.entry_no+' · '+formatAppDate(entry.transaction_date);button.onclick=async()=>{if(!current()||button.disabled)return;button.disabled=true;alert.textContent='';try{await window.offlineAudit143174.queuePermanent(entry);if(!current())return;await loadJournalFromSupabase({cacheFirst:false});await loadTransactionAudit(true);row.remove();if(!list.children.length)list.textContent='No voided manual journals are available.';showCenterStatus(entry.entry_no+' permanently deleted and archived.');}catch(e){if(current()&&root.isConnected)alert.textContent=e.message;}finally{if(button.isConnected)button.disabled=false;}};row.append(button);list.append(row);}
 }catch(e){if(current()&&root?.isConnected){list.textContent='Could not load voided journals.';alert.textContent=e.message;}}
 await modal;
};
function auditRows1434(scope=document){if(liveProfile?.role!=='admin')return;for(const table of desktopNodes80(scope,'#auditMonths98 .audit-table98')){const header=table.tHead?.rows[0];if(!header)continue;if(!header.querySelector('[data-audit-action1434]')){const th=document.createElement('th');th.dataset.auditAction1434='1';th.textContent='Action';header.append(th)}for(const row of table.querySelectorAll('.audit-summary-row')){if(row.querySelector('[data-delete-record1434]'))continue;let item;try{item=JSON.parse(row.dataset.auditSearch)}catch{continue}const td=document.createElement('td'),button=document.createElement('button');td.className='audit-action1434 no-print';button.type='button';button.className='je-btn je-btn-danger';button.dataset.deleteRecord1434=item.id;button.disabled=item.deletePolicy143124!=='green'||/^(device:|pending-delete:|local-)/.test(String(item.id));button.textContent='Delete log';button.setAttribute('aria-label','Delete audit log for '+auditRecordId(item));button.onclick=e=>{e.preventDefault();e.stopPropagation();deleteAuditRecord1434(item)};td.append(button);row.append(td);}}}
function polish(scope=document){auditRows1434(scope);desktopNodes80(scope,'th').forEach(n=>{if(n.children.length)return;const text=n.textContent,next=text.replace(/\bDR\b/g,'Debit').replace(/\bCR\b/g,'Credit');if(text!==next)n.textContent=next});}
function ready(){const nav=document.getElementById('nav-module-documents');if(nav)nav.dataset.module='documents';const panel=document.getElementById('document-editor105');if(panel)panel.dataset.module='documents';applyGranularPermissionAccess();let queued=false;const dirty=new Set();new MutationObserver(records=>{for(const root of desktopMutationRoots80(records))dirty.add(root);if(queued||!dirty.size)return;queued=true;requestAnimationFrame(()=>{queued=false;const roots=[...dirty];dirty.clear();for(const root of roots)if(root.isConnected)polish(root)})}).observe(document.body,{childList:true,subtree:true});polish()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
})()
;

;
/* scripts/saved-reports1434.js */
/* One saved-report model and layout for staff history and administrator review. */
(()=>{'use strict';
const esc=v=>escapeHtml(String(v??'')),money=v=>formatAppNumber(Number(v)||0),approved=j=>['approved','posted','reviewed','approved_posted'].includes(j.status),canPrint=()=>document.documentElement.dataset.device132!=='phone'&&!!liveProfile&&access113.can('document-editor105','view')&&access113.can('document-editor105','export');
const moneyHeader=t=>/debit|credit|\bDR\b|\bCR\b|amount|balance|opening|closing|received|used|handover|inflow|outflow|total|expense|revenue|profit|salary|deduction|paid|payment|net|gross|value|share|contribution|tax|\bPIT\b|\bSSO\b|\bVAT\b|^20\d\d|^Q[1-4]|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec/i.test(t);
const regexText=value=>String(value).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const codes=()=>[...new Set(['LAK','USD','THB',...(CurrencyStore.currencies||[]).map(c=>c.code)])];
function number(text){let t=String(text||'').trim();if(!t||/^[—–-]$/.test(t))return 0;t=t.replace(/\b(?:DR|CR|Debit|Credit)\b/gi,'').trim();for(const c of codes())t=t.replace(new RegExp('\\b'+regexText(c)+'\\b','g'),'');t=t.replace(/[₭$฿€£¥\s]/g,'');if(/^\(.*\)$/.test(t))t='-'+t.slice(1,-1);if(!/^-?[\d.,]+$/.test(t))return null;const n=typeof parseAppNumber==='function'?parseAppNumber(t):Number(t.replaceAll(',',''));return Number.isFinite(n)?n:null}
function allZero(table){const headers=[...(table.tHead?.rows?.[table.tHead.rows.length-1]?.cells||table.querySelector('tr')?.cells||[])],indices=headers.map((h,i)=>moneyHeader(h.textContent)?i:-1).filter(i=>i>=0);if(!indices.length)return false;let found=false;for(const row of [...table.tBodies].flatMap(b=>[...b.rows]).concat([...table.tFoot?.rows||[]])){if([...row.cells].some(c=>c.colSpan!==1||c.rowSpan!==1))return false;if(row.cells.length!==headers.length){if(/^no (?:records|transactions|activity|entries|data|posted)/i.test(row.textContent.trim())){found=true;continue}return false;}for(const i of indices){const n=number(row.cells[i]?.textContent);if(n===null)return false;found=true;if(Math.abs(n)>0.0000001)return false}}return found}
function currencyOf(text){return codes().find(c=>new RegExp('(?:^|[^A-Z])'+regexText(c)+'(?:$|[^A-Z])').test(text||''))}
function cleanSource(root){const notes=[];const groups=[...root.querySelectorAll('.r79-group,[data-print-currency1434],.statement82')].filter(n=>!n.parentElement.closest('.r79-group,[data-print-currency1434],.statement82'));for(const g of groups){const currency=g.dataset.printCurrency1434||currencyOf(g.querySelector('h2,h3,h4,summary')?.textContent),tables=[...g.querySelectorAll('table')];if(currency&&tables.length&&tables.every(allZero)&&[...g.querySelectorAll('.r79-metrics strong')].every(n=>number(n.textContent)===0)){notes.push(currency);g.remove()}}
 for(const table of [...root.querySelectorAll('table')]){let heading=table.previousElementSibling;while(heading&&!heading.matches('h1,h2,h3,h4,h5,p'))heading=heading.previousElementSibling;const currency=currencyOf(table.caption?.textContent||heading?.textContent);if(currency&&allZero(table)){notes.push(currency);table.remove();if(heading&&/^[A-Z]{3}(?:\s*[·—–-].*)?$/.test(heading.textContent.trim()))heading.remove();continue}
 const head=table.tHead?.rows?.[table.tHead.rows.length-1];if(!head)continue;const currencies=new Map();[...head.cells].forEach((h,i)=>{const title=h.textContent,c=currencyOf(title);if(c&&(moneyHeader(title)||title.trim()===c)){if(!currencies.has(c))currencies.set(c,[]);currencies.get(c).push(i)}});const rows=[...table.tBodies].flatMap(b=>[...b.rows]).concat([...table.tFoot?.rows||[]]),remove=[];if(!rows.length||[...table.rows].some(r=>r.cells.length!==head.cells.length||[...r.cells].some(c=>c.colSpan!==1||c.rowSpan!==1)))continue;for(const [c,indices] of currencies)if(rows.every(r=>indices.every(i=>number(r.cells[i].textContent)===0))){notes.push(c);remove.push(...indices)}for(const i of remove.sort((a,b)=>b-a))for(const r of [...table.rows])if(r.cells.length>i)r.deleteCell(i)}
 if(notes.length){const p=document.createElement('p');p.className='zero-currency-note1434';p.textContent='Zero values omitted: '+[...new Set(notes)].join(', ')+'.';root.append(p)}return root}
window.cleanPrintSource1434=cleanSource;window.cleanPrint1434=html=>{const root=document.createElement('div');root.innerHTML=html;cleanSource(root);return root.innerHTML};
function table(headers,rows){const widths=headers.length===7?(headers[0]==='Journal'?[9,14,22,18,11,13,13]:[9,13,18,18,20,9,13]):headers.length===4?[43,18,18,21]:null;return `<table style="width:100%;border-collapse:collapse;font-size:10pt;margin:4mm 0">${widths?'<colgroup>'+widths.map(w=>'<col style="width:'+w+'%">').join('')+'</colgroup>':''}<thead><tr>${headers.map(h=>`<th style="border:1px solid #b6c9ad;padding:2mm;background:#e4eddc;text-align:left">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map((v,i)=>`<td style="border:1px solid #ccd4c6;padding:2mm;overflow-wrap:anywhere;${i>0?'':'text-align:left'}">${/description|memo|reference/i.test(headers[i])?journalMemoHtml143187(v):esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`}
function model(pack){const journal=pack.journal,user=pack.user||{},accounts=pack.accounts||AccountingStore.accounts,accountMap=new Map(accounts.map(a=>[String(a.id),a])),codeMap=new Map(accounts.map(a=>[a.code,a])),account=id=>accountMap.get(String(id)),name=a=>a?(a.code+' — '+a.name):'Unassigned account',source=(journal.lines||[]).filter(l=>l.status!=='voided'&&!l.voided_at),posted=(pack.posted||[]).flatMap(e=>(e.lines||e.journal_lines||[]).map(l=>({...l,entryNo:e.entry_no,date:l.line_date||e.transaction_date})));const amounts=[];
 if(posted.length){for(const l of posted)amounts.push({accountId:l.account_id,currency:l.currency_code,debit:Number(l.debit)||0,credit:Number(l.credit)||0})}
 else{for(const l of source){if(l.entry_kind==='collection'&&String(l.account_id)===String(l.fund_account_id))continue;const currency=l.currency_code||account(l.fund_account_id)?.currency_code||account(l.fund_account_id)?.currency||'LAK',amount=Number(l.amount)||0,incoming=l.direction==='in';amounts.push({accountId:l.account_id,currency,debit:incoming?0:amount,credit:incoming?amount:0},{accountId:l.fund_account_id,currency,debit:incoming?amount:0,credit:incoming?0:amount})}}
 const totals=new Map();for(const l of amounts){const key=l.currency+'|'+l.accountId;if(!totals.has(key))totals.set(key,{...l,debit:0,credit:0});const t=totals.get(key);t.debit+=l.debit;t.credit+=l.credit}
 const category=a=>{let current=a,seen=new Set();while(current?.parent_code||current?.parentCode){if(seen.has(current.id))break;seen.add(current.id);const p=codeMap.get(current.parent_code||current.parentCode);if(!p)break;current=p}return current&&current!==a?current.name:(a?.account_type||a?.baseType||a?.type||'Other accounts')};
 const categories=new Map();for(const t of totals.values()){const label=category(account(t.accountId)),key=t.currency+'|'+label;if(!categories.has(key))categories.set(key,{label,currency:t.currency,debit:0,credit:0});const c=categories.get(key);c.debit+=t.debit;c.credit+=t.credit}
 const nameValue=user.full_name||user.name||getLiveUserName(journal.owner_id)||'User';const entryRows=source.map(l=>[window.submissionHistoryIds.entry(l)||l.id,formatAppDate(l.transaction_date),name(account(l.account_id)),name(account(l.fund_account_id)),[l.memo,l.reference].filter(Boolean).join(' · '),l.currency_code||account(l.fund_account_id)?.currency_code||account(l.fund_account_id)?.currency||'LAK',money(l.amount)]);
 let html=`<h1>Account Report</h1><h2>${esc(nameValue)}</h2><p>${[user.email,user.job_title||user.role].filter(Boolean).map(esc).join(' · ')}<br>Period: ${esc(String(journal.period_start||'').slice(0,7))} · Reference: ${esc(window.submissionHistoryIds.report(journal)||journal.id)}</p><p data-report-notice270>Status: ${esc(pack.review_route14229?(pack.review_route14229.final_approved?'Final approved':'Reviewed & forwarded; awaiting final approval'):journal.status)}</p>`;
 if(pack.review_route14229?.steps?.length)html+='<h3>Review history</h3>'+table(['Reviewer','Action','Forwarded to','Date'],pack.review_route14229.steps.map(s=>[s.by_name||s.by,s.action==='forward'?'Reviewed & forwarded':'Final approval',s.to_name||s.to||'—',formatAppDate(s.at,true)]));
 if(!posted.length)html+=`<h3>Saved entries</h3>${table(['Entry ID','Date','Account','Fund account','Description / Reference','Currency','Amount'],entryRows)}`;
 if(posted.length)html+=`<h3>Posted journal</h3>${table(['Journal','Date','Account','Description','Currency','Debit','Credit'],posted.map(l=>[l.entryNo,formatAppDate(l.date),name(account(l.account_id)),l.description,l.currency_code,money(l.debit),money(l.credit)]))}`;
 for(const currency of [...new Set([...totals.values()].map(t=>t.currency))]){const list=[...totals.values()].filter(t=>t.currency===currency&&(t.debit||t.credit)),cats=[...categories.values()].filter(c=>c.currency===currency&&(c.debit||c.credit));if(!list.length)continue;html+=`<h3>Account totals · ${esc(currency)}</h3>${table(['Account','Debit','Credit','Net movement'],list.map(t=>[name(account(t.accountId)),money(t.debit),money(t.credit),money(t.debit-t.credit)]))}<h3>Category totals · ${esc(currency)}</h3>${table(['Category','Debit','Credit','Net movement'],cats.map(c=>[c.label,money(c.debit),money(c.credit),money(c.debit-c.credit)]))}`}
 const collections=new Map();for(const l of source.filter(l=>l.entry_kind==='collection'&&String(l.account_id)===String(l.fund_account_id))){const c=l.currency_code||account(l.fund_account_id)?.currency_code||account(l.fund_account_id)?.currency||'LAK',key=c+'|'+l.fund_account_id;const row=collections.get(key)||{currency:c,accountId:l.fund_account_id,amount:0};row.amount+=Number(l.amount)||0;collections.set(key,row)}if(collections.size)html+='<h3>Reported collections</h3>'+table(['Fund account','Currency','Amount'],[...collections.values()].map(r=>[name(account(r.accountId)),r.currency,money(r.amount)]))+'<p>Collections are reported separately from posted account totals.</p>';
 const used=new Set([...source.map(l=>l.currency_code),...amounts.map(l=>l.currency)]);const zero=(CurrencyStore.currencies||[]).map(c=>c.code).filter(c=>!used.has(c));if(zero.length)html+=`<p>Zero values omitted: ${esc(zero.join(', '))}.</p>`;
 if(window.submissionReconciliation14345)html+=submissionReconciliation14345.summary(journal);
 const approver=pack.approver?.full_name||'',choices={enabled:true,prepared:nameValue,receiver:'',approver};html+=printSignatures1424(choices);return{title:'Account Report '+String(journal.period_start||'').slice(0,7),category:'Reports',printPreview:true,savedReport1434:true,reportSigner1434:nameValue,reportApprover1434:approver,sourceJournal1434:journal.id,html,settings:{orientation:'portrait',top:10,bottom:10,left:12,right:12,headerHeight:0,footerHeight:0,headerGap:5,footerGap:5,font:'Arial',size:10,line:1.2}}}
function assignedReport(j){if(!j||!liveProfile)return false;if(liveProfile.role==='admin')return true;if(!approved(j))return false;if(j.owner_id===liveProfile.id)return access113.can('sub-users-workspace','view');const u=liveProfiles.find(u=>u.id===j.owner_id);return u?.user_permissions?.manager_id===liveProfile.id&&access113.can('user-entry-review','export')}
async function printSaved(id){if(!canPrint())return showCenterStatus('Enable Documents → View and Export / Print in Module Access.',true);const cached=reviewStaffJournals.find(j=>j.id===id);if(liveProfile.role!=='admin'&&!assignedReport(cached))return showCenterStatus('Choose an approved report that you can access.',true);const owner=liveProfile.id,client=ojmDb;try{if(window.reportHistory1443){await reportHistory1443.load();if(liveProfile?.id!==owner||ojmDb!==client||!canPrint())return;if(reportHistory1443.has(id))return reportHistory1443.print(id)}const result=await client.rpc('staff_report1434',{p_journal:id});if(result.error)throw Error(result.error.message+'. Install setup/INSTALL-WORKFLOWS-v142.14.sql if the report function is missing.');const pack=result.data;if(liveProfile?.id!==owner||ojmDb!==client||!canPrint()||!assignedReport(pack?.journal))throw Error('Your account or report access changed. Open the report again.');if(!pack?.journal?.lines?.length)throw Error('This saved report has no entries.');document.getElementById('finalRecordsOverlay')?.remove();return await openDocumentEditor105(model(pack))}catch(e){if(liveProfile?.id!==owner||ojmDb!==client)return;showCenterStatus('Report could not be opened: '+e.message,true)}}
async function choose(owner){if(window.reportHistory1443)return reportHistory1443.open(owner);if(!canPrint())return showCenterStatus('Enable Documents → View and Export / Print in Module Access.',true);const actor=liveProfile.id,client=ojmDb,rows=reviewStaffJournals.filter(j=>(!owner||j.owner_id===owner)&&j.lines?.length&&assignedReport(j));if(!rows.length)return showCenterStatus('No approved saved reports are available to print.');const pending=ui108.modal('Print saved report',`<label>Report<select id="savedReport1434">${rows.map(j=>`<option value="${esc(j.id)}">${esc(getLiveUserName(j.owner_id))} · ${esc(String(j.period_start).slice(0,7))} · ${esc(j.status)} · ${esc(j.seed_key||j.id)}</option>`).join('')}</select></label>`,[{label:'Cancel',value:false},{label:'Open report',value:true,primary:true}]);const select=document.getElementById('savedReport1434');let selected=select.value;select.onchange=()=>selected=select.value;if(await pending&&liveProfile?.id===actor&&ojmDb===client)return printSaved(selected)}
let phonePlaceholder1434;function phoneEditor1434(){const panel=document.getElementById('document-editor105');if(document.documentElement.dataset.device132!=='phone'||!panel?.classList.contains('active'))return;if(panel.parentElement!==document.body){phonePlaceholder1434=document.createComment('Document workspace');panel.before(phonePlaceholder1434);documentWorkspace105.relocate(()=>document.body.append(panel))}panel.classList.add('phone-document1434');if(!panel.querySelector('[data-close-phone1434]')){const b=document.createElement('button');b.type='button';b.dataset.closePhone1434='1';b.textContent='Back to report';b.className='je-btn je-btn-secondary';b.onclick=()=>window.mobileDocument1443.back();panel.querySelector('.doc-title105')?.prepend(b)}}
function decorate(){phoneEditor1434();const journals=new Map(reviewStaffJournals.map(j=>[j.id,j]));document.querySelectorAll('.tab-content.active [data-record-key^="journal:"],.ui-overlay108 [data-record-key^="journal:"],#finalRecordsOverlay [data-record-key^="journal:"]').forEach(card=>{if(card.querySelector('[data-print-saved1434]'))return;const id=card.dataset.recordKey.slice(8),j=journals.get(id);if(!j||!canPrint()||!assignedReport(j))return;const b=document.createElement('button');b.type='button';b.className='je-btn je-btn-secondary no-print';b.dataset.printSaved1434=id;b.textContent=approved(j)?'Print approved report':'Print saved report';b.onclick=e=>{e.preventDefault();e.stopPropagation();printSaved(id)};card.querySelector(':scope > summary,:scope > header')?.append(b)});const bar=document.querySelector('.v49-desktop-user-actions');if(bar&&!bar.querySelector('[data-print-history1434]')&&canPrint()){const b=document.createElement('button');b.type='button';b.className='je-btn je-btn-secondary';b.dataset.printHistory1434='1';b.textContent='Print report';b.onclick=()=>choose(activeSubUserTab()?.userId||liveProfile.id);bar.append(b)}}
function restorePhone(){const panel=document.getElementById('document-editor105');panel?.classList.remove('phone-document1434');if(panel&&phonePlaceholder1434?.isConnected)documentWorkspace105.relocate(()=>{phonePlaceholder1434.replaceWith(panel);phonePlaceholder1434=null;});}
window.savedReports1434={canPrint,decorate,restorePhone,model,print:printSaved,choose,approved};
function ready(){const before=window.print,copy=window.copyReportToEditor105;function route(other){const active=document.querySelector('.tab-content.active')?.id;if(active==='sub-users-workspace')return choose(activeSubUserTab()?.userId||liveProfile.id);if(active==='user-entry-review'){const id=document.querySelector('#user-entry-review [data-record-key^="journal:"][open]')?.dataset.recordKey?.slice(8);return id?printSaved(id):choose()}return other()};window.print=()=>route(before);window.copyReportToEditor105=()=>route(copy);const open=window.openPrintDialog;window.openPrintDialog=()=>document.querySelector('#user-entry-review.active')?window.print():open();let queued=false;new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;decorate()})}).observe(document.body,{childList:true,subtree:true});window.addEventListener('page113',decorate);decorate()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
})();
;
/* scripts/personal-journal1437.js */
/* Desktop personal workspaces share the live journal editor and its calculator.
   The existing staff review pipeline remains the only route to ledger posting. */
(()=>{'use strict';
const $=id=>document.getElementById(id),esc=v=>escapeHtml(String(v??'')),desktop=()=>document.documentElement.dataset.device132!=='phone';
const completed=j=>['posted','reviewed','approved','approved_applied','approved_posted'].includes(j.status);
const editable=j=>['draft','returned'].includes(j.status);
const states=new Map(),drafts=new Map(),historyExtra=new Map();
let card,anchor,scope='',scopeActor='',scopeClient=null,mainSnapshot=null,restoring=false,busy=false,rendering=false;
const user=id=>availableSubUsers().find(u=>String(u.id)===String(id))||(liveProfile?.id===id?liveProfile:null);
let memoryClient=null;
const key=id=>{if(memoryClient!==ojmDb){states.clear();drafts.clear();historyExtra.clear();memoryClient=ojmDb}return String(liveProfile?.id||'')+':'+id;};
const tabs=['home','review','journal','summary','history','reports','ledger'];
const tabKey=id=>'ojm-personal-tab1437:'+key(id);
const state=id=>{const k=key(id);if(!states.has(k)){let tab='home';try{const saved=localStorage.getItem(tabKey(id));if(tabs.includes(saved))tab=saved}catch{}states.set(k,{tab,month:wsPeriod[id]||appLocalDate().slice(0,7),year:String(new Date().getFullYear()),historyMonth:'',search:''})}return states.get(k)};
const entrySetting=id=>subUserPermission(user(id)).workspace_entry_mode240;
const preferredMode=id=>{try{const saved=localStorage.getItem('ojm-entry-mode243:'+key(id));if(['single','double'].includes(saved))return saved}catch{}return entrySetting(id)==='cashbook'?'single':'double'};
const cashbook=id=>preferredMode(id)==='single';
function chooseMode(mode){if(!scope||!['single','double'].includes(mode))return;try{localStorage.setItem('ojm-entry-mode243:'+key(scope),mode)}catch{}remember();updatePanels(scope);label();}
const journals=id=>(reviewStaffJournals||[]).filter(j=>String(j.owner_id)===String(id));
function allowed(a,id=scope){const u=user(id);if(!a||!u||a.isPosting===false||a.active===false||a.is_active===false)return false;const r=workspaceRules(u);return [...r.fundIds,...r.entryIds,r.counterpart].includes(String(a.id));}
function readDraft(id){
 const k=key(id);if(drafts.has(k))return drafts.get(k);
 try{const d=JSON.parse(localStorage.getItem('ojm-personal-journal1437:'+(window.accountingReset143108?.suffix()||'')+k));if(d){drafts.set(k,d);return d}}catch{}
 if(window.accountingReset143108?.enabled())return null;
 const edits=Object.values(workspaceRowEdits[id]||{}),pending=workspacePendingRows[id]||[],old=[...edits,...pending];
 if(!old.length)return null;
 const rules=workspaceRules(user(id));
 const d={mode:'single',multiple:true,date:old[0].transaction_date,memo:old[0].memo||'',rows:[],single:old.map(r=>({date:r.transaction_date,direction:r.direction||'out',source:r.fund_account_id||rules.fundIds[0]||'',affected:r.direction==='in'&&r.account_id===r.fund_account_id?rules.counterpart:(r.selected_account_id||r.account_id||''),amount:String(r.amount||''),memo:r.memo||''})),editIds:edits.map(r=>r.id||r.key),requestKey:'pj-'+crypto.randomUUID()};
 try{localStorage.setItem('ojm-personal-journal1437:'+(window.accountingReset143108?.suffix()||'')+k,JSON.stringify(d));drafts.set(k,d);workspacePendingRows[id]=[];workspaceRowEdits[id]={};window.drafts1427?.flush()}catch{showCenterStatus('Your earlier unfinished rows could not be migrated to the device draft. Free some storage before continuing.',true)}
 return d;
}
function remember(){if(!scope||restoring||scopeActor!==liveProfile?.id||scopeClient!==ojmDb)return;const d=capture(),draftKey=scopeActor+':'+scope;drafts.set(draftKey,d);try{localStorage.setItem('ojm-personal-journal1437:'+(window.accountingReset143108?.suffix()||'')+draftKey,JSON.stringify(d))}catch{showCenterStatus('The device draft could not be stored. Save your entry before leaving.',true)}}
function capture(){return {...snapshotJournal69(),memo:$('jeGeneralMemo').value,date:$('jeTransDate').value,multiple:$('jeMultipleDates').checked,mode:entry1430.mode,single:entry1430.read(),retained14232:entry1430.retained,editing:JournalModule.editingEntryId,pendingLines:JournalModule.pendingLines,editIds:card._editIds1437||[],requestKey:card._requestKey1437||'pj-'+crypto.randomUUID()}}
function restore(d){restoring=true;try{
 const today=appLocalDate();
 entry1430.restore('double',[]);$('jeLinesBody').replaceChildren();
 $('jeGeneralMemo').value=d?.memo||'';$('jeTransDate').value=d?.date||today;$('jeMultipleDates').checked=!!d?.multiple;
 document.body.classList.toggle('je-multi-date',!!d?.multiple);
 restoreJournal69(d?.rows?.length?d:{rows:[{},{}],owner:'',journal:'',local:false});
 // The legacy row restorer defaults to today; retain the saved receipt date.
 $('jeTransDate').value=d?.date||today;window.datePicker104?.refresh($('jeTransDate'));
 JournalModule.editingEntryId=d?.editing||null;JournalModule.pendingLines=d?.pendingLines||[];
 card._editIds1437=d?.editIds||[];card._requestKey1437=d?.requestKey||'pj-'+crypto.randomUUID();
 entry1430.restore(d?.mode||(scope?preferredMode(scope):'single'),d?.single||[],d?.retained14232);window.JournalFX14383?.restore(d?.fxRates||{});calculateJournalBalance();
 window.dropdown1434?.enhance(card);if(!d)window.JournalUndo143103?.reset();
}finally{restoring=false;if(busy)card.querySelectorAll('input,select,textarea,button').forEach(n=>{if(!n.disabled){n.dataset.pendingSaveDisabled1437='1';n.disabled=true}})}}
function detach(){if(!scope)return;remember();const sameActor=scopeActor===liveProfile?.id&&scopeClient===ojmDb;scope='';scopeActor='';scopeClient=null;card.removeAttribute('data-personal-owner1437');anchor.after(card);card.querySelectorAll('[data-personal-disabled1437]').forEach(n=>{n.disabled=false;delete n.dataset.personalDisabled1437});restore(sameActor?mainSnapshot:null);mainSnapshot=null;window.JournalFX14383?.refreshKind?.();label();}
function mount(id){const host=$('personalEditor1437');if(!host)return;if(scope===id&&scopeActor===liveProfile?.id&&scopeClient===ojmDb){if(card.parentElement!==host)host.append(card);return}
 detach();mainSnapshot=capture();scope=id;scopeActor=liveProfile?.id||'';scopeClient=ojmDb;card.dataset.personalOwner1437=id;host.append(card);window.JournalFX14383?.refreshKind?.();document.getElementById('journalIdAction335')?.remove();restore(readDraft(id));card.hidden=false;card.querySelectorAll('input,select,textarea').forEach(n=>{if(!access113.can('sub-users-workspace','edit')&&!n.disabled){n.dataset.personalDisabled1437='1';n.disabled=true}});label();}
function label(){if(!card)return;const button=$('btnPostJournal'),sub=card.querySelector('.je-subtitle');
 refreshJournalPostAccess();
 if(scope){button.textContent=card._editIds1437?.length?'Save Changes':'Post Entry';sub.textContent='Save to this personal journal, then submit for review.';$('jeNextIdDisplay').textContent=localWorkspaceEntryPreview(user(scope));}
 else{sub.textContent='Currency follows the selected account.';button.textContent=JournalModule.editingEntryId?'Update Entry':'Post Entry';updateNextEntryIdDisplay()}
}
function rowsFor(id){const s=state(id);return journals(id).filter(j=>(j.status==='draft'||j.status==='returned'&&j.id===s.correction)).flatMap(j=>(j.lines||[]).filter(l=>!l.voided_at&&l.status!=='voided').map(l=>({...l,batch_status:j.status})));}
function groupsFor(id){return StaffJournalView.activeGroups(rowsFor(id),state(id).entryAscending);}
function entryColumn(id){
 const asc=state(id).entryAscending;
 return `<th aria-sort="${asc?'ascending':'descending'}"><button type="button" data-entry-sort aria-label="Sort by Entry ID, ${asc?'highest':'lowest'} first">Entry ID ${asc?'↑':'↓'}</button></th>`;
}
function amount(v){return formatAppNumber(Number(v)||0)}
function journalDisplay(group){
 const first=group[0],snapshot=StaffJournalView.validSnapshot(group);
 if(snapshot&&Array.isArray(snapshot.rows)&&snapshot.rows.some(r=>r.account)&&!group.some(wsIsCollection)){
  const rows=(snapshot.rows||[]).filter(r=>snapshot.allocatedReceipt||!snapshot.multiple||r.date===first.transaction_date);
  return rows.filter(r=>r.account).map(r=>{const a=getSelectedAccountInfo(r.account),dr=parseAppNumber(r.dr||'0'),cr=parseAppNumber(Object.values(r.credits||{}).find(v=>parseAppNumber(v)>0)||'0');return {displayAccount:a?.name||r.account,currency_code:a?.currency,amount:dr||cr,side:dr?'debit':'credit',memo:r.memo||(snapshot.receiptEditor341 || snapshot.mode==='single'?'':snapshot.memo)}});
 }
 return [...doubleEntryLines({lines:group}),...group.filter(wsIsCollection).map(l=>({...l,side:'collection',displayAccount:workspaceAccountName(l.fund_account_id)}))];
}
function activeHtml(id){if(cashbook(id))return cashbookHtml240(id);const groups=groupsFor(id),can=access113.can('sub-users-workspace','edit');
 return `<section class="personal-active1437 je-card"><header><h3>Active Journal</h3></header>${state(id).correction?`<div class="personal-correction14349" role="status"><div><strong>Returned report — correction in progress</strong><p>Save your changes, then finish to submit this report again.</p></div><div class="transaction-review-actions"><button type="button" class="je-btn je-btn-secondary" onclick="personalJournal1437.endCorrection(${esc(JSON.stringify(id))})">Cancel</button><button type="button" class="je-btn je-btn-danger" onclick="submitWorkspaceForReview(${esc(JSON.stringify(id))})">Finish</button></div></div>`:''}<div class="table-container"><table class="je-table clustered-journal-table"><thead><tr><th>Date</th>${entryColumn(id)}<th>Account</th><th>Line memo</th><th>Debit</th><th>Credit</th></tr></thead><tbody>${groups.map(group=>{
 const first=group[0],display=journalDisplay(group),saved=first.editor_snapshot1437,span=display.length;
 const receipt=saved?.receiptEditor341 || saved?.mode==='single', batchMemo=String(saved?.memo||'').trim();
 const heading=receipt && group.some(l=>l.memo?.trim() && l.memo.trim()!==batchMemo) ? '' : batchMemo;
 const memos=display.map(l=>({memo:receipt ? (heading && String(l.memo||'').trim()===heading?'':l.memo||'') : l.memo||first.memo}));
 const entryDescription=window.JournalDescription225?.plan(memos,heading),general=entryDescription?.shared??heading;
 const actions=`<div class="transaction-review-actions" hidden><button class="je-btn je-btn-secondary" data-edit-personal="${esc(first.id)}" ${can?'':'disabled'}>Edit</button><button class="je-btn je-btn-danger" data-void-personal="${esc(first.id)}" ${can?'':'disabled'}>Void</button></div>`;
 return (general?`<tr data-entry-id="${esc(first.id)}" class="journal-description14281 cluster-row-start"><td colspan="6" class="general-description14281">${journalMemoHtml143187(general)}</td></tr>`:'')+display.map((l,i)=>`<tr data-entry-id="${esc(first.id)}" data-created-at="${esc(first.created_at||first.transaction_date)}" class="${i===0&&!general?'cluster-row-start':'cluster-row-cont'} ${i===display.length-1?'cluster-row-end':''}">${i===0?`<td rowspan="${span}">${esc(formatAppDate(first.transaction_date))}</td><td rowspan="${span}"><div class="entry-id-stack"><span>${esc(first.workspace_entry_no||'Entry')}</span>${actions}</div></td>`:''}<td><span class="currency-symbol-badge" title="${esc(l.currency_code)}">${esc(currencySymbolV6(l.currency_code))}</span> ${esc(l.displayAccount)}</td><td class="personal-memo267">${journalMemoHtml143187(entryDescription?entryDescription.lines[i]:memos[i].memo)}${l.side==='collection'?'<small>Reported collection: '+esc(amount(l.amount))+'</small>':''}</td><td class="num">${l.side==='debit'?esc(amount(l.amount)):'—'}</td><td class="num">${l.side==='credit'?esc(amount(l.amount)):'—'}</td></tr>`).join('');
 }).join('')||'<tr><td colspan="6" class="period-empty">No editable entries.</td></tr>'}</tbody></table></div></section>`;
}
// Filter fund movements after identifying the full receipt and its action target.
function cashbookHtml240(id){
 const rules=workspaceRules(user(id)),funds=rules.fundIds,s=state(id),can=access113.can('sub-users-workspace','edit');
 if(!funds.includes(s.cashbookFund240))s.cashbookFund240=funds[0]||'';
 const selected=s.cashbookFund240,groups=groupsFor(id),a=workspaceAccount(selected),currency=a?.currency||a?.currency_code||'';
 const picker=funds.length>1?`<select class="je-select" data-cashbook-fund240 aria-label="Active cashbook account">${funds.map(f=>`<option value="${esc(f)}" ${f===selected?'selected':''}>${esc(workspaceAccountName(f))}</option>`).join('')}</select>`:`<span>${esc(workspaceAccountName(selected))}</span>`;
 const movement=l=>{const value=Number(l.amount)||0,incoming=l.direction==='in';return l.fund_account_id===selected?{in:incoming?value:0,out:incoming?0:value,related:l.account_id}:{in:incoming?0:value,out:incoming?value:0,related:l.fund_account_id}};
 const visible=groups.map(group=>({first:group[0],lines:group.filter(l=>l.fund_account_id===selected||l.account_id===selected)})).filter(g=>g.lines.length);
 const totals=visible.flatMap(g=>g.lines).reduce((t,l)=>{const m=movement(l);t.in+=m.in;t.out+=m.out;return t},{in:0,out:0});
 return `<section class="personal-active1437 je-card cashbook240" data-currency-code="${esc(currency)}"><header><h3>Active Cashbook</h3>${picker}</header><div class="table-container"><table class="je-table clustered-journal-table"><thead><tr><th style="width:110px!important;min-width:110px!important;white-space:nowrap!important">Date</th>${entryColumn(id)}<th>Related account</th><th>Description / reference</th><th>Money In</th><th>Money Out</th></tr></thead><tbody>${visible.map(({first,lines})=>lines.map((l,i)=>{const m=movement(l);return `<tr data-entry-id="${esc(first.id)}" data-created-at="${esc(l.created_at||l.transaction_date)}" class="${i===0?'cluster-row-start':'cluster-row-cont'} ${i===lines.length-1?'cluster-row-end':''}">${i===0?`<td rowspan="${lines.length}" style="width:110px!important;min-width:110px!important;white-space:nowrap!important">${esc(formatAppDate(l.transaction_date))}</td><td rowspan="${lines.length}"><div class="entry-id-stack"><span>${esc(first.workspace_entry_no||'Entry')}</span><div class="transaction-review-actions" hidden><button class="je-btn je-btn-secondary" data-edit-personal="${esc(first.id)}" ${can?'':'disabled'}>Edit</button><button class="je-btn je-btn-danger" data-void-personal="${esc(first.id)}" ${can?'':'disabled'}>Void</button></div></div></td>`:''}<td>${esc(workspaceAccountName(m.related))}</td><td class="personal-memo267">${journalMemoHtml143187(l.memo||'')}${l.reference?'<small>'+journalMemoHtml143187(l.reference)+'</small>':''}</td><td class="num">${m.in?esc(amount(m.in)):'—'}</td><td class="num">${m.out?esc(amount(m.out)):'—'}</td></tr>`}).join('')).join('')||'<tr><td colspan="6" class="period-empty">No editable entries for this account.</td></tr>'}</tbody><tfoot><tr><th colspan="4">Total · ${esc(currency)}</th><td class="num">${esc(amount(totals.in))}</td><td class="num">${esc(amount(totals.out))}</td></tr></tfoot></table></div>${s.correction?`<div class="transaction-review-actions"><button class="je-btn je-btn-secondary" onclick="personalJournal1437.endCorrection(${esc(JSON.stringify(id))})">Cancel correction</button><button class="je-btn je-btn-emerald" onclick="submitWorkspaceForReview(${esc(JSON.stringify(id))})">Finish correction</button></div>`:''}</section>`;
}
function startStanding(id){
 const actor=liveProfile?.id,client=ojmDb,root=$('personalWorkspace1437');
 const current=()=>actor===liveProfile?.id&&client===ojmDb&&root===$('personalWorkspace1437')&&root?.dataset.owner===id&&state(id).tab==='home'&&$('sub-users-workspace')?.classList.contains('active');
 if(!current()||document.hidden)return;
 WorkingStanding379.open({actor,owner:id,client,current,cashier:String(subUserPermission(user(id))?.job_title||'').trim().toLowerCase()==='cashier',
  host:()=>root.querySelector('[data-standing379]'),date:formatAppDate,money:(n,c)=>amount(n)+' '+c,
  queue:()=>[...(window.offline14239?.queue()||[]).filter(j=>j.status!=='synced'),...(window.saveNotices14234?.staffPending(id)||[])].filter(j=>j.payload?.p_owner===id).map(j=>({...j.payload,savedAt:j.created||'',deviceStatus:j.status})),
  read:async()=>{const read=async()=>{const r=await client.rpc('workspace_standing379',{p_owner:id});if(r.error)throw r.error;return r.data};return window.offline14239?.freshReads?offline14239.freshReads(read):read()}
 });
}
window.addEventListener('standing-visible379',()=>{const root=$('personalWorkspace1437');if(root)startStanding(root.dataset.owner)});
window.addEventListener('save-state14234',()=>window.WorkingStanding379?.paint());
function homeHtml(id){
 return `<section class="personal-home1437"><div data-standing379></div><div class="personal-shortcuts1437">${[['journal','Post Entry','Record a transaction'],['summary','Summary','Funds and account totals'],['history','History','Completed reports']].map(([t,n,d])=>`<button data-personal-tab="${t}"><b>${n}</b><span>${d}</span></button>`).join('')}</div><h3>Recent entries</h3>${journals(id).flatMap(j=>(j.lines||[]).map(l=>({...l,status:j.status}))).sort(StaffJournalView.newestLine).slice(0,5).map(l=>`<div class="personal-recent1437"><span>${esc(formatAppDate(l.transaction_date))} · ${esc(l.memo)}<small>${esc(l.status)}</small></span><b>${esc(amount(l.amount))} ${esc(l.currency_code)}</b></div>`).join('')||'<p>No saved entries yet.</p>'}</section>`;
}
function historyCard(j){
 if(Object.hasOwn(j,'request_no'))return window.workspaceRecords1437.card(j);
 const rows=[...(j.lines||[])].sort(StaffJournalView.newestLine);
 return `<details class="final-record-card" data-record-key="journal:${esc(j.id)}" name="personal-history1437"><summary><span><strong>${esc(window.submissionHistoryIds.report(j)||'REPORT-'+String(j.id).slice(-8))}</strong><small>${esc(String(j.period_start).slice(0,7))} · ${esc(j.status)}</small></span><span class="personal-record-count143105">${rows.length} entries</span><button class="je-btn je-btn-secondary" onclick="v56ToggleRecord(event)">View Book</button></summary><div class="final-record-content"><div class="table-container"><table class="je-table"><thead><tr><th>Entry ID</th><th>Date</th><th>Account</th><th>Description</th><th>Currency</th><th>Amount</th></tr></thead><tbody>${rows.map(l=>`<tr><td>${esc(window.submissionHistoryIds.entry(l)||'—')}</td><td>${esc(formatAppDate(l.transaction_date))}</td><td>${esc(lineAccountName(l))}</td><td>${esc(l.memo)}</td><td>${esc(l.currency_code)}</td><td class="num">${esc(amount(l.amount))}</td></tr>`).join('')}</tbody></table></div>${workspaceAccountSummary(rows)}${editable(j)?'':window.submissionReconciliation14345?.summary(j)||''}${window.v66ReviewMetadata?window.v66ReviewMetadata(j):''}</div></details>`;
}
function historyHtml(id){const s=state(id),all=[...journals(id).filter(j=>completed(j)),...(historyExtra.get(key(id))?.client===ojmDb?historyExtra.get(key(id)).rows:[]).filter(j=>!['submitted','returned','draft'].includes(j.status))];
 const date=j=>String(j.period_start||j.submitted_at||j.created_at||'');const years=[...new Set([String(new Date().getFullYear()),...all.map(j=>date(j).slice(0,4))])].filter(Boolean).sort().reverse();
 if(!s.historyPeriodPicked14341)s.historyPeriod14341=historyMonth14341.choose('personal:'+id,all.map(j=>date(j).slice(0,7)));const filtered=all.filter(j=>date(j).startsWith(s.historyPeriod14341)&&(!s.search||JSON.stringify(j).toLowerCase().includes(s.search.toLowerCase())||window.submissionHistoryIds.report(j).toLowerCase().includes(s.search.toLowerCase())||j.lines?.some(line=>window.submissionHistoryIds.entry(line).toLowerCase().includes(s.search.toLowerCase())))).sort(StaffJournalView.newestReport);
 const visible=filtered;
 return `<section class="personal-history1437"><header class="history-header14342"><h3>Submission History</h3><div class="archive-month-actions"><input type="search" class="je-input history-search14359" data-history-search aria-label="Search selected month" placeholder="Search this month" value="${esc(s.search)}"><label class="history-month14341"><input type="month" aria-label="History month" data-history-period14341 value="${esc(s.historyPeriod14341)}"></label></div></header><div class="period-summary-grid history-summary14360"><div class="period-summary-card"><span>Completed Reports</span><strong>${filtered.filter(j=>!editable(j)).length}</strong></div></div><div class="personal-history-list1437">${visible.map(j=>`<div data-history-record="${esc(j.id)}">${historyCard(j)}</div>`).join('')||'<p class="period-empty">No completed records match these filters.</p>'}</div></section>`;
}
// Compare source markup, not decorated DOM: icons must survive unrelated updates.
function paintPanel1437(panel,markup){if(!panel||panel._personalMarkup1437===markup)return;panel._personalMarkup1437=markup;panel.innerHTML=markup;panel.querySelectorAll('.personal-active1437 tbody').forEach(body=>window.JournalEntryMenu14387?.decorate(body,[],true));if(panel.matches('[data-personal-panel=history]'))historyMonth14341.expand(panel);window.savedReports1434?.decorate();window.headerIcons112?.decorate();}
function summaryRows14331(id){const selected=window.funds113?.selectedMonths(id)||[];return journals(id).filter(editable).flatMap(j=>(j.lines||[]).filter(l=>!l.voided_at&&l.status!=='voided'&&(!selected.length||selected.includes(String(l.transaction_date).slice(0,7)))))}
function reviewHtml(id){
 const s=state(id),items=[...(s.reviewJournals||journals(id)),...(s.reviewAdjustments||[])].filter(j=>['submitted','returned'].includes(j.status)).sort(StaffJournalView.newestReport);
 return '<h3>Review</h3>'+items.map(j=>workspaceRecords1437.card(j)).join('')+
  (s.reviewMessage?'<p role="status">'+esc(s.reviewMessage)+'</p>':items.length?'':'<p class="period-empty">No submissions are awaiting review or returned for correction. Drafts are in Journal. Completed submissions are in History.</p>');
}
function updatePanels(id){const root=$('personalWorkspace1437');if(!root||root.dataset.owner!==id)return;const tab=state(id).tab;if(tab==='home'){paintPanel1437(root.querySelector('[data-personal-panel=home]'),homeHtml(id));startStanding(id)}if(tab==='review')paintPanel1437(root.querySelector('[data-personal-panel=review]'),reviewHtml(id));if(tab==='journal')paintPanel1437(root.querySelector('#personalActive1437'),activeHtml(id));if(tab==='summary')paintPanel1437(root.querySelector('#personalTotals1437'),workspaceAccountSummary(summaryRows14331(id)));if(tab==='history')paintPanel1437(root.querySelector('[data-personal-panel=history]'),historyHtml(id));window.dropdown1434?.enhance(root.querySelector('[data-personal-panel="'+tab+'"]')||root);}
function show(id,tab){const actor=liveProfile?.id,client=ojmDb;const root=$('personalWorkspace1437');if(!root||root.dataset.owner!==id||!tabs.includes(tab))return;state(id).tab=tab;try{localStorage.setItem(tabKey(id),tab)}catch{}
 if(tab!=='home')WorkingStanding379.close();
 if(tab==='review'){
  const s=state(id),request=Symbol();s.reviewRequest=request;s.reviewMessage='Loading submissions…';
  Promise.all([client.from('staff_journals').select('*,lines:staff_journal_lines(*)').eq('owner_id',id).in('status',['submitted','returned']).order('period_start',{ascending:false}),workspaceRecords1437.getAdjustments(id)]).then(([books,adjustments])=>{
   if(books.error)throw books.error;
   if(s.reviewRequest===request){s.reviewJournals=books.data;s.reviewAdjustments=adjustments;s.reviewMessage=''}
  }).catch(e=>{if(s.reviewRequest===request)s.reviewMessage='Review could not load completely. '+e.message}).finally(()=>{if(actor===liveProfile?.id&&client===ojmDb&&root===$('personalWorkspace1437')&&s.tab==='review')updatePanels(id)});
 }
 root.closest('.v49-desktop-workspace')?.classList.toggle('ledger-view14281',tab==='ledger');
 if(tab==='journal')mount(id);else detach();
 root.querySelectorAll('[data-personal-panel]').forEach(n=>n.hidden=n.dataset.personalPanel!==tab);
 document.querySelectorAll('#personalWorkspace1437 .personal-tabs1437 [data-personal-tab],#sub-users-workspace>.personal-tabs1437 [data-personal-tab]').forEach(b=>{const selected=b.dataset.personalTab===tab;b.classList.toggle('active',selected);b.setAttribute('aria-selected',String(selected))});
 updatePanels(id);if(tab==='ledger')window.AssignedLedger14281?.mount(root.querySelector('[data-personal-panel=ledger]'),id);
 if(tab==='reports')window.reportHistory1443?.render(id,root.querySelector('[data-personal-panel=reports]'));
 if(tab==='history')window.workspaceRecords1437.getAdjustments(id).then(rows=>{if(actor!==liveProfile?.id||client!==ojmDb)return;historyExtra.set(key(id),{client,rows});if($('personalWorkspace1437')===root&&root.dataset.owner===id)paintPanel1437(root.querySelector('[data-personal-panel=history]'),historyHtml(id))}).catch(e=>{if(actor===liveProfile?.id&&client===ojmDb&&$('personalWorkspace1437')===root)showCenterStatus('History could not load: '+e.message,true)});
}
function installDesktop(){if(!desktop()||!$('sub-users-workspace')?.classList.contains('active'))return;const id=String(activeSubUserTab()?.userId||''),u=user(id),shell=$('subUserWorkspacePanel')?.querySelector('.v49-desktop-workspace');if(!id||!u||!shell)return;
 const existing=shell.querySelector('#personalWorkspace1437');if(existing?.dataset.owner===id){updatePanels(id);return}if(shell.dataset.workspaceOwner252!==id)return;if(existing){detach();existing.remove();}
 const main=shell.querySelector('main');if(!main)return;
 shell.querySelectorAll('[onclick*="openWorkspaceReview"]').forEach(b=>{if(b.getAttribute('onclick').includes("'history'"))b.remove()});
 const accounts=main.querySelector('.v49-desktop-accounts'),funds=main.querySelector('.fund-summary113');
 main.innerHTML=`<div id="personalWorkspace1437" data-owner="${esc(id)}"><nav class="personal-tabs1437" role="tablist" aria-label="Personal account sections">${[['home','Home'],['journal','Journal'],['summary','Summary'],['history','History'],['ledger','Ledger']].map(([t,n])=>`<button type="button" role="tab" data-personal-tab="${t}">${n}</button>`).join('')}</nav><section data-personal-panel="home"></section><section data-personal-panel="review" hidden></section><section data-personal-panel="journal" hidden><div id="personalEditor1437"></div><div id="personalActive1437"></div></section><section data-personal-panel="summary" hidden><div id="personalFunds1437"></div><section class="personal-totals1437"><header><h3>Account Totals</h3><span>Draft and returned entries · selected summary period</span></header><div id="personalTotals1437"></div></section></section><section data-personal-panel="history" hidden></section><section data-personal-panel="reports" hidden></section><section data-personal-panel="ledger" hidden></section></div>`;
 const fundHost=$('personalFunds1437');if(funds)fundHost.append(funds);if(accounts)fundHost.append(accounts);
 updatePanels(id);show(id,state(id).tab);
 const root=$('personalWorkspace1437');root.addEventListener('summary-period14331',()=>paintPanel1437(root.querySelector('#personalTotals1437'),workspaceAccountSummary(summaryRows14331(id))));root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-entry-sort')){state(id).entryAscending=!state(id).entryAscending;updatePanels(id);return}if(b.dataset.personalTab)show(id,b.dataset.personalTab);if(b.dataset.editPersonal)edit(id,b.dataset.editPersonal);if(b.dataset.voidPersonal)voidGroup(id,b.dataset.voidPersonal);});
 root.addEventListener('change',e=>{const n=e.target;if(n.matches('[data-cashbook-fund240]')){state(id).cashbookFund240=n.value;updatePanels(id)}if(n.matches('[data-personal-month]')){state(id).month=n.value;wsPeriod[id]=n.value;updatePanels(id)}if(n.matches('[data-history-period14341]')&&/^\d{4}-(0[1-9]|1[0-2])$/.test(n.value)){const s=state(id);s.historyPeriod14341=n.value;s.historyPeriodPicked14341=true;paintPanel1437(root.querySelector('[data-personal-panel=history]'),historyHtml(id))}});
 root.addEventListener('input',e=>{if(!e.target.matches('[data-history-search]'))return;const s=state(id),pos=e.target.selectionStart;s.search=e.target.value;paintPanel1437(root.querySelector('[data-personal-panel=history]'),historyHtml(id));const n=root.querySelector('[data-history-search]');n.replaceWith(e.target);e.target.focus();e.target.setSelectionRange(pos,pos)});
 window.funds113?.refresh();
}
function findGroup(id,lineId){return groupsFor(id).find(g=>g.some(l=>l.id===lineId))}
async function edit(id,lineId){const actor=liveProfile?.id,client=ojmDb;if(!access113.can('sub-users-workspace','edit'))return;const group=findGroup(id,lineId);if(!group)return;const unfinished=scope===id?capture():readDraft(id);if(unfinished?.memo?.trim()&&!await ui117.confirm('Replace the unfinished entry with this saved entry for editing?'))return;if(actor!==liveProfile?.id||client!==ojmDb||!access113.can('sub-users-workspace','edit'))return;show(id,'journal');const first=group[0];let d=cashbook(id)&&group.length===1?null:StaffJournalView.validSnapshot(group);
 if(!d){const single=group.map(l=>({direction:l.direction||'out',source:l.fund_account_id,affected:l.direction==='in'&&l.account_id===l.fund_account_id?workspaceRules(user(id)).counterpart:l.account_id,amount:String(l.amount),memo:l.memo,date:l.transaction_date}));d={mode:'single',memo:first.memo,date:first.transaction_date,single,rows:[],fxRates:Object.fromEntries(group.filter(l=>l.fx_rate_lak).map(l=>[l.currency_code,l.fx_rate_lak]))};}
 if(d.multiple&&!d.allocatedReceipt)d={...d,rows:(d.rows||[]).filter(r=>r.date===first.transaction_date),single:(d.single||[]).filter(r=>r.date===first.transaction_date)};
 restore({...d,owner:'',journal:'',local:false,editing:null,editIds:group.map(l=>l.id),requestKey:'pj-'+crypto.randomUUID()});label();remember();card.scrollIntoView({block:'start',behavior:'smooth'});
}
async function voidGroup(id,lineId){const actor=liveProfile?.id,client=ojmDb;const group=findGroup(id,lineId);if(!group||!access113.can('sub-users-workspace','edit')||!access113.can('sub-users-workspace','void'))return;const reason=await ui117.prompt('Reason for voiding this personal journal entry:');if(!reason?.trim()||actor!==liveProfile?.id||client!==ojmDb||!access113.can('sub-users-workspace','void'))return;const r=await client.rpc('void_staff_editor1437',{p_owner:id,p_ids:group.map(l=>l.id),p_reason:reason.trim()});if(actor!==liveProfile?.id||client!==ojmDb)return;if(r.error)return showCenterStatus(r.error.message,true);await loadStaffJournalsForReview();if(actor!==liveProfile?.id||client!==ojmDb)return;showCenterStatus('Personal journal entry voided.')}
function prepareItems(id){if(entry1430.retained)throw Error('Switch to Double Entry to review and post these retained journal lines.');const u=user(id),rules=workspaceRules(u),memo=$('jeGeneralMemo').value.trim();if(!memo)throw Error('Add the General Description / Memo.');
 const current=collectLiveJournalGroups();if(current.errors.length||current.differences.length)throw Error(current.errors[0]||'Each date and currency must balance.');
 const items=[];const add=(direction,fund,account,value,date,description)=>{
  if(!rules.directions.includes(direction))throw Error(direction==='in'?'Money In is not enabled for this user.':'Money Out is not enabled for this user.');
  if(!rules.fundIds.includes(fund))throw Error('Choose one of this user’s assigned fund accounts.');
  if(!rules.entryIds.includes(account)||fund===account)throw Error('Choose a different category account assigned to this user.');
  const existingId=card?._editIds1437?.[items.length],existing=existingId?rowsFor(id).find(l=>l.id===existingId):null;
  items.push({direction,fund,account,fx_rate_lak:window.JournalFX14383?.rate(AccountingStore.accounts.find(a=>a.id===fund)?.currency),amount:value,date,memo:description||memo,reference:existing?.reference||'',kind:direction==='in'?'collection':'payment'});
 };
 if(entry1430.mode==='single'){
  for(const r of entry1430.read()){if(!r.affected&&!r.amount&&!r.memo)continue;const n=parseAppNumber(r.amount);if(!Number.isFinite(n)||!(n>0))throw Error('Enter a positive amount.');add(r.direction,r.source,r.affected,n,$('jeMultipleDates').checked?r.date:$('jeTransDate').value,r.memo||memo)}
 }else{
  for(const [date,g] of Object.entries(current.grouped)){
   for(const currency of [...new Set(g.lines.map(l=>l.currency))]){
    const dr=g.lines.filter(l=>l.currency===currency&&Number(l.debit)>0).map(l=>({...l,left:Number(l.debit)}));
    const cr=g.lines.filter(l=>l.currency===currency&&Number(l.credit)>0).map(l=>({...l,left:Number(l.credit)}));
    // Match assigned fund payments and receipts to their selected categories.
    for(const d of dr)for(const c of cr){if(d.left<0.00000001||c.left<0.00000001)continue;
     const outgoing=rules.fundIds.includes(c.account.id)&&rules.entryIds.includes(d.account.id)&&rules.directions.includes('out');
     const incoming=rules.fundIds.includes(d.account.id)&&rules.entryIds.includes(c.account.id)&&rules.directions.includes('in');
     if(!outgoing&&!incoming)continue;const value=Math.min(d.left,c.left);
     add(outgoing?'out':'in',outgoing?c.account.id:d.account.id,outgoing?d.account.id:c.account.id,value,date,[d.memo,c.memo].filter((x,i,a)=>x&&a.indexOf(x)===i).join(' · ')||memo);d.left-=value;c.left-=value;
    }
    if(dr.some(l=>l.left>0.00000001)||cr.some(l=>l.left>0.00000001))throw Error('These lines use accounts or directions outside this user’s assigned funds and entry permissions.');
   }
  }
 }
 if(!items.length)throw Error('Enter at least one complete transaction.');return items;
}
async function save(){const invalid=card?.querySelector('.account-search1428:invalid');if(invalid){invalid.focus();invalid.reportValidity();return;}if(!scope||busy)return;const id=scope,actor=liveProfile?.id,client=ojmDb,draftKey=key(id);let frozen=[],confirmed=false;if(!access113.can('sub-users-workspace','edit'))return showCenterStatus('Editing is not enabled for this workspace.',true);
 try{if(entry1430.mode==='single')entry1430.sync();const items=prepareItems(id);remember();const snapshot={...capture(),workspace_entry_mode240:entry1430.mode==='single'?'cashbook':'double',components1437:items,...(card._editIds1437?.length>1?{groupedReceipt:true}:{}),correction_journal14347:state(id).correction||null},requestKey=card._requestKey1437;busy=true;frozen=[...card.querySelectorAll('input,select,textarea,button')].map(n=>[n,n.disabled]);frozen.forEach(([n])=>n.disabled=true);
 const r=await window.staffSave14228({p_owner:id,p_key:requestKey,p_items:items,p_snapshot:snapshot,p_edit_ids:card._editIds1437||[]});if(r.error)throw Error(r.error.message+(r.error.code==='PGRST202'?' — run setup/INSTALL-DESKTOP-JOURNAL-v142.17.sql once.':''));
 confirmed=r.queued?'device':true;if(actor!==liveProfile?.id||client!==ojmDb)return;const cleared={mode:snapshot.mode,date:snapshot.date,multiple:snapshot.multiple,rows:[],single:[],memo:'',editIds:[],requestKey:'pj-'+crypto.randomUUID()};drafts.set(draftKey,cleared);localStorage.setItem('ojm-personal-journal1437:'+(window.accountingReset143108?.suffix()||'')+draftKey,JSON.stringify(cleared));if(scope===id&&actor===liveProfile?.id&&client===ojmDb)restore(cleared);if(actor!==liveProfile?.id)return;state(id).month=items[0].date.slice(0,7);wsPeriod[id]=state(id).month;
 if(r.queued)showCenterStatus('Saved on this device. Your entry will sync when connected.');else void loadStaffJournalsForReview().catch(e=>{if(actor===liveProfile?.id&&client===ojmDb)showCenterStatus('Entry saved. Refresh History to load the updated records. '+e.message,true)});
 }catch(e){if(actor!==liveProfile?.id||client!==ojmDb)return;showCenterStatus((confirmed==='device'?'Entry saved on this device; open Connection & sync to review it. ':confirmed?'Entry saved, but the local update or History refresh failed. Do not create it again. Refresh History. ': 'Saving was not confirmed. Your draft is kept; check History before retrying. ')+e.message,true)}finally{frozen.forEach(([n,disabled])=>{if(n.isConnected&&!n.hasAttribute('data-personal-disabled1437'))n.disabled=disabled});busy=false;card.querySelectorAll('[data-pending-save-disabled1437]').forEach(n=>{if(!n.hasAttribute('data-personal-disabled1437'))n.disabled=false;delete n.dataset.pendingSaveDisabled1437});if(scope&&scopeActor===liveProfile?.id&&scopeClient===ojmDb){calculateJournalBalance();label()}}
}
function ready(){card=$('journalEntry98');if(!card||!window.entry1430)return;anchor=document.createComment('Main journal editor position');card.before(anchor);
 const render=window.renderSubUserWorkspace;window.renderSubUserWorkspace=function(...args){if(rendering)return;rendering=true;try{if(scope)detach();const out=render.apply(this,args);installDesktop();return out}finally{rendering=false}};
 const switchPage=window.switchTab;window.switchTab=function(...args){if(scope)detach();const out=switchPage.apply(this,args);if(args[0]==='sub-users-workspace')installDesktop();return out};
 const post=window.submitJournalEntry;window.submitJournalEntry=function(...args){return scope?save():post.apply(this,args)};
 const clear=window.clearJournalEntry;window.clearJournalEntry=function(...args){if(!scope)return clear.apply(this,args);restore({mode:entry1430.mode,date:$('jeTransDate').value,rows:[],single:[],memo:''});remember();label()};
 const openReview=window.openWorkspaceReview;window.openWorkspaceReview=function(id,mode,...args){if(desktop()&&mode!=='history'&&$('personalWorkspace1437')?.dataset.owner===String(id))return show(String(id),'review');if(desktop()&&mode==='history'&&$('personalWorkspace1437')?.dataset.owner===String(id))return show(String(id),'history');return openReview.call(this,id,mode,...args)};
 const submissions=new Set();
 window.submitWorkspaceForReview=async function(id){
   const actor=liveProfile?.id,client=ojmDb,current=()=>actor===liveProfile?.id&&client===ojmDb;
   if(!actor||!client)return;
   const action=id===actor?'sub-users-workspace':'user-entry-review';
   if(!access113.can(action,'edit'))return showCenterStatus('Submission is not enabled for this workspace.',true);
   const token=key(id);if(submissions.has(token))return;
   const hasUnfinished=()=>{const d=scope===id?capture():readDraft(id);return d&&(d.memo?.trim()||d.rows?.some(r=>r.account||r.dr||Object.values(r.credits||{}).some(Boolean))||d.single?.some(r=>Number(String(r.amount||'').replaceAll(',',''))>0))};
   const blocked=()=>window.offline14239?.pendingOwner(id)||busy||hasUnfinished();
   if(blocked())return showCenterStatus('Post or reset unfinished entries and sync pending entries before submitting.',true);
   const s=state(id),correction=s.correction;submissions.add(token);
   try{
     // Submission is an explicit online action. Use the authorized complete
     // report inbox, not the potentially stale startup/period display snapshot.
     const read=()=>client.rpc('review_inbox14229');
     const result=await (window.offline14239?.freshReads?offline14239.freshReads(read):read());
     if(!current()||s.correction!==correction)return;
     if(result.error)throw Error(result.error.message);
     if(!Array.isArray(result.data))throw Error('The complete report data could not be read. Refresh and retry.');
     if(blocked())return showCenterStatus('Post or reset unfinished entries and sync pending entries before submitting.',true);
     const batches=result.data.filter(j=>String(j.owner_id)===String(id)&&(correction?j.status==='returned'&&j.id===correction:j.status==='draft'))
       .map(j=>({...j,lines:(j.lines||[]).filter(l=>!l.voided_at&&l.status!=='voided'&&!l.journal_entry_id)}))
       .filter(j=>j.lines.length).sort((a,b)=>String(b.period_start).localeCompare(String(a.period_start)));
     if(!batches.length)return showCenterStatus('There are no unsubmitted saved entries ready for review.');
     if(await Reports14253.submit(batches)){if(!current())return;s.correction=null;await loadStaffJournalsForReview();if(current())showCenterStatus('Submitted for review.')}
   }catch(e){if(current())showCenterStatus(e.message,true)}finally{submissions.delete(token)}
 };
 const logout=window.logoutDemoUser;window.logoutDemoUser=function(...args){detach();return logout.apply(this,args)};
 for(const type of ['input','change'])card.addEventListener(type,()=>{if(scope&&!restoring){card._requestKey1437='pj-'+crypto.randomUUID();remember();label()}});
 window.addEventListener('staff-retried14234',e=>{const d=e.detail;if(d.actor!==liveProfile?.id)return;const k=key(d.owner),saved=drafts.get(k);if(saved?.requestKey===d.key){drafts.delete(k);if(scope===d.owner&&card._requestKey1437===d.key){restore(null);remember();label()}}});
 window.addEventListener('pagehide',remember);window.addEventListener('resize',()=>{if(!desktop())detach();else if($('sub-users-workspace')?.classList.contains('active'))installDesktop()});
 let queued=false;new MutationObserver(records=>{if(queued||!records.some(r=>r.target.closest?.('.fund-result113')))return;queued=true;requestAnimationFrame(()=>{queued=false;const root=$('personalWorkspace1437');if(root&&state(root.dataset.owner).tab==='home')updatePanels(root.dataset.owner)})}).observe(document.body,{subtree:true,childList:true});
 installDesktop();
}
function openCorrection(journalId){const j=(reviewStaffJournals||[]).find(x=>x.id===journalId);if(!j||j.status!=='returned'||!access113.can('sub-users-workspace','edit'))return false;const id=String(j.owner_id);if(!Organization14229.mayOpen(id))return false;document.getElementById('finalRecordsOverlay')?.remove();document.getElementById('returnedBookOverlay')?.remove();openWorkspaceUser(id);installDesktop();state(id).correction=journalId;state(id).tab='journal';updatePanels(id);show(id,'journal');document.getElementById('personalActive1437')?.scrollIntoView({block:'start'});return true;}
window.personalJournal1437={chooseMode,openCorrection,endCorrection(id){if(busy)return;const d=scope===id?capture():readDraft(id);if(d?.editIds?.some(lineId=>journals(id).find(j=>j.id===state(id).correction)?.lines?.some(l=>l.id===lineId))){restore(null);remember();}state(id).correction=null;updatePanels(id);show(id,'review')},correctionFor(id){return state(id).correction||null},get offersBothMethods(){return !!scope&&entrySetting(scope)==='both'},get cashbook(){return !!scope&&cashbook(scope)},get active(){return !!scope},get owner(){return scope},get rules(){return scope?workspaceRules(user(scope)):null},allowed,show,save,prepareItems,detach};
if(document.readyState==='loading')window.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();

/* scripts/todos1438.js */
/* Private to-do workflows. Never creates, pays, posts or changes a transaction. */
(()=>{'use strict';
 const $=id=>document.getElementById(id),esc=v=>escapeHtml(String(v??'')),state=()=>workflow136.state;
 const templates=[];let starterOwner='',starterClient=null,starterStatus='',starterBusy=null,starterReady=false,starterRetryAt=0;
 async function prepareStarters(force=false){
  const owner=liveProfile?.id,client=ojmDb;
  if(!owner||state().todoLoadedOwner14335!==owner||state().todoError||!window.access113?.can('transactions-recurring','edit')||window.offline14239?.offline())return;
  const same=starterOwner===owner&&starterClient===client;
  if(same&&(starterReady||starterBusy||!force&&Date.now()<starterRetryAt))return;
  const request={owner,client};starterOwner=owner;starterClient=client;starterBusy=request;starterReady=false;starterStatus='';
  const current=()=>liveProfile?.id===owner&&ojmDb===client&&starterBusy===request;
  try{const r=await client.rpc('prepare_todo_starters14335');if(!current())return;if(r.error)throw r.error;starterReady=true;starterRetryAt=0;await workflow136.loadTodos();}
  catch(e){if(current()){starterReady=false;starterRetryAt=Date.now()+30000;starterStatus=['PGRST202','42883'].includes(e.code)?'Run setup/INSTALL-EDITABLE-TODOS-v143.35.sql once, then refresh to add the four starter checklists and enable editing and deletion of completed steps.':'Starter checklists could not be prepared: '+e.message;}}
  finally{if(current()){starterBusy=null;render();}else if(starterBusy===request)starterBusy=null;}
 }

 const config=t=>({type:t.sequential?'sequential':'regular',repeat:'monthly',intervalHours:2,reminderEvery:0,windowStart:'08:00',windowEnd:'18:00',...(t.todo_config1438||{})});
 const localDate=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 const localInput=value=>{if(!value)return '';const d=new Date(value);return Number.isNaN(+d)?'':localDate(d)+'T'+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
 const format=value=>value?formatAppDate(value,true):'';
 const progress=t=>{const total=(t.steps||[]).length,done=(t.steps||[]).filter(s=>s.done).length;return {total,done,percent:total?Math.round(done/total*100):0,next:(t.steps||[]).find(s=>!s.done)?.text||''}};
 function nextOccurrence(value,c,now=new Date()){
  const original=new Date(value);if(Number.isNaN(+original))throw Error('Choose the first due date and time.');
  let next=new Date(original);
  if(c.repeat==='hours'){const ms=Number(c.intervalHours)*3600000;if(!Number.isFinite(ms)||!(ms>=3600000))throw Error('Choose a repeat interval of at least one hour.');next=new Date(+original+Math.max(1,Math.floor((+now-+original)/ms)+1)*ms);}
  else if(c.repeat==='monthly'){
   const day=Math.max(1,Math.min(31,Number(c.repeatDay)||original.getDate()));let months=Math.max(1,(now.getFullYear()-original.getFullYear())*12+now.getMonth()-original.getMonth());
   const at=m=>{const d=new Date(original);d.setDate(1);d.setMonth(d.getMonth()+m);d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));return d};next=at(months);if(next<=now)next=at(++months);
  }else{const days=c.repeat==='weekly'?7:1,elapsed=Math.floor((Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())-Date.UTC(original.getFullYear(),original.getMonth(),original.getDate()))/86400000);next.setDate(original.getDate()+Math.max(1,Math.floor(elapsed/days))*days);if(next<=now)next.setDate(next.getDate()+days)}
  return next.toISOString();
 }
 // One due reminder per time slot, inside the daily window. Missed slots are consolidated.
 function reminderSlot(t,now=new Date()){
  if(t.is_template1438||config(t).archived1443||!progress(t).next)return null;const c=config(t),start=new Date(c.reminderAt);if(!c.reminderAt||Number.isNaN(+start)||now<start)return null;
  const interval=Number(c.reminderEvery)||0;if(!interval)return start.toISOString();
  const minute=now.getHours()*60+now.getMinutes(),toMinute=s=>{const [h,m]=s.split(':').map(Number);return h*60+m};
  const lo=toMinute(c.windowStart||'08:00'),hi=toMinute(c.windowEnd||'18:00');if(minute<lo||minute>hi)return null;
  const day=new Date(now);day.setHours(0,lo,0,0);const base=Math.max(+day,+start),slot=base+Math.floor((+now-base)/(interval*60000))*interval*60000;
  return slot>=+start&&slot<=+now?new Date(slot).toISOString():null;
 }
 // Find the next configured time directly. Do not wake every 30 seconds to ask
 // whether a reminder is due. The existing device-timezone and daily-window rules stay.
 function nextReminder(t,now=new Date()){
  if(t.is_template1438||config(t).archived1443||!progress(t).next)return null;
  const c=config(t),start=new Date(c.reminderAt),interval=Number(c.reminderEvery)||0;
  if(!c.reminderAt||Number.isNaN(+start))return null;
  if(!interval)return start>now?+start:null;
  if(interval<0)return null;
  const minutes=value=>{const [h,m]=value.split(':').map(Number);return h*60+m;};
  const lo=minutes(c.windowStart||'08:00'),hi=minutes(c.windowEnd||'18:00');
  if(!Number.isFinite(lo)||!Number.isFinite(hi)||lo>hi)return null;
  const day=new Date(Math.max(+now,+start));day.setHours(0,0,0,0);
  const opening=new Date(day);opening.setMinutes(lo);
  const end=new Date(day);end.setMinutes(hi);
  const base=Math.max(+opening,+start),step=interval*60000;
  const next=base>now?base:base+(Math.floor((+now-base)/step)+1)*step;
  if(next<=end)return next;
  day.setDate(day.getDate()+1);day.setMinutes(lo);return +day;
 }
 function details(t){const p=progress(t),c=config(t);return `${p.done}/${p.total} completed · ${p.percent}%${p.next?' · Next: '+p.next:''}${c.dueAt?' · Due '+format(c.dueAt):t.due_date?' · Due '+formatAppDate(t.due_date):''}`;}
 function notices(){return state().todos.filter(t=>!!reminderSlot(t)).map(t=>({type:'To-do reminder',title:t.title,detail:details(t),target:'transactions-recurring',todoId:t.id}));}
 const busy=new Set();
 async function change(t,data){
  if(busy.has(t.id))return false;busy.add(t.id);const owner=liveProfile?.id,client=ojmDb,previous=structuredClone(t),updated=new Date().toISOString();
  // Show the result immediately; confirmation still uses the server revision.
  Object.assign(t,data);render();window.refreshNotices1443?.();
  try{let query=ojmDb.from('workspace_todos136').update({...data,updated_at:updated}).eq('id',t.id).eq('owner_id',owner);if(previous.updated_at)query=query.eq('updated_at',previous.updated_at);const result=await query.select('id,updated_at');
   if(result.error)throw Error(result.error.message);if(!result.data?.length)throw Error('This task changed in another window. Reload it before editing again.');
   if(liveProfile?.id===owner&&client===ojmDb){const current=state().todos.find(x=>x.id===t.id);if(current)Object.assign(current,data,{updated_at:result.data[0].updated_at||updated})}return true;
  }catch(e){if(liveProfile?.id===owner&&client===ojmDb){const current=state().todos.find(x=>x.id===t.id);if(current)Object.assign(current,previous);showCenterStatus('Could not confirm the to-do update. '+e.message+(/Recorded step|Completed steps/.test(e.message)?' Run setup/INSTALL-EDITABLE-TODOS-v143.35.sql once.':''),true);await workflow136.loadTodos();}return false;}finally{busy.delete(t.id);if(liveProfile?.id===owner&&client===ojmDb){render();window.refreshNotices1443?.();}}
 }
 async function complete(t,index,checked){
  if(!t||busy.has(t.id))return render();
  const steps=structuredClone(t.steps||[]);if(!steps[index]||checked&&t.sequential&&steps.slice(0,index).some(s=>!s.done))return render();
  steps[index].done=checked;if(!checked&&t.sequential)steps.slice(index+1).forEach(s=>s.done=false);
  const c=config(t),data={steps};
  if(c.type==='recurring'&&steps.length&&steps.every(s=>s.done)){
   const next=nextOccurrence(c.dueAt,c),offset=c.reminderAt?new Date(c.dueAt)-new Date(c.reminderAt):0;
   data.todo_config1438={...c,dueAt:next,reminderAt:c.reminderAt?new Date(new Date(next)-offset).toISOString():null,completedCycles:(c.completedCycles||0)+1,lastCompletedAt:new Date().toISOString(),lastCompletedSteps:steps};
   data.due_date=localDate(new Date(next));data.steps=steps.map(s=>({...s,done:false}));
  }
  await change(t,data);render();window.refreshNotices1443?.();
 }
 async function remove(t){if(!t||busy.has(t.id))return;const owner=liveProfile?.id,client=ojmDb;if(!await ui117.confirm('Delete this to-do list and its completion history?'))return;if(liveProfile?.id!==owner||ojmDb!==client)return;busy.add(t.id);try{let q=ojmDb.from('workspace_todos136').delete().eq('id',t.id).eq('owner_id',owner);if(t.updated_at)q=q.eq('updated_at',t.updated_at);const r=await q.select('id');if(r.error)throw r.error;if(!r.data?.length)throw Error('This to-do changed in another window. Reload before deleting.');if(liveProfile?.id===owner&&ojmDb===client)await workflow136.loadTodos();}catch(e){if(liveProfile?.id===owner&&ojmDb===client)showCenterStatus(e.message+(/Archive completed|Recorded step|Completed steps/.test(e.message)?' Run setup/INSTALL-EDITABLE-TODOS-v143.35.sql once.':''),true)}finally{busy.delete(t.id)}}

 function render(){
  tick();
  const root=$('transactions-recurring');if(!root)return;let host=$('todos136');if(!host){host=document.createElement('section');host.id='todos136';host.className='je-card';root.append(host)}
  host.classList.add('todo-workflows1438');const opened=new Set([...host.querySelectorAll('details[open][id]')].map(n=>n.id));
  const tasks=state().todos;const setupMessage=starterOwner===liveProfile?.id&&starterClient===ojmDb?starterStatus:'';if(root.classList.contains('active'))queueMicrotask(prepareStarters);
  host.innerHTML=`<div class="je-card-header"><h3>To-do Lists</h3><button type="button" class="je-btn je-btn-emerald" data-new-todo136>Add To-do</button></div><p class="todo-intro1438">Personal tasks, ordered checklists and reminders. Completing a step does not post or pay a recurring transaction.</p>${setupMessage?'<p class="todo-error1438">'+esc(setupMessage)+'</p>':''}${state().todoError?'<p class="todo-error1438">To-do lists could not load. Check your connection and install setup/INSTALL-TODO-v142.18.sql if needed.</p>':''}${tasks.map((t,index)=>{const p=progress(t),c=config(t);return `<details class="todo136 plan-item306" id="todo1438-${esc(t.id)}" ${opened.has('todo1438-'+t.id)?'open':''}><summary><strong><span class="task-number143103">${index+1}.</span> ${esc(t.title)}</strong><span class="task-due143103">${esc(c.dueAt?format(c.dueAt):t.due_date?formatAppDate(t.due_date):'No due date')}</span><span>${esc(c.type==='recurring'?'Recurring':t.sequential?'Sequential checklist':'Regular task')}</span><span>${p.done}/${p.total} · ${p.percent}%${busy.has(t.id)?' · Saving…':''}</span></summary><div class="plan-content280"><div class="todo-progress1438"><progress max="${p.total||1}" value="${p.done}" aria-label="Checklist progress"></progress><span>${p.percent}%</span></div><p class="todo-next1438">${p.next?'Next: '+esc(p.next):'Completed'}</p><p>${c.type==='recurring'?' · Repeats '+esc(c.repeat==='hours'?'every '+c.intervalHours+' hours':c.repeat):''}${c.reminderAt?' · Reminder '+esc(format(c.reminderAt)):''}</p>${c.completedCycles?`<small>${esc(c.completedCycles)} completed cycle(s) · Last completed ${esc(format(c.lastCompletedAt))}</small>`:''}<ol>${(t.steps||[]).map((s,i)=>`<li><label><input type="checkbox" data-task1438="${esc(t.id)}" data-step1438="${i}" ${s.done?'checked':''} ${busy.has(t.id)||!s.done&&t.sequential&&t.steps.slice(0,i).some(x=>!x.done)?'disabled':''}><span class="todo-step-number143103">${i+1}.</span><span>${esc(s.text)}</span></label></li>`).join('')}</ol><div class="todo-buttons1438"><button class="je-btn je-btn-secondary" data-edit1438="${esc(t.id)}">Edit</button><button class="je-btn je-btn-danger" data-delete1438="${esc(t.id)}">Delete</button></div></div></details>`}).join('')||'<p class="todo-intro1438">No to-do lists yet. Add your own.</p>'}`;
  host.querySelector('[data-new-todo136]').onclick=()=>edit();
  host.querySelectorAll('[data-edit1438]').forEach(b=>b.onclick=()=>edit(b.dataset.edit1438));
  host.querySelectorAll('[data-delete1438]').forEach(b=>b.onclick=()=>remove(state().todos.find(t=>t.id===b.dataset.delete1438)));
  host.querySelectorAll('[data-task1438]').forEach(n=>n.onchange=()=>complete(state().todos.find(t=>t.id===n.dataset.task1438),Number(n.dataset.step1438),n.checked));
 }
 function edit(id,seed){
  const owner=liveProfile?.id,client=ojmDb;if(!owner)return;const t=id?state().todos.find(t=>t.id===id):seed||{},c=config(t||{}),overlay=document.createElement('div');if(!t)return;overlay.className='submission-compare-overlay';overlay.id='todoEditor1438';
  overlay.innerHTML=`<form class="source-dialog69 todo-form1438"><h2>${id?'Edit':'Add'} To-do List</h2><label>Title<input name="title" required maxlength="160" value="${esc(t.title||'')}"></label><label>Type<select name="kind"><option value="regular">Regular task</option><option value="sequential">Sequential checklist</option><option value="recurring">Recurring task / checklist</option></select></label><label data-recurring1438><span><input type="checkbox" name="ordered" ${t.sequential?'checked':''}> Complete recurring steps in order</span></label><fieldset><legend>Checklist steps</legend><div class="todo-step-editor1443"></div><button type="button" class="je-btn je-btn-secondary" data-add-step1443>Add step</button><small>Each row is one step. You can edit, reorder or remove any step.</small></fieldset><div data-schedule1438><div class="todo-grid1438"><label>Due date and time<input name="due" type="datetime-local" value="${esc(localInput(c.dueAt)||(t.due_date?t.due_date+'T09:00':''))}"></label><label>Reminder date and time<input name="reminder" type="datetime-local" value="${esc(localInput(c.reminderAt))}"></label></div><div class="todo-grid1438" data-recurring1438><label>Repeat task<select name="repeat"><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="hours">Every N hours</option></select></label><label>Hours between tasks<input name="hours" type="number" min="1" max="8760" value="${esc(c.intervalHours)}"></label></div><label>Repeat reminder<select name="reminderEvery"><option value="0">Once</option><option value="60">Every hour</option><option value="120">Every two hours</option><option value="custom">Custom interval</option></select></label><label data-custom-reminder1438>Minutes between reminders<input type="number" name="customMinutes" min="1" max="10080" value="${esc(c.reminderEvery||60)}"></label><div class="todo-grid1438" data-window1438><label>Daily reminders start<input name="windowStart" type="time" value="${esc(c.windowStart)}"></label><label>Daily reminders end<input name="windowEnd" type="time" value="${esc(c.windowEnd)}"></label></div><small>Times use this device’s timezone (${esc(Intl.DateTimeFormat().resolvedOptions().timeZone)}). Reminders appear while the app is open; overdue tasks remain in notifications.</small></div><input name="template" type="checkbox" hidden><p class="todo-error1438" role="alert"></p><footer><button type="button" class="je-btn je-btn-secondary" data-cancel1438>Cancel</button><button type="submit" class="je-btn je-btn-emerald">Save</button></footer></form>`;
  document.body.append(overlay);const form=overlay.querySelector('form'),f=form.elements;f.kind.value=c.type;f.repeat.value=c.repeat;f.reminderEvery.value=[0,60,120].includes(Number(c.reminderEvery))?String(c.reminderEvery):'custom';
  const rows=structuredClone(t.steps||[]);if(!rows.length)rows.push({text:'',done:false});
  const drawSteps=()=>{const host=form.querySelector('.todo-step-editor1443');host.innerHTML=rows.map((step,i)=>`<div class="todo-step-row1443"><input type="checkbox" disabled ${step.done?'checked':''} aria-label="${step.done?'Completed':'Pending'}"><input name="step1443-${i}" type="text" maxlength="2000" value="${esc(step.text)}"  aria-label="Step ${i+1}"><button type="button" data-move1443="${i}" ${i===0?'disabled':''} aria-label="Move step up">↑</button><button type="button" data-remove1443="${i}"  aria-label="Remove step">×</button></div>`).join('');host.querySelectorAll('input[type=text]').forEach((n,i)=>n.oninput=()=>rows[i].text=n.value);host.querySelectorAll('[data-move1443]').forEach(n=>n.onclick=()=>{const i=Number(n.dataset.move1443);[rows[i-1],rows[i]]=[rows[i],rows[i-1]];drawSteps()});host.querySelectorAll('[data-remove1443]').forEach(n=>n.onclick=()=>{rows.splice(Number(n.dataset.remove1443),1);drawSteps()});};drawSteps();form.querySelector('[data-add-step1443]').onclick=()=>{rows.push({text:'',done:false});drawSteps();form.querySelector('.todo-step-row1443:last-child input[type=text]').focus()};
  const visibility=()=>{form.querySelectorAll('[data-recurring1438]').forEach(n=>n.hidden=f.kind.value!=='recurring');form.querySelector('[data-schedule1438]').hidden=f.template.checked;form.querySelector('[data-window1438]').hidden=f.reminderEvery.value==='0';form.querySelector('[data-custom-reminder1438]').hidden=f.reminderEvery.value!=='custom';f.due.required=f.kind.value==='recurring'&&!f.template.checked;f.hours.disabled=f.repeat.value!=='hours';};form.addEventListener('change',visibility);visibility();
  const original1440=()=>JSON.stringify([...form.elements].filter(n=>n.name).map(n=>[n.name,n.type==='checkbox'?n.checked:n.value]));const baseline1440=original1440();window.dialogs1440?.attach(overlay,{close:()=>overlay.remove(),dirty:()=>original1440()!==baseline1440,focus:()=>f.title.focus()});form.querySelector('[data-cancel1438]').onclick=()=>window.dialogs1440.requestClose(overlay);
  form.onsubmit=async e=>{e.preventDefault();if(liveProfile?.id!==owner||client!==ojmDb){overlay.remove();return}const button=form.querySelector('[type=submit]');if(button.disabled)return;const error=form.querySelector('[role=alert]');error.textContent='';
   try{const title=f.title.value.trim(),steps=rows.filter(s=>s.text.trim()).map(s=>({...s,text:s.text.trim()}));if(!title||!steps.length)throw Error('Enter a title and at least one step.');if(steps.length>100)throw Error('Use at most 100 steps per checklist.');
    const sequential=f.kind.value==='sequential'||f.kind.value==='recurring'&&f.ordered.checked;
    const isTemplate=f.template.checked,dueAt=!isTemplate&&f.due.value?new Date(f.due.value).toISOString():null,reminderAt=!isTemplate&&f.reminder.value?new Date(f.reminder.value).toISOString():null,reminderEvery=Number(f.reminderEvery.value==='custom'?f.customMinutes.value:f.reminderEvery.value);
    if(!isTemplate&&f.kind.value==='recurring'&&!dueAt)throw Error('Set the first due date and time for this recurring task.');
    if(reminderEvery&&(!Number.isInteger(reminderEvery)||reminderEvery<1||reminderEvery>10080))throw Error('Use a reminder interval between 1 and 10,080 minutes.');
    if(!isTemplate&&reminderEvery&&!reminderAt)throw Error('Choose when reminders should start.');if(reminderEvery&&f.windowStart.value>=f.windowEnd.value)throw Error('The daily reminder end must be after its start.');
    const intervalHours=Number(f.hours.value);if(f.kind.value==='recurring'&&f.repeat.value==='hours'&&!(intervalHours>=1&&intervalHours<=8760))throw Error('Use a task interval between 1 and 8,760 hours.');
    if(sequential){let pending=false;for(const step of steps){if(pending)step.done=false;if(!step.done)pending=true;}}
    const data={owner_id:owner,title,steps:isTemplate?steps.map(s=>({...s,done:false})):steps,sequential,due_date:dueAt?localDate(new Date(dueAt)):null,is_template1438:isTemplate,todo_config1438:{...c,archived1443:false,type:f.kind.value,repeatDay:dueAt?(dueAt===c.dueAt?c.repeatDay||new Date(dueAt).getDate():new Date(dueAt).getDate()):c.repeatDay,dueAt,reminderAt,reminderEvery,repeat:f.repeat.value,intervalHours,windowStart:f.windowStart.value,windowEnd:f.windowEnd.value}};
    button.disabled=true;if(id){if(await change(t,data))overlay.remove();}else{const result=await ojmDb.from('workspace_todos136').insert({...data,updated_at:new Date().toISOString()});if(result.error)throw Error(result.error.message);overlay.remove();if(liveProfile?.id===owner&&ojmDb===client)await workflow136.loadTodos();}
   }catch(err){error.textContent=err.message+( /todo_config1438|is_template1438|schema cache/.test(err.message)?' Run setup/INSTALL-TODO-v142.18.sql once.':'');}finally{button.disabled=false;}
  };
 }
 function tick(){
  window.activity477?.cancel('todo-reminders');
  if(document.hidden||!liveProfile||state().todoLoadedOwner14335!==liveProfile.id||!document.getElementById('loginGate')?.classList.contains('is-authenticated'))return;
  const now=new Date(),due=[];let next=Infinity;
  for(const t of state().todos){
   const at=nextReminder(t,now);if(at!==null)next=Math.min(next,at);
   const slot=reminderSlot(t,now);if(!slot)continue;
   const key='ojm-todo-reminder1438:'+liveProfile.id+':'+t.id;
   try{if(localStorage.getItem(key)===slot)continue;localStorage.setItem(key,slot);}catch{continue;}
   due.push(t);
  }
  if(due.length){
   window.refreshNotices1443?.();
   if(due.length===1)showAppNotification('To-do reminder: '+due[0].title,details(due[0]),false);
   else showAppNotification(due.length+' to-do reminders are due',due.slice(0,3).map(t=>t.title).join(' · ')+'. Open the notification bell to review all reminders.',false);
  }
  if(Number.isFinite(next))window.activity477?.at('todo-reminders',next,tick);
 }
 function noticeHTML(n){const t=state().todos.find(t=>t.id===n.todoId);if(!t)return '';return `<details class="todo-notice1443" data-notice1443="${esc(t.id)}"><summary><strong>${esc(t.title)}</strong><small>${esc(details(t))}</small></summary>${(t.steps||[]).map((s,i)=>`<label><input type="checkbox" data-notice-step1443="${i}" data-task="${esc(t.id)}" ${s.done?'checked':''} ${busy.has(t.id)||!s.done&&t.sequential&&t.steps.slice(0,i).some(x=>!x.done)?'disabled':''}><span>${esc(s.text)}</span></label>`).join('')}</details>`;}
 function bindNotices(root){root.querySelectorAll('[data-notice-step1443]').forEach(n=>n.onchange=async()=>{const t=state().todos.find(t=>t.id===n.dataset.task);const checked=n.checked;n.disabled=true;try{await complete(t,Number(n.dataset.noticeStep1443),checked)}finally{window.refreshNotices1443?.()}});}
 window.todos1438={noticeHTML,bindNotices,render,edit,templates,prepareStarters,remove,progress,nextOccurrence,reminderSlot,nextReminder,notices,complete};window.getTodoNotices136=notices;
 function ready(){render();for(const event of ['focus','account-access477','workspace-opened421'])window.addEventListener(event,tick);document.addEventListener('visibilitychange',tick);window.addEventListener('online',()=>{if($('transactions-recurring')?.classList.contains('active'))prepareStarters(true)});document.addEventListener('click',e=>{const b=e.target.closest('[data-todo-target1438]');if(!b)return;setTimeout(()=>{const n=$('todo1438-'+b.dataset.todoTarget1438);if(n){window.workspace14337?.showTodos();n.open=true;n.scrollIntoView({behavior:'smooth',block:'center'})}},100)});}
 if(document.readyState==='loading')window.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})()
;
;
/* scripts/workspace1439.js */
/* Shared presentation rules. Account data, permissions and posting remain unchanged. */
(()=>{'use strict';
 const moneyHeading=text=>/^running (?:amount|balance)$/i.test(text.trim())||/^(?:(?:opening|closing|total|base|foreign|adjusted|balance)\s+)*(?:debits?|credits?|dr|cr)(?:\b|\s|\()/i.test(text.trim())&& !/account|note|card|terms/i.test(text);
 function sizeTable(table){
  // Account Balances owns its measured, filter-specific widths. Do not
  // apply the shared 180px debit/credit sizing, including on later redraws.
  if(table.closest('#docFrame105,dialog.monthly-trial-dialog')||table.matches('.rec-ledger71'))return;
  const rows=[...table.rows],occupied=[],positions=new Map(),money=new Set();let columns=0;
  rows.forEach((row,ri)=>{let ci=0;for(const cell of row.cells){while(occupied[ci]>ri)ci++;const span=cell.colSpan||1;positions.set(cell,[ci,span]);for(let c=ci;c<ci+span;c++){occupied[c]=ri+(cell.rowSpan||1);if(cell.tagName==='TH'&&moneyHeading(cell.textContent))money.add(c);}ci+=span;columns=Math.max(columns,ci);}});
  // Some report generators use a TD header rather than a THEAD.
  if(!money.size&&rows[0])for(const cell of rows[0].cells){if(moneyHeading(cell.textContent)){const [start,span]=positions.get(cell);for(let c=start;c<start+span;c++)money.add(c);}}
  // Totals and nested/multi-row headings retain their merged cells.
  for(const [cell,[start,span]] of positions){const enabled=span===1&&money.has(start);if(cell.hasAttribute('data-money1439')!==enabled){if(enabled)cell.setAttribute('data-money1439','');else cell.removeAttribute('data-money1439');}if(enabled){for(const [key,value] of [['width',table.classList.contains('journal-no-actions14388')?'120px':'180px'],['min-width',table.classList.contains('journal-no-actions14388')?'120px':'180px'],['max-width','none']])if(cell.style.getPropertyValue(key)!==value)cell.style.setProperty(key,value,'important');}}
  if(money.size){table.classList.add('money-table1439');table.style.setProperty('--money-min1439',(money.size*180+(columns-money.size)*90)+'px');}
 }
 function collect(root,tables){if(root.nodeType===1){const parent=root.closest('table');if(parent)tables.add(parent);}root.querySelectorAll?.('table').forEach(t=>tables.add(t));}
 function scan(root=document){const tables=new Set();collect(root,tables);tables.forEach(sizeTable);}
 function ready(){scan();let queued=false,roots=new Set();new MutationObserver(records=>{for(const record of records){if(record.type==='characterData'){roots.add(record.target.parentElement);continue;}for(const n of record.addedNodes)if(n.nodeType===1)roots.add(n);if(record.target.closest?.('table'))roots.add(record.target);}if(queued||!roots.size)return;queued=true;requestAnimationFrame(()=>{queued=false;const current=roots;roots=new Set();const tables=new Set();current.forEach(r=>{if(r?.isConnected)collect(r,tables)});tables.forEach(sizeTable);});}).observe(document.body,{childList:true,subtree:true,characterData:true});}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();

;
/* scripts/dialogs1440.js */
/* Scoped keyboard behavior for account, user, schedule and to-do editors only. */
(()=>{'use strict';const entries=new Map();let serial=0;
const visible=n=>n?.isConnected&&!!n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden'&&!n.closest('[hidden]');
function controls(root){return [...root.querySelectorAll('button,input,select,textarea,a[href],[tabindex]')].filter(n=>visible(n)&&!n.disabled&&n.tabIndex>=0&&!n.matches('.account-source1428,input[type=hidden]'));}
function detach(root){const item=entries.get(root);if(!item)return;entries.delete(root);item.abort.abort();if(visible(item.prior))item.prior.focus({preventScroll:true});}
async function requestClose(root){const item=entries.get(root);if(!item||item.confirming)return;
 if(item.dirty?.()){
  item.confirming=true;try{const discard=await ui108.modal('Unsaved changes','<p>Discard your unsaved changes?</p>',[{label:'Keep Editing',value:false,primary:true},{label:'Discard Changes',value:true}]);if(!entries.has(root))return;if(!discard){item.focus();return;}}finally{item.confirming=false;}
 }
 item.close();detach(root);
}
function attach(root,options={}){
 if(!root)return;if(entries.has(root))return;const dialog=root.querySelector('[role=dialog],.modal-dialog,.scheduled-dialog91,.todo-form1438')||root;
 const prior=document.activeElement,abort=new AbortController(),title=dialog.querySelector('h1,h2,h3,h4');dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');dialog.tabIndex=-1;
 if(title){title.id||='dialogTitle1440-'+(++serial);dialog.setAttribute('aria-labelledby',title.id)}else dialog.setAttribute('aria-label','Editor');
 const focus=()=>{window.dropdown1434?.enhance(dialog);if(options.focus)options.focus();else (controls(dialog).find(n=>n.matches('input,textarea,select'))||controls(dialog)[0]||dialog).focus({preventScroll:true});};
 entries.set(root,{...options,dialog,prior,abort,focus});root.addEventListener('click',e=>{if(e.target===root)requestClose(root)},{signal:abort.signal});
 requestAnimationFrame(()=>{if(entries.has(root)&&visible(root))focus()});
}
function top(){return [...entries].filter(([r])=>visible(r)).at(-1)}
document.addEventListener('keydown',e=>{
 const item=top();if(!item)return;const [root,state]=item;
 // Let an existing inner confirmation dialog handle its own keys.
 if(document.querySelector('.ui-overlay108,.confirm-overlay117'))return;
 if(e.key==='Escape'){
  const picker=document.querySelector('.account-list1428');if(picker){e.preventDefault();e.stopImmediatePropagation();window.dropdown1434.close(true);return;}
  e.preventDefault();e.stopImmediatePropagation();requestClose(root);
 }else if(e.key==='Tab'){
  const all=controls(state.dialog),first=all[0],last=all.at(-1);if(!first){e.preventDefault();state.dialog.focus();return;}
  if(!root.contains(document.activeElement)||e.shiftKey&&document.activeElement===first||!e.shiftKey&&document.activeElement===last){e.preventDefault();(e.shiftKey?last:first).focus();}
 }
},true);
new MutationObserver(()=>{for(const [root] of entries)if(!visible(root))detach(root)}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden']});
window.dialogs1440={attach,detach,requestClose};
})();
;
/* scripts/journal-batch1440.js */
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
;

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
function draw(){queued=false;refreshKind();const grid=document.querySelector('#journalEntry98 .je-meta-grid');if(!grid)return;let host=$('journalRates14383');if(!host){host=document.createElement('div');host.id='journalRates14383';host.className='journal-rates14383';grid.append(host)}const inline=!!window.AccountRates143186&&!$('journalEntry98').classList.contains('single-entry1430');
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
/* scripts/permissions1441.js */
/* Client permission boundaries. Database RLS/RPC authorization is still required. */
(()=>{'use strict';
const can=(target,action='view')=>window.access113?.can(target,action)===true;
const deny=()=>{showCenterStatus('This action is not included in your permissions.',true);return false};
const modalTargets={modalAccount:'sec-chart-accounts',modalSubAccount:'sec-sub-accounts',modalUserAccess:'settings-users',modalAccessPicker:'settings-users'};
function ready(){
 const bindings={openAddAccountModal:['sec-chart-accounts','edit'],openEditAccountModal:['sec-chart-accounts','edit'],handleAccountFormSubmit:['sec-chart-accounts','edit'],openAddSubAccountModal:['sec-sub-accounts','edit'],openEditSubAccountModal:['sec-sub-accounts','edit'],handleSubAccountFormSubmit:['sec-sub-accounts','edit'],openUserAccessEditor:['settings-users','edit'],saveUserAccess:['settings-users','edit'],exportJournalCSV:['journal','export']};
 for(const [name,[target,action]] of Object.entries(bindings)){const previous=window[name];if(typeof previous!=='function')continue;window[name]=function(...args){if(!can(target,action)){args[0]?.preventDefault?.();return deny()}return previous.apply(this,args)}}
 const saveAccess=window.saveUserAccess;let savingAccess=false;window.saveUserAccess=async function(event){event?.preventDefault?.();if(savingAccess||!can('settings-users','edit'))return false;savingAccess=true;const owner=liveProfile.id,button=document.querySelector('#userAccessForm [type=submit]');if(button)button.disabled=true;try{return await saveAccess.apply(this,arguments)}catch(error){if(liveProfile?.id===owner){const status=document.getElementById('userAccessStatus');if(status)status.textContent='The access operation or refresh was interrupted. Reload Users to confirm the saved settings before retrying. '+(error.message||'');showCenterStatus('User access result needs confirmation. Reload Users before retrying.',true)}}finally{savingAccess=false;if(button)button.disabled=false}};
 const open=window.openModal;window.openModal=function(id,...args){const target=modalTargets[id];if(target&&!can(target,'edit'))return deny();return open.call(this,id,...args)};
 document.addEventListener('submit',e=>{const target=modalTargets[e.target.closest('.modal-backdrop')?.id];if(target&&!can(target,'edit')){e.preventDefault();e.stopImmediatePropagation();deny()}},true);
 const switchBefore=window.switchTab;window.switchTab=function(target,...args){if(!window.canAccessAppTarget(target)){deny();return false}return switchBefore.call(this,target,...args)};
 // Close editors and clear the visible protected panel when permission is revoked.
 let signature='';function refresh(){if(window.permissions1441?.reconnecting)return;const next=JSON.stringify([window.permissions1441?.verified,typeof liveProfile==='undefined'?null:liveProfile,typeof livePermission==='undefined'?null:livePermission]);if(next===signature)return;signature=next;window.activity477?.accessChanged();
  for(const [id,target] of Object.entries(modalTargets)){const node=document.getElementById(id);if(node&&!can(target,'edit'))window.closeModal(id)}
  const active=document.querySelector('.tab-content.active'),target=window.access113.currentTarget();
  if(active&&!can(target)){active.classList.remove('active');const fallback=typeof firstPermittedAppTarget==='function'?firstPermittedAppTarget():'';if(fallback){if(fallback.startsWith('sec-'))scrollToAccountModule(fallback);else window.switchTab(fallback)}}
  window.applyGranularPermissionAccess?.();window.access113.enforce();
 }
 let organizationPage283='';
 window.addEventListener('page113',()=>{refresh();const target=window.access113.currentTarget();if(target===organizationPage283)return;organizationPage283=target;
  // Refresh shared submissions/people when entering their screens, not on every access check.
  if(['user-entry-review','sub-users-home14229','settings-users','settings-organization14229'].includes(target)&&can(target))void window.Organization14229?.revalidate();
 });let queued=false;new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;refresh()})}).observe(document.body,{childList:true,subtree:true});
 let verification=null,lastCheck=0,lastActor=null,lastClient=null;
 function reconnect(show,message='The connection was interrupted. Rechecking your access…'){
  window.permissions1441.reconnecting=show;let box=document.getElementById('sessionReconnect14233');
  if(show&&!box){box=document.createElement('section');box.id='sessionReconnect14233';box.className='session-reconnect14233';box.setAttribute('role','alertdialog');box.setAttribute('aria-modal','true');box.innerHTML='<div><h2>Reconnecting</h2><p></p><button type="button" data-retry>Retry now</button><button type="button" data-signout>Sign out</button></div>';document.body.append(box);box.querySelector('[data-retry]').onclick=()=>verify();box.querySelector('[data-signout]').onclick=()=>logoutDemoUser();}
  if(box){box.hidden=!show;box.querySelector('p').textContent=message;}
  const layout=document.querySelector('.app-layout');if(layout){if(show){if(!layout.inert)layout.dataset.reconnectInert14233='1';layout.inert=true}else if(layout.dataset.reconnectInert14233){layout.inert=false;delete layout.dataset.reconnectInert14233}}
 }
 const logoutBefore=window.logoutDemoUser;window.logoutDemoUser=function(...args){reconnect(false);return logoutBefore.apply(this,args)};

 async function verify(fresh=false){
  const id=typeof liveProfile==='undefined'?null:liveProfile?.id,epoch=typeof sessionEpoch1430==='undefined'?0:sessionEpoch1430,client=ojmDb;if(!id||!client||window.workspaceRequest138?.busy){if(!id)reconnect(false);return;}const current=()=>liveProfile?.id===id&&ojmDb===client&&(typeof sessionEpoch1430==='undefined'||epoch===sessionEpoch1430);
  if(verification?.current())return verification.promise;
  lastCheck=Date.now();lastActor=id;lastClient=client;
  const job={current,promise:null};verification=job;
  job.promise=(async()=>{try{
   let timeout;const request=client.rpc('current_access14228');
   if(fresh===true)request.setHeader('x-ojm-database-only','1');
   const r=await Promise.race([request,new Promise((_,reject)=>timeout=setTimeout(()=>reject(Error('Connection timed out.')),12000))]).finally(()=>clearTimeout(timeout));if(r.error)throw Object.assign(new Error(r.error.message),r.error,{status:r.status||r.error.status});
   if(!current())return;
   if(r.data?.profile?.id!==id||r.data.profile.status!=='active')throw Object.assign(Error('This account is inactive or no longer permitted.'),{code:'ACCESS_REVOKED'});
   const changed14229=JSON.stringify([liveProfile,livePermission])!==JSON.stringify([r.data.profile,r.data.permissions]);liveProfile=r.data.profile;livePermission=r.data.permissions;if(changed14229){window.Organization14229?.invalidate();window.PrivateReminders14229?.invalidate();}
   const self=liveProfiles.find(u=>u.id===id);if(self)Object.assign(self,liveProfile,{user_permissions:livePermission});
   window.permissions1441.verified=true;window.permissions1441.stale=false;reconnect(false);
   refresh();
   // Access stays fresh without downloading unchanged business data every 30 seconds.
   // Startup, explicit refresh and mutations still own directory/inbox refreshes.
   if(changed14229)await window.Organization14229?.revalidate();
   if(!current())return;
   if(!can('document-editor105','view')||!can('document-editor105','export')){
    document.getElementById('reportHistory1443')?.replaceChildren();
    // A loaded saved report must be cleared when its current source/module access is removed.
    if(!can('sub-users-workspace','view')&&!can('user-entry-review','view')){
     window.documentWorkspace105?.revokeAccess14228?.();
    }
   }
  }catch(e){if(!current())return;
   const previouslyVerified=window.permissions1441.verified;
   const denied=['42501','ACCESS_REVOKED','PGRST301','PGRST302'].includes(e.code)||[401,403].includes(Number(e.status));
   if(denied){window.deviceVault14334?.revoke();window.permissions1441.verified=false;reconnect(false);document.getElementById('loginGate')?.classList.remove('is-authenticated');await logoutDemoUser();showLoginForm('');}
   else if(previouslyVerified){window.permissions1441.stale=true;reconnect(false);window.offline14239?.connectionIssue?.(e.message||'Access refresh interrupted');}
   else{window.permissions1441.verified=false;reconnect(true,'Your sign-in is being kept while the connection is checked. Protected actions are paused. '+(e.message||''));}
  }finally{if(verification===job)verification=null}})();return job.promise;
 }
 window.permissions1441={refresh,verify,verified:true,reconnecting:false,stale:false};refresh();
 function onUse(event){
  if(!event.isTrusted||document.hidden||navigator.onLine===false||!liveProfile?.id)return;
  if(event.type==='click'){
   const control=event.target.closest?.('button,[role=button],a[href],[onclick]');
   if(!control||!control.closest('#appSidebar,#categoryTabs,#modalUserAccess,#userAccessForm')&&!window.access113?.actionFor(control))return;
  }
  if(lastActor!==liveProfile.id||lastClient!==ojmDb||Date.now()-lastCheck>=30000)void verify(true);
 }
 document.addEventListener('click',onUse,true);
 document.addEventListener('submit',onUse,true);
 verify();
}
document.addEventListener('DOMContentLoaded',ready,{once:true});
})()
;

;
/* scripts/mobile-document1443.js */
/* Phone document controls. Screen reflow is a view only; A4 print geometry is unchanged. */
(()=>{'use strict';
const mobile=()=>innerWidth<=700||document.documentElement.dataset.device132==='phone';
let reflow=false,fit=true,previous='sub-users-workspace';
const paths={back:'m15 18-6-6 6-6',undo:'M9 5 4 10l5 5M4 10h9a6 6 0 0 1 6 6',redo:'m15 5 5 5-5 5m5-5h-9a6 6 0 0 0-6 6',page:'M6 3h9l4 4v14H6zM14 3v5h5',print:'M7 8V3h10v5M7 17H4V9h16v8h-3M7 14h10v7H7z',more:'M5 12h.01M12 12h.01M19 12h.01',done:'m5 12 4 4L19 6',fit:'M8 4H4v16h4m8-16h4v16h-4M2 12h20m-4-4 4 4-4 4M6 8l-4 4 4 4',format:'M5 4h14M12 4v16M8 20h8',paragraph:'M4 5h16M4 10h12M4 15h16M4 20h9',image:'M3 3h18v18H3zM3 17l6-6 4 4 3-3 5 5M15 7h.01',tools:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',keyboard:'M2 6h20v13H2zM6 10h.01M10 10h.01M14 10h.01M18 10h.01M6 14h.01M10 14h8'};
const svg=id=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[id]||paths.more}"/></svg>`;
const button=(id,label,caption=false)=>`<button type="button" data-mobile-doc1443="${id}" title="${label}" aria-label="${label}">${svg(id)}${caption?`<small>${label}</small>`:''}</button>`;
function rememberLocation(){const active=document.querySelector('.tab-content.active');if(active&&active.id!=='document-editor105')previous=active.id;}
function closeFormatting(){document.querySelector('#document-editor105')?.closeFormatting1443?.();}
function back(){
 documentWorkspace105.closeTools();closeFormatting();
 const targets=[previous,'dashboard','sub-users-home14229','sub-users-workspace',...APP_PERMISSION_TREE.flatMap(p=>p.children.map(([id])=>id))];
 const target=targets.find(id=>id!=='document-editor105'&&document.getElementById(id)&&access113.can(id));
 if(target)switchTab(target);else document.getElementById('document-editor105')?.classList.remove('active');
 window.savedReports1434?.restorePhone();
 document.getElementById('connectedPhone132')?.contentWindow?.phoneRefresh132?.();
}

function frameReady(frame){if(!mobile()||!frame?.contentDocument)return;const doc=frame.contentDocument;let style=doc.getElementById('reflowStyle1443');if(!style){style=doc.createElement('style');style.id='reflowStyle1443';style.textContent='@media screen{html.doc-reflow1443 body{padding:0!important}html.doc-reflow1443 #body105{zoom:1!important}html.doc-reflow1443 .page{width:100%!important;height:auto!important;min-height:0!important;margin:0!important;box-shadow:none!important;overflow:visible!important}html.doc-reflow1443 .page-content{position:relative!important;inset:auto!important;padding:16px!important;overflow:visible!important;font-size:18px!important;line-height:1.65!important}html.doc-reflow1443 .page-content p,html.doc-reflow1443 .page-content span,html.doc-reflow1443 .page-content div{font-size:inherit!important;max-width:100%!important}html.doc-reflow1443 .page-header,html.doc-reflow1443 .page-footer{display:none!important}html.doc-reflow1443 table{max-width:100%!important}html.doc-reflow1443 img{max-width:100%!important;height:auto!important}}';doc.head.append(style)}
 doc.documentElement.classList.toggle('doc-reflow1443',reflow);
 if(!reflow&&fit&&frame.clientWidth>20)documentWorkspace105.setZoom((frame.clientWidth-20)/(doc.querySelector('.page')?.offsetWidth||794));
 if(!doc.documentElement.dataset.mobileZoom1443){doc.documentElement.dataset.mobileZoom1443='1';let start=0,zoom=1;doc.addEventListener('touchstart',e=>{if(e.touches.length===2&&!reflow){start=Math.hypot(e.touches[1].clientX-e.touches[0].clientX,e.touches[1].clientY-e.touches[0].clientY);zoom=documentWorkspace105.zoom}},{passive:true});doc.addEventListener('touchmove',e=>{if(e.touches.length!==2||!start||reflow)return;e.preventDefault();fit=false;documentWorkspace105.setZoom(zoom*Math.hypot(e.touches[1].clientX-e.touches[0].clientX,e.touches[1].clientY-e.touches[0].clientY)/start)},{passive:false});doc.addEventListener('touchend',()=>start=0,{passive:true});}
 document.querySelector('[data-mobile-doc1443=fit]')?.setAttribute('aria-pressed',String(reflow));
}
function install(host){if(!mobile()||host.querySelector('.mobile-doc-top1443'))return;host.classList.add('mobile-editor1443');const shell=host.querySelector('.doc-shell105');const top=document.createElement('nav');top.className='mobile-doc-top1443';top.setAttribute('aria-label','Document controls');top.innerHTML=button('back','Back')+button('undo','Undo')+button('redo','Redo')+button('page','Page setup')+button('print','Print')+button('more','More options')+button('done','Done editing');shell.prepend(top);
 const bottom=document.createElement('nav');bottom.className='mobile-doc-bottom1443';bottom.setAttribute('aria-label','Document tools');bottom.innerHTML=[['fit','Fit to Screen'],['format','Format'],['paragraph','Paragraph'],['image','Image'],['tools','Tools'],['keyboard','Keyboard']].map(([id,label])=>button(id,label,true)).join('');shell.append(bottom);
 const format=document.createElement('div');format.className='mobile-doc-format1443';format.id='mobileDocFormat1443';format.hidden=true;format.setAttribute('role','toolbar');format.setAttribute('aria-label','Text formatting');shell.append(format);
 // Reuse the editor's bound controls so size, font and palettes retain the selection.
 const quick=host.querySelector('.doc-quick1426');
 for(const selector of ['[data-format=fontName]','[data-style=fontSize]','[data-doc-action=bold]','[data-doc-action=italic]','[data-doc-action=underline]','[data-format=foreColor]','[data-format=hiliteColor]','[data-format=formatBlock]']){
  const control=quick?.querySelector(selector);if(control)format.append(control.closest('label')||control);
 }
 const size= format.querySelector('[data-style=fontSize]');
 for(const [label,text,delta] of [['Decrease font size','A−',-1],['Increase font size','A+',1]]){const b=document.createElement('button');b.type='button';b.textContent=text;b.setAttribute('aria-label',label);b.onmousedown=e=>e.preventDefault();b.disabled=!size;b.onclick=()=>{if(!size)return;size.value=Math.max(6,Math.min(96,(Number(size.value)||11)+delta));size.dispatchEvent(new Event('change',{bubbles:true}));};format.append(b);}
 const formatButton=bottom.querySelector('[data-mobile-doc1443=format]');formatButton.setAttribute('aria-controls',format.id);formatButton.setAttribute('aria-expanded','false');
 const setFormat=open=>{format.hidden=!open;formatButton.setAttribute('aria-expanded',String(open));};
 host.closeFormatting1443=()=>setFormat(false);
 shell.querySelectorAll('[data-mobile-doc1443]').forEach(b=>{
  b.onmousedown=e=>e.preventDefault();
  b.onclick=()=>{
   const id=b.dataset.mobileDoc1443,api=documentWorkspace105;
   if(id==='back')return back();
   if(id==='format'){const open=format.hidden;api.closeTools();setFormat(open);return;}
   setFormat(false);
   if(id==='paragraph'||id==='tools'||id==='more'){
    const open=b.getAttribute('aria-expanded')!=='true';api.closeTools();if(open)host.menu1426.open(id==='paragraph'?'format':id==='tools'?'insert':'file',b);return;
   }
   api.closeTools();
   if(id==='done'){document.getElementById('docFrame105')?.contentWindow.getSelection()?.removeAllRanges();document.getElementById('docFrame105')?.contentDocument?.activeElement?.blur();document.activeElement?.blur();return;}
   if(id==='fit'){reflow=!reflow;fit=!reflow;return frameReady(document.getElementById('docFrame105'));}
   if(id==='keyboard'){document.getElementById('docFrame105')?.contentDocument?.querySelector('.page-content')?.focus();return;}
   return api.action(({image:'image109',page:'page-setup'})[id]||id);
  };
 });
 top.querySelector('[data-mobile-doc1443=back]').insertAdjacentHTML('beforeend','<small>Back</small>');

}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.mobile-doc-format1443,.mobile-doc-bottom1443,.doc-palette1432'))closeFormatting();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeFormatting();});
window.mobileDocument1443={install,frameReady,rememberLocation,closeFormatting,back};window.addEventListener('resize',()=>frameReady(document.getElementById('docFrame105')));
})();

;
/* scripts/report-history1443.js */
/* One immutable approved report, shared by administrator and owner views. */
(()=>{'use strict';
const esc=x=>escapeHtml(String(x??''));let cache=[],owner='',loading=null;
async function load(){const id=liveProfile?.id,db=ojmDb;if(!id)return [];if(loading&&owner===id)return loading;if(owner!==id){cache=[];owner=id}const task=Promise.resolve().then(async()=>{if(liveProfile?.id!==id||ojmDb!==db)return [];const r=await db.rpc('report_history14229');if(liveProfile?.id!==id||ojmDb!==db)return [];if(r.error)throw r.error;cache=r.data||[];return cache});loading=task;try{return await task}finally{if(loading===task)loading=null}}
const has=id=>owner===liveProfile?.id&&cache.some(r=>r.journal_id===id);
async function openReport(id){if(!savedReports1434.canPrint())return showCenterStatus('Enable Documents → View and Export / Print in Module Access.',true);const actor=liveProfile?.id,db=ojmDb;try{const r=await db.rpc('approved_report1443',{p_journal:id});if(r.error)throw r.error;if(liveProfile?.id!==actor||ojmDb!==db||!savedReports1434.canPrint())return;return openDocumentEditor105(savedReports1434.model(r.data))}catch(e){if(liveProfile?.id!==actor)return;showCenterStatus('Approved report could not load: '+e.message,true)}}
async function openFromHistory1443(host,open){await open();if(document.getElementById('document-editor105')?.classList.contains('active'))host.closest('.ui-overlay108')?.resolve108(false)}
async function history(userId,host,reuse=false){if(!liveProfile)return;const actor=liveProfile.id;if(!host){await ui108.modal('Report History','<div id="reportHistory1443"></div>',undefined,true);return;}host.innerHTML='<p role="status">Loading report history…</p>';try{if(!reuse)await load();if(liveProfile?.id!==actor)return;let rows=cache.filter(r=>!userId||r.owner_id===userId);const frozen=new Set(rows.map(r=>r.journal_id));let legacy=(reviewStaffJournals||[]).filter(j=>(!userId||j.owner_id===userId)&&savedReports1434.approved(j)&&!frozen.has(j.id));const monthOf=r=>String(r.period_start||r.snapshot?.period_start||r.approved_at||'').slice(0,7),key='approved:'+String(userId||'all'),month=historyMonth14341.choose(key,[...rows,...legacy].map(monthOf));rows=rows.filter(r=>monthOf(r)===month);legacy=legacy.filter(r=>monthOf(r)===month);host.innerHTML='<h3>Report History</h3>'+historyMonth14341.control(key,month)+historyMonth14341.summary([['Reviewed Reports',rows.length+legacy.length]])+'<p>Reviewed reports keep their approval and forwarding history. Journal posting is tracked separately.</p>'+[...rows.map(r=>({record:r,html:`<div class="report-history-row1443"><span><strong>${esc(getLiveUserName(r.owner_id))}</strong><small>${r.review_route14229&&!r.review_route14229.final_approved?'Reviewed & forwarded':'Final approved'} ${esc(formatAppDate(r.review_route14229?.steps?.findLast(x=>x.action==='final_approval')?.at||r.approved_at,true))}</small></span><button type="button" class="je-btn je-btn-secondary" data-open-report1443="${esc(r.journal_id)}">Open / Print Report</button></div>`})),...legacy.map(j=>({record:j,html:`<div class="report-history-row1443"><span>${esc(getLiveUserName(j.owner_id))} · ${esc(String(j.period_start).slice(0,7))}<small>Earlier approved report · saved before snapshot history</small></span><button type="button" class="je-btn je-btn-secondary" data-legacy-report1443="${esc(j.id)}">Open / Print</button></div>`}))].sort((a,b)=>StaffJournalView.newestReport(a.record,b.record)).map(item=>item.html).join('')+(!rows.length&&!legacy.length?'<p>No reviewed reports yet.</p>':'');historyMonth14341.bind(host,key,()=>history(userId,host,true),'local');host.querySelectorAll('[data-open-report1443]').forEach(b=>b.onclick=()=>openFromHistory1443(host,()=>openReport(b.dataset.openReport1443)));host.querySelectorAll('[data-legacy-report1443]').forEach(b=>b.onclick=()=>openFromHistory1443(host,()=>savedReports1434.print(b.dataset.legacyReport1443)))}catch(e){if(liveProfile?.id!==actor)return;host.innerHTML='<p role="alert">Report history could not load. '+esc(e.message)+'. Run setup/INSTALL-FINALIZATION-v142.23.sql if this feature is not installed.</p><button type="button" class="je-btn je-btn-secondary">Retry</button>';host.querySelector('button').onclick=()=>history(userId,host)}}
function openHistory(userId){ui108.modal('Report History','<div id="reportHistory1443"></div>',undefined,true);return history(userId,document.getElementById('reportHistory1443'))}
let approvalBusy=false;
async function approve(id){
 if(approvalBusy)return;const actor=liveProfile?.id,db=ojmDb,current=()=>liveProfile?.id===actor&&ojmDb===db;
 const j=allReviewJournals().find(j=>j.id===id);if(!actor||!j||j.status!=='submitted')return;
 const routing=window.Organization14229?.info(j);if(!access113.can('user-entry-review','approve')||routing&&!routing.current)return showCenterStatus('This report is not assigned to you for review.',true);
 const forward=!!routing?.forward,expected=structuredClone(j.lines||[]),message=forward?'Review this exact report and forward it to your direct supervisor? A review record will be saved. This does not post a journal.':'Give final approval to this exact report? It will be kept in Report History and cannot be returned or edited. Posting remains a separate step.';
 approvalBusy=true;let confirmed=false;
 try{
  if(!await ui117.confirm(message)||!current())return;
  const r=await db.rpc(forward?'review_forward14229':'approve_report1443',{p_journal:id,p_expected:expected});if(!current())return;if(r.error)throw r.error;confirmed=true;
  approvedComparisons69.set(id,journalFingerprint69(j));await load();if(!current())return;await loadStaffJournalsForReview();if(!current())return;
  document.getElementById('submissionComparisonOverlay')?.remove();
  if(forward){window.Organization14229?.invalidate();showCenterStatus('Reviewed and forwarded to your direct supervisor. No journal was posted.');return}
  if(eligibleSource69(j).length&&access113.can('journal','post')&&access113.can('user-entry-review','post')){if(!await prepareComparedForm69(j)||!current())return;switchTab('journal');showJournalEntry98(true);showCenterStatus('Final approval saved. Check the journal before posting.')}
  else{await openSubmissionComparison(id);if(current())showCenterStatus('Final approval saved in Report History. Posting requires separate permission.')}
 }catch(e){if(current())showCenterStatus((confirmed?'Review saved, but the view could not refresh. Reload reports: ':'Review was not confirmed. Reload reports before retrying: ')+e.message,true)}finally{approvalBusy=false}
}

function decorate(scope=document){if(!liveProfile)return;for(const bar of desktopNodes80(scope,'.v49-desktop-user-actions')){if(document.getElementById('personalWorkspace1437')){bar.querySelector('[data-report-history1443]')?.remove();continue;}if(bar.querySelector('[data-report-history1443]'))continue;const b=document.createElement('button');b.type='button';b.dataset.reportHistory1443='1';b.className='je-btn je-btn-secondary';b.textContent='Report History';b.onclick=()=>openHistory(document.getElementById('personalWorkspace1437')?.dataset.owner||activeSubUserTab()?.userId||liveProfile.id);bar.append(b)}for(const home of desktopNodes80(scope,'.v49-desktop-home-title,.v49-home-title')){if(home&&!home.querySelector('[data-all-history1443]')&&liveProfile.role==='admin'){const b=document.createElement('button');b.type='button';b.dataset.allHistory1443='1';b.className='je-btn je-btn-secondary all-history1444';b.textContent='Report History';b.onclick=()=>openHistory();home.append(b)}}}
window.reportHistory1443={render:history,load,has,open:openHistory,print:openReport};
function ready(){window.prepareReviewJournal=approve;window.approveReviewJournal=approve;const compare=openSubmissionComparison;window.openSubmissionComparison=async function(id){const actor=liveProfile?.id;try{await load()}catch{}if(liveProfile?.id!==actor)return;const j=allReviewJournals().find(j=>j.id===id);if(j&&has(id))approvedComparisons69.set(id,journalFingerprint69(j));await compare(id);if(has(id))document.querySelectorAll('#submissionComparisonOverlay [onclick^="returnComparison69"]').forEach(b=>b.remove())};let queued=false;const dirty=new Set();new MutationObserver(records=>{for(const root of desktopMutationRoots80(records))dirty.add(root);if(queued||!dirty.size)return;queued=true;requestAnimationFrame(()=>{queued=false;const roots=[...dirty];dirty.clear();for(const root of roots)if(root.isConnected)decorate(root)})}).observe(document.body,{childList:true,subtree:true});decorate()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
})();

;
/* scripts/startup1443.js */
/* Authenticated shell first; protected content stays unavailable until its data is ready. */
(()=>{'use strict';let currentJob=null;
const phone=()=>document.documentElement.dataset.device132==='phone';
function needs(view){if(phone())return view==='document-editor105'?['business']:['reference','profiles','business'];if(view==='document-editor105')return ['business'];if(view==='settings-users')return ['profiles'];const names=['reference','journal','business','profiles'];if(view==='settings-business')names.push('legal');if(['submissions','entry-submissions','user-entry-review'].includes(view))names.push('submissions');return names}
function pending(show,message='Loading your workspace…'){document.body.classList.toggle('startup-pending1443',show);let box=document.getElementById('startup1443');if(!box){box=document.createElement('section');box.id='startup1443';box.setAttribute('role','status');box.innerHTML=loading1444.markup()+'<p></p><button class="je-btn je-btn-secondary" hidden>Retry loading</button>';document.body.append(box)}box.hidden=!show;box.querySelector('p').textContent=message;const error=message.includes('could not load');box.classList.toggle('loading-error1444',error);box.querySelector('.loading-orbit1444').hidden=error;box.querySelector('p').classList.toggle('loading-status1444',!error);if(!error)box.querySelector('button').hidden=true;}
window.startupData1443=async function(checkSession){
 const actor=liveProfile.id;const target=Location69.view;pending(true);const job={actor};currentJob=job;
 const guard=fn=>async()=>{checkSession();if(liveProfile?.id!==actor)throw Error('Your account changed while loading.');return fn()};
 const tasks={reference:guard(loadReferenceDataFromSupabase),journal:guard(loadJournalFromSupabase),business:guard(loadBusinessSettingsFromSupabase),submissions:guard(loadSubmissionsFromSupabase),profiles:guard(loadProfilesFromSupabase),legal:guard(loadLegalDocumentsFromSupabase)};
 const ready=new Map();const run=name=>{if(!ready.has(name))ready.set(name,Promise.resolve().then(()=>name==='journal'?run('reference'):null).then(tasks[name]).then(value=>{(job.done??=new Set()).add(name);return value}));return ready.get(name)};
 const critical=needs(target);
 async function loadAll(){try{await Promise.all([...critical.map(run),window.workflowReady1443]);checkSession();if(currentJob!==job)return;pending(false);for(const name of (phone()?critical:Object.keys(tasks)))run(name).catch(error=>{if(currentJob===job&&liveProfile?.id===actor)showCenterStatus('Some background data could not load: '+error.message+'. Use Refresh to retry.',true)});return true}catch(e){if(currentJob===job&&liveProfile?.id===actor){pending(true,'Workspace data could not load: '+e.message);const b=document.querySelector('#startup1443 button');b.hidden=false;b.onclick=()=>{ready.clear();window.workflowReady1443=workflow136.reload({skipJournal:true});b.hidden=true;pending(true);loadAll()};}return false}}
 job.activate=async()=>{const view=Location69.view,required=needs(view);if(required.every(n=>job.done?.has(n))){pending(false);return}pending(true);try{await Promise.all([...required.map(run),window.workflowReady1443]);if(currentJob===job&&Location69.view===view)pending(false)}catch(e){if(currentJob===job&&Location69.view===view){pending(true,'This area could not load: '+e.message);const b=document.querySelector('#startup1443 button');b.hidden=false;b.onclick=()=>{ready.clear();window.workflowReady1443=workflow136.reload({skipJournal:true});b.hidden=true;job.activate()}}}};
 const slow=setTimeout(()=>{if(currentJob===job&&document.body.classList.contains('startup-pending1443'))pending(true,'The connection is taking longer than usual. Your data is still loading…')},12000);
 try{return await loadAll()}finally{clearTimeout(slow)}
};
function ready(){if(window.startup14257)return;const change=window.switchTab;window.switchTab=function(...args){const result=change.apply(this,args);currentJob?.activate?.();return result}}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
})();

;
/* scripts/session-policy1443.js */
/* The adjustable database timeout is retired. device-vault14334 enforces the fixed
   24-hour inactivity deadline before access, on return, and while a tab is open. */
window.loadSessionPolicy1443=async()=>({timeout_minutes:1440,fixed:true});

;
/* scripts/organization14229.js */
/* Organization routing: job titles describe people; permissions authorize actions. */
(()=>{'use strict';
const can=(id,action='view')=>window.access113?.can(id,action)===true;
const actor=()=>typeof liveProfile==='undefined'?'':liveProfile?.id||'';
let profileGeneration=0,journalGeneration=0,homeClient=null,homeRequestActor='',homeRequestClient=null;let homeGeneration=0;let priorJournalLoader=null;let homeActor='',homeData={users:[],balances:{},reports:[]},homeRequest=null;
const esc=v=>escapeHtml(String(v??''));
function homeAllowed(){return can('sub-users-home14229')}
function invalidate(){homeGeneration++;homeActor='';homeClient=null;homeData={users:[],balances:{},reports:[]};homeRequest=null;window.TeamHome14227?.invalidate();}
async function loadHome(force=false){const who=actor(),client=ojmDb;if(!who||!homeAllowed()){invalidate();return homeData}if(homeActor===who&&homeClient===client&&!force)return homeData;if(homeRequest&&homeRequestActor===who&&homeRequestClient===client)return homeRequest;const generation=++homeGeneration;const request=(async()=>{const r=await client.rpc('branch_home14229');if(actor()!==who||ojmDb!==client||!homeAllowed()||generation!==homeGeneration)return {users:[],balances:{},reports:[]};if(r.error)throw r.error;homeActor=who;homeClient=client;homeData=r.data||{users:[],balances:{},reports:[]};return homeData})();homeRequest=request;homeRequestActor=who;homeRequestClient=client;try{return await request}finally{if(homeRequest===request)homeRequest=null}}
function homeUsers(){return homeAllowed()&&homeActor===actor()&&homeClient===ojmDb?homeData.users:[]}
function mayOpen(id){if(!actor()||!can('sub-users-workspace'))return false;return id===actor()||liveProfile.role==='admin'||liveProfiles.some(u=>u.id===id)&&can('user-entry-review')}
function info(j){const route=j?.review_route14229,supervisor=livePermission?.manager_id;const current=!!j&&j.owner_id!==actor()&&can('user-entry-review','approve')&&(liveProfile.role==='admin'||(route?route.current_reviewer===actor():liveProfiles.find(u=>u.id===j.owner_id)?.user_permissions?.manager_id===actor()));return {current,forward:current&&liveProfile.role!=='admin'&&!!supervisor&&!route?.final_approved,next:supervisor,final:!!route?.final_approved,steps:route?.steps||[]}}
function pending(j){return j.status==='submitted'&&info(j).current}
async function loadProfiles(){const who=actor(),client=ojmDb,generation=++profileGeneration;if(!who)return false;const r=await client.rpc('review_directory14229');if(actor()!==who||ojmDb!==client||generation!==profileGeneration)return false;if(r.error)throw Object.assign(Error('User directory could not refresh. '+r.error.message),r.error,{status:r.status||r.error.status});if(actor()!==who)return false;if(!Array.isArray(r.data))throw Error('The complete dataset was not returned.');const next=r.data;if(JSON.stringify(next)===JSON.stringify(liveProfiles))return false;liveProfiles=next;window.renderUserAccessTable?.();window.renderSubUserWorkspace?.();renderOrganization();return true;}
async function loadJournals(){const who=actor(),client=ojmDb,generation=++journalGeneration;if(!who)return false;const r=await client.rpc('review_inbox14229');if(actor()!==who||ojmDb!==client||generation!==journalGeneration)return false;if(r.error)throw Object.assign(Error('Reports could not refresh. '+r.error.message),r.error,{status:r.status||r.error.status});if(actor()!==who)return false;if(!Array.isArray(r.data))throw Error('The complete dataset was not returned.');const next=r.data;if(JSON.stringify(next)===JSON.stringify(reviewStaffJournals))return false;if(priorJournalLoader)await priorJournalLoader();if(actor()!==who||ojmDb!==client||generation!==journalGeneration)return false;reviewStaffJournals=next;renderUserEntryReview();renderSubUserWorkspace();return true;}
async function revalidate(){const who=actor();if(!who)return;try{const peopleChanged=await loadProfiles(),reportsChanged=await loadJournals();if(peopleChanged||reportsChanged)invalidate();else if(document.getElementById('sub-users-home14229')?.classList.contains('active')&&homeAllowed())await window.TeamHome14227?.reload();}catch(e){if(actor()!==who)return;const denied=['42501','ACCESS_REVOKED','PGRST301','PGRST302'].includes(e.code)||[401,403].includes(Number(e.status));if(!denied){showCenterStatus('Showing previously loaded sub-user records. Refresh could not finish: '+e.message,true);return}if(liveProfile?.role!=='admin'){liveProfiles=[{...liveProfile,user_permissions:livePermission||{}}];reviewStaffJournals=[];renderUserEntryReview();renderSubUserWorkspace();}invalidate();showCenterStatus('Current sub-user access could not be refreshed. '+e.message,true)}}
function directory(){if(!actor())return [];const self={...liveProfile,user_permissions:livePermission||{}};const others=(liveProfiles||[]).filter(u=>u.id!==actor()&&u.role!=='admin');return [self,...others]}
// One reporting-tree sequence for the chart and both workspace navigations.
function orderUsers(input){
 const nodes=new Map(),self=typeof liveProfile==='undefined'?null:liveProfile;
 for(const u of [...input,...(liveProfiles||[]),...(self?[{...self,user_permissions:typeof livePermission==='undefined'?self.user_permissions:livePermission}]:[])]){if(!u?.id)continue;const prior=nodes.get(String(u.id))||{};nodes.set(String(u.id),{...prior,...u,user_permissions:{...prior.user_permissions,...u.user_permissions}});}
 const compare=(a,b)=>String(a.full_name||a.name||a.email||'').localeCompare(String(b.full_name||b.name||b.email||''),'en',{sensitivity:'base'})||String(a.id).localeCompare(String(b.id));
 const people=[...nodes.values()].sort(compare),children=new Map(),visited=new Set(),rank=new Map();
 for(const u of people){const manager=String(u.user_permissions?.manager_id||'');if(!children.has(manager))children.set(manager,[]);children.get(manager).push(u);}
 function visit(u){const id=String(u.id);if(visited.has(id))return;visited.add(id);rank.set(id,rank.size);for(const child of children.get(id)||[])visit(child);}
 people.filter(u=>!nodes.has(String(u.user_permissions?.manager_id||''))||String(u.user_permissions?.manager_id)===String(u.id)).forEach(visit);people.forEach(visit);
 return [...input].sort((a,b)=>rank.get(String(a.id))-rank.get(String(b.id))||compare(a,b));
}
function renderOrganization(){const host=document.getElementById('settings-organization14229');if(!host)return;if(!can('settings-organization14229')){host.replaceChildren();host._organization14231='';return}const people=orderUsers((liveProfiles||[]).filter(u=>u.status==='active')),byId=new Map(people.map(u=>[u.id,u])),byManager=new Map();for(const u of people){const id=u.user_permissions?.manager_id;if(!byManager.has(id))byManager.set(id,[]);byManager.get(id).push(u)}const children=id=>byManager.get(id)||[],roots=people.filter(u=>!byId.has(u.user_permissions?.manager_id)),visited=new Set();
 function branch(u){if(visited.has(u.id))return '';visited.add(u.id);const p=u.user_permissions||{},below=children(u.id);return `<li><article class="org-person14231"><span class="org-position14231">${esc(p.job_title||'Position not set')}</span><strong>${esc(u.full_name||u.email)}</strong><small>${esc(p.department14229||'Department not set')}</small><button type="button" class="je-btn je-btn-secondary" data-org-edit14231="${esc(u.id)}">Edit reporting</button></article>${below.length?'<ul>'+below.map(branch).join('')+'</ul>':''}</li>`}
 const tree=roots.map(branch).join(''),unplaced=people.filter(u=>!visited.has(u.id)).map(branch).join('');const html=`<section class="je-card organization-card14231"><header class="je-card-header"><h3 class="je-title">Organization & Reporting</h3></header><p>Each branch shows the assigned supervisor above their team. Reports follow these assignments.</p><div class="organization-scroll14231"><ul class="organization-tree14231">${tree||'<li><p>No active people to display.</p></li>'}</ul>${unplaced?'<h4>Unresolved reporting assignments</h4><ul class="organization-tree14231">'+unplaced+'</ul>':''}</div></section>`;if(host._organization14231===html)return;host._organization14231=html;host.innerHTML=html;host.querySelectorAll('[data-org-edit14231]').forEach(b=>b.onclick=()=>editReporting14231(b.dataset.orgEdit14231));window.headerIcons112?.decorate();window.OrganizationZoom143180?.mount(host);}
async function editReporting14231(id){if(liveProfile?.role!=='admin'||!can('settings-organization14229','edit'))return;const person=liveProfiles.find(u=>u.id===id);if(!person)return;const p=person.user_permissions||{},supervisors=liveProfiles.filter(u=>u.id!==id&&u.status==='active'&&(u.role==='admin'||(u.user_permissions?.module_actions113?['view','approve'].every(a=>u.user_permissions.module_actions113['user-entry-review']?.includes(a)):u.user_permissions?.can_approve)));
 const done=ui108.modal('Edit reporting — '+(person.full_name||person.email),`<form id="organizationEditor14231"><label>Position<input name="position" maxlength="100" value="${esc(p.job_title||'')}"></label><label>Department / Team<input name="department" maxlength="100" value="${esc(p.department14229||'')}"></label><label>Direct supervisor<select name="supervisor"><option value="">No assigned supervisor — administrator review</option>${supervisors.map(u=>`<option value="${esc(u.id)}" ${p.manager_id===u.id?'selected':''}>${esc(u.full_name||u.email)}${u.user_permissions?.job_title?' · '+esc(u.user_permissions.job_title):''}</option>`).join('')}</select></label><p role="status"></p><button type="submit" class="je-btn je-btn-emerald">Save reporting</button></form>`,[{label:'Cancel',value:false}],true),overlay=document.querySelector('.ui-overlay108:last-child'),form=overlay.querySelector('form'),who=actor(),client=ojmDb;
 form.onsubmit=async e=>{e.preventDefault();const button=form.querySelector('[type=submit]'),status=form.querySelector('[role=status]');if(button.disabled||actor()!==who||ojmDb!==client||!can('settings-organization14229','edit'))return;button.disabled=true;try{const values={job_title:form.elements.position.value.trim(),department14229:form.elements.department.value.trim(),manager_id:form.elements.supervisor.value||null};const result=await client.from('user_permissions').update(values).eq('user_id',id).select('user_id,job_title,department14229,manager_id').single();if(result.error)throw result.error;if(result.data?.user_id!==id)throw Error('Reporting save was not confirmed. Reload the structure before retrying.');if(actor()!==who||ojmDb!==client)return;await loadProfiles();if(actor()!==who||ojmDb!==client)return;renderOrganization();invalidate();overlay.resolve108(true);showCenterStatus('Reporting structure saved.')}catch(e){if(actor()!==who||ojmDb!==client)return;status.textContent=e.message||'Reporting save was not confirmed.';showCenterStatus(status.textContent,true)}finally{button.disabled=false}};const guard=setInterval(()=>{if(actor()!==who||ojmDb!==client||!can('settings-organization14229','edit'))overlay.resolve108(false)},200);try{await done}finally{clearInterval(guard)}
}
function managerOptions(selected=''){const select=document.getElementById('userAccessManager'),edited=document.getElementById('userAccessId')?.value;if(!select)return;select.innerHTML='<option value="">No assigned supervisor — administrator review</option>'+(liveProfiles||[]).filter(u=>u.id!==edited&&u.status==='active'&&(u.role==='admin'||(u.user_permissions?.module_actions113?['view','approve'].every(a=>u.user_permissions.module_actions113['user-entry-review']?.includes(a)):u.user_permissions?.can_approve))).map(u=>`<option value="${esc(u.id)}">${esc(u.full_name||u.email)}${u.user_permissions?.job_title?' · '+esc(u.user_permissions.job_title):''}${u.user_permissions?.department14229?' · '+esc(u.user_permissions.department14229):''}</option>`).join('');select.value=selected;}
function reviewArgument(handler,names){const match=String(handler||'').match(new RegExp('(?:'+names+')\\s*\\(\\s*("(?:[^"\\\\]|\\\\.)*"|\'[^\']*\')'));if(!match)return '';try{return match[1][0]==='"'?JSON.parse(match[1]):match[1].slice(1,-1)}catch{return ''}}
function reviewDecoration(){const root=document.getElementById('submissionComparisonOverlay');if(!root)return;const journalId=[...root.querySelectorAll('[onclick]')].map(b=>reviewArgument(b.getAttribute('onclick'),'prepareReviewJournal|returnComparison69|postCompared69')).find(Boolean),journal=journalId&&allReviewJournals().find(j=>j.id===journalId);if(journal&&!root.querySelector('[data-route14229]')){const note=document.createElement('div');note.dataset.route14229='1';note.className='settings-compact-note';const state=info(journal);note.innerHTML='<strong>'+(state.final?'Final approval recorded':state.forward?'Next action: Review & Forward to your direct supervisor':state.current?'Awaiting your final review':'Awaiting the assigned reviewer')+'</strong>'+(state.steps.length?'<ul>'+state.steps.map(s=>'<li>'+esc(s.by_name||s.by)+' — '+(s.action==='forward'?'Reviewed & forwarded to '+esc(s.to_name||s.to):'Final approval')+'</li>').join('')+'</ul>':'');root.querySelector('.compare-footer69')?.before(note);}const buttons=[...root.querySelectorAll('[onclick]')];for(const b of buttons){const id=reviewArgument(b.getAttribute('onclick'),'prepareReviewJournal|approveReviewJournal|prepareComparison69');if(id){const j=allReviewJournals().find(j=>j.id===id),state=info(j);b.textContent=state.forward?'Review & Forward':'Final Approve';b.dataset.permissionAction1440='approve';if(!state.current)b.remove();}if(/postCompared69/.test(b.getAttribute('onclick'))){const id=reviewArgument(b.getAttribute('onclick'),'postCompared69|returnComparison69'),j=id&&allReviewJournals().find(j=>j.id===id),state=info(j);if(!state.current)b.remove();else if(!state.final){b.textContent=state.forward?'Review & Forward':'Final Approve';b.setAttribute('onclick',`prepareReviewJournal(${JSON.stringify(j.id)})`);b.dataset.permissionAction1440='approve';}else if((j.lines||[]).some(l=>!wsIsCollection(l)&&!l.journal_entry_id)&&!can('user-entry-review','post'))b.remove();else if((j.lines||[]).every(wsIsCollection))b.dataset.permissionAction1440='approve';}if(/returnComparison69/.test(b.getAttribute('onclick'))){const id=reviewArgument(b.getAttribute('onclick'),'postCompared69|returnComparison69'),j=id&&allReviewJournals().find(j=>j.id===id);if(j&&(!info(j).current||info(j).steps.length))b.remove();}}
}
function ready(){const sub=APP_PERMISSION_TREE.find(p=>p.id==='sub-users');if(sub&&!sub.children.some(([id])=>id==='sub-users-home14229'))sub.children.unshift(['sub-users-home14229','Main Home (branch summary)']);shell113.addSettings?.('settings-organization14229','Organization & Reporting');if(!document.getElementById('settings-organization14229')){const node=document.createElement('div');node.className='tab-content';node.dataset.module='settings';node.id='settings-organization14229';document.getElementById('settings-system')?.parentElement.append(node);const b=document.createElement('button');b.className='tab-btn';b.textContent='Organization & Reporting';b.setAttribute('onclick',"switchTab('settings-organization14229')");document.querySelector('#nav-module-settings .nav-links')?.append(b);APP_PERMISSION_TREE.find(p=>p.id==='settings')?.children.push([node.id,'Organization & Reporting']);}if(!document.getElementById('sub-users-home14229')){const node=document.createElement('div');node.id='sub-users-home14229';node.dataset.module='sub-users';node.className='tab-content';node.innerHTML='<div id="branchHome14229"></div>';document.getElementById('sub-users-workspace')?.parentElement.append(node);const b=document.createElement('button');b.className='tab-btn';b.textContent='Main Home';b.setAttribute('onclick',"switchTab('sub-users-home14229')");b.dataset.target='sub-users-home14229';document.querySelector('#nav-module-sub-users .nav-links')?.prepend(b);}window.populateUserManagerOptions=managerOptions;window.loadProfilesFromSupabase=loadProfiles;window.loadProfilesWithPermissions=loadProfiles;window.availableSubUsers=directory;const priorAllReviews=window.allReviewJournals;window.allReviewJournals=function(){return actor()?(reviewStaffJournals||[]).filter(j=>j.lines?.length):priorAllReviews()};priorJournalLoader=window.loadStaffJournalsForReview;window.loadStaffJournalsForReview=loadJournals;const open=window.openUserAccessEditor;window.openUserAccessEditor=function(id=''){open(id);const u=liveProfiles.find(u=>u.id===id);document.getElementById('userAccessDepartment14229').value=u?.user_permissions?.department14229||'';managerOptions(u?.user_permissions?.manager_id||'')};window.addEventListener('page113',()=>{if(document.getElementById('settings-organization14229')?.classList.contains('active'))renderOrganization();reviewDecoration();});const compare=window.openSubmissionComparison;window.openSubmissionComparison=async function(...args){const result=await compare.apply(this,args);reviewDecoration();return result;};window.applyGranularPermissionAccess?.();}
window.Organization14229={orderUsers,homeAllowed,loadHome,homeUsers,mayOpen,info,pending,invalidate,renderOrganization,loadProfiles,loadJournals,revalidate};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
})();

/* scripts/private-reminders14229.js */
/* Upcoming reminders are saved only for the authenticated owner, with stable receipts. */
(()=>{'use strict';
const actor=()=>typeof liveProfile==='undefined'?'':liveProfile?.id||'';
const can=a=>window.access113?.can('transactions-recurring',a)===true;
let owner='',revision=0,committed=[],loading=null,loadingActor='',busy=false,pending=null,nextIntent='edit';
const copy=v=>JSON.parse(JSON.stringify(v));
const key=id=>'ojm_reminder_pending14229:'+String(window.OJM_SUPABASE_URL||location.origin)+':'+id;
function paint(){renderRecurringTransactions();renderRecurringWarnings();window.updateHeaderNotices104?.();}
function invalidate(){owner='';revision=0;committed=[];pending=null;loading=null;RecurringStore.items=[];RecurringStore.pendingReminders=[];window.resetRecurringForm?.();document.querySelector?.('[data-reminder-editor14229]')?.closest('.ui-overlay108')?.resolve108(false);document.getElementById('modalRecurringWarnings')?.classList.remove('active');paint()}
function ready(){return owner===actor()&&!!owner&&can('view')}
async function load(force=false){const id=actor();if(!id||!can('view')){invalidate();return []}if(ready()&&!force)return RecurringStore.items;if(loading&&loadingActor===id)return loading;if(owner!==id){RecurringStore.items=[];committed=[];owner='';pending=null;paint();}const request=(async()=>{const r=await ojmDb.rpc('reminder_load14229');if(r.error)throw r.error;if(actor()!==id||!can('view'))return [];owner=id;revision=Number(r.data.revision);committed=copy(r.data.items||[]);RecurringStore.items=copy(committed);try{pending=JSON.parse(sessionStorage.getItem(key(id))||'null')}catch{pending=null}paint();return RecurringStore.items})();loading=request;loadingActor=id;try{return await request}catch(e){if(actor()===id){owner='';RecurringStore.items=[];paint();if(liveProfile?.role==='admin')showCenterStatus('Your reminders could not load. '+e.message,true)}throw e}finally{if(loading===request){loading=null;loadingActor=''}}}
async function persist(){if(!ready()||!can('edit'))throw Error('Upcoming Transactions editing permission is required.');const id=actor();if(!pending){pending={_intent14229:nextIntent,p_key:'reminder-'+crypto.randomUUID(),p_revision:revision,p_items:copy(RecurringStore.items)};try{sessionStorage.setItem(key(id),JSON.stringify(pending))}catch{pending=null;throw Error('Save recovery is unavailable. Your reminder has not been saved.')}}const request=pending;const {_intent14229,...payload}=request;const r=await ojmDb.rpc('reminder_save14229',payload);if(r.error){if(actor()===id){RecurringStore.items=copy(committed);paint();if(/another device|permission|required/i.test(r.error.message)||/^(22|23|42)|^P0001$/.test(r.error.code||'')){pending=null;sessionStorage.removeItem(key(id));owner='';}}throw Error('Save was not confirmed. Retry before making another change. '+r.error.message)}if(actor()!==id||!can('view'))return false;revision=Number(r.data.revision);committed=copy(request.p_items);RecurringStore.items=copy(committed);pending=null;sessionStorage.removeItem(key(id));paint();return true}
async function mutate(fn,intent='edit'){if(busy)return false;const id=actor();busy=true;try{await load();if(actor()!==id)return false;if(!can('edit'))throw Error('Upcoming Transactions editing permission is required.');if(pending){const same=(pending._intent14229||'edit')===intent;await persist();if(actor()!==id)return false;await load(true);if(actor()!==id)return false;showCenterStatus(same?'The previous reminder save is confirmed.':'The previous save is confirmed. Your new action has not been applied; try it again.');return same;}nextIntent=intent;fn();return await persist()}catch(e){if(actor()!==id)return false;if(ready())RecurringStore.items=copy(committed);paint();showCenterStatus(e.message,true);return false}finally{busy=false}}
function install(){const previous=window.loadLiveProfile;window.loadLiveProfile=async function(...args){const result=await previous.apply(this,args);if(liveProfile?.role==='admin')try{await load()}catch{}else invalidate();return result;};window.addEventListener('page113',()=>{if(document.getElementById('transactions-recurring')?.classList.contains('active'))load().catch(()=>{});if(!can('view')&&owner)invalidate();});if(actor()&&liveProfile?.role==='admin')load().catch(()=>{});}
window.PrivateReminders14229={load,save:persist,mutate,ready,invalidate};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install);else install();
})();

;
/* scripts/team-home14227.js */
/* Shared administrator Home. Uses existing read APIs and existing review actions. */
(()=>{'use strict';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const can=t=>!!window.access113?.can(t),admin=()=>!!window.Organization14229?.homeAllowed();
const name=(u={})=>u.full_name||u.name||u.email||'Unnamed user',money=(v,c)=>({LAK:'₭',USD:'$',THB:'฿'}[c]||c+' ')+Number(v||0).toLocaleString('en-US',{maximumFractionDigits:2});
const users=()=>admin()?Organization14229.homeUsers():[],journals=()=>{const ids=new Set(users().map(u=>String(u.id)));return can('user-entry-review')?(reviewStaffJournals||[]).filter(j=>ids.has(String(j.owner_id))):[]};
const paths={people:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M18 8a3 3 0 0 1 0 6M22 21v-2a4 4 0 0 0-3-4',fund:'M4 6c0-4 16-4 16 0s-16 4-16 0v12c0 4 16 4 16 0V6M4 12c0 4 16 4 16 0',review:'M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7',alert:'M12 3 2 21h20zM12 9v5M12 17v1',clock:'M21 12a9 9 0 1 1-3-7M21 3v5h-5M12 7v5l3 2',bolt:'m13 2-9 12h7l-1 8 10-13h-8z',search:'M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',home:'M3 11l9-8 9 8M5 10v11h14V10M10 21v-7h4v7'};
const icon=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]||paths.people}"/></svg>`;
const button=(label,action,value='',cls='')=>`<button type="button" class="th-button ${cls}" data-team-action="${action}" data-value="${esc(value)}">${label}</button>`;
const avatar=u=>`<span class="th-avatar">${esc(name(u).split(/\s+/).map(s=>s[0]).slice(0,2).join(''))}</span>`;
let client=null,request=null;let actor='',epoch='',records=new Map(),errors=new Map(),loading=false,loaded='',generation=0;
const mounts=new Set();
function identity(){const next=admin()?String(liveProfile.id):'',e=String(typeof sessionEpoch1430==='undefined'?'':sessionEpoch1430);if(actor!==next||epoch!==e||client!==ojmDb){actor=next;epoch=e;client=ojmDb;request=null;records.clear();errors.clear();loaded='';loading=false;generation++;for(const m of mounts){m.state={page:'home',query:'',currency:'LAK',owner:'',kind:''};}}return next}
function data(){identity();const us=users(),js=journals(),rows=[];for(const u of us){const allowed=new Set(workspaceRules(u).fundIds.map(String));for(const r of records.get(String(u.id))||[]){const id=String(r.account_id||r.id||'');if(!allowed.has(id))continue;rows.push({...r,id,owner:String(u.id),user:u,currency:r.currency||'LAK'});}}
 const unique=new Map();for(const r of rows)unique.set(r.id+'|'+r.currency,r);
 const totals=Object.create(null);for(const r of unique.values()){const t=totals[r.currency]??={opening:0,received:0,used:0,handover:0,closing:0};for(const k of Object.keys(t))t[k]+=Number(r[k]||0);}
 const pending=js.filter(j=>Organization14229.pending(j)),attention=[...pending.map(j=>({type:'review',id:j.id,owner:String(j.owner_id),text:'Report awaiting review',detail:j.reference||j.seed_key||String(j.period_start||'').slice(0,7)})),...rows.filter(r=>Number(r.closing)<0).map(r=>({type:'fund',id:r.id,owner:r.owner,text:'Negative fund balance',detail:r.name+' · '+money(r.closing,r.currency)}))];
 return {us,js,rows,totals,pending,attention,fundCount:new Set(us.flatMap(u=>workspaceRules(u).fundIds.map(String))).size};
}
function load(force=false){if(!identity())return Promise.resolve();if(loading)return request;if(!force&&(loaded||errors.size))return Promise.resolve();const task=loadData(force);request=task;task.finally(()=>{if(request===task)request=null}).catch(()=>{});return task}
async function loadData(force){loading=true;const token=++generation,who=actor,db=client;errors.clear();if(!loaded)notify();try{const result=await Organization14229.loadHome(force);if(token!==generation||ojmDb!==db||!admin()||String(liveProfile.id)!==who)return;records=new Map(Object.entries(result.balances||{}));loaded=who;window.negativeFunds475?.start(force);}catch(e){if(token===generation&&ojmDb===db){if(!loaded)records.clear();errors.set('home',e.message||'Unavailable')}}finally{if(token===generation&&ojmDb===db){loading=false;notify()}}}

function notice(){return loading&&!loaded?'<p class="th-note" role="status">Loading posted balances…</p>':errors.size?`<p class="th-note" role="alert">${loaded?'Showing previously loaded fund balances. Refresh could not finish.':'Some fund balances could not load.'} ${button('Try again','reload')}</p>`:'';}
function panel(title,body,action='',symbol='people'){return `<section class="th-panel"><header><h3>${title}</h3>${action}</header>${body}</section>`;}
function matchUser(u,q,js){if(!q.trim())return true;const tokens=q.toLowerCase().trim().split(/\s+/).filter(Boolean);const text=[name(u),u.email,u.id,u.user_permissions?.job_title,...workspaceRules(u).fundIds.map(id=>window.PhoneApp132?.accountName(id)||id),...js.filter(j=>String(j.owner_id)===String(u.id)).map(j=>JSON.stringify(j))].join(' ').toLowerCase();return tokens.every(t=>text.includes(t));}
function userRows(d,s,limit){const us=d.us.filter(u=>matchUser(u,s.query,d.js));return us.slice(0,limit||us.length).map(u=>button(`${avatar(u)}<span><b>${esc(name(u))}</b><small>${workspaceRules(u).fundIds.length} assigned funds</small></span><span class="th-open">${Organization14229.mayOpen(u.id)?'Open account ›':'Summary only'}</span>`,'user',u.id,'th-user')).join('')||'<p class="th-empty">No users match your search.</p>';}
function attentionRows(d,s,limit){const rows=d.attention.filter(a=>(!s.owner||s.owner===a.owner)&&(!s.kind||s.kind===a.type));return rows.slice(0,limit||rows.length).map(a=>{const u=d.us.find(u=>String(u.id)===a.owner);return `<div class="th-attention-row">${avatar(u)}<span><b>${esc(name(u))}</b><small>${esc(a.text)}</small><small>${esc(a.detail)}</small></span>${button(a.type==='review'?'Review ›':'Open ›',a.type==='review'?'review':'fund-user',a.type==='review'?a.id:a.owner,'th-warm')}</div>`}).join('')||(loading?'<p class="th-empty">Checking fund balances…</p>':errors.size?'<p class="th-empty">No pending reports. Fund checks are incomplete.</p>':'<p class="th-empty">You’re all caught up.</p>');}
function activity(d,limit){const js=[...d.js].sort((a,b)=>String(b.updated_at||b.submitted_at||b.created_at||b.period_start).localeCompare(String(a.updated_at||a.submitted_at||a.created_at||a.period_start)));const labels={draft:'Saved a draft',submitted:'Submitted a report',returned:'Report returned',approved:'Report approved',approved_pending_post:'Report approved',posted:'Report posted',reviewed:'Report reviewed'};return js.slice(0,limit||js.length).map(j=>{const u=d.us.find(u=>String(u.id)===String(j.owner_id)),date=j.updated_at||j.submitted_at||j.created_at||j.period_start;return button(`${avatar(u)}<span><b>${esc(name(u))}</b><small>${esc(labels[j.status]||String(j.status).replaceAll('_',' '))}</small></span><time>${esc(date?formatAppDate(date):'')}</time>`,j.status==='submitted'?'review':'user',j.status==='submitted'?j.id:j.owner_id,'th-activity')}).join('')||'<p class="th-empty">No recent activity.</p>';}
function select(label,key,options,value){return `<label class="th-filter">${label}<select data-team-field="${key}" aria-label="${label}">${options.map(([v,n])=>`<option value="${esc(v)}" ${v===value?'selected':''}>${esc(n)}</option>`).join('')}</select></label>`;}
function currency(d,s){const cs=Object.keys(d.totals).sort();if(!cs.includes(s.currency))s.currency=cs.includes('LAK')?'LAK':cs[0]||'LAK';return select('Currency','currency',cs.length?cs.map(c=>[c,c]):[['LAK','LAK']],s.currency);}
function snapshot(d,s){const control=currency(d,s),t=d.totals[s.currency];const body=notice()+(t?`<div class="th-money-grid">${[['Received',t.received],['Used / handover',t.used+t.handover],['Remaining',t.closing]].map(([n,v])=>`<div><small>${n}</small><strong>${esc(money(v,s.currency))}</strong></div>`).join('')}</div><div class="th-progress"><i style="width:${Math.max(0,Math.min(100,(t.used+t.handover)/Math.max(1,t.opening+t.received)*100))}%"></i></div><small class="th-note">All-time posted balances · ${esc(s.currency)} only · Shared accounts counted once</small>`:!loading&&!errors.size?'<p class="th-empty">No assigned fund balances yet.</p>':'');return panel('Fund snapshot',body,control,'fund');}
function overview(d,s){const owners=select('User','owner',[['','All users'],...d.us.map(u=>[String(u.id),name(u)])],s.owner),cs=[...new Set(d.rows.map(r=>r.currency))];const curr=select('Currency','fundCurrency',[['','All currencies'],...cs.map(c=>[c,c])],s.fundCurrency||'');const rows=d.rows.filter(r=>(!s.owner||r.owner===s.owner)&&(!s.fundCurrency||r.currency===s.fundCurrency));return `<div class="th-filters">${owners}${curr}</div>${notice()}<div class="th-fund-list">${rows.map(r=>`<article class="th-fund currency-coded14231" data-currency-code="${esc(r.currency)}"><header><span><b>${esc(name(r.user))}</b><small>${esc(r.name)} · ${esc(r.currency)}</small></span>${Organization14229.mayOpen(r.owner)?button('Open account ›','user',r.owner):'<small>Summary only</small>'}</header><dl>${[['Opening','opening'],['Received','received'],['Used','used'],['Handover','handover'],['Remaining','closing']].map(([label,k])=>`<div><dt>${label}</dt><dd>${esc(money(r[k],r.currency))}</dd></div>`).join('')}</dl></article>`).join('')||(!loading?'<p class="th-empty">No fund balances match these filters.</p>':'')}</div>`;}
function html(m){const d=data(),s=m.state;if(!admin())return '';const header=`<header class="th-head ${!m.phone&&s.page==='home'?'th-home-tools14230':''}">${!m.phone&&s.page==='home'?'':`<h2>${icon('home')}${s.page==='home'?'Home':({funds:'Fund overview',attention:'Needs your attention',users:'User workspaces',activity:'Recent activity'}[s.page])}</h2>`}${(m.phone&&(s.page==='home'||s.page==='users'))?`<label class="th-search">${icon('search')}<input type="search" data-team-query value="${esc(s.query)}" placeholder="${m.phone?'Search users, IDs or descriptions':'Search users, entry IDs or descriptions'}" aria-label="Search users, entry IDs or descriptions"></label>`:(!m.phone&&s.page==='home'?'':button('← Sub-users Home','home','',m.phone?'phone-team-back14227':'team-back14227'))}</header>`;
 if(s.page==='funds')return header+overview(d,s);
 if(s.page==='attention')return header+`<div class="th-filters">${select('User','owner',[['','All users'],...d.us.map(u=>[String(u.id),name(u)])],s.owner)}${select('Issue','kind',[['','All issues'],['review','Pending reports'],['fund','Negative balances']],s.kind)}</div>`+notice()+panel('Items requiring action',attentionRows(d,s),'','alert');
 if(s.page==='activity')return header+panel('Latest report activity',activity(d));
 if(s.page==='users')return header+`<div class="th-users th-directory">${userRows(d,s)}</div>`;
 const search=s.query?panel('Search results',userRows(d,s),button('Clear','clear')):'';
 const tiles=[['User access','Settings & permissions','access','people',can('settings-users')],['Review submissions','Pending reports','reviews','review',can('user-entry-review')],['Fund overview','Assigned fund balances','funds','fund',true],['Report History','Approved reports','history','clock',true]].filter(x=>x[4]);
 return header+search+`<div class="th-metrics">${[[d.us.length,'Users','users','people'],[d.fundCount,'Assigned funds','funds','fund'],[d.pending.length,'Pending reviews','reviews','review'],[d.attention.filter(a=>a.type==='fund').length,'Needs attention','attention','alert']].map(([n,label,a,k])=>button(`<span><strong>${n}</strong><b>${label}</b></span><span>›</span>`,a,'','th-metric')).join('')}</div><div class="th-primary">${panel('Needs your attention',notice()+attentionRows(d,{owner:'',kind:''},3),button('View all ›','attention'),'alert')}${panel('Quick access',`<div class="th-quick">${tiles.map(([n,desc,a,k])=>button(`<span><b>${n}</b><small>${desc}</small></span><span>›</span>`,a)).join('')}</div>`,'','bolt')}</div><div class="th-secondary">${panel('Recent activity',activity(d,4),button('View all ›','activity'),'clock')}${snapshot(d,s)}</div>${panel('User workspaces',`<div class="th-users">${userRows(d,{query:''},3)}</div>`,button('View all users ›','users'))}`;
}
function paint(m){if(!m.root.isConnected){mounts.delete(m);return}const doc=m.root.ownerDocument,focused=doc.activeElement?.matches('[data-team-query]')&&m.root.contains(doc.activeElement),pos=focused?doc.activeElement.selectionStart:null;const markup=html(m);if(markup===m.last)return;m.last=markup;m.root.innerHTML=markup;if(focused){const i=m.root.querySelector('[data-team-query]');i?.focus({preventScroll:true});if(pos!=null)try{i.setSelectionRange(pos,pos)}catch{}}}
function notify(){for(const m of mounts)paint(m);navigation()}
function act(m,a,value){if(!admin())return;const s=m.state;if(['home','users','funds','activity','attention'].includes(a)){Object.assign(s,{page:a,query:'',owner:'',kind:''});paint(m);m.root.scrollIntoView({block:'start'});return}if(a==='fund-user'){Object.assign(s,{page:'funds',owner:value,fundCurrency:''});paint(m);m.root.scrollIntoView({block:'start'});return}if(a==='clear'){s.query='';paint(m);return}if(a==='reload'){load(true);return}if(a==='user'){if(Organization14229.mayOpen(value)&&users().some(u=>String(u.id)===value))m.onUser(value);else showCenterStatus('You can view this user’s fund summary, but their workspace is not included in your access.',true);return}if(a==='review'){if(journals().some(j=>String(j.id)===value)&&can('user-entry-review'))m.onReview(value);return}if(a==='reviews'){if(can('user-entry-review'))m.onReview();else{Object.assign(s,{page:'attention',owner:'',kind:'review'});paint(m)}}if(a==='access'&&can('settings-users'))m.onAccess();if(a==='history')reportHistory1443.open();}
function mount(root,options={}){if(!root)return;for(const old of mounts)if(!old.root.isConnected)mounts.delete(old);let m=root._team14227;if(!m){m={root,phone:!!options.phone,state:{page:'home',query:'',currency:'LAK',owner:'',kind:''},...options};root._team14227=m;root.classList.add('team-home14227');mounts.add(m);root.addEventListener('click',e=>{const b=e.target.closest('[data-team-action]');if(b){e.preventDefault();Promise.resolve().then(()=>act(m,b.dataset.teamAction,b.dataset.value)).catch(e=>showCenterStatus(e.message,true))}});root.addEventListener('input',e=>{if(e.target.matches('[data-team-query]')){m.state.query=e.target.value;paint(m)}});root.addEventListener('change',e=>{if(e.target.dataset.teamField){m.state[e.target.dataset.teamField]=e.target.value;paint(m)}});}paint(m);load();return m;}
function home(){
 if(!admin())return;
 window.personalJournal1437?.detach();
 const m=document.getElementById('branchHome14229')?._team14227;
 if(m)Object.assign(m.state,{page:'home',query:'',owner:'',kind:''});
 switchTab('sub-users-home14229');desktop();window.saveLocation69?.();
}
function openUser(id){return window.openWorkspaceUser(String(id));}
function shortName(u){const parts=name(u).trim().split(/\s+/);return parts.length>1?parts[0][0]+'. '+parts.at(-1):parts[0]}
function navigation(){
 const page=document.querySelector('#sub-users-home14229.active,#sub-users-workspace.active');if(!page)return;
 const all=new Map();for(const u of [...users(),...availableSubUsers()])if(Organization14229.mayOpen(String(u.id)))all.set(String(u.id),u);
 const header=page;if(!header)return;
 let nav=header.querySelector('.team-tabs14230');
 if(!nav){nav=document.createElement('nav');nav.className='team-tabs14230';nav.setAttribute('aria-label','Sub-user workspaces');
 nav.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-team-home14230'))home();else if(b.dataset.teamUser14230)openUser(b.dataset.teamUser14230)});
 nav.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)||e.target.tagName!=='BUTTON')return;const buttons=[...nav.querySelectorAll('button')],i=buttons.indexOf(e.target);let next=e.key==='Home'?0:e.key==='End'?buttons.length-1:(i+(e.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length;e.preventDefault();buttons[next]?.focus()});
 nav.innerHTML='<div class="team-user-tabs14231"></div>';nav.addEventListener('input',e=>{if(!e.target.matches('[data-team-nav-query14231]'))return;const m=document.getElementById('branchHome14229')?._team14227;if(m){m.state.query=e.target.value;paint(m)}});header.append(nav);}
 page.querySelectorAll(':scope>.team-tabs14230').forEach(old=>{if(old!==nav)old.remove()});
 const selected=page.id==='sub-users-workspace'?String(activeSubUserTab()?.userId||''):'';
 const html=(admin()?`<button type="button" data-team-home14230 ${!selected?'aria-current="page"':''}>${icon('home')}<span>Home</span></button>`:'')+Organization14229.orderUsers([...all.values()]).map(u=>{const id=String(u.id);return `<button type="button" data-team-user14230="${esc(id)}" title="${esc(name(u))}" aria-label="Open ${esc(name(u))} workspace" ${id===selected?'aria-current="page"':''}>${esc(shortName(u))}</button>`}).join('');
 if(nav._markup14230!==html){const left=nav.scrollLeft,strip=nav.querySelector('.team-user-tabs14231'),stripLeft=strip.scrollLeft;const focus=nav.contains(document.activeElement)?document.activeElement.dataset.teamUser14230||'home':null;nav._markup14230=html;strip.innerHTML=html;nav.scrollLeft=left;strip.scrollLeft=stripLeft;if(focus){const next=[...nav.querySelectorAll('button')].find(b=>focus==='home'?b.hasAttribute('data-team-home14230'):b.dataset.teamUser14230===focus);next?.focus({preventScroll:true})}}
 if(page.id!=='sub-users-home14229')nav.querySelector('.th-search')?.remove();
 if(page.id==='sub-users-home14229'){let search=nav.querySelector('.th-search');if(!search){search=document.createElement('label');search.className='th-search team-search14231';search.innerHTML=icon('search')+'<input type="search" data-team-nav-query14231 placeholder="Search users, IDs, or descriptions" aria-label="Search users, IDs, or descriptions">';nav.append(search)}const input=search.querySelector('input'),m=document.getElementById('branchHome14229')?._team14227;if(document.activeElement!==input)input.value=m?.state.query||'';}
}
function workspaceActions(){
 const panel=document.getElementById('subUserWorkspacePanel'),bar=panel?.querySelector('.v49-desktop-user-actions')||document.querySelector('#sub-users-workspace>.area-banner113>.v49-desktop-user-actions');if(!panel||!bar)return;const header=panel.querySelector('.v49-desktop-user-heading');if(header&&innerWidth>640){if(bar.parentElement!==header){header.querySelector(':scope>.v49-desktop-user-actions')?.remove();header.append(bar);}}
 let back=bar.querySelector('.team-back14227');
 if(admin()&&innerWidth<=640){if(!back){back=document.createElement('button');back.type='button';back.className='je-btn je-btn-secondary team-back14227';back.textContent='Sub-users Home';back.onclick=home;}if(back.parentElement!==bar)bar.prepend(back);}else back?.remove();
 const submit=bar.querySelector('[onclick*="submitWorkspaceForReview"]');if(submit&&submit.textContent!=='Submit'){submit.textContent='Submit';submit.setAttribute('aria-label','Submit for Review');submit.title='Submit for Review';}
 const print=bar.querySelector('[data-print-history1434]');if(print&&print.textContent!=='Print Report')print.textContent='Print Report';
}
function desktop(){
 const main=document.getElementById('sub-users-home14229')?.classList.contains('active'),active=document.getElementById('sub-users-workspace')?.classList.contains('active');
 if(!window.workspaceViews14364?.rendering&&document.body.classList.contains('team-shell14227')!==!!(active||main))document.body.classList.toggle('team-shell14227',!!(active||main));
 if(!window.workspaceViews14364?.rendering&&document.body.classList.contains('team-main14227')!==!!main)document.body.classList.toggle('team-main14227',!!main);
 const root=document.getElementById('branchHome14229');
 if(main&&root){if(!admin()){if(root.childNodes.length)root.replaceChildren();return}mount(root,{onUser:openUser,onReview:id=>{switchTab('user-entry-review');if(id)openSubmissionComparison(id)},onAccess:()=>switchTab('settings-users')});navigation();return;}
 if(!active)return;
 const tab=activeSubUserTab();if(!tab?.userId&&admin()){if(!window.workspaceViews14364?.rendering)home();return}
 workspaceActions();navigation();
}

function ready(){
 const beforeOpen=window.openWorkspaceUser;
 window.openWorkspaceUser=function(id){id=String(id);if(!Organization14229.mayOpen(id)){showCenterStatus('This account is not assigned to you.',true);return false}window.personalJournal1437?.detach();const out=beforeOpen.call(this,id);if(String(activeSubUserTab()?.userId)!==id)return out;if(!document.getElementById('sub-users-workspace')?.classList.contains('active'))switchTab('sub-users-workspace');if(document.querySelector('#subUserWorkspacePanel [data-workspace-owner252]')?.dataset.workspaceOwner252!==id)renderSubUserWorkspace();desktop();window.workflow136?.decorate();window.saveLocation69?.();return out;};
 const beforeActivate=window.activateSubUserTab;
 window.activateSubUserTab=function(key){const tab=openSubUserTabs.find(t=>t.key===key);if(tab&&!tab.userId&&admin())return home();if(tab?.userId)return openUser(tab.userId);return beforeActivate.call(this,key)};
 window.selectSubUserForActiveTab=function(id){return openUser(id)};
 const render=window.renderSubUserWorkspace;window.renderSubUserWorkspace=function(...args){const out=render.apply(this,args);desktop();return out};window.addEventListener('page113',desktop);const reload=window.loadStaffJournalsForReview;window.loadStaffJournalsForReview=async function(...args){const out=await reload.apply(this,args);notify();return out};let queued=false;new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;desktop();})}).observe(document.querySelector('.app-layout')||document.body,{childList:true,subtree:true});desktop();}
window.TeamHome14227={mount,home,notify,ensureLoaded:()=>load(),isLoaded:()=>!!identity()&&loaded===actor,prepare:desktop,usePrepared(result){if(!identity())return;generation++;loading=false;records=new Map(Object.entries(result.balances||{}));loaded=actor;errors.clear();notify();window.negativeFunds475?.start(true);},invalidate:()=>{records.clear();loaded='';generation++;loading=false;notify();if(admin())load(true);},reload:()=>load(true),data};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
})();

;

/* scripts/corrections14231.js */
/* Requested presentation corrections. Database permissions remain authoritative. */
(()=>{'use strict';
const aliases={'settings-maintenance14324':'settings-data14231','settings-appearance113':'settings-system','settings-backup113':'settings-data14231','settings-recovery113':'settings-data14231'};
function removeLink(id){document.querySelectorAll('#nav-module-settings button').forEach(b=>{if((b.getAttribute('onclick')||'').includes("'"+id+"'"))b.remove()})}
function embed(node,parent){if(!node||!parent)return;node.classList.remove('tab-content','active');node.classList.add('embedded-settings14231');parent.append(node)}
let borderChecks=new WeakMap();
function hasModuleBorder(n){if(n.classList.contains('orange-module14231'))return true;const signature=n.className+'|'+n.getAttribute('style'),old=borderChecks.get(n);if(old&&old.signature===signature&&old.parent===n.parentElement)return old.hasBorder;const hasBorder=parseFloat(getComputedStyle(n).borderTopWidth)>=2;borderChecks.set(n,{signature,parent:n.parentElement,hasBorder});return hasBorder}
// Retain decoration for unchanged surfaces. Table row changes cannot affect these panel borders.
const surfaces=new WeakMap();let decorationVersion=0;
const panels='div,section,article,form,details,fieldset,header,summary,h3,h4';
const dialogs='.modal-dialog,.ui-dialog108,.rec-dialog71,.rec-section71,.pay-dialog95,.v49-review-dialog,.v49-adjust-dialog,.source-dialog69,.scheduled-dialog91,.final-records-dialog';
function dirty(records){let changed=false;for(const r of records){if(r.target.nodeType!==1||r.target.closest('table'))continue;const nodes=[...r.addedNodes,...r.removedNodes].filter(n=>n.nodeType===1);if(!nodes.length)continue;const surface=r.target.closest('.tab-content,'+dialogs);if(surface){surfaces.delete(surface);changed=true}else if(nodes.some(n=>n.matches?.('.tab-content,'+dialogs)||n.querySelector?.('.tab-content,'+dialogs)))changed=true;}return changed}
function orange(all=false){if(all){borderChecks=new WeakMap();decorationVersion++;}
 document.querySelectorAll('#settings-accounting .settings-module94').forEach(n=>{if(n.querySelector('header h4')?.textContent.trim()==='Currency Manager')n.classList.add('currency-manager14232')});
 const roots=[...document.querySelectorAll((all?'.tab-content':'.tab-content.active')+','+dialogs)];
 for(const root of roots){if(surfaces.get(root)===decorationVersion)continue;
 const candidates=[root,...(root.matches('.tab-content')?root.querySelectorAll(panels):[])].filter(n=>!n.closest('.area-banner113,.dash-hero112,.scope-options14233,.scope-picker14233,table')&&hasModuleBorder(n));
 for(const n of candidates)if(!n.classList.contains('orange-module14231'))n.classList.add('orange-module14231');
 for(const n of candidates){const inner=!!n.parentElement.closest('.orange-module14231');const depth=inner?'inner':'outer';if(n.dataset.moduleDepth14232!==depth)n.dataset.moduleDepth14232=depth;n.style.removeProperty('border-top-color');n.style.removeProperty('border-top-style');n.style.removeProperty('border-top-width');}
 surfaces.set(root,decorationVersion);
 }
}

function ready(){const system=document.getElementById('settings-system'),banner=document.getElementById('settings-appearance113');embed(banner,system);removeLink('settings-appearance113');shell113.addSettings('settings-data14231','Backup & Recovery');const combined=document.getElementById('settings-data14231');embed(document.getElementById('settings-backup113'),combined);embed(document.getElementById('settings-recovery113'),combined);removeLink('settings-backup113');removeLink('settings-recovery113');const before=window.switchTab;window.switchTab=function(id,...args){const actual=aliases[id]||id,result=before.call(this,actual,...args);if(actual!==id&&document.getElementById(actual)?.classList.contains('active'))requestAnimationFrame(()=>{const target=document.getElementById(id),scroll=document.querySelector('.workspace-scroll');if(target&&scroll)scroll.scrollTo({top:scroll.scrollTop+target.getBoundingClientRect().top-scroll.getBoundingClientRect().top,behavior:'instant'})});return result};orange();let queued=false;const schedule=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;orange()})};new MutationObserver(records=>{if(dirty(records))schedule()}).observe(document.body,{childList:true,subtree:true});window.addEventListener('page113',schedule);window.addEventListener('presentation-ready113',()=>{borderChecks=new WeakMap();decorationVersion++;schedule()});window.addEventListener('resize',()=>{borderChecks=new WeakMap();decorationVersion++;schedule()});window.addEventListener('beforeprint',()=>orange(true));}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
})();

;

/* scripts/currency-colors14231.js */
/* Shared currency colors for desktop and phone account choices. */
(()=>{'use strict';const selector='.currency-tag,.currency-symbol-badge,.currency-coded14231';function paint(n){const code=(n.dataset.currencyCode||n.dataset.currency||n.title||n.textContent||'').trim().toUpperCase();const known=['LAK','USD','THB','EUR'];const currency=known.find(c=>code.includes(c))||({'₭':'LAK','$':'USD','฿':'THB','€':'EUR'}[code])||code.match(/\b[A-Z]{3}\b/)?.[0]||'OTHER';n.classList.remove('currency-lak','currency-usd','currency-thb','currency-eur','currency-other','currency-custom');if(known.includes(currency))n.classList.add('currency-'+currency.toLowerCase());else if(currency==='OTHER')n.classList.add('currency-other');else{const hue=[...currency].reduce((s,c)=>s+c.charCodeAt(0),0)*47%360;n.classList.add('currency-custom');n.style.setProperty('--currency-custom-bg',`hsl(${hue} 55% 95%)`);n.style.setProperty('--currency-custom-border',`hsl(${hue} 48% 68%)`);n.style.setProperty('--currency-custom-text',`hsl(${hue} 62% 30%)`)}}function sync(root=document){if(root.matches?.(selector))paint(root);root.querySelectorAll?.(selector).forEach(paint)}function ready(){sync();new MutationObserver(rs=>{for(const r of rs){if(r.type==='attributes'&&r.target.matches(selector))paint(r.target);else r.addedNodes.forEach(n=>{if(n.nodeType===1)sync(n)})}}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-currency-code','data-currency','title']})}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready()})();

;
/* scripts/financial-numbers14231.js */
/* Shared money presentation. Symbols never enter the editable or saved value. */
(()=>{'use strict';const native=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value');
const app=()=>{try{return typeof ApplicationSettings!=='undefined'?ApplicationSettings:{system:{numberFormat:parent.PhoneApp132?.numberFormat?.()||'1,234.56'}}}catch{return null}};
const excluded=n=>/^(vacationAllowance|sickAllowance|minorSickAllowance|personalAllowance|bereavementAllowance)$/.test(n.name)||/year|month|date|phone|code|prefix|sequence|digits|identifier|(?:^|[_-])id(?:$|[_-])|timeout|warning|width|height|font|margin/i.test(n.id+' '+n.name)||n.closest('#document-editor105,.page-setup1427,.doc-images-dialog112');
const monetary=n=>['text','number'].includes(n.type)&&!n.matches('[role=combobox],.account-search1428,.je-line-acc')&&!/description|name|memo|reference|type|email|phone|status|frequency|currency/i.test(n.id+' '+n.name)&&!excluded(n)&&!/percent|percentage|exchange|hours|days|minutes|quantity|qty|count|(?:^|[_-])age(?:$|[_-])/i.test(n.id+' '+n.name)&&(n.matches('.je-line-dr,.je-line-cr,.staff-entry-debit,.staff-entry-credit,.staff-line-amount,.v56-amount,.fund-allocation-input,.adjustment-input69,[data-financial-number],[data-ai-amount],[data-debit],[data-credit],[data-staff-amount],[data-simple="amount"],.num')||/salary|wage|amount|gross|netpay|taxable|taxbase|opening|closing|balance|advance|reimbursement|deduction|bonus|allowance|penalty|ceiling|ssoMaxBase|pit.*(?:from|to)/i.test(n.id+' '+n.name));
function separators(){const style=app()?.system?.numberFormat;return style==='1.234,56'?['.',',']:style==='1 234,56'?[' ',',']:[',','.']}
function grouped(raw,places=2){const [group,decimal]=separators(),text=String(raw),negative=text.trim().startsWith('-');if(!text)return '';const cleaned=text.replace(new RegExp('[^0-9'+(decimal==='.'?'\\.':',')+']','g'),'');if(!cleaned)return negative?'-':'';const parts=cleaned.split(decimal),whole=(parts.shift()||'0');return (negative?'-':'')+whole.replace(/\B(?=(\d{3})+(?!\d))/g,group)+(cleaned.includes(decimal)&&places?decimal+parts.join('').slice(0,places):'')}
function parse(raw){const [group,decimal]=separators();return Number(String(raw).split(group).join('').replace(decimal,'.'))}
function format(n){const before=native.get.call(n),at=n.selectionStart??before.length,meaningful=ch=>/\d/.test(ch)||ch===separators()[1]||ch==='-',digits=[...before.slice(0,at)].filter(meaningful).length,result=grouped(before,Number(n.dataset.precision88||2));if(result===before)return;native.set.call(n,result);let i=0,count=0;while(i<result.length&&count<digits){if(meaningful(result[i]))count++;i++}if(at===before.length)i=result.length;try{n.setSelectionRange(i,i)}catch{}}
function bridge(n){if(n.type!=='number'||n.dataset.numeric88||excluded(n))return;const initial=n.value;n.type='text';n.inputMode='decimal';n.dataset.numeric88='true';n.dataset.precision88=n.step==='any'?'6':n.step.includes('.')?String(n.step.split('.')[1].length):monetary(n)?'2':'0';Object.defineProperty(n,'value',{configurable:true,get(){const raw=native.get.call(this);return raw?String(parse(raw)):''},set(v){const [,decimal]=separators();native.set.call(this,v===''?'':grouped(String(v).replace('.',decimal),Number(this.dataset.precision88)))}});Object.defineProperty(n,'valueAsNumber',{configurable:true,get(){return this.value?Number(this.value):NaN},set(v){this.value=Number.isFinite(v)?v:''}});n.value=initial}
function accounts(){try{return typeof AccountingStore!=='undefined'?AccountingStore.accounts:parent.PhoneApp132?.accounts()||[]}catch{return []}}
function code(n){if(n.closest('form[data-template-edit14319]'))return n.closest('tr')?.querySelector('[name=currency]')?.value||baseCurrency14231();if(n.id==='recStatement71'&&typeof currentReport71!=='undefined')return currentReport71?.currency||'';const row=n.closest('tr,.journal-line132,.staff-line14225,.simple-row1430'),value=row?.querySelector('.je-line-acc')?.value;let account;if(value&&typeof getSelectedAccountInfo==='function')account=getSelectedAccountInfo(value);if(!account&&row)for(const select of row.querySelectorAll('select')){account=accounts().find(a=>String(a.id||a.code)===select.value);if(account)break}if(account)return account.currency_code||account.currency||'';const allocation=accounts().find(a=>String(a.id||a.code)===String(n.dataset.fundId||'').split('|')[0]);if(allocation)return allocation.currency_code||allocation.currency;const form=n.form||n.closest('form,.card'),currency=form?.querySelector('[name="currency"],#recurringCurrency,[name="payCurrency"],[data-currency-select]');return n.dataset.currency||n.closest('[data-currency-code]')?.dataset.currencyCode||currency?.value||n.closest('.journal-money102')?.dataset.currency||baseCurrency14231()}
const symbol=c=>({LAK:'₭',USD:'$',THB:'฿',EUR:'€'}[c]||c||'¤');
function money(n){let wrap=n.closest('.journal-money102,.simple-amount1444,.money-field14231');if(!wrap){wrap=document.createElement('span');wrap.className='money-field14231';n.before(wrap);wrap.append(n)}let mark=wrap.querySelector('.journal-currency102,[data-currency1430],.money-symbol14231');if(!mark){mark=document.createElement('span');mark.className='money-symbol14231';wrap.prepend(mark)}mark.classList.add('money-symbol14231');const c=wrap.classList.contains('journal-money102')?wrap.dataset.currency||'':code(n);if(mark.dataset.currencyCode!==c)mark.dataset.currencyCode=c;mark.title=c;const text=c?symbol(c):'';if(mark.textContent!==text)mark.textContent=text;n.dataset.money14231='true';n.style.setProperty('text-align','right','important');if(wrap.hidden!==n.hidden)wrap.hidden=n.hidden;}
function baseCurrency14231(){try{return typeof CurrencyStore!=='undefined'?(CurrencyStore.currencies.find(c=>c.isBase)?.code||'LAK'):'LAK'}catch{return 'LAK'}}
function displayCurrency14231(n){if(n.closest('[data-plain-number]'))return null;const row=n.closest('tr'),table=n.closest('table'),index=n.cellIndex,header=table?.tHead?.rows[table.tHead.rows.length-1]?.cells[index]?.textContent||'';if(/(?:^|\b)(?:id|code|number|quantity|qty|count|entries|days|hours|age|year|rate|percent|%)\b/i.test(header))return null;const codes=['LAK','USD','THB','EUR'];const col=codes.find(c=>new RegExp('\\b'+c+'\\b').test(header));if(col)return col;const badge=row?.querySelector('[data-currency-code],.currency-symbol-badge');if(badge)return badge.dataset.currencyCode||badge.title||({'₭':'LAK','$':'USD','฿':'THB','€':'EUR'}[badge.textContent.trim()]);const cell=row&&[...row.cells].find(c=>codes.includes(c.textContent.trim()));if(cell)return cell.textContent.trim();if(row){let prev=row.previousElementSibling;while(prev){const currency=prev.querySelector('[data-currency-code]');if(currency)return currency.dataset.currencyCode;prev=prev.previousElementSibling}}return n.dataset.currency||n.closest('[data-currency-code]')?.dataset.currencyCode||baseCurrency14231()}
const within=(root,selector)=>[...(root.matches?.(selector)?[root]:[]),...root.querySelectorAll(selector)];
function displays(root=document){within(root,'td.num,td.amount82,.currency-cell97,[data-financial-display],.personal-recent1437 b,.th-money-grid strong').forEach(n=>{if(n.childElementCount)return;const text=n.textContent.trim(),match=text.match(/^(?:([₭$฿€]|LAK|USD|THB|EUR)\s*)?(-?[0-9][0-9,. ]*)(?:\s*([₭$฿€]|LAK|USD|THB|EUR))?$/);if(!match)return;const currency=match[1]||match[3]||displayCurrency14231(n);if(!currency)return;const mark=document.createElement('span'),value=document.createElement('span');mark.className='financial-display-symbol14231';mark.textContent=symbol(currency);value.className='financial-display-value14231';value.textContent=match[2].trim();n.classList.add('financial-display14231');n.replaceChildren(mark,value)})}
function scan(root=document){within(root,'input').forEach(n=>{window.markJournalInput143127?.(n);bridge(n);if(monetary(n)){money(n);format(n)}});displays(root)}
// Immediate Post Entry amount suffixes; receipt/account/memo fields are excluded.
const shortcutField143126=n=>n instanceof HTMLInputElement&&!n.disabled&&!n.readOnly&&!!n.closest('#journalEntry98,#aiPreparation143160')&&n.matches('.je-line-dr,.je-line-cr,[data-simple="amount"],[data-ai-amount]');
function expandAmount143126(input,key){
 const powers={h:2,k:3,m:6,b:9,t:12},power=powers[key.toLowerCase()];
 if(power===undefined)return false;
 const raw=native.get.call(input),end=input.selectionEnd??raw.length,start=input.selectionStart??end;
 // A suffix applies to the complete number before it, never a middle selection.
 if(start!==raw.length||end!==raw.length)return false;
 const [group,decimal]=separators(),text=raw.split(group).join('').replace(decimal,'.').trim();
 if(!/^\d+(?:\.\d*)?$/.test(text))return false;
 const [whole,fraction='']=text.split('.'),digits=whole+fraction,pivot=whole.length+power;
 const expanded=digits.padEnd(pivot,'0'),integer=(expanded.slice(0,pivot)||'0').replace(/^0+(?=\d)/,''),tail=expanded.slice(pivot).replace(/0+$/,'');
 if(tail.length>2||BigInt(integer)*100n+BigInt((tail||'').padEnd(2,'0'))>BigInt(Number.MAX_SAFE_INTEGER)){window.showCenterStatus?.('That amount exceeds the supported exact amount range.',true);return false;}
 const result=grouped(integer+(tail?decimal+tail:''),2);
 window.JournalUndo143103?.checkpoint();native.set.call(input,result);
 input.setSelectionRange(result.length,result.length);
 input.dispatchEvent(new Event('input',{bubbles:true}));window.JournalUndo143103?.record();return true;
}
function shortcut143126(e){
 const input=e.target;if(!shortcutField143126(input)||e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
 const key=e.type==='keydown'?e.key:e.inputType==='insertText'?e.data:null;
 if(!key||!key.match(/^[a-z]$/i))return;
 e.preventDefault();expandAmount143126(input,key);
}
document.addEventListener('keydown',shortcut143126,true);
document.addEventListener('beforeinput',shortcut143126,true);
function ready(){scan();document.addEventListener('focusin',e=>{const n=e.target;if(n instanceof HTMLInputElement&&!excluded(n)&&(n.dataset.numeric88||monetary(n)))format(n)});document.addEventListener('input',e=>{const n=e.target;if(n instanceof HTMLInputElement&&!excluded(n)&&(n.dataset.numeric88||monetary(n))){format(n);if(monetary(n))money(n)}});document.addEventListener('change',()=>scan());document.addEventListener('formdata',e=>e.target.querySelectorAll('[data-numeric88]').forEach(n=>{if(n.name&&!n.disabled)e.formData.set(n.name,n.value)}));const pending=new Set();let queued=false;
new MutationObserver(records=>{
 for(const r of records){
  // A currency/header change can affect sibling values. Revisit that table or
  // form, but never unrelated retained workspaces.
  const target=r.target.nodeType===1?r.target:r.target.parentElement;
  if(!target||target.closest('.financial-display-symbol14231,.financial-display-value14231,.money-symbol14231'))continue;
  const context=target.closest('table,form,.journal-line132,.staff-line14225,.simple-row1430');
  if(context)pending.add(context);
  else {if(target.matches('td.num,td.amount82,.currency-cell97,[data-financial-display],.personal-recent1437 b,.th-money-grid strong'))pending.add(target);for(const n of r.addedNodes)if(n.nodeType===1)pending.add(n);}
 }
 if(queued||!pending.size)return;queued=true;requestAnimationFrame(()=>{queued=false;const roots=new Set(pending);pending.clear();for(const root of roots){let parent=root.parentElement;while(parent&&!roots.has(parent))parent=parent.parentElement;if(root.isConnected&&!parent)scan(root)}});
}).observe(document.body,{childList:true,subtree:true,characterData:true});}
window.financialNumbers14231={scan};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();})()
;

;
/* scripts/archive-scopes14232.js */
/* Shared archive selection: pure local copies; no database SDK. */
(()=>{'use strict';const scopes=[{"id": "journal", "group": "Transactions", "label": "Journal and transaction history", "tables": ["journal_entries", "journal_lines", "vouchers14299", "voucher_versions14299"]}, {"id": "periods", "group": "Transactions", "label": "Period closing and review", "tables": ["accounting_periods", "period_findings", "year_closings136", "book_sessions136", "audit_reviews136", "correction_sessions136"]}, {"id": "submissions", "group": "Transactions", "label": "Entry submissions", "tables": ["entry_submissions"]}, {"id": "scheduled", "group": "Transactions", "label": "Scheduled transactions", "tables": ["scheduled_journals", "scheduled_journal_lines", "scheduled_journal_occurrences", "recurring_transactions"]}, {"id": "reminders", "group": "Transactions", "label": "Upcoming reminders", "tables": ["recurring_reminders", "upcoming_reminders14229"]}, {"id": "todos", "group": "Transactions", "label": "To-do lists", "tables": ["workspace_todos136", "todo_completions1443"]}, {"id": "staff", "group": "Sub-users", "label": "Entries, reports and review routing", "tables": ["staff_journals", "staff_journal_lines", "approved_reports1443", "review_routes14229", "report_review_steps14229"]}, {"id": "funds", "group": "Sub-users", "label": "Fund adjustments and activity", "tables": ["fund_adjustment_requests", "fund_adjustment_lines", "workspace_notifications"]}, {"id": "payroll", "group": "Payroll", "label": "Payroll runs and lines", "tables": ["payroll_runs", "payroll_lines"]}, {"id": "hr", "group": "Human Resources", "label": "Employees and leave records", "tables": ["payroll_employees", "payroll_leave_records", "employees", "legal_documents"]}, {"id": "tax", "group": "Tax & SSO", "label": "Tax and SSO records", "tables": ["tax_sso_records"]}, {"id": "reports", "group": "Transactions", "label": "Budget requests, allocations and saved operational reports", "tables": ["operational_reports"]}, {"id": "documents", "group": "Reports & Documents", "label": "Saved documents", "tables": ["company_documents105"]}, {"id": "audit", "group": "Auditing", "label": "Audit log", "tables": ["audit_log"]}, {"id": "deleted", "group": "Auditing", "label": "Deleted-record history", "tables": ["record_deletions108"]}, {"id": "chart", "group": "Accounts", "label": "Chart of Accounts and sub-accounts", "tables": ["accounts", "sub_accounts", "currencies"], "protected": true}, {"id": "settings", "group": "Settings", "label": "Saved accounting and business settings", "tables": ["business_settings", "accounting_id_settings", "print_settings", "presentation_settings113"], "protected": true}, {"id": "access", "group": "Settings", "label": "Users, permissions and fund assignments", "tables": ["profiles", "user_permissions", "user_fund_assignments"], "protected": true}],references=["accounts", "sub_accounts", "currencies", "profiles", "user_permissions", "user_fund_assignments", "business_settings", "accounting_id_settings", "print_settings", "presentation_settings113", "voucher_settings14299", "voucher_sequences14299", "budget_templates14313", "budget_settings14313", "entry_prefix_reservations", "staff_entry_sequences"];
const copy=x=>JSON.parse(JSON.stringify(x));
const rows=(p,t)=>p.tables?.[t]||p.auditTrail?.[t]||[];
const key=r=>String(r.id??r.user_id??r.journal_id??r.code??JSON.stringify(r));
function select(pack,ids,range){const selected=scopes.filter(s=>ids.includes(s.id));if(!selected.length)throw Error('Choose at least one module.');const original=copy(pack),wanted=new Set(selected.flatMap(s=>s.tables)),tables={},picked={},from=range?.p_from||null,to=range?.p_to||null;
 const within=(a,b)=>!a||(!to||a<=to)&&(!from||(b||a)>=from);
 const indexes=new Map(),byId=(table,id)=>{if(!indexes.has(table))indexes.set(table,new Map(rows(original,table).map(r=>[String(r.id),r])));return indexes.get(table).get(String(id));};
 const date=r=>r.voucher_date||r.transaction_date||r.period_start||r.occurrence_date||r.line_date||r.due_date||r.data?.date||r.data?.from||r.data?.month&&r.data.month+'-01'||r.created_at?.slice(0,10)||'';
 const linkedDate={voucher_versions14299:['vouchers14299','voucher_id'],journal_lines:['journal_entries','journal_entry_id'],payroll_lines:['payroll_runs','payroll_run_id'],staff_journal_lines:['staff_journals','staff_journal_id'],approved_reports1443:['staff_journals','journal_id'],fund_adjustment_lines:['fund_adjustment_requests','request_id']};
 for(const t of wanted){const items=rows(original,t).filter(r=>{let parent;if(linkedDate[t]){const [table,field]=linkedDate[t];parent=byId(table,r[field]);}const record=parent||r;const month=record.data?.month;const monthEnd=/^\d{4}-\d{2}$/.test(month||'')?new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5)),0)).toISOString().slice(0,10):'';return within(date(record),record.period_end||record.data?.to||monthEnd)});tables[t]=items;picked[t]=items.map(r=>({id:key(r)}))}
 for(const t of references)if(['accounts','sub_accounts','currencies','profiles','voucher_settings14299','voucher_sequences14299'].includes(t)||wanted.has(t)||['budget_templates14313','budget_settings14313'].includes(t)&&ids.includes('reports')||['user_fund_assignments'].includes(t)&&ids.includes('staff'))tables[t]=copy(rows(original,t));
 const deps={voucher_id:'vouchers14299',journal_entry_id:'journal_entries',adjustment_for_entry_id:'journal_entries',corrected_by_entry_id:'journal_entries',accounting_period_id:'accounting_periods',period_finding_id:'period_findings',staff_journal_id:'staff_journals',journal_id:'staff_journals',payroll_run_id:'payroll_runs',request_id:'fund_adjustment_requests',employee_id:'payroll_employees'};
 let changed=true;while(changed){changed=false;for(const list of Object.values(tables))for(const record of [...list])for(const [field,t] of Object.entries(deps)){if(!record[field])continue;const parent=byId(t,record[field]);if(parent&&!(tables[t]||[]).some(x=>key(x)===key(parent))){(tables[t]??=[]).push(copy(parent));changed=true}}
 for(const [parent,child,field] of [['journal_entries','journal_lines','journal_entry_id'],['vouchers14299','voucher_versions14299','voucher_id'],['staff_journals','staff_journal_lines','staff_journal_id'],['payroll_runs','payroll_lines','payroll_run_id']]){const ids=new Set((tables[parent]||[]).map(key));for(const row of rows(original,child))if(ids.has(String(row[field]))&&!(tables[child]||[]).some(x=>key(x)===key(row))){(tables[child]??=[]).push(copy(row));changed=true}}}
 // Requests and allocations form one archive family, including dates outside the range.
 if(wanted.has('operational_reports')){let again=true;while(again){again=false;const selected=new Set((tables.operational_reports||[]).map(key));for(const r of rows(original,'operational_reports')){if(r.data?.kind!=='finance')continue;const parent=r.data?.requestId14316;const linked=parent&&selected.has(String(parent))||(tables.operational_reports||[]).some(x=>x.data?.requestId14316===r.id);if(linked&&!selected.has(key(r))){tables.operational_reports.push(copy(r));again=true}}}picked.operational_reports=(tables.operational_reports||[]).map(r=>({id:key(r)}))}
 tables.journal_entries??=[];tables.journal_lines??=[];
 // A linked journal is always complete and participates in the audit; dependencies are disclosed.
 for(const t of ['journal_entries','journal_lines','staff_journals','staff_journal_lines','payroll_runs','payroll_lines'])if(tables[t])picked[t]=tables[t].map(r=>({id:key(r)}));
 const auditTrail={};for(const t of ['audit_log','record_deletions108'])if(tables[t]){auditTrail[t]=tables[t];delete tables[t]}
 const out={...original,tables,auditTrail,from,to,scope14232:ids,archiveSelection:{rows:picked,categories:Object.fromEntries(selected.map(s=>[s.label,s.tables.reduce((n,t)=>n+rows({tables,auditTrail},t).length,0)])),total:Object.values(picked).reduce((n,x)=>n+x.length,0)},supportingTables14232:Object.keys(tables).filter(t=>!wanted.has(t))};if(from&&(wanted.has('journal_entries')||tables.journal_entries.length)){out.ledgerOpening143106=window.auditEngine14232.openingContext(original,out,from);}else delete out.ledgerOpening143106;if(!ids.includes('documents'))out.storage=[];return out;}
window.archiveScopes14232={scopes,references,select,rows,key};})();

/* scripts/audit-engine14232.js */
/* Local audit calculations and edits. Deliberately has no network or application SDK. */
(()=>{'use strict';const clone=x=>JSON.parse(JSON.stringify(x)),key=(r,table)=>{const columns=({voucher_sequences14299:['year_no','kind'],journal_sources14253:['journal_line_id','source_line_id'],menu_item_ingredients:['menu_item_id','inventory_item_id'],accounting_operations136:['backend','transaction_id'],document_download_passwords14312:['owner_id','id']})[table];if(columns&&columns.every(k=>r[k]!=null))return JSON.stringify(columns.map(k=>r[k]));return String(r.id??r.user_id??r.journal_id??r.code??r.year??r.stem??r.owner_id??r.request_key??r.sample_key??r.table_name??r.name??JSON.stringify(r))};
const rows=(p,t)=>p.tables?.[t]||p.auditTrail?.[t]||[];
function validate(p){window.backupValidation1441.validate(p);return p}
const cents=v=>{const n=Number(v);if(v==null||v===''||!Number.isFinite(n)||!Number.isSafeInteger(Math.round(n*100)))throw Error('Invalid or unsafe journal amount');return Math.round(n*100)};
function base(l,side){if((l.currency_code||l.currency)==='LAK')return cents(l[side]||0);const saved=l['base_'+side];if(saved!=null)return cents(saved);if(!Number(l[side]||0))return 0;const rate=Number(l.book_rate_lak||l.fx_rate_lak);return rate>0&&Number.isFinite(rate)?cents(Number(l[side])*rate):null}
const technical=a=>a.is_technical===true||a.isTechnical===true||a.account_type==='SYSTEM'||!!a.account_purpose&&a.account_purpose!=='regular';
function balances(p,{performance=false}={}){
 const entries=new Map(rows(p,'journal_entries').filter(r=>r.status==='posted').map(r=>[r.id,r])),accounts=new Map(rows(p,'accounts').map(r=>[r.id,r])),map=new Map(),opening=p.ledgerOpening143106;
 const get=(id,c)=>{const a=accounts.get(id);if(!a)return null;const k=id+'|'+c;let v=map.get(k);if(!v){v={id,code:a.code,name:a.name,type:technical(a)?'SYSTEM':a.account_type,currency:c,opening:0,debit:0,credit:0,baseOpening:0,baseDebit:0,baseCredit:0,missingRates:0};map.set(k,v)}return v};
 if(!performance)for(const b of opening?.balances||[]){const v=get(b.account_id,b.currency);if(!v)continue;v.opening+=cents(b.balance);v.baseOpening+=b.base_balance==null?0:cents(b.base_balance);v.missingRates+=Number(b.missing_rates||0)||(b.base_balance==null?1:0)}
 for(const l of rows(p,'journal_lines')){const e=entries.get(l.journal_entry_id);if(!e)continue;const date=l.line_date||e.transaction_date;if(p.to&&date>p.to)continue;const prior=p.from&&date<p.from;if(performance&&(prior||e.source==='system'&&(/^YEAR-CLOSE-/.test(e.reference||'')||/^Year-end closing /.test(e.memo||''))))continue;const a=accounts.get(l.account_id);if(!a)continue;const v=get(a.id,l.currency_code||a.currency_code||'LAK'),dr=cents(l.debit||0),cr=cents(l.credit||0),bd=base(l,'debit'),bc=base(l,'credit');
  if(prior){v.opening+=dr-cr;if(bd!=null&&bc!=null)v.baseOpening+=bd-bc}else{v.debit+=dr;v.credit+=cr;if(bd!=null)v.baseDebit+=bd;if(bc!=null)v.baseCredit+=bc}if(bd==null||bc==null)v.missingRates++;
 }
 for(const v of map.values()){v.net=(v.opening+v.debit-v.credit)/100;v.baseNet=v.missingRates?null:(v.baseOpening+v.baseDebit-v.baseCredit)/100;for(const k of ['opening','debit','credit','baseOpening','baseDebit','baseCredit'])v[k]/=100;v.averageRate=v.currency==='LAK'?1:v.net&&v.baseNet!=null&&v.baseNet/v.net>0?v.baseNet/v.net:null;}return map;
}
// Opening metadata contains only prior lines omitted from the file; linked older journals remain complete.
function openingContext(source,selected,from){if(!from)return null;const inherited=source.ledgerOpening143106,sourceEntries=new Map(rows(source,'journal_entries').map(e=>[e.id,e])),selectedIds=new Set(rows(selected,'journal_lines').map(l=>String(l.id))),all=new Map();
 const get=(id,c)=>{const k=id+'|'+c;let b=all.get(k);if(!b){b={account_id:id,currency:c,balance:0,base_balance:0,missing_rates:0};all.set(k,b)}return b};
 if(inherited?.asOf===from&&inherited.complete){for(const b of inherited.balances){all.set(b.account_id+'|'+b.currency,{...b,balance:cents(b.balance),base_balance:cents(b.base_balance??b.known_base_balance??0),missing_rates:Number(b.missing_rates||0)||(b.base_balance==null?1:0)})}}
 else if(source.from)throw Error('This older period archive has no verified opening balances. Prepare a new copy from the database.');
 for(const l of rows(source,'journal_lines')){const e=sourceEntries.get(l.journal_entry_id);if(e?.status!=='posted'||(l.line_date||e.transaction_date)>=from)continue;const has=selectedIds.has(String(l.id)),sign=inherited?.asOf===from&&inherited.complete&&!inherited.omittedOnly?(has?-1:0):(has?0:1);if(!sign)continue;const b=get(l.account_id,l.currency_code),bd=base(l,'debit'),bc=base(l,'credit');b.balance+=sign*(cents(l.debit||0)-cents(l.credit||0));if(bd==null||bc==null)b.missing_rates+=sign;else b.base_balance+=sign*(bd-bc)}
 return {asOf:from,complete:true,omittedOnly:true,balances:[...all.values()].map(b=>({...b,balance:b.balance/100,base_balance:b.missing_rates?null:b.base_balance/100,known_base_balance:b.base_balance/100}))};
}
function differences(a,b){const before=balances(a),after=balances(b),keys=new Set([...before.keys(),...after.keys()]);return [...keys].map(k=>{const old=before.get(k),next=after.get(k),row=next||old,originalBase=old?.baseNet??(old?null:0),adjustedBase=next?.baseNet??(next?null:0);return {...row,originalDebit:old?.debit||0,originalCredit:old?.credit||0,original:old?.net||0,adjusted:next?.net||0,difference:((next?.net||0)*100-(old?.net||0)*100)/100,originalBase,adjustedBase,baseDifference:originalBase==null||adjustedBase==null?null:(Math.round(adjustedBase*100)-Math.round(originalBase*100))/100}}).sort((a,b)=>String(a.code).localeCompare(String(b.code))||a.currency.localeCompare(b.currency))}
function changedRows(a,b){const out=[];for(const t of new Set([...Object.keys(a.tables||{}),...Object.keys(b.tables||{}),...Object.keys(a.auditTrail||{}),...Object.keys(b.auditTrail||{})])){const old=new Map(rows(a,t).map(r=>[key(r,t),r])),next=new Map(rows(b,t).map(r=>[key(r,t),r]));for(const id of new Set([...old.keys(),...next.keys()]))if(JSON.stringify(old.get(id))!==JSON.stringify(next.get(id)))out.push({table:t,id,original:old.get(id)||null,adjusted:next.get(id)||null})}return out}
function create(data,label='Loaded data'){if(data?.format==='oonjai-audit-14232'){validate(data.original);validate(data.working);return {format:data.format,caseId:data.caseId||crypto.randomUUID(),label:data.label||label,original:clone(data.original),working:clone(data.working),notes:String(data.notes||''),savedAt:data.savedAt||null,nextAdjustmentNumber:Math.max(1,Number.isSafeInteger(data.nextAdjustmentNumber)?data.nextAdjustmentNumber:1)}}validate(data);return {format:'oonjai-audit-14232',caseId:crypto.randomUUID(),label,original:clone(data),working:clone(data),notes:'',savedAt:null}}
function container(p,t){if(Object.hasOwn(p.auditTrail||{},t))return p.auditTrail[t];return (p.tables[t]??=[])}
function apply(state,patch,forward=true){const trial=clone(state.working);for(const p of patch){const list=container(trial,p.table),index=list.findIndex(r=>key(r,p.table)===p.id),v=forward?p.after:p.before;if(v==null){if(index>=0)list.splice(index,1)}else if(index>=0)list[index]=clone(v);else list.push(clone(v))}validate(trial);state.working=trial;return state}
function edit(state,t,id,next){const before=rows(state.working,t).find(r=>key(r,t)===id);if(!before)throw Error('Record is no longer available.');if(key(next,t)!==id)throw Error('The record identifier must stay unchanged.');if(t==='journal_lines'&&['debit','credit','currency_code','fx_rate_lak','book_rate_lak'].some(k=>next[k]!==before[k])){next={...next};for(const side of ['debit','credit']){delete next['base_'+side];const value=base(next,side);next['base_'+side]=value==null?null:value/100}}const patch=[{table:t,id,before:clone(before),after:clone(next)}];apply(state,patch);return patch}
function adjustment(state,data){if((!/^\d{4}-\d{2}-\d{2}$/.test(data.date)||!Number.isFinite(Date.parse(data.date))||new Date(data.date).toISOString().slice(0,10)!==data.date)||!data.memo.trim())throw Error('Choose a date and description.');const lines=data.lines.filter(l=>l.account_id||l.debit||l.credit);if(lines.length<2)throw Error('Use at least two lines.');const sums=Object.create(null);for(const l of lines){const a=rows(state.working,'accounts').find(a=>a.id===l.account_id),dr=Number(l.debit)||0,cr=Number(l.credit)||0;if(!a||a.is_posting===false||a.currency_code==='NA'||dr<0||cr<0||!(dr>0^cr>0)||!Number.isFinite(dr+cr)||Math.abs((dr+cr)*100-Math.round((dr+cr)*100))>.00001)throw Error('Each line needs a posting account and one positive amount with at most two decimals.');l.currency_code=a.currency_code;l.debit=dr;l.credit=cr;sums[a.currency_code]=(sums[a.currency_code]||0)+dr-cr}if(Object.values(sums).some(n=>Math.abs(n)>.005))throw Error('Balance debit and credit separately for each currency.');const sequence=[...rows(state.original,'journal_entries'),...rows(state.working,'journal_entries')].reduce((next,r)=>/^AUDIT-\d+$/.test(r.entry_no||'')?Math.max(next,Number(r.entry_no.slice(6))+1):next,state.nextAdjustmentNumber||1);const id='audit-'+crypto.randomUUID(),entry={id,entry_no:'AUDIT-'+String(sequence),transaction_date:data.date,memo:data.memo,status:'posted',source:'audit_local',audit_adjustment14232:true},patch=[{table:'journal_entries',id,before:null,after:entry},...lines.map((l,i)=>{const id='audit-'+crypto.randomUUID();return {table:'journal_lines',id,before:null,after:{...l,id,journal_entry_id:entry.id,line_no:i+1,line_date:data.date}}})];apply(state,patch);state.nextAdjustmentNumber=sequence+1;return patch}
function journalChecks(p){const groups=Object.create(null);for(const l of rows(p,'journal_lines')){const k=l.journal_entry_id+'|'+l.currency_code;groups[k]=(groups[k]||0)+(Number(l.debit)||0)-(Number(l.credit)||0)}return Object.entries(groups).filter(([,v])=>Math.abs(v)>.005).map(([journal,difference])=>({journal,difference}))}
window.auditEngine14232={clone,key,rows,create,edit,apply,adjustment,balances,openingContext,base,differences,changedRows,journalChecks};})();

;
/* scripts/audit-storage14232.js */
/* One audit working file per local workspace. No main-app storage is read. */
(()=>{'use strict';let db;async function open(){if(!db)db=new Promise((resolve,reject)=>{const r=indexedDB.open('oonjai-audit-only14232',1);r.onupgradeneeded=()=>r.result.createObjectStore('working_files',{keyPath:'id'});r.onerror=()=>reject(Error('Local audit storage is unavailable. Download your working copy before leaving.'));r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();db=null};resolve(r.result)}}).catch(e=>{db=null;throw e});return db}
async function read(id='standalone'){const d=await open();return new Promise((resolve,reject)=>{const r=d.transaction('working_files','readonly').objectStore('working_files').get(id);r.onsuccess=()=>{try{resolve(window.deviceVault14334?deviceVault14334.unpack(r.result,'oonjai-audit-only14232:'+id)||null:r.result||null)}catch(e){reject(e)}};r.onerror=()=>reject(r.error)})}
async function save(id,value,expected){const d=await open();return new Promise((resolve,reject)=>{const tx=d.transaction('working_files','readwrite'),s=tx.objectStore('working_files');let revision;tx.oncomplete=()=>resolve(revision);tx.onabort=()=>reject(Error('This local audit was changed in another tab. Download your copy and reopen it.'));tx.onerror=()=>reject(tx.error);const get=s.get(id);get.onsuccess=()=>{try{const old=window.deviceVault14334?deviceVault14334.unpack(get.result,'oonjai-audit-only14232:'+id):get.result;if((old?.revision||0)!==expected){tx.abort();return}revision=expected+1;s.put(window.deviceVault14334?{...deviceVault14334.pack({id,revision,value},'oonjai-audit-only14232:'+id),id}:{id,revision,value})}catch(e){tx.abort();reject(e)}}})}
window.auditStorage14232={read,save};})();

;
/* The signed file keeps exact database numeric values through browsers and Excel. */
(()=>{
'use strict';
const modules={journal:'Journal & history',staff:'Staff reports & cashier',payroll:'Payroll & attendance',tax:'Tax & SSO',vouchers:'Vouchers',reports:'Operational reports',schedules:'Scheduled occurrences',reconciliation:'Reconciliation',audit:'Audit logs & deletion history'};
const $=id=>document.getElementById(id);
function chunks(text,size){
 const out=[];
 for(let start=0;start<text.length;){
  let end=Math.min(start+size,text.length);
  if(end<text.length&&/[\uD800-\uDBFF]/.test(text[end-1]))end--;
  out.push(text.slice(start,end));start=end;
 }
 return out;
}
function rawTables(pack){
 const tables={...pack.reference,...pack.tables},attendance=[];
 for(const part of pack.attendance||[])for(const item of part.items){
  attendance.push(JSON.stringify({run_id:part.id,employee_id:item.employee,source:item.bucket,date:item.day.date,day:item.day}));
 }
 if(attendance.length)tables.attendance_days=attendance;
 return tables;
}
function viewsOf(pack){
 const views={};
 for(const [table,source] of Object.entries(rawTables(pack))){
  if(!source.length)continue;
  const rows=source.map(line=>JSON.parse(line)),widths=new Map();
  const display=v=>v==null?'':typeof v==='object'?JSON.stringify(v):v;
  for(const row of rows)for(const [field,val] of Object.entries(row)){
   const v=display(val),n=typeof v==='string'?chunks(v,30000).length:1;
   widths.set(field,Math.max(widths.get(field)||1,n));
  }
  const grid=[[...widths].flatMap(([name,n])=>Array.from({length:n},(_,i)=>i?name+' (part '+(i+1)+')':name))];
  for(const row of rows)grid.push([...widths].flatMap(([name,n])=>{
   const v=display(row[name]),parts=typeof v==='string'?chunks(v,30000):[v];
   return Array.from({length:n},(_,i)=>parts[i]??'');
  }));
  views[table]=grid;
 }
 return views;
}
async function workbook(file,pack){
 const blob=await archiveXlsx129.create({format:'oonjai-readable-194',rawValues:true,views:viewsOf(pack)});
 const zip=await JSZip.loadAsync(await blob.arrayBuffer());
 const xml=JSON.stringify(file).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 zip.file('customXml/item1.xml',new TextEncoder().encode('<?xml version="1.0" encoding="UTF-8"?><backup xmlns="urn:oonjai:portable:328">'+xml+'</backup>'));
 const path='xl/_rels/workbook.xml.rels';
 zip.file(path,(await zip.file(path).async('string')).replace('</Relationships>','<Relationship Id="portableBackup" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/customXml" Target="../customXml/item1.xml"/></Relationships>'));
 return zip.generateAsync({type:'blob',compression:'DEFLATE'});
}
async function readBackup(file){
 if(!/\.xlsx$/i.test(file.name))return JSON.parse(await file.text());
 await optionalTools14335.load('zip');
 const zip=await JSZip.loadAsync(await file.arrayBuffer()),part=zip.file('customXml/item1.xml');
 if(!part)throw Error('Choose the original Raw Excel workbook or the restorable JSON downloaded here.');
 const doc=new DOMParser().parseFromString(new TextDecoder().decode(await part.async('uint8array')),'application/xml');
 if(doc.documentElement.namespaceURI!=='urn:oonjai:portable:328')throw Error('The workbook backup is unreadable.');
 return JSON.parse(doc.documentElement.textContent);
}
async function sheetRows(pack){
 const result=[],encoder=new TextEncoder(),now=new Date().toISOString();
 for(const [table,rows] of Object.entries(rawTables(pack))){
  for(const raw of rows){
   const row=JSON.parse(raw),key=(table==='attendance_days'?['run_id','employee_id','source','date']:pack.keys[table]).map(k=>row[k]);
   const id=key.length===1?String(key[0]):JSON.stringify(key);
   const bytes=await crypto.subtle.digest('SHA-256',encoder.encode(table+'\n'+raw));
   const hash=Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
   chunks(raw,28000).forEach((part,i)=>result.push(['portable-'+hash+':'+(i+1),table,'BACKUP',now,id,String(i+1),part]));
  }
 }
 return result;
}
const csv=rows=>'\ufeff'+rows.map(row=>row.map(v=>'"'+v.replaceAll('"','""')+'"').join(',')).join('\r\n');
function downloadUrl(url,name){
 const link=document.createElement('a');
 link.href=url;link.download=name;document.body.append(link);link.click();link.remove();
}
function save(blob,name){
 const url=URL.createObjectURL(blob);
 try{downloadUrl(url,name);}finally{setTimeout(()=>URL.revokeObjectURL(url),60000);}
}
async function deletionZip(file,pack,stem){
 const raw=await workbook(file,pack),zip=new JSZip();
 zip.file(stem+'-Raw.xlsx',await raw.arrayBuffer(),{compression:'STORE'});
 zip.file(stem+'-Backup.json',new TextEncoder().encode(JSON.stringify(file)),{compression:'DEFLATE'});
 return zip.generateAsync({type:'blob',mimeType:'application/zip'});
}
function install(host,legacy){
 const section=document.createElement('section');section.id='portable328';section.className='panel113';
 section.innerHTML='<header><h2>Backup &amp; Recovery</h2></header><fieldset><legend>Period and records</legend><div class="portable-fields"><label>Period<select name="period"><option value="month">Month</option><option value="custom">Custom dates</option><option value="year">Year</option><option value="quarter">Quarter</option></select></label><label data-for="month">Month<input type="month" name="month"></label><label data-for="year quarter">Year<input type="number" name="year" min="1900" max="2200"></label><label data-for="quarter">Quarter<select name="quarter"><option>1</option><option>2</option><option>3</option><option>4</option></select></label><label data-for="custom">From<input type="date" name="from"></label><label data-for="custom">Through<input type="date" name="to"></label></div><details class="portable-modules"><summary>All modules</summary><label><input type="checkbox" data-all checked> Select all</label>'+Object.entries(modules).map(([k,v])=>'<label><input type="checkbox" data-module="'+k+'" checked> '+v+'</label>').join('')+'</details></fieldset>'+
 '<fieldset><legend>Download</legend><div class="portable-actions"><button data-act="excel">Raw Excel (.xlsx)</button><button data-act="backup">Restorable backup (.json)</button><button data-act="csv">Google Sheets (.csv)</button></div></fieldset>'+
 '<fieldset><legend>Google archives</legend><button type="button" data-act="google-refresh">Refresh both Google archives</button></fieldset>'+
 '<fieldset><legend>Database</legend><div class="portable-actions"><button data-act="restore">Restore from file</button><button data-act="delete" class="portable-danger">Delete selected records</button></div><p>Restore accepts an original Excel or JSON backup. Deletion first downloads a ZIP with the raw Excel data and restorable JSON. Locked periods are included. Employee records, leave requests and leave balances stay in HR. Partial payroll months remove only attendance on the selected dates.</p></fieldset><p role="status" aria-live="polite"></p>';
 host.replaceChildren(section);if(legacy)section.append(legacy);
 const get=name=>section.querySelector('[name="'+name+'"]'),msg=section.querySelector('[role=status]'),all=section.querySelector('[data-all]'),boxes=[...section.querySelectorAll('[data-module]')];
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Vientiane'}).format(new Date());
 get('month').value=today.slice(0,7);get('year').value=today.slice(0,4);get('from').value=today.slice(0,4)+'-01-01';get('to').value=today;
 function sync(e){
  section.querySelectorAll('[data-for]').forEach(n=>n.hidden=!n.dataset.for.split(' ').includes(get('period').value));
  if(e?.target===all)boxes.forEach(n=>n.checked=all.checked);
  const selected=boxes.filter(n=>n.checked);
  all.checked=selected.length===boxes.length;all.indeterminate=!!selected.length&&!all.checked;
  section.querySelector('.portable-modules summary').textContent=all.checked?'All modules':selected.length===1?modules[selected[0].dataset.module]:selected.length+' modules selected';
 }
 section.addEventListener('change',sync);sync();
 function selection(){
  const period=get('period').value,month=get('month').value,year=Number(period==='month'?month.slice(0,4):get('year').value),q=Number(get('quarter').value);
  const start=period==='month'?Number(month.slice(5)):period==='quarter'?(q-1)*3+1:1,length=period==='month'?1:period==='quarter'?3:12;
  const date=(m,d)=>new Date(Date.UTC(year,m-1,d)).toISOString().slice(0,10);
  if(period!=='custom'&&(!year||!start))throw Error('Choose a valid period.');
  const from=period==='custom'?get('from').value:date(start,1),to=period==='custom'?get('to').value:date(start+length,0);
  if(!from||!to||from>to)throw Error('Choose a valid start and end date.');
  const groups=boxes.filter(n=>n.checked).map(n=>n.dataset.module);
  if(!groups.length)throw Error('Select at least one module.');
  return {p_from:from,p_to:to,p_groups:groups};
 }
 let busy=false;
 async function action(kind,upload){
  if(busy)return;
  const actor=liveProfile?.id,db=ojmDb;
  const guard=()=>{if(!actor||actor!==liveProfile?.id||db!==ojmDb||!window.shell113?.admin())throw Error('Please sign in again as administrator.');};
  const rpc=async(action,params)=>{guard();const {data,error}=await db.rpc('portable_backup328',{p_action:action,...params});guard();if(error)throw Error(error.message);return data;};
  const fieldsets=[...section.querySelectorAll(':scope>fieldset')];
  busy=true;fieldsets.forEach(n=>n.disabled=true);msg.textContent='Working…';
  try{
   guard();
   if(kind==='google-refresh'){const {refreshArchives}=await import(new URL('integrations/google-sheets/refresh.mjs?v=143.488',document.baseURI).href);await refreshArchives(db,guard,msg);return;}
   const sel=upload?null:selection();
   const confirm=(title,html,label,danger=false)=>ui108.modal(title,html,[{label:'Cancel',value:false},{label,value:true,danger,primary:!danger}]);
   const period=r=>escapeHtml(formatAppDate(r.from))+' – '+escapeHtml(formatAppDate(r.to));
   const describe=r=>'<p>'+period(r)+' · '+r.modules.map(k=>escapeHtml(modules[k])).join(', ')+'</p>';
   if(kind==='delete'||kind==='restore'){
    const restoring=kind==='restore';
    msg.textContent=restoring?'Reading backup…':'Preparing the backup for this selection…';
    const file=restoring?await readBackup(upload):await rpc('export',sel);
    const info=await rpc('inspect',{p_file:file});
    if(!info.counts||!Object.hasOwn(info.counts,'audit_log')||Object.hasOwn(info.counts,'payroll_leave_records'))throw Error('This backup or database predates HR leave protection.');
    if(!info.total){msg.textContent='There are no matching operational records.';return;}
    const summary=describe(info)+'<p>'+info.total.toLocaleString()+' affected records.</p>';
    let agreed=false;
    if(restoring){
     agreed=await confirm('Restore backup?',summary+'<p>Existing identical records are skipped.</p>','Restore records');
    }else{
     const pack=JSON.parse(file.payload),stem='Oon-Jai-'+info.from+'-to-'+info.to;
     const name=stem+'-Before-Deletion.zip';
     msg.textContent='Creating the raw Excel and restorable JSON files…';
     const blob=await deletionZip(file,pack,stem);guard();
     const url=URL.createObjectURL(blob);
     try{
      downloadUrl(url,name);
      agreed=await confirm('Save the ZIP before deleting',summary+'<p>Check Downloads for <strong>'+name+'</strong>. The ZIP contains the raw Excel workbook and restorable JSON.</p><p><a href="'+url+'" download="'+name+'">Download the ZIP again</a></p><p>Confirm after the ZIP is saved. This permanently clears the selected records, including locked periods.</p>','ZIP saved — permanently delete',true);
     }finally{setTimeout(()=>URL.revokeObjectURL(url),60000);}
    }
    if(!agreed){msg.textContent='Cancelled.';return;}
    const result=await rpc(restoring?'restore':'delete',restoring?{p_file:file}:{...sel,p_expected:file.signature});
    msg.textContent=restoring?result.changed+' records restored. '+result.alreadyPresent+' already present.':result.changed+' records cleared.';
    window.yearWindow14333?.invalidateMemory();
    window.dispatchEvent(new CustomEvent('transactions-reset14316',{detail:{scopes:info.modules}}));
    if(result.changed){
     const saved=msg.textContent;
     try{
      await window.localFirst14333?.invalidateConfirmed();guard();
      await window.startup14257?.revalidate?.(true,{includeInboxes:false});guard();
      msg.textContent=saved;
     }catch{if(actor===liveProfile?.id&&db===ojmDb)msg.textContent=saved+' Refresh the workspace to reload reports.';}
    }
    return;
   }
   const file=await rpc('export',sel),pack=JSON.parse(file.payload);
   const stem='Oon-Jai-'+pack.from+'-to-'+pack.to;
   if(!Object.hasOwn(pack.tables,'audit_log')||Object.hasOwn(pack.tables,'payroll_leave_records'))throw Error('The database backup update is still pending.');
   if(kind==='backup'){save(new Blob([JSON.stringify(file)],{type:'application/json'}),stem+'-Backup.json');msg.textContent='Backup downloaded.';return;}
   if(kind==='excel'){const blob=await workbook(file,pack);guard();save(blob,stem+'-Raw.xlsx');msg.textContent='Raw Excel downloaded.';return;}
   if(kind==='csv'){const rows=await sheetRows(pack);guard();save(new Blob([csv(rows)],{type:'text/csv;charset=utf-8'}),stem+'-Source-Records.csv');msg.textContent='CSV downloaded.';}
  }catch(e){if(actor===liveProfile?.id&&db===ojmDb)msg.textContent=e.message||String(e);}
  finally{busy=false;fieldsets.forEach(n=>n.disabled=false);}
 }
 section.addEventListener('click',e=>{
  const kind=e.target.closest('[data-act]')?.dataset.act;if(!kind||busy)return;
  if(kind==='restore'){
   const input=document.createElement('input');input.type='file';input.accept='.json,.xlsx';
   input.onchange=()=>{if(input.files[0])void action(kind,input.files[0]);};input.click();
  }else void action(kind);
 });
}
window.portable328={install};
})();
;
/* scripts/data-tools14232.js */
/* Portable backup and protected recovery. */
(()=>{'use strict';const $=id=>document.getElementById(id),S=archiveScopes14232,esc=v=>escapeHtml(String(v??''));let prepared=null,preparedOwner='',generation=0,preparingVersion=null,contextClient=typeof ojmDb==='undefined'?null:ojmDb;
const admin=()=>window.shell113?.admin()&&window.access113?.can('settings-data14231');
async function rpc(name,args={}){if(!admin())throw Error('Administrator access required.');const actor=liveProfile.id,client=ojmDb,r=await client.rpc(name,args);if(!admin()||liveProfile?.id!==actor||ojmDb!==client)throw Error('Account changed.');if(r.error)throw Error(r.error.message);return r.data}
function status(id,text,bad=false){const n=$(id);if(n){n.textContent=text;n.classList.toggle('error',bad)}}
async function download(filename,data){const blob=new Blob([JSON.stringify(data)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);try{const delivered=await (window.exportCenter14337?exportCenter14337.fromLink(a):a.click());if(delivered===false)throw Error('The export was not prepared. Try again before continuing.');return blob}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000)}}
async function digest(blob){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()))].map(x=>x.toString(16).padStart(2,'0')).join('')}
function scopeHTML(prefix,checked){const groups=[...new Set(S.scopes.map(s=>s.group))];return `<div class="scope-picker14233 data-scope14232"><label id="${prefix}ScopeLabel14233">Modules and sub-modules</label><button type="button" class="scope-trigger14233" role="combobox" aria-expanded="false" aria-controls="${prefix}ScopeOptions14233" aria-labelledby="${prefix}ScopeLabel14233"><span>${checked?'Everything selected':'Choose modules…'}</span><span aria-hidden="true">⌄</span></button><div id="${prefix}ScopeOptions14233" class="scope-options14233" hidden><label class="scope-all14232"><input type="checkbox" data-scope-all="${prefix}" ${checked?'checked':''}>Everything${checked?' — recommended for a backup':''}</label>${groups.map(g=>`<section class="scope-group14233"><label class="scope-group-label14233"><input type="checkbox" data-scope-group="${esc(g)}" ${!checked&&S.scopes.filter(s=>s.group===g).every(s=>s.protected)?'disabled':''} ${checked?'checked':''}>${esc(g)}</label><div>${S.scopes.filter(s=>s.group===g).map(s=>`<label><input type="checkbox" data-scope="${s.id}" ${checked?'checked':''} ${!checked&&s.protected?'disabled':''}>${esc(s.label)}${!checked&&s.protected?' — preserved':''}</label>`).join('')}</div></section>`).join('')}</div></div>`}
function wireScopes(root,invalidate){const picker=root.querySelector('.scope-picker14233'),trigger=picker.querySelector('.scope-trigger14233'),popup=picker.querySelector('.scope-options14233');const close=()=>{popup.hidden=true;trigger.setAttribute('aria-expanded','false')};trigger.onclick=()=>{const show=popup.hidden;document.querySelectorAll('.scope-options14233').forEach(n=>{n.hidden=true;n.previousElementSibling?.setAttribute('aria-expanded','false')});popup.hidden=!show;trigger.setAttribute('aria-expanded',String(show))};document.addEventListener('pointerdown',e=>{if(!picker.contains(e.target))close()});picker.addEventListener('keydown',e=>{if(e.key==='Escape'){close();trigger.focus()}});window.addEventListener('page113',close);root.addEventListener('change',e=>{const n=e.target;if(!n.closest('.scope-picker14233'))return;if(n.dataset.scopeAll!==undefined)root.querySelectorAll('[data-scope]:not(:disabled)').forEach(x=>x.checked=n.checked);if(n.dataset.scopeGroup)root.querySelectorAll('[data-scope]:not(:disabled)').forEach(x=>{if(S.scopes.find(s=>s.id===x.dataset.scope)?.group===n.dataset.scopeGroup)x.checked=n.checked});for(const group of root.querySelectorAll('[data-scope-group]')){const boxes=[...root.querySelectorAll('[data-scope]:not(:disabled)')].filter(x=>S.scopes.find(s=>s.id===x.dataset.scope).group===group.dataset.scopeGroup);group.checked=boxes.length>0&&boxes.every(x=>x.checked);group.indeterminate=!group.checked&&boxes.some(x=>x.checked)}const boxes=[...root.querySelectorAll('[data-scope]:not(:disabled)')],selected=boxes.filter(x=>x.checked),all=root.querySelector('[data-scope-all]');all.checked=boxes.every(x=>x.checked);all.indeterminate=!all.checked&&selected.length>0;trigger.firstElementChild.textContent=all.checked?'Everything selected':selected.length===1?S.scopes.find(s=>s.id===selected[0].dataset.scope).label:selected.length?selected.length+' areas selected':'Choose modules…';invalidate()})}
function periodHTML(){return `<div class="form113"><label>Period<select name="period"><option value="year">Year</option><option value="quarter">Quarter</option><option value="month">Month</option><option value="custom">Custom dates</option><option value="all">All time</option></select></label><label data-range="year quarter">Year<input name="year" type="number" min="2000" max="2200" value="${new Date().getFullYear()}"></label><label data-range="quarter">Quarter<select name="quarter">${[1,2,3,4].map(i=>`<option value="${i}">Q${i}</option>`).join('')}</select></label><label data-range="month">Month<input name="month" type="month" value="${new Date().toISOString().slice(0,7)}"></label><label data-range="custom">From<input type="date" name="from"></label><label data-range="custom">To<input type="date" name="to"></label></div>`}
function rangeVisibility(f){f.querySelectorAll('[data-range]').forEach(n=>n.hidden=!n.dataset.range.split(' ').includes(f.elements.period.value))}

function scopeIDs(root){return [...root.querySelectorAll('[data-scope]:checked:not(:disabled)')].map(n=>n.dataset.scope)}
function range(formID='archiveExport129'){const f=$(formID),kind=f.elements.period.value,year=Number(f.elements.year.value);let p_from=null,p_to=null;if(['year','quarter'].includes(kind)&&(!Number.isInteger(year)||year<2000||year>2200))throw Error('Choose a year from 2000 to 2200.');if(kind==='quarter'&&![1,2,3,4].includes(Number(f.elements.quarter.value)))throw Error('Choose a valid quarter.');if(kind==='month'&&!/^\d{4}-(0[1-9]|1[0-2])$/.test(f.elements.month.value))throw Error('Choose a valid month.');if(kind==='year'){p_from=year+'-01-01';p_to=year+'-12-31'}else if(kind==='quarter'){const m=(Number(f.elements.quarter.value)-1)*3;p_from=new Date(Date.UTC(year,m,1)).toISOString().slice(0,10);p_to=new Date(Date.UTC(year,m+3,0)).toISOString().slice(0,10)}else if(kind==='month'){p_from=f.elements.month.value+'-01';const [y,m]=f.elements.month.value.split('-').map(Number);p_to=new Date(Date.UTC(y,m,0)).toISOString().slice(0,10)}else if(kind==='custom'){p_from=f.elements.from.value;p_to=f.elements.to.value}if(kind!=='all'&&(!/^\d{4}-\d{2}-\d{2}$/.test(p_from)||!/^\d{4}-\d{2}-\d{2}$/.test(p_to)||p_from>p_to))throw Error('Choose a valid date range.');return {p_from,p_to}}
async function snapshot(dates,check,includeDocuments=true){const read=async(name,args)=>{check();const v=await rpc(name,args);check();return v};const client=ojmDb,valid=()=>{check();if(ojmDb!==client)throw Error('Connection changed. Prepare the copy again.')};const pack=await read('backup_export143106',dates);pack.project=window.OJM_SUPABASE_URL;pack.archiveSelection=await read('accounting_archive_preview127',dates);pack.auditTrail=await read('accounting_archive_audit126');for(const [t,key] of [['year_closings136','year'],['book_sessions136','id'],['audit_reviews136','id'],['approved_reports1443','journal_id']]){const rows=[];for(let offset=0;;offset+=500){valid();const r=await client.from(t).select('*').order(key).range(offset,offset+499);valid();if(r.error)throw Error('Cannot include '+t+': '+r.error.message);if(!Array.isArray(r.data))throw Error('Cannot include incomplete table '+t);rows.push(...r.data);if(r.data.length<500)break}pack.tables[t]=rows}
 for(const [t,items] of Object.entries(pack.archiveSelection.rows||{})){const map=new Map((pack.tables[t]||[]).map(r=>[S.key(r),r]));items.forEach(r=>map.set(S.key(r),{...map.get(S.key(r)),...r}));pack.tables[t]=[...map.values()]}
 const parents=new Set((pack.tables.staff_journals||[]).map(r=>String(r.id))),missing=[...new Set((pack.tables.staff_journal_lines||[]).map(r=>r.staff_journal_id).filter(id=>id&&!parents.has(String(id))))];if(missing.length){const items=await read('accounting_archive_staff_parents128',{p_ids:missing});if(items.length!==missing.length)throw Error('Linked sub-user records are missing.');pack.tables.staff_journals.push(...items)}
 // Include shared HR schedules and every linked private attachment in complete copies.
 for(const t of ['hr_calendar_settings14306','hr_calendar_events14306','hr_calendar_history14306']){const rows=[];for(let offset=0;;offset+=500){valid();const r=await client.from(t).select('*').order('id').range(offset,offset+499);valid();if(r.error){if(['42P01','PGRST205'].includes(r.error.code))break;throw Error('Cannot include '+t+': '+r.error.message)}if(!Array.isArray(r.data))throw Error('Cannot include incomplete table '+t);rows.push(...r.data);if(r.data.length<500){pack.tables[t]=rows;break}}}
 if(includeDocuments){pack.storage||=[];const files=new Set(pack.storage.map(f=>f.bucket+'/'+f.name));for(const e of pack.tables.payroll_employees||[])for(const f of e.data?.documents14306||[]){if(!f.path?.startsWith(e.id+'/'))throw Error('Invalid employee document path.');const key='hr-documents14306/'+f.path;if(!files.has(key)){files.add(key);pack.storage.push({bucket:'hr-documents14306',name:f.path})}}}
 if(!includeDocuments)pack.storage=[];let bytes=JSON.stringify(pack).length;for(const file of pack.storage||[]){valid();const r=await client.storage.from(file.bucket).download(file.name);valid();if(r.error)throw Error('Cannot include uploaded file '+file.name);bytes+=r.data.size*1.4;if(bytes>45*1024*1024)throw Error('Copy is over 45 MB. Choose a smaller period.');file.hash=await digest(r.data);file.bytes=r.data.size;file.mime=r.data.type;file.data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(r.data)})}if(bytes>45*1024*1024)throw Error('Copy is over 45 MB.');valid();backupValidation1441.validate(pack);return pack}
function fields(){generation++;prepared=null;preparedOwner='';$('archiveReview129').hidden=true;rangeVisibility($('archiveExport129'))}
async function prepare(){if(!admin())return;const owner=liveProfile.id,client=ojmDb,version=++generation,statusID='archiveStatus14232';const check=()=>{if(!admin()||liveProfile?.id!==owner||ojmDb!==client||version!==generation)throw Error('Account or selection changed. Prepare the copy again.')};preparingVersion=version;$('prepareArchive14232').disabled=true;try{const dates=range(),ids=scopeIDs($('archiveExport129'));if(!ids.length)throw Error('Choose at least one module.');status(statusID,'Preparing selected backup…');const source=await snapshot(dates,check,ids.includes('documents'));check();backupValidation1441.validate(source);const copy=S.select(source,ids,dates);copy.purpose14232='archive_copy';prepared=copy;preparedOwner=owner;const rows=Object.fromEntries([...Object.entries(copy.tables),...Object.entries(copy.auditTrail||{})].map(([t,a])=>[t,a.length]));$('archiveCounts129').textContent=JSON.stringify({period:dates,selectedModules:ids,records:rows,supportingTables:copy.supportingTables14232},null,2);$('archiveReview129').hidden=false;status(statusID,'Backup copy prepared. Nothing was deleted.')}catch(e){if(admin()&&owner===liveProfile?.id&&client===ojmDb&&version===generation){prepared=null;status(statusID,e.message,true)}}finally{if(preparingVersion===version){preparingVersion=null;$('prepareArchive14232').disabled=false}}}
// The annual review file supplements a prepared backup with period evidence available to this administrator.
async function downloadAnnualReview(){
 const snapshot=prepared,actor=preparedOwner,client=ojmDb,version=generation,button=$('annualReviewJson317');
 const check=()=>{if(!admin()||!snapshot||snapshot!==prepared||actor!==liveProfile?.id||version!==generation||client!==ojmDb)throw Error('Account or backup selection changed. Prepare the annual copy again.');};
 try{
  check();
  const year=String(snapshot.from||'').slice(0,4);
  if(!/^\d{4}$/.test(year)||snapshot.from!==year+'-01-01'||snapshot.to!==year+'-12-31'||!S.scopes.every(scope=>snapshot.scope14232?.includes(scope.id)))throw Error('Choose the full calendar year and Everything, then prepare the backup.');
  button.disabled=true;status('archiveStatus14232','Collecting annual schedules, reconciliation reports and receipt references…');
  const inYear=day=>String(day||'').slice(0,4)===year;
  const includedEntries=new Set(snapshot.tables.journal_entries.map(entry=>entry.id));
  const includedStaff=new Set((snapshot.tables.staff_journals||[]).map(entry=>entry.id));
  async function pageTable(table,key,select='*'){
   const rows=[];
   for(let offset=0;;offset+=500){check();const r=await client.from(table).select(select).order(key).range(offset,offset+499);check();if(r.error)throw Error(table+': '+r.error.message);if(!Array.isArray(r.data))throw Error('Incomplete '+table);rows.push(...r.data);if(r.data.length<500)return rows;}
  }
  const [plans,counts,scans,fx,shifts,tenders,denominations,taxes,templates,templateLines]=await Promise.all([
   rpc('list_journal_plans280'),rpc('reconciliation_records305'),
   pageTable('scanner_documents208','id'),pageTable('journal_fx_evidence288','entry_id'),
   pageTable('cashier_shift_closes','id'),pageTable('cashier_shift_tenders','id'),pageTable('cashier_currency_counts','id'),
   pageTable('payroll_tax_settings','id'),pageTable('transaction_templates','id'),pageTable('transaction_template_lines','id')
  ]);check();
  if(!Array.isArray(plans)||!Array.isArray(counts))throw Error('The schedule or reconciliation response is incomplete.');
  const cashiers=shifts.filter(r=>includedStaff.has(r.staff_journal_id)||inYear(r.shift_ended_at));
  const shiftIds=new Set(cashiers.map(r=>r.id));
  const annualEvidence={
   journal_plans:plans.filter(p=>p.occurrences?.some(o=>inYear(o.due_date)||includedEntries.has(o.journal_entry_id))),
   reconciliation_reports:counts.filter(r=>r.from<=snapshot.to&&r.to>=snapshot.from),
   scanner_documents208:scans.filter(r=>String(r.accounting_year231)===year||(r.journal_ids||[]).some(id=>includedEntries.has(id))||(!r.accounting_year231&&inYear(r.created_at))),
   journal_fx_evidence288:fx.filter(r=>includedEntries.has(r.entry_id)),cashier_shift_closes:cashiers,
   cashier_shift_tenders:tenders.filter(r=>shiftIds.has(r.shift_close_id)),cashier_currency_counts:denominations.filter(r=>shiftIds.has(r.shift_close_id)),
   payroll_tax_settings:taxes,transaction_templates:templates,transaction_template_lines:templateLines
  };
  const exportPack={...snapshot,annualEvidence,annualEvidenceAt:new Date().toISOString()};
  await download('oonjai-annual-archive-'+year+'.json',exportPack);check();status('archiveStatus14232','Annual archive JSON prepared. Keep the receipt files with the backup.');
 }catch(error){if(admin()&&actor===liveProfile?.id&&client===ojmDb)status('archiveStatus14232',error.message,true);}
 finally{button.disabled=false;}
}
async function downloadPreviousAudit(){const owner=liveProfile?.id,client=ojmDb;try{if(!admin())throw Error('Administrator access required.');const saved=await auditStorage14232.read('admin:'+owner);if(!admin()||liveProfile?.id!==owner||ojmDb!==client)throw Error('Account changed.');if(!saved?.value){status('previousAuditStatus230','There is no previous local audit copy for this administrator in this browser.');return;}await download('oonjai-previous-local-audit-'+new Date().toISOString().slice(0,10)+'.json',saved.value);status('previousAuditStatus230','Previous local audit copy downloaded. The stored copy has been retained.')}catch(e){status('previousAuditStatus230',e.message,true)}}
async function verifyPassword(password){if(!password)throw Error('Enter your current administrator password.');const verifier=window.supabase.createClient(window.OJM_SUPABASE_URL,window.OJM_SUPABASE_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'oonjai-reset-verify14232-'+crypto.randomUUID()}});const r=await verifier.auth.signInWithPassword({email:liveProfile.email,password});try{if(r.error)throw Error(r.error.message);if(r.data.user?.id!==liveProfile.id)throw Error('Verify the current administrator account.')}finally{await verifier.auth.signOut({scope:'local'}).catch(()=>{})}}
function install(){const host=$('settings-backup113');if(!host||host.dataset.dataTools14232)return;host.dataset.dataTools14232='1';const legacy=document.createElement('details');legacy.className='portable-legacy';legacy.innerHTML=`<summary>Additional archive formats and file recovery</summary><form id="archiveExport129">${periodHTML()}${scopeHTML('archive',true)}<div class="data-actions14232"><button type="submit" id="prepareArchive14232" class="primary113">Prepare backup copy</button></div></form><p id="archiveStatus14232" role="status"></p><div id="archiveReview129" hidden><pre id="archiveCounts129" class="backup-preview113"></pre><div class="data-actions14232"><button type="button" id="archiveDownload129">Download Excel backup</button><button type="button" id="archiveJson1441">Download JSON copy</button><button type="button" id="annualReviewJson317">Download annual archive JSON</button></div></div><button type="button" id="previousAuditDownload230">Download previous local audit copy</button><p id="previousAuditStatus230" role="status"></p>`;
 window.portable328.install(host,legacy);
 $('archiveExport129').onsubmit=e=>{e.preventDefault();prepare()};$('previousAuditDownload230').onclick=downloadPreviousAudit;$('archiveExport129').addEventListener('change',e=>{if(!e.target.closest('.data-scope14232'))fields()});wireScopes($('archiveExport129'),fields);fields();
 $('annualReviewJson317').onclick=downloadAnnualReview;
 $('archiveJson1441').onclick=async()=>{if(!admin()||preparedOwner!==liveProfile?.id||!prepared)return;const owner=liveProfile.id,client=ojmDb;try{await download('oonjai-data-copy-'+(prepared.from||'all-time')+'.json',prepared)}catch(e){if(admin()&&liveProfile?.id===owner&&ojmDb===client)status('archiveStatus14232',e.message,true)}};
 $('archiveDownload129').onclick=async()=>{if(!admin()||!prepared||preparedOwner!==liveProfile.id)return;const p=prepared,owner=preparedOwner,version=generation,client=ojmDb;try{const blob=await archiveXlsx129.create(p);if(!admin()||owner!==liveProfile.id||version!==generation||ojmDb!==client)throw Error('Selection changed.');const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='oonjai-archive-'+(p.from||'all-time')+'.xlsx';try{const delivered=await (window.exportCenter14337?exportCenter14337.fromLink(a):a.click());if(delivered===false)throw Error('The export was not prepared. Try again.')}finally{setTimeout(()=>URL.revokeObjectURL(url),3000)}}catch(e){if(admin()&&owner===liveProfile?.id&&ojmDb===client&&version===generation)status('archiveStatus14232',e.message,true)}};
}
function accessChanged(){if(window.permissions1441?.reconnecting)return;if(!admin()||contextClient!==ojmDb||preparedOwner&&preparedOwner!==liveProfile?.id){contextClient=ojmDb;prepared=null;preparedOwner='';generation++;}}
function ready(){install();window.addEventListener('page113',accessChanged);window.addEventListener('account-access477',accessChanged);window.addEventListener('pageshow',accessChanged)}
window.dataTools14232={prepare,snapshot,verifyPassword};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();})();
;
/* scripts/save-notices14234.js */
/* Failed saves are durable per actor and database. Never retry with a new identity. */
(()=>{'use strict';
const actor=()=>liveProfile?.id||'',prefix=()=> 'ojm_staff_save14228:'+String(window.OJM_SUPABASE_URL||location.origin)+(window.accountingReset143108?.suffix()||'')+':'+actor()+':';
const esc=v=>escapeHtml(String(v??''));const flights=new Map();let panel=null;
let pendingCache;
function staffPending(owner){if(!actor())return [];if(pendingCache?.actor===actor()&&pendingCache.prefix===prefix()&&pendingCache.client===ojmDb)return pendingCache.rows.filter(x=>!owner||x.payload.p_owner===owner);const out=[],scopePrefix=prefix();for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(!key||!key.startsWith(scopePrefix))continue;try{const p=JSON.parse(localStorage.getItem(key));if(p)out.push({key,payload:p,message:localStorage.getItem(key+':error')||'Saving was interrupted. Retry the same entry.'})}catch{}}const rows=out.filter(x=>x.payload.p_key);pendingCache={actor:actor(),prefix:prefix(),client:ojmDb,rows};return rows.filter(x=>!owner||x.payload.p_owner===owner)}
function changed(){pendingCache=null;paint();window.dispatchEvent(new Event('save-state14234'))}
async function saveStaff(payload){const who=actor();if(!who||!access113.can('sub-users-workspace','edit'))throw Error('Sign in with entry editing access to retry.'); const key=prefix()+payload.p_owner;
 let prior=JSON.parse(localStorage.getItem(key)||sessionStorage.getItem(key)||'null');if(prior&&JSON.stringify(prior)!==JSON.stringify(payload))throw Error('An earlier entry is still pending. Open Entries and retry that saved request first. Your current draft is retained.');
const queued=window.offline14239?.queue().find(j=>j.payload.p_key===payload.p_key);
 if(window.offline14239&&(offline14239.offline()||queued||payload.p_owner===who&&!payload.p_edit_ids?.length)){const job=offline14239.enqueue(payload);if(job.status!=='synced'&&offline14239.canRefresh())void offline14239.resumeStaff().catch(()=>{});if(job.status==='synced'){const k=prefix()+payload.p_owner;const previous=JSON.parse(localStorage.getItem(k)||'null');if(previous?.p_key===payload.p_key){localStorage.removeItem(k);localStorage.removeItem(k+':error')}}return {error:null,queued:job.status!=='synced',data:job.receipt||null};}
 if(flights.has(key))return flights.get(key);localStorage.setItem(key,JSON.stringify(payload));sessionStorage.removeItem(key);
 const db=ojmDb;const task=Promise.resolve().then(async()=>{try{if(actor()!==who||ojmDb!==db)throw Error('Account changed before saving. Retry from the original account.');const call=db.rpc('save_staff_editor1437',payload),result=await (window.offline14239?.request?offline14239.request(call):call);if(result.error)throw result.error;if(!Array.isArray(result.data?.line_ids)||result.data.line_ids.length!==payload.p_items.length||result.data.line_ids.some(x=>!x)||new Set(result.data.line_ids).size!==result.data.line_ids.length)throw Error('The complete save receipt was not returned. Retry the same entry.');if(actor()===who&&ojmDb===db){localStorage.removeItem(key);localStorage.removeItem(key+':error')}return result}catch(e){if(actor()===who&&ojmDb===db)localStorage.setItem(key+':error',e.message||'Connection interrupted');return {data:null,error:{message:e.message||'Connection interrupted',code:e.code}}}finally{flights.delete(key);if(actor()===who&&ojmDb===db)changed()}});flights.set(key,task);return task;
}
async function retryStaff(job){const who=actor(),client=ojmDb;const r=await saveStaff(job.payload);if(actor()!==who||ojmDb!==client)return;if(r.error)throw r.error;if(r.queued){showCenterStatus('Saved on this device. Open Connection & sync and tap Sync now when connected.');return;}
 // Clear only the exact draft that was sent; never discard subsequent typing.
 for(const key of ['ojm_phone_draft1427:'+String(window.OJM_SUPABASE_URL||location.origin)+(window.accountingReset143108?.suffix()||'')+':'+who,'ojm-personal-journal1437:'+(window.accountingReset143108?.suffix()||'')+who+':'+job.payload.p_owner]){try{const d=JSON.parse(localStorage.getItem(key)||'null');if(!d)continue;if(d.staff){if(d.staff[job.payload.p_owner]?.data?.requestKey===job.payload.p_key)delete d.staff[job.payload.p_owner]}else if(d.requestKey===job.payload.p_key){localStorage.removeItem(key);continue}localStorage.setItem(key,JSON.stringify(d))}catch{}}
 window.dispatchEvent(new CustomEvent('staff-retried14234',{detail:{owner:job.payload.p_owner,key:job.payload.p_key,actor:who}}));
 await loadStaffJournalsForReview();if(actor()!==who||ojmDb!==client)return;window.funds113?.refresh();changed();
}
function entries(){if(!actor())return [];const list=staffPending().map(j=>({id:j.payload.p_key,title:'Personal entry · '+(j.payload.p_items?.[0]?.date||''),message:j.message,retry:()=>retryStaff(j)}));
 for(const j of window.pendingPosts99?.values()||[])if(['failed','uncertain'].includes(j.status)||(j.status==='saved'&&j.message))list.push({id:j.id,title:(j.snapshot?.date||'')+' · '+(j.snapshot?.memo||'Journal entry'),message:j.message||'Saving needs confirmation.',retry:()=>mainRetry14234(j.id)});
 const b=window.journalBatch1440?.getJob();if(b&&!b.completed&&(b.refreshError||b.dates.some(d=>['failed','uncertain'].includes(d.status))))list.push({id:b.id,title:'Journal batch',message:b.refreshError||b.dates.map(d=>d.date+': '+(d.message||d.status)).join(' · '),retry:()=>journalBatch1440.retry()});return list;
}
function paint(){const count=entries().length,bell=document.getElementById('upcomingBell101');if(bell&&!window.syncAssessment14332){bell.classList.toggle('save-error14234',count>0);bell.dataset.saveErrors14234=String(count);bell.setAttribute('aria-label',count?'Notifications — '+count+' saves need attention':'Notifications')}if(panel)renderPanel()}
function renderPanel(){const list=entries();panel.innerHTML='<header><h2>Save notifications</h2><button type="button" data-close14234 aria-label="Close">×</button></header>'+(list.map((j,i)=>'<article><strong>'+esc(j.title)+'</strong><small>Reference: '+esc(j.id)+'</small><p>'+esc(j.message)+'</p><button type="button" data-retry14234="'+i+'">Retry Save</button><p role="status"></p></article>').join('')||'<p>No save errors.</p>')+'<button type="button" data-reminders14234>Other notifications</button>';
 panel.querySelector('[data-close14234]').onclick=()=>{panel.parentNode.remove();panel=null};panel.querySelector('[data-reminders14234]').onclick=()=>{panel.parentNode.remove();panel=null;switchTab('transactions-recurring')};panel.querySelectorAll('[data-retry14234]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await list[Number(b.dataset.retry14234)].retry();paint()}catch(e){if(b.isConnected)b.nextElementSibling.textContent=e.message}finally{b.disabled=false}})}
function open(){if(panel){renderPanel();return}const back=document.createElement('div');back.className='save-overlay14234';panel=document.createElement('section');panel.className='save-panel14234';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','Save notifications');back.append(panel);document.body.append(back);renderPanel();panel.querySelector('button').focus();back.addEventListener('click',e=>{if(e.target===back){back.remove();panel=null}});back.addEventListener('keydown',e=>{if(e.key==='Escape'){back.remove();panel=null}})}
window.saveNotices14234={saveStaff,staffPending,entries,open,paint};
// The shared notification bell lists save failures alongside other alerts.
window.addEventListener('save-state14234',()=>{pendingCache=null;paint()});window.addEventListener('storage',()=>{pendingCache=null;});window.addEventListener('page113',paint);
// Preserve pending requests created by earlier versions of this same session.
function migrate(){for(let i=0;i<sessionStorage.length;i++){const k=sessionStorage.key(i);if(/^(ojm_staff_save14228:|ojm_pending_posts99_|ojm_journal_batch1440:)/.test(k)&&!localStorage.getItem(k))localStorage.setItem(k,sessionStorage.getItem(k))}paint()}
try{migrate()}catch(e){showCenterStatus('Device save recovery storage is unavailable: '+e.message,true)}
})();

;
/* scripts/opening-balances14234.js */
/* Opening balances use the ordinary journal editor. Closing never supplies amounts. */
(()=>{'use strict';
const $=id=>document.getElementById(id);let busy=false;
const admin=()=>typeof liveProfile!=='undefined'&&liveProfile?.role==='admin'&&!window.workspaceRequest138?.target;
const key=()=> 'ojm_journal_opening143112:'+String(window.OJM_SUPABASE_URL||location.origin)+':'+liveProfile?.id;
function pending(){const raw=localStorage.getItem(key());if(!raw)return null;try{return JSON.parse(raw)}catch{throw Error('The saved opening request cannot be read. Keep device data and review it before posting.')}}
function eligible(){if(!admin())throw Error('Administrator access required in your own workspace.');if(JournalModule.editingEntryId||pendingWorkspacePostJournalId||pendingWorkspacePostOwnerId||PeriodReview.pendingAdjustment||window.personalJournal1437?.active||window.workflow136?.state.adjustmentReview||$('btnPostJournal')?.dataset.payroll1429)throw Error('Start a new journal entry before recording opening balances.');}
function dateYear(){const date=$('jeTransDate')?.value||'';if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date+'T00:00:00Z'))||new Date(date+'T00:00:00Z').toISOString().slice(0,10)!==date||$('jeMultipleDates')?.checked)throw Error('Choose one valid recording date for these opening amounts.');const year=Number(date.slice(0,4));if(year<1900||year>2198)throw Error('Choose a valid opening year.');return year;}
async function status(year,db=ojmDb){const r=await db.rpc('annual_opening_status143109',{p_year:year});if(r.error)throw r.error;if(typeof r.data?.available!=='boolean')throw Error('Opening eligibility could not be confirmed. Connect and retry.');return r.data;}
function check(){const button=$('journalOpening143112');if(!button)return;button.hidden=false;button.disabled=busy;button.textContent='Opening Balance';button.title='Record opening balances or an opening balance adjustment.';try{if(pending()){button.textContent='Retry Opening Balance';button.title='Retry the saved opening request with the same amounts and reference.';}}catch(e){button.title=e.message;}}
async function post(){if(busy)return;const owner=liveProfile?.id,db=ojmDb,storageKey=key();const current=()=>owner===liveProfile?.id&&db===ojmDb;busy=true;check();try{eligible();if(window.offline14239?.offline())throw Error('Connect before recording opening balances.');let job=pending();if(!job){const year=dateYear(),date=$('jeTransDate').value,s=await status(year,db);if(!current())return;if(!s.available)throw Error(s.reason);const entries=journalDurable14385.payloads();if(entries.length!==1||entries[0].p_transaction_date!==date)throw Error('Use one recording date for these opening amounts.');const draft=JSON.stringify(entries),late=date!==year+'-01-01',description=entries[0].p_memo;entries[0].p_lines.forEach(l=>{const a=AccountingStore.accounts.find(a=>a.id===l.account_id);if(['REVENUE','INCOME','EXPENSE'].includes(String(a?.baseType||a?.type).toUpperCase())&&!a?.isTechnical)throw Error('Opening balances use asset, liability, equity or system accounts.');if(l.line_date&&l.line_date!==date||/\[Receipt date:/.test(l.description||''))throw Error('Opening amounts use the selected recording date. Remove separate receipt dates.');l.description=(late?'Opening balance adjustment — ':'')+(l.description||description);l.book_rate_lak=l.currency_code==='LAK'?1:Number(l.book_rate_lak||l.fx_rate_lak);if(!Number.isFinite(l.book_rate_lak)||l.book_rate_lak<=0)throw Error('Enter a positive LAK exchange rate for every foreign balance.');});entries[0].p_memo=late?'Opening balance adjustment '+year+' — '+description:'Annual opening balances '+year;
const message=late?'Record as an <strong>opening balance adjustment</strong> on '+escapeHtml(formatAppDate(date))+'? It adds to that period and does not change January’s opening balance.':'Record as <strong>opening balances</strong> on '+escapeHtml(formatAppDate(date))+'? These amounts add to any opening balances already saved.';
const ok=await ui108.modal('Opening Balance','<p>'+message+'</p>',[{label:'Cancel',value:false},{label:'Record Opening Balance',value:true,primary:true}]);if(!ok||!current())return;eligible();if(JSON.stringify(journalDurable14385.payloads())!==draft)throw Error('The journal changed. Review it and click Opening Balance again.');job={draft,args:{p_year:year,p_generation:s.generation,p_request_key:'annual-opening-'+crypto.randomUUID(),p_entries:entries}};localStorage.setItem(storageKey,JSON.stringify(job));}
const r=await db.rpc('post_annual_opening143109',job.args);if(r.error)throw r.error;if(!r.data?.[0]?.entry_id)throw Error('Save receipt not confirmed. Use Retry Opening Balance; the same request cannot post twice.');localStorage.removeItem(storageKey);if(!current())return;let same=false;try{same=JSON.stringify(journalDurable14385.payloads())===job.draft}catch{}if(same)finalizePostSuccess();window.yearWindow14333?.invalidateMemory();await loadJournalFromSupabase();if(current())showCenterStatus('Opening balance saved for '+job.args.p_year+'.');
}catch(e){if(e.code==='P0001'||e.code==='42501'||/^22/.test(e.code||''))localStorage.removeItem(storageKey);if(current())showAppNotification('Opening Balance',e.message+(localStorage.getItem(storageKey)?' Your saved request is retained. Retry Opening Balance uses those same amounts.':''),true)}finally{busy=false;void check();}}
function ready(){const menu=$('jeOptionsMenu14389');if(!menu)return;const button=document.createElement('button');button.id='journalOpening143112';button.type='button';button.setAttribute('role','menuitem');button.disabled=true;button.textContent='Opening Balance';menu.append(button);button.onclick=post;
$('jeOptions14389').addEventListener('click',check);for(const id of ['jeTransDate','jeMultipleDates'])$(id)?.addEventListener('change',check);window.addEventListener('page113',check);window.addEventListener('connection14239',check);
// A pending opening request must never accidentally be submitted again as an ordinary entry.
const submit=window.submitJournalEntry;window.submitJournalEntry=async function(...args){try{if(busy||pending())throw Error('Finish or retry the saved Opening Balance request before posting a normal entry.');}catch(e){showAppNotification('Opening Balance',e.message,true);return;}return submit.apply(this,args)};void check();}
window.openingBalances14234={check,post,pending};if(document.readyState==='loading')window.addEventListener('DOMContentLoaded',()=>setTimeout(ready,0),{once:true});else setTimeout(ready,0);
})();
;

;
/* Negative fund notifications */
/* Saved negative-fund events only. No balance polling, timers or workspace reload. */
(()=>{'use strict';
let session=null;
const allowed=()=>typeof liveProfile!=='undefined'&&liveProfile?.role==='admin'&&
 window.access113?.can('sub-users-home14229')===true;
const current=s=>session===s&&allowed()&&liveProfile.id===s.actor&&ojmDb===s.client;
const money=(n,c)=>({LAK:'₭',USD:'$',THB:'฿'}[c]||c+' ')+Number(n).toLocaleString('en-US',{minimumFractionDigits:c==='LAK'?0:2,maximumFractionDigits:2});
function stop(clear=true){
 const s=session;if(!s)return;
 if(s.channel){const channel=s.channel;s.channel=null;void s.client.removeChannel(channel);}
 if(clear){session=null;window.refreshNotices1443?.();}
}
function accept(s,row){
 if(!current(s)||!row?.owner_id||!Array.isArray(row.deficits))return false;
 const old=s.rows.get(row.owner_id);
 if(old&&Number(old.revision)>Number(row.revision))return false;
 if(old&&JSON.stringify(old)===JSON.stringify(row))return false;
 s.rows.set(row.owner_id,row);return true;
}
async function load(s){
 if(!current(s)||s.loading)return;
 s.loading=true;
 try{
  const read=()=>s.client.from('negative_fund_notices475').select('owner_id,owner_name,deficits,revision');
  const r=await (window.offline14239?.freshReads?offline14239.freshReads(read):read());
  if(!current(s))return;
  if(r.error)throw r.error;
  let changed=false;for(const row of r.data||[])changed=accept(s,row)||changed;
  if(changed)window.refreshNotices1443?.();
 }catch(e){if(current(s)&&['42501','PGRST301','PGRST302'].includes(e.code))stop();}
 finally{s.loading=false;}
}
function start(refresh=false){
 if(!allowed()){stop();return;}
 if(session&&(session.actor!==liveProfile.id||session.client!==ojmDb))stop();
 const s=session||(session={actor:liveProfile.id,client:ojmDb,rows:new Map(),channel:null,loading:false});
 if(document.hidden||navigator.onLine===false){stop(false);return;}
 if(s.channel){if(refresh)void load(s);return;}
 if(!s.client.channel){if(refresh)void load(s);return;}
 const channel=s.client.channel('negative-fund-notices475:'+s.actor);s.channel=channel;
 channel.on('postgres_changes',{event:'*',schema:'public',table:'negative_fund_notices475'},event=>{
   if(s.channel===channel&&accept(s,event.new))window.refreshNotices1443?.();
  }).subscribe(status=>{
   if(!current(s)||s.channel!==channel)return;
   if(status==='SUBSCRIBED')void load(s); // One catch-up read of saved notices, never a balance scan.
   else if(['CHANNEL_ERROR','TIMED_OUT','CLOSED'].includes(status))stop(false);
  });
}
function notices(){
 const s=session;if(!s||!current(s))return [];
 return [...s.rows.values()].filter(r=>r.deficits.some(d=>Number(d.remaining)<0)).map(r=>({
  noticeId:'negative-fund:'+r.owner_id,groupKey:'negative-fund:'+r.owner_id,
  type:'Budget needed',title:r.owner_name||'User',
  detail:r.deficits.filter(d=>Number(d.remaining)<0).map(d=>d.name+' · Shortfall '+money(-Number(d.remaining),d.currency)).join(' · '),
  target:'sub-users-workspace',fundOwner475:r.owner_id,critical:true,persistent:true,priority:5,actionLabel:'Open user funds'
 }));
}
function open(owner){
 if(!allowed()||!window.Organization14229?.mayOpen(owner))return false;
 window.openWorkspaceUser(owner);
 if(document.getElementById('personalWorkspace1437')?.dataset.owner!==String(owner))return false;
 window.personalJournal1437.show(owner,'home');
 return document.getElementById('sub-users-workspace')?.classList.contains('active')===true;
}
window.negativeFunds475={start,stop,notices,open};
document.addEventListener('visibilitychange',()=>document.hidden?stop(false):start());
window.addEventListener('offline',()=>stop(false));window.addEventListener('online',()=>start());
window.addEventListener('pagehide',()=>stop(false));
window.addEventListener('page113',()=>{if(!allowed())stop();});
})();
;
