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
  while(p&&!seen.has(p.code)){
   parents.push(p);seen.add(p.code);p=byCode.get(p.parentCode);
  }
  cache.set(account.code,parents);return parents;
 };
}
function directRows(rows){return rows.filter(r=>posting(r.account)&&!r.isSubtotal14386);}
function hasChildren(account){return AccountingStore.accounts.some(a=>a.parentCode===account.code);}
function descendants(rows,parent,parents=parentIndex()){return directRows(rows).filter(r=>parents(r.account).some(p=>p.code===parent.code));}
function scope(rows,parent,parents=parentIndex()){return directRows(rows).filter(r=>r.account.code===parent.code||parents(r.account).some(p=>p.code===parent.code));}
function accountIds(account){const parents=parentIndex();return new Set(AccountingStore.accounts.filter(a=>posting(a)&&(a.id===account.id||parents(a).some(p=>p.id===account.id))).map(a=>a.id));}
function select(rows,key){if(!key)return directRows(rows);if(key.startsWith('direct:'))return directRows(rows).filter(r=>r.key===key.slice(7));const parent=AccountingStore.accounts.find(a=>accountKey69(a)===key);return parent?scope(rows,parent):directRows(rows).filter(r=>r.key===key);}
function selectMany(rows,keys){const wanted=new Set(keys||[]),parents=parentIndex();return directRows(rows).filter(r=>wanted.has(r.key)||wanted.has('direct:'+r.key)||parents(r.account).some(p=>wanted.has(accountKey69(p))));}
function hierarchy(rows,compare){
 if(compare)rows=[...rows].sort(compare);
 // Display-only subtotals never enter financial totals or posting permissions.
 const leaves=directRows(rows),parents=AccountingStore.accounts.filter(a=>!posting(a)||hasChildren(a)).sort(compare?(a,b)=>compare({account:a},{account:b}):()=>0),result=[],emitted=new Set(),ancestry=parentIndex();
 function direct(r,depth,own=false){if(emitted.has(r.key))return;emitted.add(r.key);result.push({...r,key:own?'direct:'+r.key:r.key,account:{...r.account,name:'\u00a0'.repeat(depth*3)+r.account.name+(own?' — direct':'')}});}
 function emit(parent,depth,path){
  if(path.has(parent.code))return;
  const children=scope(leaves,parent,ancestry);if(!children.length)return;
  const next=new Set(path).add(parent.code),units=new Map();
  for(const r of children){if(!units.has(r.currency))units.set(r.currency,[]);units.get(r.currency).push(r);}
  for(const [currency,parts] of units){
   const total={...parts[0],key:accountKey69(parent),account:{...parent,isPosting:false,name:'\u00a0'.repeat(depth*3)+parent.name+' — subtotal'},currency,lines:[],isSubtotal14386:true};
   for(const k of ['opening','debit','credit','closing','baseOpening','baseDebit','baseCredit','baseClosing','missingRates'])total[k]=parts.reduce((n,r)=>n+num(r[k]),0);
   result.push(total);
  }
  for(const r of leaves.filter(r=>r.account.code===parent.code))direct(r,depth+1,true);
  for(const p of parents.filter(a=>a.parentCode===parent.code))emit(p,depth+1,next);
  for(const r of leaves.filter(r=>r.account.parentCode===parent.code&&!parents.some(p=>p.code===r.account.code)))direct(r,depth+1);
 }
 for(const p of parents.filter(p=>!parents.some(a=>a.code===p.parentCode)))emit(p,0,new Set());
 for(const r of leaves)if(!emitted.has(r.key))direct(r,ancestry(r.account).length);
 return result;
}
// Keep hierarchy spacing outside the account link and its navigation value.
function presentation(value){
 const raw=String(value??''),text=raw.trim(),name=text.replace(/(?: — subtotal| — direct| \(subtotal\))$/,'');
 const account=AccountingStore.accounts.find(a=>(name===a.code+' — '+a.name||name===a.code+' · '+a.name))||AccountingStore.accounts.find(a=>name===a.name);
 let depth=0,a=account;const seen=new Set();
 while(a?.parentCode&&!seen.has(a.parentCode)){seen.add(a.parentCode);const parent=AccountingStore.accounts.find(p=>p.code===a.parentCode);if(!parent)break;depth++;a=parent;}
 const prefix=raw.match(/^\u00a0+/);if(prefix)depth=Math.ceil(prefix[0].length/3);
 return {text,name:account?.name||name,depth,subtotal:/(?: — subtotal| \(subtotal\))$/.test(text)||!!account&&!posting(account)||/^Total\s/i.test(text)};
}
function label(value,content,p=presentation(value)){return '<span class="account-indent143185" style="display:block;margin-left:'+p.depth*24+'px">'+(content??esc(p.text))+'</span>';}
function average(r){const o=original(r);if(!tracked(r.account))return '—';if(r.missingRates)return 'Valuation incomplete';if(!o.closing)return r.baseClosing?'Residual LAK value — review':'—';const rate=r.baseClosing/o.closing;if(!Number.isFinite(rate)||rate<=0)return 'Valuation mismatch — review';if(o.closing<0&&(r.account.baseType||r.account.type)==='ASSET'&&!r.account.isTechnical&&(!r.account.purpose||r.account.purpose==='regular'))return 'Negative balance — review';return rateText(rate)+' LAK / '+(r.sourceCurrency||r.currency);}
function detailRows(rows){
 const leaves=directRows(rows).filter(r=>{const o=original(r);return o.opening||o.debit||o.credit}),values=[],seen=new Set();
 // Walk the display tree once. Ancestor totals are explanatory, never detail copies.
 for(const row of hierarchy(leaves)){
  if(row.isSubtotal14386){
   if(seen.has(row.account.code))continue;seen.add(row.account.code);
   const children=scope(leaves,row.account),currencies=new Map();
   for(const r of children){const c=r.sourceCurrency||r.currency;currencies.set(c,(currencies.get(c)||0)+original(r).closing);}
   const missing=children.reduce((n,r)=>n+num(r.missingRates),0),base=children.reduce((n,r)=>n+num(r.baseClosing),0),amount=[...currencies.values()][0];
   values.push([row.account.code+' — '+row.account.name.trim(),[...currencies].map(([c,v])=>c+' '+balanceText69(v)).join('; '),missing?'Valuation incomplete':balanceText69(base),currencies.size===1&&children.every(r=>tracked(r.account))&&!missing&&amount!==0&&base/amount>0?rateText(base/amount)+' LAK / '+[...currencies.keys()][0]:'Separate child rates']);
  }else if(row.account.parentCode||tracked(row.account)){
   values.push([row.account.code+' — '+row.account.name.trim(),(row.sourceCurrency||row.currency)+' '+balanceText69(original(row).closing),row.missingRates?'Valuation incomplete':balanceText69(row.baseClosing),average(row)]);
  }
 }
 return values;
}

const headers=['Account / parent','Original closing balance','Recorded closing LAK','Average carrying rate'];
const note='Parent subtotals sum each descendant posting account once. Original currencies remain separate; there is no mixed-currency average. Recorded LAK = opening LAK + recorded debits − recorded credits. Foreign-currency tracking is automatic for all posting accounts, including System and mapping accounts. Average carrying rate = recorded closing LAK ÷ original closing balance. A mapping balance’s rate describes its recorded net valuation, not a rate to use for a new transaction. Use the General Ledger for each saved transaction/carrying rate. These are recorded values, not current market valuations. Parent and child rows are explanatory and must not be added together.';
function reportDetails(rows,kind){let selected=rows;if(['pl','expense'].includes(kind))selected=rows.filter(r=>['REVENUE','EXPENSE'].includes(r.account.baseType||r.account.type));if(kind==='bs')selected=rows.filter(r=>['ASSET','LIABILITY','EQUITY'].includes(r.account.baseType||r.account.type));if(['cf','payroll'].includes(kind))selected=selectMany(rows,Reports79[kind==='cf'?'cash':'payroll']);if(['gl','activity'].includes(kind)&&Reports79.account)selected=select(rows,Reports79.account);const values=detailRows(selected);return values.length?{currency:'Recorded valuation detail',headers,values,metrics:[],note}:null;}
function html(rows){const values=detailRows(rows);return values.length?'<h4>Recorded valuation detail</h4><div class="table-container"><table class="valuation-columns"><thead><tr>'+headers.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+values.map(r=>{const p=presentation(r[0]);return '<tr'+(p.subtotal?' class="report-subtotal143185"':'')+'>'+r.map((v,i)=>'<td>'+(p.subtotal?'<strong>':'')+(i===0?label(v):esc(v))+(p.subtotal?'</strong>':'')+'</td>').join('')+'</tr>'}).join('')+'</tbody></table></div><p class="report-note69">'+esc(note)+'</p>':'';}
window.ForeignFunds14386={directRows,hasChildren,scope,accountIds,selectMany,presentation,label,tracked,select,hierarchy,descendants,parentIndex,average,lineRateText,reportDetails,detailRows,html};
})();
