/* ACCOUNTS 69 — One posted-journal source for ledger, trial balance and balances. */
const now71=new Date();
const date71=(y,m,d)=>`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
const Accounts69={mode:'monthly',month:date71(now71.getFullYear(),now71.getMonth()+1,1).slice(0,7),year:now71.getFullYear(),quarter:Math.floor(now71.getMonth()/3)+1,from:'',to:'',currency:'',account:'',query:''};
function periodRange71(){
 let y=Number(Accounts69.year),m=1,count=12;
 if(Accounts69.mode==='custom')return;
 if(Accounts69.mode==='monthly'){[y,m]=Accounts69.month.split('-').map(Number);count=1}
 if(Accounts69.mode==='quarterly'){m=(Number(Accounts69.quarter)-1)*3+1;count=3}
 Accounts69.from=date71(y,m,1);const end=new Date(y,m-1+count,0);Accounts69.to=date71(end.getFullYear(),end.getMonth()+1,end.getDate());
}
periodRange71();
function accountsToday88(){const n=new Date();return date71(n.getFullYear(),n.getMonth()+1,n.getDate())}
function periodControls71(){
 const today=accountsToday88(),year=Number(today.slice(0,4)),quarter=Math.ceil(Number(today.slice(5,7))/3);
 return `<label class="filter-period81">Period<select onchange="setReport69('mode',this.value)">${['monthly','quarterly','yearly','custom'].map(v=>`<option value="${v}" ${Accounts69.mode===v?'selected':''}>${v[0].toUpperCase()+v.slice(1)}</option>`).join('')}</select></label>`+(Accounts69.mode==='monthly'?`<label class="filter-month81">Month<input type="month" max="${today.slice(0,7)}" value="${Accounts69.month}" onchange="setReport69('month',this.value)"></label>`:Accounts69.mode==='custom'?`<label class="filter-date81">From<input type="date" max="${today}" value="${Accounts69.from}" onchange="setReport69('from',this.value)"></label><label class="filter-date81">Through<input type="date" max="${today}" value="${Accounts69.to}" onchange="setReport69('to',this.value)"></label>`:`${Accounts69.mode==='quarterly'?`<label class="filter-quarter81">Quarter<select onchange="setReport69('quarter',this.value)">${[1,2,3,4].map(q=>`<option value="${q}" ${Number(Accounts69.quarter)===q?'selected':''} ${Number(Accounts69.year)>=year&&q>quarter?'disabled':''}>${matchMedia('(min-width:1025px)').matches?'Quarter ':'Q'}${q}</option>`).join('')}</select></label>`:''}<label class="filter-year81">Year<input type="number" min="1900" max="${year}" value="${Accounts69.year}" onchange="setReport69('year',this.value)"></label>`);
}
function closeSelectedMonth71(){if(Accounts69.mode!=='monthly')return;document.getElementById('closeMonth67').value=Accounts69.month;return closeMonthFromAccounts()}

const money69=n=>n<0?'('+formatAppNumber(-n/100)+')':formatAppNumber(n/100);
function parseReportAmount69(value){
 const text=String(value).trim().replace(/\s+(?:DR|CR)$/,'');
 return text.startsWith('(')&&text.endsWith(')')?-parseAppNumber(text.slice(1,-1)):parseAppNumber(text);
}
const cents69=n=>Math.round(Number(n||0)*100);
function accountForLine69(line){
 const a=AccountingStore.accounts||[];
 return a.find(x=>line.accountId&&String(x.id)===String(line.accountId))||a.find(x=>line.accountCode&&String(x.code)===String(line.accountCode))||a.find(x=>x.name===line.account&&x.currency===line.currency)||null;
}
function accountKey69(a,currency){return `${a.id||a.code||a.name}|${currency||a.currency||''}`}
function accountData69(through=Accounts69.to,includeLines=true){
 return accountDataForPeriod69(JournalModule.entries,Accounts69.from,through,includeLines);
}
function accountDataForPeriod69(entries,from,through,includeLines){
 // Build each lookup once for this calculation; preserve first-match resolution.
 const byId=new Map(),byCode=new Map(),byName=new Map();
 for(const a of AccountingStore.accounts||[]){if(!byId.has(String(a.id)))byId.set(String(a.id),a);if(!byCode.has(String(a.code)))byCode.set(String(a.code),a);let currencies=byName.get(a.name);if(!currencies)byName.set(a.name,currencies=new Map());if(!currencies.has(a.currency))currencies.set(a.currency,a)}
 const resolve=line=>(line.accountId&&byId.get(String(line.accountId)))||(line.accountCode&&byCode.get(String(line.accountCode)))||byName.get(line.account)?.get(line.currency)||null;
 const map=new Map();
 (AccountingStore.accounts||[]).forEach(a=>map.set(accountKey69(a),{account:a,key:accountKey69(a),currency:a.currency,opening:0,debit:0,credit:0,closing:0,baseOpening:0,baseDebit:0,baseCredit:0,baseClosing:0,missingRates:0,lines:[]}));
 entries.forEach((line,index)=>{
  if(line.pendingSync||line.local14333||line.voided_at||(line.status&&line.status!=='posted'))return;
  const a=resolve(line)||{name:line.account,code:line.accountCode||'Unmapped',currency:line.currency,type:'Unmapped'};
  const key=accountKey69(a,line.currency);if(!map.has(key))map.set(key,{account:a,key,currency:line.currency,opening:0,debit:0,credit:0,closing:0,baseOpening:0,baseDebit:0,baseCredit:0,baseClosing:0,missingRates:0,lines:[]});
  const r=map.get(key),date=String(line.date||'').slice(0,10),dr=cents69(line.debit),cr=cents69(line.credit);
  if(!date||date>through||date<String(through).slice(0,4)+'-01-01')return;
  const bd=window.JournalFX14383?.base(line,'debit')??(line.currency==='LAK'?Number(line.debit):null),bc=window.JournalFX14383?.base(line,'credit')??(line.currency==='LAK'?Number(line.credit):null);
  if(bd===null||bc===null)r.missingRates++;
  if((line.annualOpening||String(line.generalMemo||'').startsWith('Annual opening balances ')||line.generalMemo==='Opening Balances')||(from&&date<from)){r.opening+=dr-cr;if(bd!==null&&bc!==null)r.baseOpening+=cents69(bd)-cents69(bc);}
  else{r.debit+=dr;r.credit+=cr;if(bd!==null)r.baseDebit+=cents69(bd);if(bc!==null)r.baseCredit+=cents69(bc);if(includeLines)r.lines.push({...line,date,dr,cr,originalIndex:index})}
 });
 return [...map.values()].map(r=>{r.closing=r.opening+r.debit-r.credit;r.baseClosing=r.baseOpening+r.baseDebit-r.baseCredit;r.lines.sort((a,b)=>a.date.localeCompare(b.date)||String(a.id).localeCompare(String(b.id))||a.originalIndex-b.originalIndex);return r}).sort((a,b)=>String(a.account.code).localeCompare(String(b.account.code),undefined,{numeric:true}));
}
function reportRows69(through=Accounts69.to,includeTechnical=false,data=accountData69(through)){const selected=window.ForeignFunds14386?ForeignFunds14386.select(data,Accounts69.account):data;return selected.filter(r=>(includeTechnical||!r.account.isTechnical||Accounts69.account===r.key)&&(!Accounts69.currency||r.currency===Accounts69.currency)&&(window.ForeignFunds14386||!Accounts69.account||r.key===Accounts69.account))}
function balanceText69(value){return `${money69(value)}${value>0?' DR':value<0?' CR':''}`}
function reportControls69(kind,rows=accountData69()){
 const codes=[...new Set([...(CurrencyStore.currencies||[]).map(c=>c.code),...rows.map(r=>r.currency)])];
 return `<div class="report-controls69">${periodControls71()}<label class="filter-currency81">Currency <select onchange="setReport69('currency',this.value)"><option value="">All currencies</option>${codes.map(c=>`<option ${Accounts69.currency===c?'selected':''}>${escapeHtml(c)}</option>`).join('')}</select></label><label class="filter-account81">Account <select onchange="setReport69('account',this.value)"><option value="">All accounts</option>${rows.map(r=>`<option value="${escapeHtml(r.key)}" ${Accounts69.account===r.key?'selected':''}>${escapeHtml(r.account.code+' — '+r.account.name+' ('+r.currency+')')}</option>`).join('')}</select></label>${kind==='ledger'?`<label class="filter-search81">Search <input type="search" value="${escapeHtml(Accounts69.query)}" placeholder="ID, account or description" onchange="setReport69('query',this.value)"></label>`:''}</div>`;
}
function setReport69(key,value){
 const previous={...Accounts69},today=accountsToday88(),year=Number(today.slice(0,4));
 if((['month','year','from','to'].includes(key)&&!value)||(key==='year'&&(!Number.isInteger(Number(value))||Number(value)<1900||Number(value)>year))){renderAccounts69();return}
 if((key==='month'&&value>today.slice(0,7))||(['from','to'].includes(key)&&value>today)){
  showCenterStatus('Choose today or an earlier reporting period.',true);renderAccounts69();return;
 }
 Accounts69[key]=value;
 // A retained quarter from an earlier year must not become a future quarter.
 if(['year','mode'].includes(key)&&Number(Accounts69.year)===year)Accounts69.quarter=Math.min(Number(Accounts69.quarter),Math.ceil(Number(today.slice(5,7))/3));
 if(key==='mode'&&value==='custom')Accounts69.to=Accounts69.to>today?today:Accounts69.to;
 periodRange71();
 if(!Accounts69.to||Accounts69.from>today||(Accounts69.from&&Accounts69.from>Accounts69.to)){
  Object.assign(Accounts69,previous);showCenterStatus('Choose a valid reporting period that has already started.',true);
 }
 renderAccounts69();
}
function header69(title,subtitle,kind){return `<div class="je-card-header main-heading87"><div><h3>${title}</h3><p>${subtitle}</p></div>${kind?`<div class="module-actions71"><button class="je-btn je-btn-secondary" onclick="exportAccounts69('${kind}')">Export CSV</button></div>`:''}</div>`}
function totals69(rows){
 const map=Object.create(null);rows.filter(r=>!r.isSubtotal14386).forEach(r=>{const t=map[r.currency]||(map[r.currency]={dr:0,cr:0,activityDr:0,activityCr:0});t.dr+=Math.max(r.closing,0);t.cr+=Math.max(-r.closing,0);t.activityDr+=r.debit;t.activityCr+=r.credit});return map;
}
function currencySummary69(rows){return `<div class="report-summary69">${Object.entries(totals69(rows)).map(([c,t])=>`<div><strong>${escapeHtml(c)}</strong><span>Closing DR ${money69(t.dr)} · CR ${money69(t.cr)}</span><b class="${t.dr===t.cr?'green':'negative-amount'}">${t.dr===t.cr?'Balanced':'Difference '+money69(Math.abs(t.dr-t.cr))}</b></div>`).join('')}</div>`}
function ledgerSummary88(r){
 if(!matchMedia('(min-width:1025px)').matches)return `<summary class="ledger-summary71"><span class="currency-symbol-badge" data-currency-code="${escapeHtml(r.currency)}" title="${escapeHtml(r.currency)}">${escapeHtml(currencySymbolV6(r.currency))}</span><span class="ledger-name71"><small>Account</small><strong>${escapeHtml(r.account.name)}</strong></span><span class="ledger-stat71"><small>Lines</small><strong>${r.lines.length}</strong></span><span class="ledger-stat71"><small>Total DR</small><strong>${money69(r.debit)}</strong></span><span class="ledger-stat71"><small>Total CR</small><strong>${money69(r.credit)}</strong></span><span class="ledger-stat71"><small>Closing · ${escapeHtml(r.currency)}</small><strong>${balanceText69(r.closing)}</strong></span></summary>`;
 return `<summary class="ledger-summary71 aligned85"><span class="ledger-identity85"><span class="currency-symbol-badge" data-currency-code="${escapeHtml(r.currency)}" title="${escapeHtml(r.currency)}">${escapeHtml(currencySymbolV6(r.currency))}</span><span class="ledger-name71"><small>Account</small><strong>${escapeHtml(r.account.name)}</strong></span></span><span class="ledger-stat71"><small>Total DR</small><strong>${money69(r.debit)}</strong></span><span class="ledger-stat71"><small>Total CR</small><strong>${money69(r.credit)}</strong></span><span class="ledger-stat71"><small>Closing · ${escapeHtml(r.currency)}</small><strong>${money69(r.closing)}</strong></span><span class="ledger-meta85"><span>Type <b>${r.closing>0?'DR':r.closing<0?'CR':'—'}</b></span><span>Lines <b>${r.lines.length}</b></span></span></summary>`;
}
function ledgerHtml69(rows){
 const q=Accounts69.query.trim().toLowerCase();
 return rows.filter(r=>r.lines.length||r.opening).map((r,index)=>{
  let running=r.opening,baseRunning=r.baseOpening;const lines=r.lines.map(l=>{running+=l.dr-l.cr;const d=window.JournalFX14383?.base(l,'debit'),c=window.JournalFX14383?.base(l,'credit');baseRunning=d==null||c==null||baseRunning==null?null:baseRunning+cents69(d)-cents69(c);return {...l,running,baseRunning}}).filter(l=>!q||`${l.id} ${l.memo} ${r.account.name} ${r.account.code} ${l.date}`.toLowerCase().includes(q));
  if(q&&!lines.length)return'';
  return `<details class="ledger-account69 ${matchMedia('(min-width:1025px)').matches?'ledger-aligned85':''}" ${rows.length===1?'open':''}>${ledgerSummary88(r)}${window.ForeignFunds14386?.tracked(r.account)?'<p class="report-note69">Average carrying rate: '+escapeHtml(window.ForeignFunds14386?.average(r)||'—')+'</p>':''}<div class="table-container table-module85"><table><thead><tr><th>Date</th><th>Entry ID</th><th>Description / Reference</th><th>Debit</th><th>Credit</th><th>Running Balance</th><th>Running LAK</th><th>LAK / unit</th><th>Action</th></tr></thead><tbody><tr class="opening69"><td colspan="3">Opening balance${Accounts69.from?' before '+formatAppDate(Accounts69.from):' from posted records'}</td><td>—</td><td>—</td><td>${money69(r.opening)}</td><td>${r.missingRates?'Rate missing':money69(r.baseOpening)}</td><td>—</td><td></td></tr>${lines.map((l,index)=>`<tr><td>${formatAppDate(l.date)}</td><td>${escapeHtml(l.id)} <button type="button" class="scan-support-link208 no-print" data-scan-entry208="${escapeHtml(l.id)}">Documents</button></td><td>${journalMemoHtml143187(journalMemoValue143187(l))}</td><td>${money69(l.dr)}</td><td>${money69(l.cr)}</td><td>${money69(l.running)}</td><td>${r.missingRates||l.baseRunning==null?'Rate missing':money69(l.baseRunning)}</td><td>${escapeHtml(window.ForeignFunds14386?.lineRateText(l)||'—')}</td><td><button class="je-btn je-btn-secondary" onclick="showJournalSource69(${escapeHtml(JSON.stringify(encodeURIComponent(l.id)))})">View</button></td></tr>`).join('')}</tbody></table></div></details>`;
 }).join('')||'<p class="period-empty">No posted journal activity matches this selection.</p>';
}
function trialThrough87(){
 const now=new Date(),today=date71(now.getFullYear(),now.getMonth()+1,now.getDate());
 return Accounts69.from<=today&&Accounts69.to>today?today:Accounts69.to;
}
function trialRangeLabel87(){
 const format=value=>formatAppDate(value);
 return `${format(Accounts69.from)} – ${format(trialThrough87())}`;
}
function trialHtml69(rows){
 const codes=[...new Set(rows.map(r=>r.currency))];
 return codes.map(c=>{const group=rows.filter(r=>r.currency===c&&(r.opening||r.debit||r.credit)),t=totals69(group)[c]||{dr:0,cr:0};return `<section class="report-group69"><h4>${escapeHtml(c)} · Trial Balance · ${trialRangeLabel87()}</h4><div class="table-container"><table><thead><tr><th>Code</th><th>Account</th><th>Type</th><th>Opening Balance</th><th>Period DR</th><th>Period CR</th><th>Closing DR</th><th>Closing CR</th><th>Closing LAK</th></tr></thead><tbody>${group.map(r=>`<tr><td>${escapeHtml(r.account.code)}</td><td><span class="account-indent143185" style="display:block;margin-left:${(window.ForeignFunds14386?.presentation(r.account.code+' — '+r.account.name).depth||0)*24}px"><button class="account-link69" onclick="openIndividualLedger69(${escapeHtml(JSON.stringify(encodeURIComponent(r.key)))})">${escapeHtml(r.account.name.trim())}</button></span></td><td>${escapeHtml(r.account.type||'Unclassified')}</td><td>${balanceText69(r.opening)}</td><td>${money69(r.debit)}</td><td>${money69(r.credit)}</td><td>${money69(Math.max(0,r.closing))}</td><td>${money69(Math.min(0,r.closing))}</td><td>${r.missingRates?'Rate missing':balanceText69(r.baseClosing)}</td></tr>`).join('')||'<tr><td colspan="9">No activity.</td></tr>'}<tr class="report-total69"><td colspan="6">Closing totals</td><td>${money69(t.dr)}</td><td>${money69(t.cr)}</td><td>${group.some(r=>r.missingRates)?'Rate missing':balanceText69(group.reduce((n,r)=>n+r.baseClosing,0))}</td></tr></tbody></table></div></section>`}).join('');
}
function balanceBadge105(value){const side=value>0?'DR':value<0?'CR':'—';return `<span class="balance-value105"><span class="balance-badge105 ${side.toLowerCase()}" aria-label="${side==='DR'?'Debit balance':side==='CR'?'Credit balance':'Zero balance'}">${side}</span><span>${money69(value)}</span></span>`}
function balancesHtml69(rows){rows=window.ForeignFunds14386?ForeignFunds14386.hierarchy(rows):rows.filter(r=>r.account.isPosting!==false);return `<div class="table-container"><table><thead><tr><th>Code</th><th>Account</th><th>Type</th><th>Currency</th><th>Opening</th><th>Period DR</th><th>Period CR</th><th>Closing</th><th>Closing LAK</th><th>Last Activity</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${escapeHtml(r.account.code)}</td><td><span class="account-indent143185" style="display:block;margin-left:${(window.ForeignFunds14386?.presentation(r.account.code+' — '+r.account.name).depth||0)*24}px"><button class="account-link69" onclick="openIndividualLedger69(${escapeHtml(JSON.stringify(encodeURIComponent(r.key)))})">${escapeHtml(r.account.name.trim())}</button></span></td><td>${escapeHtml(r.account.type||'Unclassified')}</td><td>${escapeHtml(r.currency)}</td><td>${balanceText69(r.opening)}</td><td>${money69(r.debit)}</td><td>${money69(r.credit)}</td><td>${balanceBadge105(r.closing)}</td><td>${r.missingRates?'Rate missing':balanceText69(r.baseClosing)}</td><td>${r.lines.length?formatAppDate(r.lines.at(-1).date):'—'}</td></tr>`).join('')||'<tr><td colspan="10">No accounts.</td></tr>'}</tbody></table></div>`}
function renderAccounts69(){
 const allRows=accountData69(),rows=reportRows69(Accounts69.to,false,allRows),ledger=document.getElementById('ledger69'),trial=document.getElementById('trial69'),balances=document.getElementById('balances69');
 if(!ledger)return;
 ledger.innerHTML=`<div class="je-card-header ledger-header71 main-heading87"><div><h3>General Ledger</h3><p>Review posted entries and the Trial Balance before closing the selected month.</p></div><div class="ledger-actions71"><div class="module-actions71"><button class="je-btn je-btn-secondary" onclick="exportAccounts69('ledger')">Export CSV</button><button class="je-btn je-btn-emerald" ${Accounts69.mode!=='monthly'?'disabled title="Select Monthly to close one month"':''} onclick="closeSelectedMonth71()">Close &amp; Archive Month</button></div><span>${Accounts69.mode==='monthly'?monthLabel(Accounts69.month):'Select Monthly to close one month.'}</span></div></div>`+reportControls69('ledger',allRows)+ledgerHtml69(reportRows69(Accounts69.to,true,allRows))+`<input type="hidden" id="closeMonth67" value="${Accounts69.month}">`;

 const through=trialThrough87(),trialRows=reportRows69(through,true,through===Accounts69.to?allRows:accountData69(through));
 trial.innerHTML=header69('Trial Balance','Opening balances + period activity = closing balances. Each currency balances independently; equal totals do not rule out missing or misclassified entries.','trial')+reportControls69('trial',allRows)+(Accounts69.account?'<p class="report-note69">Single-account view: debit and credit totals are not expected to balance. Select All accounts for the full Trial Balance.</p>':'')+currencySummary69(trialRows)+trialHtml69(trialRows);
 balances.innerHTML=header69('Account Balances','A snapshot of each account at the selected end date. Click an account to inspect its individual ledger.','balances')+reportControls69('balances',allRows)+balancesHtml69(rows)+(window.ForeignFunds14386?.html(rows)||'');
 renderOtherAccounts69(rows);
}
function openIndividualLedger69(encoded){Accounts69.account=decodeURIComponent(encoded);Accounts69.query='';renderAccounts69();scrollToAccountModule('sec-general-ledger')}
function showJournalSource69(encoded,providedLines){
 const id=decodeURIComponent(encoded),lines=providedLines||JournalModule.entries.filter(l=>l.id===id);if(!lines.length)return;const description=window.JournalDescription225?.plan(lines);
 document.getElementById('source69')?.remove();const overlay=document.createElement('div');overlay.id='source69';overlay.className='submission-compare-overlay';overlay.innerHTML=`<section class="source-dialog69"><header><h3>Journal Entry ${escapeHtml(id)}</h3><button class="je-btn je-btn-secondary" onclick="document.getElementById('source69').remove()">Close</button></header><p class="general-description14281">${journalMemoHtml143187(description?.shared??lines[0]?.generalMemo??'')}</p><div class="table-container"><table><thead><tr><th>Date</th><th>Account</th><th>Currency</th><th>Description</th><th>Debit</th><th>Credit</th></tr></thead><tbody>${lines.map((l,index)=>`<tr><td>${formatAppDate(l.date)}</td><td>${escapeHtml(l.account)}</td><td>${escapeHtml(l.currency)}</td><td>${journalMemoHtml143187(description?description.lines[index]:l.memo)}</td><td>${formatAppNumber(l.debit)}</td><td>${formatAppNumber(l.credit)}</td></tr>`).join('')}</tbody></table></div><p>${lines.some(l=>l.archived)?'Closed period — use Period Closing to review or reopen.':'Open period — editing remains available in Active Journal.'}</p></section>`;document.body.append(overlay);
 window.vouchers14299?.appendJournalDocuments?.(overlay.querySelector('.general-description14281'),lines[0],window.vouchers14299.journalReferences?.(true));
 const receiptView=window.JournalReceipts224?.enabled();if(receiptView)overlay.querySelector('header').insertBefore(JournalReceipts224.button(id),overlay.querySelector('header button'));
 const entryId=lines[0]?.dbEntryId;if(entryId){const button=document.createElement('button');button.className='je-btn je-btn-secondary';button.textContent=receiptView?'Source details':'Supporting receipts';button.onclick=()=>showReceiptSources143199(entryId,overlay,button);overlay.querySelector('header').insertBefore(button,overlay.querySelector('header button'));}
}
async function showReceiptSources143199(entryId,overlay,button){
 const actor=liveProfile?.id,db=ojmDb,current=()=>actor===liveProfile?.id&&db===ojmDb&&document.getElementById('source69')===overlay;if(!actor||!db)return;button.disabled=true;
 let host=overlay.querySelector('[data-receipt-sources199]');if(!host){host=document.createElement('div');host.dataset.receiptSources199='';overlay.querySelector('section').append(host);}host.textContent='Loading receipts…';
 try{const detail=await db.from('journal_lines').select('id,line_no,currency_code,accounts(name)').eq('journal_entry_id',entryId).order('line_no');if(!current())return;if(detail.error)throw detail.error;const lines=detail.data||[];if(!lines.length)throw Error('This journal entry is unavailable.');let sources=[];
 for(let offset=0;;offset+=500){const r=await db.from('journal_sources14253').select('*').in('journal_line_id',lines.map(l=>l.id)).order('journal_line_id').order('source_line_id').range(offset,offset+499);if(!current())return;if(r.error)throw r.error;sources.push(...r.data);if(r.data.length<500)break;}
 const byId=new Map(lines.map(l=>[l.id,l]));sources.sort((a,b)=>byId.get(a.journal_line_id).line_no-byId.get(b.journal_line_id).line_no||a.source_date.localeCompare(b.source_date)||a.source_line_id.localeCompare(b.source_line_id));
 host.innerHTML='<h4>Supporting receipts</h4>'+(sources.length?'<div class="table-container"><table><thead><tr><th>Journal line</th><th>Account</th><th>Receipt date</th><th>Description / reference</th><th>Currency</th><th>Source amount</th></tr></thead><tbody>'+sources.map(r=>{const l=byId.get(r.journal_line_id);return '<tr><td>'+escapeHtml(l.line_no)+'</td><td>'+escapeHtml(l.accounts?.name||'')+'</td><td>'+formatAppDate(r.source_date)+'</td><td>'+escapeHtml([r.source_memo,r.source_reference].filter(Boolean).join(' · '))+'</td><td>'+escapeHtml(l.currency_code)+'</td><td>'+formatAppNumber(r.source_amount)+'</td></tr>';}).join('')+'</tbody></table></div>':'<p>No receipt rows are linked to this entry.</p>');
 }catch(e){if(current())host.textContent=e.message||'Receipts could not be loaded.';}finally{if(current())button.disabled=false;}
}
function renderOtherAccounts69(){if(typeof renderSystemAccounts71==='function')renderSystemAccounts71()}
async function exportAccounts69(kind){
 const through=kind==='trial'?trialThrough87():Accounts69.to,rows=reportRows69(through,kind==='trial'||kind==='ledger');let header=['Code','Account','Currency','Opening DR less CR','Period Debit','Period Credit','Closing DR','Closing CR','Closing LAK','Average carrying rate'];let values=rows.map(r=>[r.account.code,r.account.name,r.currency,r.opening/100,r.debit/100,r.credit/100,Math.max(r.closing,0)/100,Math.max(-r.closing,0)/100,r.missingRates?'Rate missing':r.baseClosing/100,window.ForeignFunds14386?.average(r)||'—']);
 if(kind==='ledger'){header=['Code','Account','Currency','Date','Entry ID','Description','Debit','Credit','Running DR less CR','Debit LAK','Credit LAK','Running LAK','Saved LAK rate'];values=rows.flatMap(r=>{let running=r.opening,baseRunning=r.baseOpening;return [[r.account.code,r.account.name,r.currency,Accounts69.from,'','Opening',0,0,r.opening/100,0,0,r.missingRates?'Rate missing':r.baseOpening/100,''],...r.lines.map(l=>{running+=l.dr-l.cr;const bd=window.JournalFX14383?.base(l,'debit'),bc=window.JournalFX14383?.base(l,'credit');baseRunning+=cents69(bd)-cents69(bc);return [r.account.code,r.account.name,r.currency,l.date,l.id,journalMemoValue143187(l),l.dr/100,l.cr/100,running/100,bd??'Rate missing',bc??'Rate missing',r.missingRates?'Rate missing':baseRunning/100,window.ForeignFunds14386?.lineRateText(l)||'—']})]})}
 if(kind!=='ledger'&&window.ForeignFunds14386){const detail=ForeignFunds14386.detailRows(rows);if(detail.length)values.push([],['Recorded valuation detail'],['Account / parent','Original closing balance','Recorded closing LAK','Average carrying rate'],...detail)}
 const csv=[header,...values].map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n');const url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`${kind}-${through}.csv`;try{if(window.exportCenter14337)await exportCenter14337.fromLink(a);else a.click()}finally{setTimeout(()=>URL.revokeObjectURL(url),1000)}
}
const refreshAccountsBefore69=refreshAllTables;
refreshAllTables=function(...args){refreshAccountsBefore69(...args);renderAccounts69()};
document.addEventListener('DOMContentLoaded',()=>renderAccounts69());

archiveTransactionMonth=function(month){Accounts69.mode='monthly';Accounts69.month=month;periodRange71();renderAccounts69();scrollToAccountModule('sec-general-ledger')};
