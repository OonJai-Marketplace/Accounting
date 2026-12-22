/* Original-currency journals with explicit LAK valuation. No live/guessed rates. */
(()=>{'use strict';
const $=id=>document.getElementById(id),esc=v=>escapeHtml(String(v??''));
let rates={},queued=false;
const round=n=>Math.round((Number(n)+Number.EPSILON)*100)/100;
const positive=n=>Number.isFinite(Number(n))&&Number(n)>0;
const parse=v=>typeof v==='number'?v:parseAppNumber(String(v||''));
const accounts=()=>AccountingStore.accounts||[];
function currencies(){return [...new Set([...document.querySelectorAll('#jeLinesBody .je-line-acc')].map(n=>getSelectedAccountInfo(n.value)?.currency).filter(c=>c&&c!=='LAK'&&c!=='NA'))].sort()}
function capture(){for(const n of document.querySelectorAll('input[data-fx-rate14383]'))rates[n.dataset.fxRate14383]=readAppRateInput(n);return {...rates}}
function rate(c){if(c==='LAK')return 1;const n=parse(capture()[c]);return positive(n)?n:null}
function lineRate(row,c){return c==='LAK'?1:positive(row?.dataset.fxRate14383)?Number(row.dataset.fxRate14383):positive(row?.dataset.inheritedFx294)?Number(row.dataset.inheritedFx294):rate(c)}
function restore(value={}){rates={...value};const host=$('journalRates14383');if(host)host.replaceChildren();draw()}
function draw(){queued=false;const grid=document.querySelector('#journalEntry98 .je-meta-grid');if(!grid)return;let host=$('journalRates14383');if(!host){host=document.createElement('div');host.id='journalRates14383';host.className='journal-rates14383';const voucher=grid.querySelector('.voucher-pick14299');if(voucher)voucher.before(host);else grid.append(host)}const inline=!!window.AccountRates143186&&!$('journalEntry98').classList.contains('single-entry1430');
 const cs=inline?[]:currencies();
 if(host.hidden!==!cs.length)host.hidden=!cs.length;grid.classList.toggle('has-fx14383',!!cs.length);for(const n of [...host.children])if(!cs.includes(n.dataset.currency))n.remove();for(const c of cs){if(host.querySelector(`[data-currency="${c}"]`))continue;const label=document.createElement('label');label.dataset.currency=c;label.textContent=`LAK / 1 ${c}`;const input=document.createElement('input');input.type='text';input.inputMode='decimal';input.className='je-input';input.dataset.fxRate14383=c;input.setAttribute('aria-label',`LAK per 1 ${c}`);input.placeholder='Rate';bindAppRateInput(input,rates[c]??'');input.autocomplete='off';input.addEventListener('input',()=>{rates[c]=readAppRateInput(input);input.setCustomValidity('');document.querySelectorAll('#jeLinesBody tr').forEach(tr=>{if(!tr.dataset.explicitFx291&&!JournalModule.editingEntryId&&getSelectedAccountInfo(tr.querySelector('.je-line-acc')?.value)?.currency===c)delete tr.dataset.fxRate14383})});input.addEventListener('blur',()=>{const n=readAppRateInput(input);if(positive(n)){rates[c]=n}else input.setCustomValidity('Enter a positive exchange rate.')});label.append(input);host.append(label)}}
function schedule(){if(!queued){queued=true;requestAnimationFrame(draw)}}
function attach(state){const card=$('journalEntry98');if(card){window.AccountRates143186?.syncLineRates?.(card);if(card.querySelector('input[data-line-rate291]:invalid'))state.errors.push('Enter a positive rate on each edited foreign line.');}capture();const rows=[...document.querySelectorAll('#jeLinesBody tr')].filter(r=>getSelectedAccountInfo(r.querySelector('.je-line-acc')?.value)&&(parse(r.querySelector('.je-line-dr')?.value)>0||parse(r.querySelector('.je-line-cr')?.value)>0));let i=0;for(const [date,g] of Object.entries(state.grouped))for(const l of g.lines){const row=(Number.isInteger(l.rowIndex143118)?document.querySelectorAll('#jeLinesBody tr')[l.rowIndex143118]:null)||rows.find(r=>!r._fxUsed14383&&getSelectedAccountInfo(r.querySelector('.je-line-acc')?.value)?.id===l.account?.id&&(!r.querySelector('.je-line-date')?.value||r.querySelector('.je-line-date').value===(l.line_date||date)||!$('jeMultipleDates')?.checked))||rows[i];if(row)row._fxUsed14383=true;i++;l.fx_rate_lak=lineRate(row,l.currency);l.book_rate_lak=positive(row?.dataset.bookRate14383)?Number(row.dataset.bookRate14383):null;if(l.currency!=='LAK'&&!positive(l.fx_rate_lak))state.errors.push(`Enter LAK per 1 ${l.currency} before posting.`)}rows.forEach(r=>delete r._fxUsed14383);return state}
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
function ready(){const collect=window.collectLiveJournalGroups;window.collectLiveJournalGroups=function(...args){return attach(collect.apply(this,args))};const clear=window.clearJournalEntry;window.clearJournalEntry=function(...args){const out=clear.apply(this,args);restore({});return out};const card=$('journalEntry98');if(card){card.addEventListener('change',e=>{if(e.target.matches('.je-line-acc'))schedule()});card.addEventListener('input',e=>{if(e.target.matches('.je-line-acc')){const row=e.target.closest('tr');if(row){delete row.dataset.fxRate14383;delete row.dataset.bookRate14383}}if(e.target.matches('.je-line-acc'))schedule()});new MutationObserver(rs=>{if(rs.some(r=>r.target===$('jeLinesBody')))schedule()}).observe($('jeLinesBody'),{childList:true})}draw();window.addEventListener('page113',schedule)}
function compact(rate,c){return c!=='LAK'&&rate>0?formatAppRate(rate)+' '+currencySymbolV6('LAK')+'/'+currencySymbolV6(c):'—'}
// Rate evidence and account carrying value can have different sources.
function lineRates(line){
 const c=line.originalCurrency||line.currency||line.currency_code;
 if(!c||c==='LAK'||c==='NA')return [];
 const fx=Number(line.fx_rate_lak),book=Number(line.book_rate_lak);
 const kind=line.fxRateKind288;
 if(kind==='book')return positive(book||fx)?['BR '+compact(book||fx,c)]:[];
 const codes={actual:'ER ',equivalent:'VR ',valuation:'VR ',reference:'VR ',review:'',recorded:''};
 const out=positive(fx)?[(codes[kind]??'ER ')+compact(fx,c)]:[];
 if(positive(book)&&(!positive(fx)||formatAppRate(book)!==formatAppRate(fx)))out.push('BR '+compact(book,c));
 return out;
}
window.JournalFX14383={compact,lineRates,capture,restore,rate,lineRate,base,carrying,templates,openTemplate,round,positive};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();
