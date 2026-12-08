/* Journal description links */
/* Portable description links. The existing text fields remain the durable value;
   only [label](https://source) is interpreted, never HTML or executable URLs. */
(()=>{'use strict';if(window.JournalMemoLinks143187)return;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function url(value){const text=String(value||'').trim();if(!/^https?:\/\//i.test(text)||/[\u0000-\u0020\u007f]/.test(text))return '';try{const u=new URL(text);return ['http:','https:'].includes(u.protocol)&&u.hostname&&!u.username&&!u.password?u.href:'';}catch{return '';}}
const label=v=>String(v).replace(/\\/g,'\\\\').replace(/[\[\]]/g,'\\$&');
function link(text,href){const safe=url(href);if(!safe)throw Error('Enter a full http:// or https:// link.');return '['+label(text)+']('+safe.replace(/[()]/g,c=>c==='('? '%28':'%29')+')';}
// Closed journals retain their original text. Resolve the generic BCEL link only
// from explicitly recorded source dates/rounds, never from the posting date or
// a carrying average. External receipt links and already dated URLs take priority.
function payrollRateSource287(run){
 const source=String(run?.rateSource||''),day=String(run?.rateDate||'');
 // Only a named bank quote can supply a bank link. Never substitute one for
 // a user receipt, an unspecified Google result, or an absent source.
 if(!/^BCEL (?:EFT|Note|Bill)(?: buying)?(?: rate)?$/i.test(source.trim())||!/^\d{4}-\d{2}-\d{2}$/.test(day))return source;
 const date=new Date(day+'T00:00:00Z');if(!Number.isFinite(+date)||date.toISOString().slice(0,10)!==day)return source;
 return link(source.trim(),'https://www.bcel.com.la/bcel/exchange-rate.html?exDate='+day+'&lang=en');
}
window.payrollRateSource287=payrollRateSource287;
function datedSources287(value){
 const text=String(value??'');
 const generic=/\[Source rate\]\(https?:\/\/(?:www\.)?bcel\.com\.la\/bcel\/exchange-rate\.html(?:\?lang=(?:en|la))?\)/ig;
 if(!generic.test(text))return text;
 // An unqualified homepage link in an import establishes no rate. Bind a dated
 // quote to its own amount only, including when two source dates occur together.
 return text.replace(generic,'').replace(/\b([A-Z]{3}): ([\d,.]+) LAK\/\1 · BCEL (\d{4}-\d{2}-\d{2}), Round ([1-9]\d*)\b/g,
  (original,currency,amount,day,round)=>{
   const date=new Date(day+'T00:00:00Z');if(!Number.isFinite(+date)||date.toISOString().slice(0,10)!==day)return original;
   return link('BCEL valuation · '+amount+' LAK/'+currency+' · '+day+', round '+round,
    'https://www.bcel.com.la/bcel/exchange-rate.html?exDate='+day+'&lang=en&round='+round);
  });
}
function parts(value){const text=datedSources287(value),out=[],re=/\[((?:\\[\\\[\]]|[^\]\\\r\n])+)\]\((https?:\/\/[^\s()]+)\)/gi;let at=0,m;while((m=re.exec(text))){const href=url(m[2]);if(!href)continue;if(m.index>at)out.push({text:text.slice(at,m.index)});out.push({text:m[1].replace(/\\([\\\[\]])/g,'$1'),href});at=re.lastIndex;}if(at<text.length)out.push({text:text.slice(at)});return out;}
// A posted payroll's database marker is retained for linking and duplicate protection.
const payrollMarkers=/\[Payroll(?:Adjustment)?:[a-z0-9-]+(?::[a-z0-9-]+)?\]/gi;
function visibleMemo(value){const text=String(value??'');return text.includes('[Payroll')?text.replace(/[ \t]*\[Payroll(?:Adjustment)?:[a-z0-9-]+(?::[a-z0-9-]+)?\]/gi,''):text;}
function html(value){return parts(visibleMemo(value)).map(p=>p.href?'<a class="journal-source-link143187" href="'+esc(p.href)+'" target="_blank" rel="noopener noreferrer" title="'+esc(p.href)+'">'+esc(p.text)+'</a>':esc(p.text).replace(/\r?\n/g,'<br>')).join('');}
function plain(value){return parts(visibleMemo(value)).map(p=>p.href?p.text+' ('+p.href+')':p.text).join('');}
window.journalMemoHtml143187=html;
function forLine(line){
 const heading=line.fxEvidenceMemo288||line.generalMemo||'';
 const memo=String(line.memo||line.description||heading);
 if(memo===line.generalMemo)return heading;
 const seen=new Set(parts(memo).filter(p=>p.href).map(p=>p.href));
 // A shared rate link belongs with the entry heading. Copying it to an
 // unrelated line wrongly attributes private conversions and carrying values.
 const extra=parts(heading).filter(p=>{
  if(!p.href||seen.has(p.href))return false;
  if(!/^https?:\/\/(?:www\.)?bcel\.com\.la\/bcel\/exchange-rate\.html(?:[?#]|$)/i.test(p.href))return true;
  if(line.fxRateKind288!=='valuation')return false;
  const match=/^BCEL EFT valuation · ([\d,.]+) LAK\/([A-Z]{3}) ·/.exec(p.text);
  return !!match&&match[2]===(line.originalCurrency||line.currency||line.currency_code)&&Number(match[1].replace(/,/g,''))===Number(line.fx_rate_lak);
 });
 return memo+(extra.length?'\n'+extra.map(p=>link(p.text,p.href)).join(' · '):'');
}
window.journalMemoValue143187=forLine;

// Cover read-only descriptions copied into legacy views and document previews.
// Never walk editing controls, attributes or existing links.
function decorate(root){if(!root||root.closest?.('script,style,textarea,select,option,button,a,pre,code,[contenteditable],.memo-link-editor143187,dialog#memoLinkDialog143187'))return;
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>(n.data.includes('](')||n.data.includes('[Payroll'))&&!n.parentElement?.closest('script,style,textarea,select,option,button,a,pre,code,[contenteditable],.memo-link-editor143187,#memoLinkDialog143187')?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT});const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
 for(const n of nodes){if(visibleMemo(n.data)===n.data&&!parts(n.data).some(p=>p.href))continue;const t=document.createElement('template');t.innerHTML=html(n.data);n.replaceWith(t.content);}
}
const selector='#jeGeneralMemo,.je-line-memo,#simpleRows1430 [data-simple="memo"],#aiPreparation143160 input[data-field="description"],#aiPreparation143160 input[data-field="line_memo"],#runMeta95 [name="rateSource"]';
const editors=new WeakMap();let seq=0;
function serialize(root){let text='';for(const n of root.childNodes){if(n.nodeType===3)text+=n.data;else if(n.nodeType===1){if(n.tagName==='BR')text+='\n';else if(n.tagName==='A'&&url(n.getAttribute('href'))&&n.textContent)text+=link(n.textContent,n.getAttribute('href'));else{if(['DIV','P'].includes(n.tagName)&&text&&!text.endsWith('\n'))text+='\n';text+=serialize(n);}}}return text;}
function rangeFor(editor){const sel=getSelection();if(sel.rangeCount&&editor.contains(sel.anchorNode)&&editor.contains(sel.focusNode))return sel.getRangeAt(0).cloneRange();const r=document.createRange();r.selectNodeContents(editor);r.collapse(false);return r;}
function restore(r){const s=getSelection();s.removeAllRanges();s.addRange(r);}
function insert(editor,markup,range){editor.focus();restore(range);document.execCommand('insertHTML',false,markup);editor.dispatchEvent(new Event('input',{bubbles:true}));}
function dialog(state){const {field,editor}=state;if(field.disabled||field.readOnly||!foreignLink240(field))return;document.getElementById('memoLinkDialog143187')?.close();const original=field.value,actor=typeof liveProfile==='undefined'?null:liveProfile?.id;
 let applied=false;let range=rangeFor(editor),node=range.startContainer.nodeType===1?range.startContainer:range.startContainer.parentElement,anchor=node.closest?.('a');if(!editor.contains(anchor))anchor=null;if(anchor){range=document.createRange();range.selectNode(anchor);}
 const d=document.createElement('dialog');d.id='memoLinkDialog143187';d.className='journal-action-dialog';d.setAttribute('aria-labelledby','memoLinkTitle143187');d.innerHTML='<form><header><h3 id="memoLinkTitle143187">'+(anchor?'Edit link':'Insert link')+'</h3></header><div class="journal-link-fields"><label>Display text<input name="label" required autocomplete="off"></label><label>Link URL<input name="url" type="url" required placeholder="https://" autocomplete="off"></label><p role="alert"></p></div><footer><button type="button" class="je-btn" data-cancel>Cancel</button>'+(anchor?'<button type="button" class="je-btn" data-remove>Remove link</button>':'')+'<button type="submit" class="je-btn je-btn-emerald">Save link</button></footer></form>';
 const name=d.querySelector('[name=label]'),href=d.querySelector('[name=url]'),error=d.querySelector('[role=alert]');name.value=anchor?.textContent||range.toString()||'BCEL EFT rate';href.value=anchor?.href||'';
 const valid=()=>{if(!field.isConnected||field.disabled||field.readOnly||field.value!==original||(typeof liveProfile==='undefined'?null:liveProfile?.id)!==actor){error.textContent='The entry changed. Close this dialog and open the link again.';return false;}return true;};
 d.querySelector('form').onsubmit=e=>{e.preventDefault();if(!valid())return;try{const text=name.value.trim();if(!text)throw Error('Enter display text.');const value=link(text,href.value);applied=true;d.close();insert(editor,html(value),range);}catch(e){error.textContent=e.message;}};
 d.querySelector('[data-remove]')?.addEventListener('click',()=>{if(!valid())return;applied=true;d.close();editor.focus();restore(range);document.execCommand('unlink',false);editor.dispatchEvent(new Event('input',{bubbles:true}));});d.querySelector('[data-cancel]').onclick=()=>d.close();d.addEventListener('close',()=>{d.remove();if(field.isConnected&&!applied){editor.focus();restore(range);}});document.body.append(d);d.showModal();(name.value?href:name).focus();
}
function foreignLink240(field){
 if(!field.closest('#journalEntry98'))return true;
 const base=typeof CurrencyStore!=='undefined'?CurrencyStore.currencies?.find(c=>c.isBase)?.code||'LAK':'LAK';
 const foreign=id=>{const a=typeof AccountingStore!=='undefined'?AccountingStore.accounts.find(a=>a.id===id):null;const c=a?.currency||a?.currency_code;return !!c&&c!=='NA'&&c!==base;};
 const row=field.closest('.simple-row1430,tr');
 if(row?.matches('.simple-row1430'))return [...row.querySelectorAll('[data-simple=source],[data-simple=affected]')].some(n=>foreign(n.value));
 if(row?.querySelector('.je-line-acc')){const a=getSelectedAccountInfo(row.querySelector('.je-line-acc').value);return foreign(a?.id);}
 const card=field.closest('#journalEntry98');
 if(window.entry1430?.mode==='single')return [...card.querySelectorAll('[data-simple=source],[data-simple=affected]')].some(n=>foreign(n.value));
 return [...card.querySelectorAll('.je-line-acc')].some(n=>foreign(getSelectedAccountInfo(n.value)?.id));
}
function refreshLinkButtons240(){document.querySelectorAll(selector).forEach(field=>{const state=editors.get(field);if(state){const hidden=!foreignLink240(field);if(state.button.hidden!==hidden)state.button.hidden=hidden;}});}
function enhance(field){if(editors.has(field)||!['INPUT','TEXTAREA'].includes(field.tagName))return;const wrap=document.createElement('span'),editor=document.createElement('span'),button=document.createElement('button');wrap.className='memo-link-editor143187';editor.className='memo-link-text143187';editor.id='memoLinkText143187-'+(++seq);editor.setAttribute('role','textbox');editor.setAttribute('aria-multiline','true');editor.setAttribute('aria-label',field.getAttribute('aria-label')||(field.id==='jeGeneralMemo'?'General description':'Line memo'));editor.dataset.placeholder=field.placeholder||'';button.type='button';button.className='je-btn memo-link-button143187 no-print';button.textContent='↗';button.title='Insert or edit link (Ctrl+K / ⌘K)';button.setAttribute('aria-label','Insert or edit link');
 field.before(wrap);wrap.append(field,editor,button);field.classList.add('memo-link-value143187');field.tabIndex=-1;field.setAttribute('aria-hidden','true');const proto=Object.getOwnPropertyDescriptor(field.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype,'value');let rawValue=proto.get.call(field);const initial=field.getAttribute('value');if(initial&&initial.replace(/[\r\n]/g,'')===rawValue)rawValue=initial;const state={field,editor,button};editors.set(field,state);
 const draw=()=>{editor.innerHTML=html(rawValue).replace(/\n/g,'<br>');},sync=()=>{editor.contentEditable=String(!field.disabled&&!field.readOnly);editor.setAttribute('aria-disabled',String(field.disabled));button.disabled=field.disabled||field.readOnly;button.hidden=!foreignLink240(field);};
 Object.defineProperty(field,'value',{configurable:true,get(){return rawValue},set(v){const next=String(v??'');if(next===rawValue)return;rawValue=next;proto.set.call(this,rawValue);draw();}});const focus=field.focus.bind(field);field.focus=options=>editor.isConnected?editor.focus(options):focus(options);field.blur=()=>editor.blur();field.select=()=>{editor.focus();const r=document.createRange();r.selectNodeContents(editor);restore(r);};
 editor.addEventListener('input',e=>{e.stopPropagation();const markers=rawValue.match(payrollMarkers)||[];rawValue=[serialize(editor),...markers].filter(Boolean).join(' ');proto.set.call(field,rawValue);field.dispatchEvent(new Event('input',{bubbles:true}));});editor.addEventListener('blur',()=>field.dispatchEvent(new Event('change',{bubbles:true})));
 editor.addEventListener('paste',e=>{e.preventDefault();const text=e.clipboardData?.getData('text/plain')||'';insert(editor,html(text).replace(/\n/g,'<br>'),rangeFor(editor));});editor.addEventListener('drop',e=>e.preventDefault());
 for(const type of ['copy','cut'])editor.addEventListener(type,e=>{const r=rangeFor(editor);if(r.collapsed||!e.clipboardData)return;const fragment=r.cloneContents();e.clipboardData.setData('text/plain',serialize(fragment));e.preventDefault();if(type==='cut')insert(editor,'',r);});
 editor.addEventListener('click',e=>{const a=e.target.closest('a');if(a&&(e.ctrlKey||e.metaKey)){e.preventDefault();window.open(a.href,'_blank','noopener,noreferrer');}});
 button.addEventListener('pointerdown',e=>e.preventDefault());button.onclick=()=>dialog(state);draw();sync();new MutationObserver(sync).observe(field,{attributes:true,attributeFilter:['disabled','readonly']});
}
function enhanceFields(root){
 if(root.matches?.(selector))enhance(root);
 else if(root.firstElementChild)root.querySelectorAll(selector).forEach(enhance);
}
function scan(root){if(root.nodeType!==1&&root.nodeType!==9)return;enhanceFields(root);decorate(root);}
function ready(){const style=document.createElement('style');style.textContent=`.journal-source-link143187{color:#1465a8;text-decoration:underline;overflow-wrap:anywhere}.memo-link-editor143187{display:flex;align-items:flex-start;gap:4px;min-width:0;width:100%}.memo-link-value143187{display:none!important}.memo-link-text143187{display:block;flex:1;min-width:0;min-height:32px;padding:6px 8px;border:1px solid #cbd5e1;border-radius:4px;white-space:pre-wrap;overflow-wrap:anywhere;background:transparent;font:inherit;line-height:1.4}.memo-link-text143187:empty:before{content:attr(data-placeholder);color:#64748b}.memo-link-text143187:focus{outline:1px solid #60a5fa}.memo-link-text143187[aria-disabled=true]{opacity:.6}td .memo-link-text143187{border:0;border-radius:0;padding:4px}.memo-link-button143187[hidden]{display:none!important}.memo-link-button143187{height:32px!important;min-height:32px!important;width:32px;padding:0!important;flex:0 0 32px}#memoLinkDialog143187{border:1px solid #cbd5e1;border-radius:10px;padding:20px;max-width:440px;width:calc(100% - 32px);color:#18392e}#memoLinkDialog143187::backdrop{background:#0006}#memoLinkDialog143187 label{display:block;margin:12px 0}#memoLinkDialog143187 input{display:block;width:100%;padding:8px;box-sizing:border-box}#memoLinkDialog143187 footer{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap}#memoLinkDialog143187 [role=alert]{color:#b91c1c} @media print{.memo-link-button143187{display:none!important}.journal-source-link143187{color:inherit}}`;document.head.append(style);
 scan(document.body);const changed261=e=>{if(e.target.closest?.('#journalEntry98')&&!e.target.matches('.je-line-acc,[data-simple=source],[data-simple=affected]'))return;refreshLinkButtons240();};document.addEventListener('change',changed261);document.addEventListener('input',changed261);const pending=new Set();let timer;
 new MutationObserver(records=>{
  for(const r of records){
   if(r.type==='characterData'){
    if(r.target.parentElement&&!r.target.parentElement.closest('.memo-link-editor143187'))pending.add(r.target.parentElement);
   }else for(const n of r.addedNodes){
    if(n.nodeType===1&&n.isConnected&&!n.closest('.memo-link-editor143187')){
     // Install the visible editor before layout paints the temporary native placeholder.
     enhanceFields(n);
     pending.add(n);
    }else if(n.nodeType===3&&n.parentElement&&!n.parentElement.closest('.memo-link-editor143187'))pending.add(n.parentElement);
   }
  }
  if(pending.size&&!timer)timer=setTimeout(()=>{
   timer=null;for(const n of pending)if(n.isConnected)decorate(n);
   pending.clear();refreshLinkButtons240();
  },0);
 }).observe(document.body,{childList:true,subtree:true,characterData:true});
 document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!e.altKey){const wrap=e.target.closest?.('.memo-link-editor143187'),field=wrap?.querySelector(selector);if(field){e.preventDefault();e.stopImmediatePropagation();dialog(editors.get(field));}}},true);
 // A saved link opens independently of row navigation or entry selection.
 document.addEventListener('click',e=>{if(e.target.closest?.('a.journal-source-link143187')&&!e.target.closest('[contenteditable]'))e.stopPropagation();},true);
}
window.JournalMemoLinks143187={html,plain,parts,link,url,forLine,decorate,enhance,scan,field:n=>n?.closest?.('.memo-link-editor143187')?.querySelector(selector)};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
})();
;
/* scripts/backup-validation1441.js */
/* Validate archive structure before inspection or workbook generation. No database writes. */
(()=>{'use strict';
function validate(pack){
 if(pack?.format!=='oonjai-data-113'||!pack.tables||Array.isArray(pack.tables)||typeof pack.tables!=='object')throw Error('Choose an Oon Jai application backup.');
 for(const name of ['accounts','journal_entries','journal_lines'])if(!Array.isArray(pack.tables[name]))throw Error('Backup is missing '+name+'.');
 for(const [name,rows] of Object.entries(pack.tables)){if(!Array.isArray(rows)||rows.some(r=>!r||typeof r!=='object'||Array.isArray(r)))throw Error('Invalid records in '+name+'.');const ids=rows.map(r=>r.id).filter(x=>x!=null).map(String);if(new Set(ids).size!==ids.length)throw Error('Duplicate record IDs in '+name+'.');}
 for(const [name,rows] of Object.entries(pack.auditTrail||{}))if(!Array.isArray(rows))throw Error('Invalid audit records in '+name+'.');
 const references=[['journal_lines','journal_entry_id','journal_entries'],['journal_lines','account_id','accounts'],['staff_journal_lines','staff_journal_id','staff_journals'],['vouchers14299','journal_entry_id','journal_entries'],['voucher_versions14299','voucher_id','vouchers14299']];
 for(const [source,key,parent] of references){const ids=new Set((pack.tables[parent]||[]).map(r=>String(r.id)));if((pack.tables[source]||[]).some(r=>r[key]!=null&&!ids.has(String(r[key]))))throw Error('Backup contains '+source+' with missing '+parent+'. Prepare a complete backup before relying on its totals.');}
 const chart=pack.tables.accounts,byCode=new Map(),byId=new Map(chart.map(a=>[String(a.id),a]));
 for(const a of chart){if(a.code==null||byCode.has(String(a.code)))throw Error('Backup contains missing or duplicate account codes.');byCode.set(String(a.code),a);}
 for(const a of chart){let node=a,depth=0;const seen=new Set();while(node){if(seen.has(String(node.code)))throw Error('Backup contains an account hierarchy cycle.');seen.add(String(node.code));if(++depth>3)throw Error('Backup account hierarchy exceeds three levels.');if(!node.parent_code)break;const parent=byCode.get(String(node.parent_code));if(!parent)throw Error('Backup contains an account with a missing parent.');if(parent.is_posting!==false&&node.currency_code!==parent.currency_code)throw Error('Backup subdivision currency differs from its posting parent.');node=parent;}}
 for(const sub of pack.tables.sub_accounts||[]){const parent=byId.get(String(sub.parent_account_id)),posting=sub.posting_account_id14285==null?null:byId.get(String(sub.posting_account_id14285));if(!parent)throw Error('Backup contains a sub-account with a missing parent.');if(sub.posting_account_id14285!=null&&(!posting||posting.code!==sub.code||posting.parent_code!==parent.code))throw Error('Backup sub-account posting link is inconsistent.');}
 const reportIds=new Set((pack.tables.operational_reports||[]).map(r=>String(r.id)));if((pack.tables.operational_reports||[]).some(r=>r.data?.requestId14316&&!reportIds.has(String(r.data.requestId14316))))throw Error('Backup contains an allocation with a missing budget request. Prepare a complete archive family.');
 for(const r of pack.tables.journal_lines)for(const k of ['debit','credit'])if(r[k]!=null&&(r[k]===''||!Number.isFinite(Number(r[k]))))throw Error('Backup contains an invalid journal amount.');
 const opening=pack.ledgerOpening143106;if(opening){if(opening.complete!==true||opening.asOf!==pack.from||!Array.isArray(opening.balances))throw Error('Invalid archive opening balances.');const accounts=new Set(pack.tables.accounts.map(a=>String(a.id))),keys=new Set();for(const b of opening.balances){const key=b.account_id+'|'+b.currency;if(!accounts.has(String(b.account_id))||keys.has(key)||typeof b.currency!=='string'||!b.currency||!Number.isFinite(Number(b.balance))||b.balance==null||b.base_balance!=null&&!Number.isFinite(Number(b.base_balance))||b.known_base_balance!=null&&!Number.isFinite(Number(b.known_base_balance))||!Number.isInteger(Number(b.missing_rates||0))||Number(b.missing_rates||0)<0)throw Error('Invalid archive opening valuation.');keys.add(key)}}
 return pack;
}
window.backupValidation1441={validate};
})();

/* scripts/cell-navigation14233.js */
/* Spreadsheet navigation commits existing cell editors; posting stays explicit. */
(()=>{'use strict';
const roots='table,[role="grid"],#simpleRows1430,#staffSingleLines,#staffDoubleLines,.audit-line-list14233,form,.tab-content,.screen,[role="dialog"],.modal-dialog,.audit-editor,dialog,#upcomingEditor92,.currency-add-bar',fields='input,select,textarea,[contenteditable="true"],[contenteditable="plaintext-only"]';let sequence=0;
function usable(n){return !n.disabled&&(!n.readOnly||n.getAttribute('role')==='combobox')&&!['hidden','button','submit','reset','file','password','radio'].includes(n.type)&&!n.closest('[hidden],[inert]')&&n.getClientRects().length>0&&getComputedStyle(n).visibility!=='hidden'}
function matrix(root){if(!root)return [];const rowSelector=root.matches('table,[role="grid"]')?'tr,[role="row"]':root.id==='simpleRows1430'?'.simple-row1430':root.id==='staffSingleLines'?'[data-staff-single]':root.id==='staffDoubleLines'?'[data-staff-double]':root.matches('.audit-line-list14233')?'.audit-line':null;if(rowSelector)return [...root.querySelectorAll(rowSelector)].filter(r=>r.closest(roots)===root).map(r=>[...r.querySelectorAll(fields)].filter(n=>usable(n)&&n.closest(roots)===root)).filter(r=>r.length);const list=[...root.querySelectorAll(fields)].filter(n=>usable(n)&&n.closest(roots)===root),rows=[];for(const n of list){const y=n.getBoundingClientRect().top,last=rows.at(-1);if(last&&Math.abs(last[0].getBoundingClientRect().top-y)<10)last.push(n);else rows.push([n])}return rows}
function saveButton(root){const context=root.closest('form,[role="dialog"],dialog,#upcomingEditor92,.currency-add-bar');if(!context||context.closest('#loginGate,#settings-recovery113,#operationalReset142,#journalEntry98')||/journal|staff|reset|recovery/i.test(context.id))return null;return [...context.querySelectorAll('button,input[type="submit"]')].find(b=>!b.disabled&&b.getClientRects().length&&!b.closest('[hidden]')&&/^(save|apply|update|create|add currency)\b/i.test((b.textContent.trim()||b.value||'').replace(/^\+\s*/,''))&&!/post|resubmit|delete|reset|archive|restore/i.test(b.textContent)&&!b.matches('.danger,.danger108,.je-btn-danger'))}

function locate(root){const anchor=root.closest('.tab-content[id],main[id],form[id],[role="dialog"][id]')||document.body,id=anchor.id,index=[...anchor.querySelectorAll(roots)].indexOf(root);return ()=>root.isConnected?root:root.id?document.getElementById(root.id):(id?document.getElementById(id):document.body)?.querySelectorAll(roots)[index]}
async function move(n,key,alreadyCommitted=false){const root=n.closest(roots);if(!root)return;const rows=matrix(root),ri=rows.findIndex(r=>r.includes(n));if(ri<0)return;const ci=rows[ri].indexOf(n),flat=rows.flat();let target;
 if(key==='ArrowUp'||key==='ArrowDown'){const next=rows[ri+(key==='ArrowDown'?1:-1)];if(next){const x=n.getBoundingClientRect().left;target=next.reduce((a,b)=>Math.abs(b.getBoundingClientRect().left-x)<Math.abs(a.getBoundingClientRect().left-x)?b:a)}}else target=flat[flat.indexOf(n)+(key==='ArrowLeft'||key==='Previous'?-1:1)];
 if(key==='Enter'&&!target){const outer=root.parentElement?.closest('form,[role="dialog"],dialog');if(outer){const all=[...outer.querySelectorAll(fields)].filter(usable);target=all[all.indexOf(n)+1]}}
 const resolve=locate(root),tr=target?rows.findIndex(r=>r.includes(target)):ri,tc=target&&tr>=0?rows[tr].indexOf(target):ci,id=target?.id;const token=++sequence;
 if(n.checkValidity&&!n.checkValidity()){n.reportValidity();return}
 if(n.type==='checkbox'&&key==='Enter')n.checked=!n.checked;
 let emitted=false;const changed=e=>{emitted=true;if(alreadyCommitted)e.stopImmediatePropagation()};n.addEventListener('change',changed,true);n.blur();if(!emitted&&!alreadyCommitted)n.dispatchEvent(new Event('change',{bubbles:true}));n.removeEventListener('change',changed,true);
 if(n.isConnected&&n.checkValidity&&!n.checkValidity()){n.focus();n.reportValidity();return}
 window.drafts1427?.flush?.();
 if(key==='Enter'&&n.dataset.inlineUser117)await window.workspaceCellCommit14233?.(n.dataset.inlineUser117,n.dataset.inlineRow117);
 if(token!==sequence)return;
 if(key==='Enter'&&!target){const save=saveButton(root);if(save){if(save.form&&save.type==='submit')save.form.requestSubmit(save);else save.click();return}}
 requestAnimationFrame(()=>{if(token!==sequence)return;const host=resolve(),grid=host&&matrix(host),next=(target?.isConnected&&usable(target)?target:null)||(id&&document.getElementById(id))||grid?.[tr]?.[tc];if(next&&usable(next)){if(window.JournalCells143116?.navigate(next)){next.scrollIntoView({block:'nearest',inline:'nearest'});return}next.focus({preventScroll:true});next.scrollIntoView({block:'nearest',inline:'nearest'});if(next.tagName==='INPUT'&&!next.readOnly&&next.type!=='number'&&next.inputMode!=='decimal'&&next.inputMode!=='numeric'&&typeof next.select==='function')try{next.select()}catch{}}});
}
document.addEventListener('pointerdown',()=>sequence++,true);
document.addEventListener('keydown',e=>{if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter'].includes(e.key))return;const n=e.target;if(n.closest?.('.memo-link-text143187'))return;if(!n.matches?.(fields)||!usable(n)||!n.closest(roots)||n.closest('#loginGate,#settings-recovery113,#operationalReset142,.scope-picker14233,#document-editor105'))return;if(n.matches('textarea,[contenteditable="true"],[contenteditable="plaintext-only"]')&&e.shiftKey&&e.key==='Enter')return;
 // Post Entry Enter commits in place; an open account picker owns its selection.
 if(e.key==='Enter'&&window.JournalCells143116?.handles(n)){if(n.getAttribute('aria-expanded')==='true')return;e.preventDefault();e.stopImmediatePropagation();window.JournalCells143116.finish(n);return;}
 if(e.key==='Enter'&&document.documentElement.dataset.device132==='tablet'&&n.closest('#journalEntry98')){if(n.getAttribute('aria-expanded')==='true')return;e.preventDefault();n.dispatchEvent(new Event('change',{bubbles:true}));window.drafts1427?.flush?.();return;}
 const expanded=n.getAttribute('role')==='combobox'&&n.getAttribute('aria-expanded')==='true';if(expanded){if(e.key==='Enter'){const root=n.closest(roots),resolve=locate(root),row=matrix(root),r=row.findIndex(x=>x.includes(n)),c=row[r]?.indexOf(n);const token=sequence;setTimeout(()=>{if(token===sequence&&document.activeElement===n&&n.getAttribute('aria-expanded')==='false'){const current=n.isConnected?n:matrix(resolve()||root)[r]?.[c];if(current)move(current,'Enter',true)}})}return}
 e.preventDefault();e.stopImmediatePropagation();move(n,e.shiftKey&&e.key==='Enter'?'Previous':e.key);
},true);
window.cellNavigation14233={matrix,move};
})();

;
/* Journal spreadsheet cell editing */
/* Double-entry cells: select once for clipboard operations, edit on double click.
   Only the unsaved entry form participates; posting and saved records are untouched. */
(()=>{'use strict';
const fields='.je-line-acc,.je-line-memo,.je-line-dr,.je-line-cr';
// Explicit form ownership keeps transaction fields separate from credential forms.
window.markJournalInput143127=function(input){if(!input.closest?.('#journalEntry98'))return;let form=document.getElementById('journalDataForm143127');if(!form){form=document.createElement('form');form.id='journalDataForm143127';form.hidden=true;form.autocomplete='off';form.addEventListener('submit',e=>e.preventDefault());document.body.append(form);}input.setAttribute('form',form.id);input.setAttribute('autocomplete','off');input.setAttribute('data-form-type','other');input.setAttribute('data-1p-ignore','true');input.setAttribute('data-lpignore','true');};
let selected=null,editor=null;
const eligible=n=>!!n?.matches?.(fields)&&!n.classList.contains('memo-link-value143187')&&!!n.closest('#jeLinesBody')&&!n.disabled&&!n.readOnly&&!['phone','tablet'].includes(document.documentElement.dataset.device132)&&matchMedia('(min-width:641px)').matches;
const inputAt=target=>target.closest?.('button')?null:target.closest?.('#jeLinesBody td')?.querySelector(fields);
function clear(){selected?.closest('td')?.classList.remove('cell-selected143116','cell-editing143116');selected=null;editor=null;}
function select(input){if(!eligible(input))return false;clear();window.dropdown1434?.close();selected=input;const cell=input.closest('td');cell.classList.add('cell-selected143116');cell.tabIndex=-1;cell.focus({preventScroll:true});return true;}
function edit(input,replaceAccount=false){if(!eligible(input))return;clear();selected=editor=input;input.closest('td').classList.add('cell-selected143116','cell-editing143116');input.focus({preventScroll:true});if(replaceAccount&&input.matches('.je-line-acc'))window.dropdown1434?.edit(input);else if(input.setSelectionRange){const end=input.value.length;try{input.setSelectionRange(end,end)}catch{}}}
function finish(input){if(!eligible(input))return false;if(input.checkValidity&&!input.checkValidity()){input.reportValidity();return true;}let emitted=false;const mark=()=>{emitted=true};input.addEventListener('change',mark);input.blur();input.removeEventListener('change',mark);if(!emitted)input.dispatchEvent(new Event('change',{bubbles:true}));window.drafts1427?.flush?.();window.JournalUndo143103?.record();return select(input);}
function changed(input){input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));window.JournalUndo143103?.record();}
function replace(input,text){window.JournalUndo143103?.checkpoint();input.value=text;changed(input);}
function move(input,key){const rows=[...document.querySelectorAll('#jeLinesBody tr')].map(row=>[...row.querySelectorAll(fields)].filter(eligible)),r=rows.findIndex(row=>row.includes(input));if(r<0)return;const col=rows[r].indexOf(input),flat=rows.flat();const target=key==='ArrowUp'||key==='ArrowDown'?rows[r+(key==='ArrowDown'?1:-1)]?.[col]:flat[flat.indexOf(input)+(key==='ArrowLeft'||key==='Previous'?-1:1)];if(target){if(!target.value)edit(target);else select(target);target.scrollIntoView({block:'nearest',inline:'nearest'});}}
document.addEventListener('pointerdown',e=>{
 if(e.button!==0||e.ctrlKey||e.metaKey||e.target.closest?.('.calc-pick14391,.account-list1428'))return;
 const input=inputAt(e.target);if(!eligible(input)){if(selected&&!e.target.closest?.('.account-list1428'))clear();return;}
 if(input===editor)return;
 e.preventDefault();
 if(!input.value){edit(input);return;}
 e.stopPropagation();select(input);
},true);
document.addEventListener('focusin',e=>{if(eligible(e.target)&&e.target!==editor)select(e.target);},true);
document.addEventListener('click',e=>{const input=inputAt(e.target);if(input===selected&&input!==editor&&!e.ctrlKey&&!e.metaKey&&!e.target.closest('.calc-pick14391')){e.preventDefault();e.stopImmediatePropagation();}},true);
document.addEventListener('dblclick',e=>{const input=inputAt(e.target);if(!eligible(input)||e.ctrlKey||e.metaKey||e.target.closest('.calc-pick14391'))return;if(input===editor)return;e.preventDefault();e.stopImmediatePropagation();edit(input);input.select?.();},true);
// When editing, native text selection/copy/paste remains available. A selected
// cell copies only the input value, never its separate currency badge or checkmark.
for(const type of ['copy','cut'])document.addEventListener(type,e=>{if(!selected?.isConnected||!eligible(selected)||editor||e.target!==selected.closest('td')||!e.clipboardData)return;e.clipboardData.setData('text/plain',selected.value);e.preventDefault();if(type==='cut')replace(selected,'');},true);
document.addEventListener('paste',e=>{if(!selected?.isConnected||!eligible(selected)||editor||e.target!==selected.closest('td')||!e.clipboardData)return;const text=e.clipboardData.getData('text/plain');if(/[\t\r\n]/.test(text.trim()))return;e.preventDefault();if(selected.matches('.je-line-dr,.je-line-cr')){const value=parseAppNumber(text.trim());if(!Number.isFinite(value)||value<0)return;replace(selected,formatAppNumber(value));}else replace(selected,text);},true);
document.addEventListener('keydown',e=>{
 if(!selected?.isConnected||e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
 if(editor){if(e.key==='Enter'&&editor.getAttribute('aria-expanded')!=='true'){e.preventDefault();e.stopImmediatePropagation();finish(editor);return;}if(e.key==='Tab'){e.preventDefault();window.dropdown1434?.close();move(editor,e.shiftKey?'Previous':'Next');return;}if(e.key==='Escape'&&editor.getAttribute('aria-expanded')!=='true'){e.preventDefault();select(editor);}return;}
 if(e.target!==selected.closest('td'))return;
 if(e.key==='Enter'){e.preventDefault();e.stopImmediatePropagation();return;}
 if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Tab'].includes(e.key)){e.preventDefault();move(selected,e.key==='Tab'||e.key==='Enter'?(e.shiftKey?'Previous':'Next'):e.key);}
 else if(e.key==='F2'){e.preventDefault();edit(selected,selected.matches('.je-line-acc'));}
 else if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();replace(selected,'');}
 else if(e.key.length===1){e.preventDefault();const input=selected;edit(input,input.matches('.je-line-acc'));replace(input,e.key);}
},true);
window.addEventListener('page113',clear);
window.JournalCells143116={select,finish,handles:eligible,navigate(input){if(!eligible(input))return false;if(!input.value)edit(input);else select(input);return true;},editing:input=>input===editor,chosen:input=>eligible(input)?select(input):false};
})();
;
/* Header column resizing */
/* Header-only column resizing. No body-cell listeners or drag-time row scans. */
(()=>{'use strict';
const states=new WeakMap(),pending=new Set();let queued=false,drag=null,suppressClick=false;
const storageKey=()=> 'ojm-table-widths143296:'+String(typeof liveProfile==='undefined'?'device':liveProfile?.id||'device');
function saved(key=storageKey()){try{return JSON.parse(localStorage.getItem(key)||'{}')}catch{return {}}}
function headerRows(table){if(table.tHead)return [...table.tHead.rows];const rows=[];for(const row of table.rows){if(!row.cells.length||![...row.cells].every(c=>c.tagName==='TH'))break;rows.push(row);}return rows;}
function headers(table){return headerRows(table).flatMap(row=>[...row.cells]).filter(c=>c.closest('table')===table);}
function identity(table,heads){const section=table.closest('[id]');return [table.id||section?.id||location.pathname,...heads.map(h=>h.dataset.resizeLabel||h.textContent.trim())].join('|');}
// Share the width of the workspace between readable columns. Keep specialized grids and user widths.
const fitBoxes=new WeakMap();
const fitObserver=typeof ResizeObserver==='function'?new ResizeObserver(entries=>{
 for(const {target} of entries){const tables=fitBoxes.get(target);if(!tables)continue;
  for(const table of tables){if(table.parentElement===target)queue(table);else tables.delete(table);}
 }
}):null;
// Automatic widths use rendered headings and complete cell contents. Retained DOM
// nodes reuse their dimensions. A freshly rendered table with identical values can
// restore its measured widths from the account's device settings.
let autoOwner='',automaticLayouts={},canvas;
function layoutOwner(){return storageKey()+':'+String(window.workspaceRequest138?.target||'');}
function layoutStore(){
 const key=storageKey()+':content2:'+String(window.workspaceRequest138?.target||'')+':'+(document.documentElement.lang||'')+':'+(document.documentElement.dataset.device132||'');
 if(key!==autoOwner){autoOwner=key;automaticLayouts=Object.create(null);}
 return automaticLayouts;
}
function contentWidths(s){
 const table=s.table;
 if(table.closest('.print-page,[contenteditable=true],#document-editor105,.voucher-paper,.salary-paper,#journalEntry98')||
    table.matches('.attendance-grid99,.rec-ledger71,[data-fixed-columns466]')||
    table.querySelector(':scope > colgroup:not([data-resize143117]),tbody [contenteditable=true]'))return false;
 if(!s.cells.every(c=>c.h.isConnected)||!s.count||!table.tBodies?.length)return false;
 const headers=s.cells.filter(c=>c.end===c.start+1);
 if(new Set(headers.map(c=>c.start)).size!==s.count)return false;
 const rows=[...table.tBodies,...(table.tFoot?[table.tFoot]:[])].flatMap(body=>Array.from(body.rows));
 if(!rows.some(row=>row.cells.length===s.count))return false;
 const cache=layoutStore(),key=s.key+'|'+(table.closest('.r79-group')?.querySelector('h4')?.textContent||'');
 if(!Object.hasOwn(cache,key))cache[key]=saved(autoOwner+'|'+key);
 const old=cache[key];
 const values=Array.from({length:s.count},()=>new Map()),examples=[],titles=[];
 let hash=2166136261;
 for(const {h,start} of headers)titles[start]=h;
 for(const row of rows){
  if(row.cells.length!==s.count||row.hidden)continue;
  const bold=row.classList.contains('trial-parent')||row.classList.contains('report-subtotal143185')||row.parentElement===table.tFoot;
  for(let i=0;i<s.count;i++){
   const cell=row.cells[i];if(cell.colSpan!==1)continue;
   const editor=cell.childElementCount?cell.querySelector('select,input:not([type=checkbox]):not([type=radio]):not([type=hidden]),textarea'):null;
   const text=editor?(editor.selectedOptions?.[0]?.textContent||editor.value||editor.placeholder||'').trim():cell.textContent.trim();
   const indentLabel=cell.firstElementChild;
   const indent=parseFloat(indentLabel?.style.paddingInlineStart||indentLabel?.style.marginLeft)||0;
   const controls=cell.childElementCount?cell.querySelectorAll('button:not(.r79-link),input[type=checkbox],input[type=radio],img,svg').length:0;
   const allowance=indent+controls*24+(editor?.tagName==='SELECT'?32:editor?16:0);
   const sample=(bold?'b':'n')+text;
   if(!values[i].has(sample)||values[i].get(sample)<allowance)values[i].set(sample,allowance);
   if(!examples[i])examples[i]=cell;
  }
 }
 // Hash the column contents and spacing, never persist financial text or account names from rows.
 for(const column of values){
  hash=Math.imul(hash^251,16777619);
  for(const [sample,space] of column){hash=Math.imul(hash^space,16777619);for(let k=0;k<sample.length;k++)hash=Math.imul(hash^sample.charCodeAt(k),16777619);hash=Math.imul(hash^255,16777619);}
 }
 if(old?.hash===hash&&Array.isArray(old.widths)&&old.widths.length===s.count&&old.widths.every(w=>Number.isFinite(w)&&w>=32)){apply(s,old.widths);s.automatic=true;return true;}
 canvas||=document.createElement('canvas').getContext('2d');if(!canvas)return false;
 const metrics=node=>{
  const style=getComputedStyle(node),n=key=>parseFloat(style[key])||0;
  return {font:[style.fontStyle,style.fontWeight,style.fontSize,style.fontFamily].join(' '),bold:[style.fontStyle,700,style.fontSize,style.fontFamily].join(' '),
   extra:n('paddingLeft')+n('paddingRight')+n('borderLeftWidth')+n('borderRightWidth')+4,tracking:n('letterSpacing'),transform:style.textTransform};
 };
 function textWidth(text,style,bold=false){
  canvas.font=bold?style.bold:style.font;
  if(style.transform==='uppercase')text=text.toUpperCase();
  return canvas.measureText(text).width+Math.max(0,text.length-1)*style.tracking+style.extra;
 }
 const widths=values.map((column,i)=>{
  const header=titles[i],title=header.textContent.trim(),hs=metrics(header),cell=examples[i]||header,body=metrics(cell);
  const numeric=/debit|credit|balance|amount|total|rate|closing|opening|^dr$|^cr$/i.test(title);
  const cap=numeric?Infinity:/description|memo|reason|purpose|notes/i.test(title)?420:360;
  let width=textWidth(title,hs)+7;
  for(const [sample,space] of column)width=Math.max(width,textWidth(sample.slice(1),body,sample[0]==='b')+space);
  return Math.max(32,Math.ceil(Math.min(width,cap)));
 });
 apply(s,widths);s.automatic=true;
 cache[key]={hash,widths};try{localStorage.setItem(autoOwner+'|'+key,JSON.stringify(cache[key]));}catch{}
 return true;
}
function fit(s){
 const {table}=s,box=table.parentElement;
 if(!box||!table.closest('.tab-content,dialog,[role=dialog],.submission-compare-overlay,.final-records-overlay,.modal-content,.ui-dialog108,.ui-dialog117')||table.closest('.attendance-grid99,.print-page,[contenteditable=true],#document-editor105,.voucher-paper,.salary-paper')||s.widths)return;
 if(table.matches('[data-budget-table14316="utilization-items"]')&&table.closest('.fund-popup326'))return;
 if(contentWidths(s))return;
 if(fitObserver&&!fitBoxes.get(box)?.has(table)){
  if(!fitBoxes.has(box)){fitBoxes.set(box,new Set());fitObserver.observe(box);}
  fitBoxes.get(box).add(table);
 }
 if(!table.offsetWidth)return;
 const style=getComputedStyle(box);
 const available=box.clientWidth-parseFloat(style.paddingLeft||0)-parseFloat(style.paddingRight||0);
 if(available<=0)return;
 if(table.offsetWidth+2<available&&getComputedStyle(table).display==='table')table.classList.add('workspace-full376');
 if(table.classList.contains('workspace-fit296')){
  if(available<s.naturalWidth)return;
  table.classList.remove('workspace-fit296');for(const h of s.heads)h.style.removeProperty('--fitted-column296');
 }
 const natural=table.offsetWidth;if(natural<=available+1)return;
 const measured=measure(s),sum=measured.reduce((a,b)=>a+b,0);
 for(const {h,start,end} of s.cells){
  const width=100*measured.slice(start,end).reduce((a,b)=>a+b,0)/sum;
  h.style.setProperty('--fitted-column296',width+'%');
 }
 s.naturalWidth=natural;table.classList.add('workspace-fit296');
}
function grid(table){const rows=headerRows(table),occupied=[],cells=[];let count=0;rows.forEach((row,r)=>{occupied[r]||=[];let col=0;for(const h of row.cells){if(getComputedStyle(h).display==='none')continue;while(occupied[r][col])col++;const span=h.colSpan||1;cells.push({h,start:col,end:col+span});for(let y=r;y<r+(h.rowSpan||1);y++){occupied[y]||=[];for(let x=col;x<col+span;x++)occupied[y][x]=true;}col+=span;count=Math.max(count,col);}});return {cells,count};}
function apply(s,widths){const {table}=s;if(!s.initialized){s.original=table.getAttribute('style');s.headerStyles=s.cells.map(c=>[c.h,c.h.getAttribute('style')]);s.oldGroups=[...table.children].filter(n=>n.tagName==='COLGROUP');s.oldGroups.forEach(g=>g.remove());// Single header rows use their own widths. A separate compressed COLGROUP
// can assign widths to the wrong native table column when Date is hidden.
s.cols=null;if(document.documentElement.dataset.device132!=='tablet'||headerRows(table).length>1){s.cols=document.createElement('colgroup');s.cols.dataset.resize143117='1';for(let i=0;i<s.count;i++)s.cols.append(document.createElement('col'));table.prepend(s.cols);}s.initialized=true;}
 s.widths=widths;table.style.setProperty('table-layout','fixed','important');table.style.setProperty('width',widths.reduce((a,b)=>a+b,0)+'px','important');table.style.setProperty('min-width','0','important');table.style.setProperty('max-width','none','important');
 [...(s.cols?.children||[])].forEach((col,i)=>col.style.setProperty('width',widths[i]+'px','important'));
 for(const {h,start,end} of s.cells){h.style.setProperty('box-sizing','border-box','important');h.style.setProperty('width',widths.slice(start,end).reduce((a,b)=>a+b,0)+'px','important');h.style.setProperty('min-width','0','important');h.style.setProperty('max-width','none','important');}
 table.classList.add('table-resized143117');
}
function restoreLayout(s){const {table}=s;if(s.initialized){s.cols?.remove();s.oldGroups.forEach(g=>table.prepend(g));s.original===null?table.removeAttribute('style'):table.setAttribute('style',s.original);s.headerStyles.forEach(([h,style])=>style===null?h.removeAttribute('style'):h.setAttribute('style',style));table.classList.remove('table-resized143117');s.original=null;s.initialized=false;}}
function reset(table){const s=states.get(table);if(!s)return;restoreLayout(s);const all=saved();all[s.key]=null;try{localStorage.setItem(storageKey(),JSON.stringify(all))}catch{}s.widths=null;s.automatic=false;s.needsLayout=true;queue(table);}
function install(table){
 if(!table?.isConnected)return;
 if(table.matches('.attendance-grid99')){reset(table);table.querySelectorAll('.column-resize143117').forEach(h=>h.remove());table.querySelectorAll('.column-header143117').forEach(h=>h.classList.remove('column-header143117'));states.delete(table);return;}
 if(table.matches('[data-fixed-columns466]')||table.matches('.monthly-trial-table')&&!table.closest('#report-tb,#report-open-tb')||table.closest('.tab-content:not(.active)'))return;
 const retained=states.get(table);if(retained&&retained.owner===layoutOwner()&&!retained.needsLayout&&retained.heads.every(h=>h.isConnected)&&retained.widths)return;
 const layout=grid(table),heads=layout.cells.map(c=>c.h);if(!heads.length)return;for(const h of heads){if(!h.classList.contains('column-header143117'))h.classList.add('column-header143117');if(h.style.position!=='relative'||h.style.getPropertyPriority('position')!=='important')h.style.setProperty('position','relative','important');}let s=states.get(table);if(s&&s.owner===layoutOwner()&&heads.every((h,i)=>h===s.heads[i]&&layout.cells[i].start===s.cells[i].start&&layout.cells[i].end===s.cells[i].end)&&heads.length===s.heads.length){s.needsLayout=false;if(s.automatic){s.widths=null;s.automatic=false;}fit(s);return;}if(s)restoreLayout(s);table.classList.remove('workspace-fit296','workspace-columns376','workspace-full376');for(const h of headers(table))if(!heads.includes(h))h.querySelector(':scope > .column-resize143117')?.remove();s={table,heads,...layout,owner:layoutOwner(),key:identity(table,heads)};states.set(table,s);
 for(const c of s.cells){const existing=c.h.querySelector(':scope > .column-resize143117');if(existing){existing.dataset.end143117=c.end-1;continue;}const handle=document.createElement('span');handle.className='column-resize143117 no-print';handle.tabIndex=0;handle.setAttribute('role','separator');handle.setAttribute('aria-orientation','vertical');handle.setAttribute('aria-label','Resize '+c.h.textContent.trim()+' column');handle.title='Drag to resize. Double-click to reset table widths.';handle.dataset.end143117=c.end-1;c.h.classList.add('column-header143117');c.h.style.setProperty('position','relative','important');c.h.append(handle);}
 const prefs=saved();let widths=prefs[s.key];
 // Keep older manual widths only where the saved table still fits this screen.
 if(widths===undefined&&table.offsetWidth){
  const previous=saved(storageKey().replace('143296','143117'))[s.key];
  if(Array.isArray(previous)&&previous.reduce((sum,w)=>sum+w,0)<=table.parentElement.clientWidth)widths=previous;
 }
 if(Array.isArray(widths)&&widths.length===s.count&&widths.every(w=>Number.isFinite(w)&&w>=40&&w<=2400))apply(s,widths);else fit(s);
}
function measure(s){if(s.widths)return [...s.widths];const left=s.table.getBoundingClientRect().left,edges=Array(s.count+1).fill(null);edges[0]=0;edges[s.count]=s.table.getBoundingClientRect().width;for(const c of s.cells){const r=c.h.getBoundingClientRect();if(!r.width)continue;edges[c.start]=r.left-left;edges[c.end]=r.right-left;}for(let i=1;i<edges.length;i++)if(edges[i]===null){let end=i+1;while(edges[end]===null)end++;const start=i-1,step=(edges[end]-edges[start])/(end-start);for(;i<end;i++)edges[i]=edges[start]+step*(i-start);i--;}
 return edges.slice(1).map((v,i)=>Math.max(40,v-edges[i]));}
function persist(s){s.automatic=false;const all=saved();all[s.key]=s.widths;try{localStorage.setItem(storageKey(),JSON.stringify(all))}catch{}}
function paint(){if(!drag)return;drag.frame=0;const widths=[...drag.widths];widths[drag.index]=Math.max(40,Math.min(2400,drag.widths[drag.index]+drag.x-drag.start));apply(drag.s,widths);}
function finish(e){if(!drag||e.pointerId!==drag.pointer)return;if(drag.frame)cancelAnimationFrame(drag.frame);paint();persist(drag.s);drag=null;document.documentElement.classList.remove('resizing-column143117');document.removeEventListener('pointermove',move,true);document.removeEventListener('pointerup',finish,true);document.removeEventListener('pointercancel',finish,true);setTimeout(()=>suppressClick=false,0);}
function move(e){if(!drag||e.pointerId!==drag.pointer)return;e.preventDefault();drag.x=e.clientX;if(!drag.frame)drag.frame=requestAnimationFrame(paint);}
document.addEventListener('pointerdown',e=>{const h=e.target.closest?.('.column-resize143117');if(!h||e.button!==0)return;install(h.closest('table'));const s=states.get(h.closest('table'));if(!s||!h.isConnected)return;e.preventDefault();e.stopImmediatePropagation();const column=s.cells.find(c=>c.h===h.parentElement);if(!column)return;suppressClick=true;h.setPointerCapture?.(e.pointerId);drag={s,pointer:e.pointerId,index:column.end-1,widths:measure(s),start:e.clientX,x:e.clientX};document.documentElement.classList.add('resizing-column143117');document.addEventListener('pointermove',move,true);document.addEventListener('pointerup',finish,true);document.addEventListener('pointercancel',finish,true);},true);
document.addEventListener('click',e=>{if(suppressClick||e.target.closest?.('.column-resize143117')){e.preventDefault();e.stopImmediatePropagation();}},true);
document.addEventListener('dblclick',e=>{if(e.target.closest?.('.column-resize143117')){e.preventDefault();e.stopImmediatePropagation();reset(e.target.closest('table'));}},true);
document.addEventListener('keydown',e=>{const h=e.target.closest?.('.column-resize143117');if(!h||!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;e.preventDefault();e.stopImmediatePropagation();const table=h.closest('table');install(table);const s=states.get(table);if(!s||!h.isConnected)return;if(e.key==='Home')return reset(table);const column=s.cells.find(c=>c.h===h.parentElement);if(!column)return;const widths=measure(s),i=column.end-1;widths[i]=Math.max(40,Math.min(2400,widths[i]+(e.key==='ArrowLeft'?-10:10)));apply(s,widths);persist(s);},true);
function queue(table){if(table)pending.add(table);if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;for(const t of pending)install(t);pending.clear();});}}
function discover(node){if(node.nodeType!==1||node.closest('tbody,tfoot,.column-resize143117'))return;if(node.matches('table'))queue(node);else if(node.closest('thead'))queue(node.closest('table'));else node.querySelectorAll('table').forEach(queue);}
function ready(){const style=document.createElement('style');style.textContent='@media screen{.column-header143117{position:relative}.column-resize143117{position:absolute;right:-1px;top:0;bottom:0;width:9px;cursor:col-resize;touch-action:none;z-index:6}.column-resize143117:hover,.column-resize143117:focus-visible{background:#05966966;outline:1px solid #059669}.resizing-column143117,.resizing-column143117 *{cursor:col-resize!important;user-select:none!important;-webkit-user-select:none!important}html[data-device132=tablet] .column-header143117,html[data-device132=tablet] .column-header143117 *{-webkit-user-select:none!important;user-select:none!important;-webkit-touch-callout:none}html[data-device132=tablet] .column-resize143117{width:44px;right:0;top:-8px;bottom:-8px;touch-action:none!important}html[data-device132=tablet] .column-resize143117:after{content:\'\';position:absolute;right:0;top:20%;bottom:20%;width:3px;background:#648a73;border-radius:2px}}@media print{.column-resize143117{display:none!important}}';document.head.append(style);document.querySelectorAll('table').forEach(queue);new MutationObserver(records=>{for(const r of records){if(r.type==='attributes'){if(r.target===document.body||r.target===document.documentElement)document.querySelectorAll('table').forEach(queue);else if(r.target.closest?.('thead')&&r.attributeName!=='class'){const table=r.target.closest('table');const state=states.get(table);if(state)state.needsLayout=true;queue(table);}continue;}if(r.target.matches?.('table')&&[...r.addedNodes,...r.removedNodes].some(n=>n.matches?.('tbody,tfoot,thead'))){const state=states.get(r.target);if(state)state.needsLayout=true;queue(r.target);}
 if(r.target.closest?.('tbody,tfoot')){
 const table=r.target.closest('table'),state=states.get(table);
 if(state?.automatic&&[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===3||n.matches?.('tr,th,td'))){state.needsLayout=true;queue(table);}
 continue;
 }if(r.target.closest?.('.column-resize143117'))continue;for(const n of r.addedNodes)discover(n);}}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden','colspan','rowspan']});}
const printing=[];window.addEventListener('beforeprint',()=>{for(const table of document.querySelectorAll('.table-resized143117')){const s=states.get(table);if(s){printing.push(s);restoreLayout(s);}}});window.addEventListener('afterprint',()=>{for(const s of printing.splice(0))if(s.table.isConnected)apply(s,s.widths);});
document.addEventListener('change',event=>{
 const table=event.target.closest?.('tbody')?.closest('table'),state=table&&states.get(table);
 if(state?.automatic){state.needsLayout=true;queue(table);}
});
document.addEventListener('toggle',event=>{
 if(event.target.open)event.target.querySelectorAll('table').forEach(queue);
},true);
window.addEventListener('page113',()=>document.querySelector('.tab-content.active')?.querySelectorAll('table').forEach(queue));
window.tableResize143117={reset,install,prepare:root=>root.querySelectorAll('table').forEach(install)};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();
;
