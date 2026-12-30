/* Keep one audit row selected per table. Editing and action controls keep their normal events. */
(() => {
 'use strict';
 const selected=new WeakMap();
 function select(event){
  const row=event.target.closest?.('tr');
  if(!row || row.parentElement?.tagName==='THEAD' ||
     row.closest('#document-editor105,#journalEntry98,.attendance-scroll99,.attendance-scroll95,.attendance-calendar102') ||
     row.matches('.audit-detail-row,.period-linked-finding'))return;
  const table=row.closest('table');
  if(!table || !row.cells.length)return;
  const journal=table.classList.contains('clustered-journal-table');
  if(journal && !row.dataset.entryId)return;
  const mark=journal?'entry-selected-line':'table-selected107';
  const previous=selected.get(table);
  if(previous!==row){
   previous?.classList.remove(mark);
   selected.set(table,row);
  }
  row.classList.add(mark);
 }
 document.addEventListener('pointerdown',select,true);
 document.addEventListener('focusin',select,true);
 document.addEventListener('click',select,true);
})();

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
/* Calendar defaults use the device's local civil day, matching native date inputs.
   ISO timestamps remain UTC for storage, audit events and synchronization. */
function appLocalDate(date=new Date()) {
  const pad=value=>String(value).padStart(2,'0');
  return `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}`;
}

/* Independent, own-account phone workspace. No desktop runtime or business modules. */
(() => {
  'use strict';
  const VERSION = '143.571', $ = id => document.getElementById(id);
  const scope = String(window.OJM_SUPABASE_URL || ''), today = () => appLocalDate();
  const pages = ['home', 'accounts', 'post', 'entries', 'history', 'ledger'];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const symbol = c => ({NA:'▦',Parent:'▦',PARENT:'▦',LAK:'₭', USD:'$', THB:'฿'}[c] || c || '');
  const money = (n, c) => symbol(c) + ' ' + Number(n || 0).toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:2});
  const action = (name, text, extra = '', primary = false) => `<button type="button" class="btn${primary ? ' primary' : ''}" data-action="${name}" ${extra}>${text}</button>`;
  const empty = text => `<p class="empty">${esc(text)}</p>`;
  const S = {actor:'',owner:'', session:null, epoch:0, data:{}, directory:[],directoryLoading:false,selection:false,area:'users',page:'home', month:today().slice(0,7), limit:30, loading:false, syncing:false, saving:false, online:navigator.onLine, shellReady:false, draft:null, error:''};
  let db, database, refreshJob, monthJob, enterJob, enterOwner, authBusy = false, draftTimer, touchAt = 0;
  const storageKey = 'sb-' + new URL(scope || location.origin).hostname.split('.')[0] + '-auth-token';
  let recovering=new URL(location.href).searchParams.has('password-recovery')||/(?:^|[#&])type=recovery(?:&|$)/.test(location.hash);
  const key = id => scope + (window.accountingReset143108?.suffix()||'') + ':phone14242:' + (S.actor&&S.actor!==id?S.actor+':':'') + id;
  const mirrorKey = id => key(id) + ':draft', activityKey = id => key(id) + ':activity', locationKey=id=>key(id)+':location';
  const current = (owner, epoch) => S.owner === owner && S.epoch === epoch;
  const fail = (message, code = '') => Object.assign(Error(message), {code});
  const denied = e => ['42501','ACCESS_REVOKED','PGRST301','PGRST302'].includes(e?.code) || [401,403].includes(Number(e?.status));
  const ambiguous = e => !e?.status || Number(e.status) >= 500 || ['NETWORK_TIMEOUT','INVALID_RESPONSE'].includes(e.code);
  let noticeTimer14246;function notice(message = '', error = false, entryValidation = false) {if(!error&&/^(?:Entry saved on this device\.|All device entries were confirmed\.|Offline\. Downloaded records|You are offline\. Your device entries)/.test(message)){paintConnection();return;}const box=$('notice');if(entryValidation)box.dataset.entryValidation='1';else delete box.dataset.entryValidation;clearTimeout(noticeTimer14246);box.replaceChildren();box.classList.toggle('error',error);if(!message)return;const copy=document.createElement('span');copy.textContent=message;box.append(copy);const close=document.createElement('button');close.type='button';close.textContent='Close';close.setAttribute('aria-label','Close notification');close.onclick=()=>notice();box.append(close);if(!error)noticeTimer14246=setTimeout(()=>notice(),4500);}
  function openDB() {
    return database ??= new Promise((resolve, reject) => {
      let finished=false;
      const request=indexedDB.open('ojm-phone14242',1);
      const stop=error=>{if(finished)return;finished=true;clearTimeout(timer);reject(error)};
      const timer=setTimeout(()=>stop(fail('Device storage is unavailable. Your draft has not been saved.')),2000);
      request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('accounts'))request.result.createObjectStore('accounts')};
      request.onsuccess=()=>{if(finished){request.result.close();return}finished=true;clearTimeout(timer);const connection=request.result;connection.onversionchange=()=>{connection.close();database=null};resolve(connection)};
      request.onerror=request.onblocked=()=>stop(request.error||fail('Device storage is unavailable.'));
    }).catch(e=>{database=null;throw e;});
  }
  async function record(owner, update) {
    const recordKey=key(owner);
    const connection = await openDB();
    return new Promise((resolve, reject) => {
      const tx = connection.transaction('accounts', update ? 'readwrite' : 'readonly'), store = tx.objectStore('accounts'), request = store.get(recordKey);
      let result, timer = setTimeout(() => { try { tx.abort(); } catch {} reject(fail('Device storage did not finish. Your draft is kept.')); }, 3000);
      request.onsuccess = () => {
        try { result = (window.deviceVault14334?deviceVault14334.unpack(request.result,'ojm-phone14242:'+recordKey):request.result) || {}; if (update) { result = update(result); store.put(window.deviceVault14334?deviceVault14334.pack(result,'ojm-phone14242:'+recordKey):result, recordKey); } }
        catch (e) { try { tx.abort(); } catch {} reject(e); }
      };
      tx.oncomplete = () => { clearTimeout(timer); resolve(result); };
      tx.onerror = tx.onabort = () => { clearTimeout(timer); reject(tx.error || fail('Device storage could not save this change.')); };
    });
  }
  async function persist(owner, patch) { return record(owner, old => ({...old, ...patch})); }
  async function boundedFetch(input, init = {}) {
    const controller = new AbortController(), external = init.signal || (input instanceof Request ? input.signal : null);
    const abort = () => controller.abort(external?.reason);
    if (external?.aborted) abort(); else external?.addEventListener('abort', abort, {once:true});
    let status=0;const timer = setTimeout(() => controller.abort(fail('The connection did not finish. Your saved records and drafts are kept.', 'NETWORK_TIMEOUT')), 10000);
    try {
      const response = await fetch(input, {...init, signal:controller.signal});status=response.status;const body = await response.text();
      if (body && /json/i.test(response.headers.get('content-type') || '')) {
        try { JSON.parse(body); } catch { throw fail('The complete response was not received. Previously downloaded records are kept.', 'INVALID_RESPONSE'); }
      }
      return new Response(body || null, {status:response.status, statusText:response.statusText, headers:response.headers});
    } catch (e) {if([401,403].includes(status))throw Object.assign(fail('The server denied access. Sign in again.',status===403?'42501':'PGRST301'),{status});if (controller.signal.aborted && !external?.aborted) throw fail('The connection did not finish. Your draft is kept; saved entries retry automatically when connected.', 'NETWORK_TIMEOUT'); throw e; }
    finally { clearTimeout(timer); external?.removeEventListener('abort', abort); }
  }
  async function http(path, query = {}, body, options = {}) {
    if (!S.owner || !S.session?.access_token) throw fail('Sign in again to continue.', 'ACCESS_REVOKED');
    const owner = S.owner, epoch = S.epoch, url = new URL('/rest/v1/' + path, scope);
    for (const [name, value] of Object.entries(query)) url.searchParams.set(name, value);
    const headers = {apikey:window.OJM_SUPABASE_ANON_KEY, Authorization:'Bearer ' + S.session.access_token, 'Content-Type':'application/json', Prefer:options.returning?'count=exact,return=representation':'count=exact'};
    const response = await boundedFetch(url.href, {method:options.method || (body === undefined ? 'GET' : 'POST'), headers, ...(body === undefined ? {} : {body:JSON.stringify(body)})});
    if (!current(owner, epoch)) throw fail('Your account changed while this request was loading.', 'ACCOUNT_CHANGED');
    if([401,403].includes(response.status))throw Object.assign(fail('The server denied access. Sign in again.',response.status===403?'42501':'PGRST301'),{status:response.status});
    const text = await response.text();if(!current(owner,epoch))throw fail('Your account changed while this request was loading.','ACCOUNT_CHANGED');let data=null;try{data=text?JSON.parse(text):null;}catch{throw fail('The complete response was not received. Previously downloaded records are kept.','INVALID_RESPONSE');}
    if (!response.ok) throw Object.assign(fail(data?.message || 'This request could not complete.', data?.code), {status:response.status});
    const count = response.headers.get('content-range')?.split('/')[1];
    return {data, count:count && count !== '*' ? Number(count) : null};
  }
  const rpc = async (name, body = {}) => (await http('rpc/' + name, {}, body)).data;
  async function paged(table, query, select = '*') {
    const rows = [], ids = new Set(),owner=S.owner,epoch=S.epoch; let expected = null;
    for (let offset = 0; offset < 200000; offset += 200) {
      if(!current(owner,epoch))throw fail('Your account changed while downloading.','ACCOUNT_CHANGED');
      const result = await http(table, {...query, select, order:'id.asc', limit:'200', offset:String(offset)});
      if(!current(owner,epoch))throw fail('Your account changed while downloading.','ACCOUNT_CHANGED');
      if (!Array.isArray(result.data) || result.data.length > 200) throw fail('Records were incomplete. Refresh to try again.', 'INVALID_RESPONSE');
      if (result.count !== null) {
        if (!Number.isInteger(result.count) || result.count < 0 || expected !== null && expected !== result.count) throw fail('Records changed while downloading. Refresh to try again.', 'INVALID_RESPONSE');
        expected = result.count;
      }
      for (const row of result.data) { if (!row?.id || ids.has(row.id)) throw fail('Records changed while downloading. Refresh to try again.', 'INVALID_RESPONSE'); ids.add(row.id); rows.push(row); }
      if (expected !== null ? rows.length >= expected : result.data.length < 200) {
        if (expected !== null && rows.length !== expected) throw fail('The complete set of records was not received.', 'INVALID_RESPONSE');
        return rows;
      }
      if (!result.data.length) throw fail('The complete set of records was not received.', 'INVALID_RESPONSE');
    }
    throw fail('This period has too many records to download at once. Previously saved records are kept.', 'INVALID_RESPONSE');
  }
  function permission(target, verb = 'view') {
    const access = S.data.access; if (!access?.profile || access.profile.id !== S.actor || access.profile.status !== 'active') return false;
    if (access.profile.role === 'admin') return true;
    const p = access.permissions || {}, matrix = p.module_actions113;
    if (matrix) return (matrix[target] || []).includes('view') && (matrix[target] || []).includes(verb);
    const parent = target.startsWith('sub-users-') ? 'sub-users' : target === 'document-editor105' ? 'transactions' : 'settings';
    const view = (p.modules || []).some(m => m === target || m === parent || m === 'all:' + parent || m.endsWith(':' + target));
    return view && (verb === 'view' || !!p[{edit:'can_manage_data', export:'can_export', void:'can_void'}[verb]]);
  }
  const modeKey243=()=> 'ojm-phone-entry-mode243:'+scope+':'+S.actor+':'+S.owner;
  function preferredMode243(){try{const value=localStorage.getItem(modeKey243());if(['single','double'].includes(value))return value}catch{}const p=(S.owner!==S.actor?S.data.target?.permissions:S.data.access?.permissions)||{};return p.workspace_entry_mode240==='cashbook'?'single':'double';}
  function rules() {
    const p = (S.owner!==S.actor?S.data.target?.permissions:S.data.access?.permissions) || {};
    return {offersBothMethods:p.workspace_entry_mode240==='both',entryMode:preferredMode243()==='single'?'cashbook':'double_full',directions:(p.allowed_directions?.length ? p.allowed_directions : ['out']).filter(x => ['in','out'].includes(x)), fundIds:(p.assigned_fund_account_ids || []).filter(Boolean), entryIds:(p.destination_account_ids?.length ? p.destination_account_ids : p.allowed_account_ids || []).filter(Boolean), counterpart:p.money_in_counterpart_account_id || '', multiple:!!p.allow_multiple_funds};
  }
  const isAdmin=()=>S.data.access?.profile?.id===S.actor&&S.data.access.profile.status==='active'&&S.data.access.profile.role==='admin';
  const targetName=()=>S.owner===S.actor?S.data.access?.profile?.full_name:S.data.target?.profile?.full_name;
  const accountIds = () => [...new Set([...rules().fundIds, ...rules().entryIds, rules().counterpart].filter(Boolean))];
  const accounts = () => {const ids=new Set(accountIds());return (S.data.accounts || []).filter(a => ids.has(a.id));};
  const funds = () => {const ids=new Set(rules().fundIds);return (S.data.funds || []).filter(f => ids.has(f.account_id));};
  const headers = () => (S.data.headers || []).filter(j => j.owner_id === S.owner);
  const monthHeaders = () => headers().filter(j => String(j.period_start).slice(0,7) === S.month);
  const lines = () => {
    const allowed = new Set(monthHeaders().map(j => j.id));
    return (S.data.months?.[S.month]?.lines || []).filter(l => allowed.has(l.staff_journal_id) && !l.voided_at && l.status !== 'voided');
  };
  const queue = () => (S.data.queue || []).filter(q => q.owner === S.owner);
  const name = id => accounts().find(a => a.id === id)?.name || funds().find(a => a.account_id === id)?.name || 'Previously assigned account';
  const currency = id => accounts().find(a => a.id === id)?.currency || funds().find(a => a.account_id === id)?.currency || '';
  function cleanName(id) { const n = name(id), c = currency(id); return c ? n.replace(new RegExp('\\s*(?:[–-]\\s*)?\\(?\\b' + c.replace(/[^A-Z]/g,'') + '\\b\\)?\\s*$','i'), '') : n; }
  const accountTitle = id => `<span class="currency">${esc(symbol(currency(id)))}</span>${esc(cleanName(id))}`;
  const deviceDelta14333=id=>queue().filter(q=>!Object.values(S.data.months||{}).some(m=>(m.lines||[]).some(l=>String(l.editor_group1437||'').startsWith(q.key+':')))).flatMap(q=>q.params.p_items||[]).filter(l=>l.fund===id).reduce((n,l)=>n+(l.direction==='in'?1:-1)*Number(l.amount||0),0);
  const balance = f => Number(f.closing || 0) + Number(f.draft_in || 0) - Number(f.draft_out || 0)+deviceDelta14333(f.account_id);
  function blankDraft() { const r = rules(); return {mode:r.entryMode==='double_full'?'double':'single', date:today(), multiple:false, memo:'', reference:'', requestKey:'phone-' + crypto.randomUUID(), editIds:[], single:[{direction:r.directions[0] || 'out', source:r.fundIds.length === 1 ? r.fundIds[0] : '', affected:'', amount:'', memo:''}], lines:[{account:'',debit:'',credit:'',memo:''},{account:'',debit:'',credit:'',memo:''}]}; }
  function normalizeDraft(value){const d={...blankDraft(),...value};d.single=Array.isArray(d.single)&&d.single.length?d.single:blankDraft().single;d.lines=Array.isArray(d.lines)&&d.lines.length?d.lines:blankDraft().lines;
    if(value?.multiple==null)d.multiple=(d.mode==='double'?d.lines:d.single).some(line=>line.date&&line.date!==d.date);
    if (d.mode === 'single' && d.single.some(row => row.journalLines)) {
      const retained = d.single.filter(row=>row.journalLines);
      const receipts = new Set(retained.map(row=>row.receipt));
      d.lines = [...d.lines.filter(l=>!receipts.has(l.receipt)), ...retained.flatMap(row=>row.journalLines)];
      d.single = d.single.flatMap(row => row.journalLines ? cashbookReceiptRows(d, row.journalLines, row) : [row]);
    }
    return d;}
  const canonical=value=>JSON.stringify(value,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v);
  function payloadDraft(p){return normalizeDraft({mode:'single',date:p.p_items[0].date,memo:p.p_snapshot.memo||p.p_items[0].memo,reference:p.p_snapshot.reference||'',requestKey:p.p_key,editIds:p.p_edit_ids||[],single:p.p_items.map(l=>({date:l.date,direction:l.direction,source:l.fund,affected:l.account,amount:String(l.amount),memo:l.memo||''}))});}
  async function migrateLegacy(owner,data){
    if(window.accountingReset143108?.enabled())return data;
    // Read only this account's earlier phone draft and immutable staff save requests.
    const offlinePrefix='ojm-offline14239:'+scope+':'+S.actor+':entry:',savePrefix='ojm_staff_save14228:'+scope+':'+S.actor+':',jobs=[];
    for(const storage of [localStorage,sessionStorage])for(let i=0;i<storage.length;i++){
      const sourceKey=storage.key(i);if(!sourceKey.startsWith(offlinePrefix)&&!sourceKey.startsWith(savePrefix)||sourceKey.endsWith(':error'))continue;
      let value;try{value=JSON.parse(storage.getItem(sourceKey));}catch{throw fail('An earlier device entry could not be read. Keep this browser data and recover that entry before continuing.');}
      if(sourceKey.startsWith(offlinePrefix)&&(value?.actor!==S.actor||value.status==='synced'))continue;
      const p=sourceKey.startsWith(offlinePrefix)?value.payload:value;if(p?.p_owner!==owner||!p.p_key)continue;
      if(!Array.isArray(p.p_items)||!p.p_items.length||canonical(p.p_items)!==canonical(p.p_snapshot?.components1437))throw fail('An earlier device entry is incomplete. Keep this browser data and recover that entry before continuing.');
      jobs.push({owner,key:p.p_key,params:p,draft:payloadDraft(p),legacy:true,status:'uncertain',createdAt:Date.parse(value.created)||Date.now(),legacySources:[{storage:storage===localStorage?'local':'session',key:sourceKey}]});
    }
    let previousDraft;
    if(!data.legacyDraftImported&&!data.draft&&!localStorage.getItem(mirrorKey(owner))){try{previousDraft=JSON.parse(localStorage.getItem('ojm_phone_draft1427:'+scope+':'+S.actor))?.staff?.[owner]?.data;}catch{}}
    if(!jobs.length&&!previousDraft)return data;
    return record(owner,old=>{const all=[...(old.queue||[])],seen={...old.legacyReferences};for(const job of jobs){const present=all.find(q=>q.key===job.key);if(present){if(canonical(present.params)!==canonical(job.params))throw fail('An earlier save reference has conflicting entries. Keep both copies for recovery.');present.legacySources=[...(present.legacySources||[]),...job.legacySources];}else if(!seen[job.key])all.push(job);seen[job.key]=true;}
      return {...old,queue:all,legacyReferences:seen,...(previousDraft&&!old.legacyDraftImported&&!old.draft?{draft:normalizeDraft(previousDraft),legacyDraftImported:true}:{})};});
  }
  function clearLegacy(q){for(const source of q.legacySources||[]){try{const storage=source.storage==='session'?sessionStorage:localStorage,value=JSON.parse(storage.getItem(source.key));if((value?.payload||value)?.p_key===q.key){storage.removeItem(source.key);storage.removeItem(source.key+':error');}}catch{}}}
  function draftFilled() {
    const d = S.draft;
    if (!d) return false;
    if (d.multiple || d.memo || d.reference || d.editIds?.length) return true;
    if (d.mode === 'double') return d.lines.some(l => l.splitGroup || l.account || l.debit || l.credit || l.memo || l.reference);
    const funds = rules().fundIds, defaultFund = funds.length === 1 ? funds[0] : '';
    return d.single.some(l => l.splitGroup || l.journalLines || l.amount || l.memo || l.affected || l.reference || l.source && l.source !== defaultFund);
  }
  function saveMirror() { if (!S.owner || !S.draft) return; try { localStorage.setItem(mirrorKey(S.owner), JSON.stringify(S.draft)); } catch { notice('This browser could not keep the draft. Keep this page open until you can save it.', true); } }
  function rememberLocation(){if(!S.owner)return;try{localStorage.setItem(locationKey(S.owner),JSON.stringify({page:S.page,month:S.month}));}catch{}}
  function saveDraftLater() { saveMirror(); clearTimeout(draftTimer); const owner = S.owner, epoch=S.epoch,draft = structuredClone(S.draft); draftTimer = setTimeout(() => {if(current(owner,epoch))persist(owner,{draft}).catch(e => {if(current(owner,epoch))notice(e.message,true)})}, 150); }

  // Match the two sides by their accounts and typed amounts, even if the user
  // has entered only one side or entered the credit first.
  function cashbookPair(draft, lines, previous) {
    lines = pairCandidates(lines);
    if (!lines.length || lines.length > 2 || lines.some(l=>l.splitGroup)) return null;
    const r = rules(), [first, second = {}] = lines;
    const defaults = lines.some(l => l.debit || l.credit) ? ['out','in'] : r.directions;
    const directions = [...new Set([previous?.direction, ...defaults])].filter(dir => r.directions.includes(dir));
    for (const direction of directions) {
      const out = direction === 'out';
      for (const [debit, credit] of [[first, second], [second, first]]) {
        const fund = out ? credit : debit, category = out ? debit : credit;
        if ((fund.account && !r.fundIds.includes(fund.account)) || (category.account && !r.entryIds.includes(category.account))) continue;
        if (debit.credit || credit.debit) continue;
        if (debit.debit && credit.credit && Number(String(debit.debit).replaceAll(',','')) !== Number(String(credit.credit).replaceAll(',',''))) continue;
        const separateMemo = fund.memo && category.memo && fund.memo !== category.memo;
        const separateRef = fund.reference != null && category.reference != null && fund.reference !== category.reference;
        const separateDate = draft.multiple && journalLineEntered(fund) && journalLineEntered(category) &&
          cardDate(draft,fund) !== cardDate(draft,category);
        const source = fund.account || (r.fundIds.length === 1 ? r.fundIds[0] : '');
        if (category.account && source && (source === category.account || currency(source) !== currency(category.account))) continue;
        const reference = category.reference ?? fund.reference;
        return {debit, credit, row:{
          receipt:first.receipt, direction, source, affected:category.account || '',
          amount:debit.debit || credit.credit || '', memo:category.memo || fund.memo || '',
          ...(reference == null ? {} : {reference}),
          ...(separateMemo ? {fundMemo:fund.memo} : {}),
          ...(separateDate ? {fundDate:cardDate(draft,fund)} : {}),
          ...(separateRef ? {fundReference:fund.reference} : {}),
          ...(draft.multiple ? {date:(journalLineEntered(category) ? category.date ?? fund.date : fund.date ?? category.date) ?? draft.date} : {})
        }};
      }
    }
    return null;
  }

  function journalPair(draft, row, original) {
    const receipt = row.receipt || crypto.randomUUID();
    if (!cashbookLineEntered(row, rules().fundIds)) {
      return blankDraft().lines.map(line=>({...line,receipt,...(draft.multiple?{date:cardDate(draft,row)}:{})}));
    }
    const pair = original && cashbookPair(draft, original, row);
    const out = row.direction === 'out';
    const makeLine = (side, before = {}) => {
      const debit = side === 'debit';
      const line = {...before, receipt, account:(debit === out ? row.affected : row.source) || '',
        debit:debit ? row.amount : '', credit:debit ? '' : row.amount};
      const note = row.memo || (row.description !== draft.memo ? row.description : '') || '';
      if (!pair || note !== pair.row.memo) line.memo = note;
      if (!pair || row.reference !== pair.row.reference) {
        if (row.reference == null) delete line.reference;
        else line.reference = row.reference;
      }
      if (row.fundMemo != null) line.memo = debit === out ? row.memo : row.fundMemo;
      if (row.fundReference != null) line.reference = debit === out ? row.reference : row.fundReference;
      if (draft.multiple) line.date = (debit === out ? row.date : row.fundDate ?? row.date) ?? draft.date;
      else delete line.date;
      return line;
    };
    const reversed = pair && pair.row.direction !== row.direction;
    const debitBefore = reversed ? pair.credit : pair?.debit, creditBefore = reversed ? pair.debit : pair?.credit;
    const debit = makeLine('debit', debitBefore), credit = makeLine('credit', creditBefore);
    if (row.splitGroup) Object.assign(out ? debit : credit, {splitGroup:row.splitGroup,splitNumber:row.splitNumber,splitLabel:row.splitLabel,splitSide:out?'debit':'credit'});
    return pair && pairCandidates(original)[0] === creditBefore ? [credit, debit] : [debit, credit];
  }

  // Several expense lines can share a single payment. Only infer that payment
  // when the category sides agree and an entered fund total agrees to the cent.
  function splitPaymentRows(draft, lines) {
    const r = rules();
    for (const direction of r.directions) {
      const out = direction === 'out', side = out ? 'debit' : 'credit', other = out ? 'credit' : 'debit';
      const categories = lines.filter(l => !l[other] && ((l.splitGroup && (!l.splitSide || l.splitSide===side || l[side]) && (!l.account || r.entryIds.includes(l.account))) || (r.entryIds.includes(l.account) && l[side])));
      if (categories.length < 2 || lines.length - categories.length > 1) continue;
      const remaining = lines.filter(l => !categories.includes(l));
      const fund = remaining[0] || {};
      if (fund[side]) continue;
      if (fund.account && !r.fundIds.includes(fund.account)) continue;
      const source = fund.account || (r.fundIds.length === 1 ? r.fundIds[0] : '');
      const c = currency(categories.find(l=>l.account)?.account || source);
      if (categories.some(l => l.account && (currency(l.account) !== c || source === l.account)) || source && currency(source) !== c) continue;
      const total = cashbookTotal(categories.map(l => l[side]));
      if (total == null && !categories.some(l => l.splitGroup) || fund[other] && (total == null || cashbookTotal([fund[other]]) !== total)) continue;
      return categories.map(l => ({receipt:l.receipt, split:side, direction, source, affected:l.account || '', amount:l[side] || '',
        ...(l.splitGroup ? {splitGroup:l.splitGroup,splitNumber:l.splitNumber} : {}),
        memo:l.memo || '', ...(l.reference == null ? {} : {reference:l.reference}),
        ...(l === categories[0] && draft.multiple && fund.account && categories.some(c=>cardDate(draft,c)!==cardDate(draft,fund)) ? {fundDate:cardDate(draft,fund)} : {}),
        ...(l === categories[0] && fund.memo ? {fundMemo:fund.memo} : {}),
        ...(l === categories[0] && fund.reference != null ? {fundReference:fund.reference} : {}),
        ...(draft.multiple ? {date:cardDate(draft,l)} : {})}));
    }
    return null;
  }

  function cashbookTotal(values) {
    let cents = 0;
    for (const value of values) {
      const n = Number(String(value ?? '').replaceAll(',','')), rounded = Math.round(n * 100);
      if (n <= 0 || !Number.isSafeInteger(rounded) || Math.abs(n * 100 - rounded) > 0.000001) return null;
      cents += rounded;
    }
    return Number.isSafeInteger(cents) ? String(cents / 100) : null;
  }

  function splitJournalLines(draft, rows) {
    const first = rows[0], receipt = first.receipt;
    const original = draft.lines.filter(l => l.receipt === receipt && journalLineEntered(l));
    const total = cashbookTotal(rows.map(l => l.amount));
    // Different funds or an incomplete edit need independent balancing lines.
    if ((total == null && !rows.some(l => l.splitGroup)) || rows.some(l => l.direction !== first.direction || l.source !== first.source)) {
      // Keep each explicitly split slip together when a batch uses multiple funds.
      if (rows.some(l=>l.splitGroup)) {
        const groups=new Map();
        rows.forEach((l,i)=>{const key=l.splitGroup || i;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(l);});
        if (groups.size>1) return [...groups.values()].flatMap((part,i)=>{
          const receiptId=receipt+'-part-'+i;
          return part.length===1 ? journalPair(draft,{...part[0],receipt:receiptId}) :
            splitJournalLines(draft,part.map(l=>({...l,receipt:receiptId})));
        });
      }
      return rows.flatMap((l,i) => journalPair(draft, {...l, receipt:receipt + '-part-' + i}));
    }
    const out = first.direction === 'out';
    const categories = rows.map(l => {
      const line = journalPair(draft,l)[out ? 0 : 1];
      line.memo = l.memo || '';
      if (l.reference == null) delete line.reference;
      else line.reference = l.reference;
      return line;
    });
    const originalFund = original.findIndex(l => !l.splitGroup && !l[first.split]);
    const before = originalFund < 0 ? {} : original[originalFund];
    const fund = {...before, receipt, account:first.source, debit:out ? '' : total || '', credit:out ? total || '' : '', memo:first.fundMemo ?? before.memo ?? ''};
    if (first.fundReference != null) fund.reference=first.fundReference;
    if (draft.multiple) fund.date = first.fundDate ?? before.date ?? first.date ?? draft.date;
    else delete fund.date;
    categories.splice(originalFund < 0 ? categories.length : originalFund, 0, fund);
    return categories;
  }

  function journalLineEntered(line) {
    return !!(line.account || line.debit || line.credit || line.memo?.trim() || line.reference?.trim() || line.splitGroup);
  }

  // Keep the position of an unfinished two-line pair. Extra date-only slots
  // are form scaffolding and do not create a payment or a dated posting.
  function pairCandidates(lines) {
    if (lines.length <= 2) return lines;
    const entered = lines.filter(journalLineEntered);
    return entered.length ? entered : lines.slice(0, 2);
  }

  function cashbookReceiptRows(draft, original, previous) {
    const lines = pairCandidates(original);
    const pair = cashbookPair(draft, lines, previous);
    if (pair) return [{...(previous?.description == null ? {} : {description:previous.description}), ...pair.row}];
    return splitPaymentRows(draft,lines) || [{receipt:original[0]?.receipt, journalLines:original}];
  }

  function changeMode243(next) {
    const d = S.draft;
    if (!d || S.saving || !['single','double'].includes(next)) return false;
    if (next !== d.mode) {
      if (next === 'single') {
        const previous = new Map(d.single.map(row => [row.receipt, row]));
        let cards=identifyReceipts(d);
        // A payment entered across cards must be paired before converting:
        // independently completing both half-receipts would duplicate the amount.
        if (cards.length>1) {
          const open=cards.filter(indices=>{
            const sums=new Map();
            for(const i of indices){
              const l=d.lines[i], c=currency(l.account);
              if(!c)continue;
              const cents=v=>Math.round(Number(String(v||0).replaceAll(',',''))*100);
              sums.set(c,(sums.get(c)||0)+cents(l.debit)-cents(l.credit));
            }
            return [...sums.values()].some(n=>n!==0);
          });
          const entered=open.flat().map(i=>d.lines[i]).filter(journalLineEntered);
          if(open.length>1 && entered.some(l=>l.debit) && entered.some(l=>l.credit)){
            const receipt=entered[0].receipt;
            for(const indices of open)for(const i of indices)d.lines[i].receipt=receipt;
            cards=identifyReceipts(d);
          }
        }
        d.single = cards.flatMap(indices => {
          const lines = indices.map(i => d.lines[i]), receipt = lines[0].receipt;
          return cashbookReceiptRows(d, lines, previous.get(receipt));
        });
      } else {
        const original = new Map();
        for (const line of d.lines) {
          if (!original.has(line.receipt)) original.set(line.receipt, []);
          original.get(line.receipt).push(line);
        }
        d.lines = receiptCards(d).flatMap(indices => {
          const row = d.single[indices[0]];
          if (row.split) return splitJournalLines(d, indices.map(i => d.single[i]));
          row.receipt ||= crypto.randomUUID();
          return row.journalLines || journalPair(d, row, original.get(row.receipt));
        });
      }
      d.mode = next;
    }
    try { localStorage.setItem(modeKey243(), next); } catch {}
    return true;
  }
  // Reuse the approved login gate and shared six-marble animation on phones.
  function releasePhoneLogin210() {
    document.documentElement.classList.remove('session-checking1444');
    $('loginGate').classList.remove('busy99');$('loginProgress99').hidden=true;
    $('loginForm').removeAttribute('aria-busy');$('loginForm').querySelector('[type=submit]').disabled=false;
  }
  window.releaseLogin1443=releasePhoneLogin210;
  window.phoneLogin210={
    start(){document.documentElement.classList.remove('session-checking1444');$('loginGate').classList.remove('is-authenticated');$('loginGate').classList.add('busy99');$('loginProgress99').innerHTML=window.loading1444.markup();$('loginProgress99').hidden=false;$('loginForm').setAttribute('aria-busy','true');$('loginForm').querySelector('[type=submit]').disabled=true;},
    show(){releasePhoneLogin210();$('loginGate').classList.remove('is-authenticated');},
    finish(){releasePhoneLogin210();$('loginGate').classList.add('is-authenticated');}
  };
  async function phonePasswordReset210(){
    const input=$('loginEmail'),email=input.value.trim(),button=$('phoneForgotPassword210'),message=loginMessageTarget14293();
    if(authBusy||button.disabled)return;
    if(!email||!input.checkValidity()){message.textContent='Enter a valid email address first.';input.focus();return;}
    button.disabled=true;
    try{
      if(!db)throw Error('Authentication is still loading. Try again in a moment.');
      const url=new URL(String(window.OJM_PUBLIC_APP_URL||localStorage.getItem('ojm_public_app_url105')||window.location.href).trim());
      if(url.protocol!=='https:'||/^(?:localhost|127\.0\.0\.1|0\.0\.0\.0)$/i.test(url.hostname)||/\.(?:local|localhost)$/i.test(url.hostname)||/(?:stackblitz|webcontainer|codesandbox)/i.test(url.hostname))throw Error('Open the published HTTPS app to request a password reset.');
      url.username='';url.password='';url.hash='';url.search='';url.searchParams.set('password-recovery','1');
      const result=await db.auth.resetPasswordForEmail(email,{redirectTo:url.href});if(result.error)throw result.error;
      message.textContent='If this account exists, check its recovery email and open the secure link.';
    }catch(e){message.textContent=e.message||'Recovery could not be requested. Try again.';}
    finally{button.disabled=false;}
  }
  function touch() {
    if (!S.owner || Date.now() - touchAt < 1000) return;
    touchAt = Date.now(); try { localStorage.setItem(activityKey(S.actor), String(touchAt)); } catch {}
  }
  function validSession(session) { return !!session?.user?.id && !!session.access_token && Number(session.expires_at) * 1000 > Date.now(); }
  function cachedSession() { try { const raw = JSON.parse(localStorage.getItem(storageKey)); return raw?.currentSession || raw?.session || raw; } catch { return null; } }
  function paintConnection() {
    const text = !navigator.onLine ? 'Offline' : S.online ? 'Online' : 'Limited connection';
    $('connection').textContent = text; $('connection').classList.toggle('offline', !navigator.onLine || !S.online);
    $('avatar').hidden = !S.owner; $('bottom').hidden = !S.owner || !permission('sub-users-workspace');
    const profile = S.data.access?.profile;
    if (profile) { $('avatar').textContent = (profile.full_name || profile.email || 'Me').split(/\s+/).map(x => x[0]).slice(0,2).join('').toUpperCase(); $('accountName').textContent = profile.full_name || profile.email; }
    $('adminNav').hidden=!isAdmin();if($('issueReceipt245'))$('issueReceipt245').hidden=!isAdmin();$('userTabs').hidden=true;$('bottom').hidden=$('bottom').hidden||S.area!=='users';
    document.querySelector('.brand small').textContent='Marketplace';
    for(const b of $('adminNav').querySelectorAll('[data-area]'))b.classList.toggle('active',b.dataset.area===S.area);
    for (const b of $('bottom').querySelectorAll('[data-page]')) {let badge=b.querySelector('.returned-badge14347');const count=b.dataset.page==='entries'?headers().filter(j=>j.status==='returned').length:0;if(count){if(!badge){badge=document.createElement('span');badge.className='returned-badge14347';b.append(badge)}badge.textContent=String(count);badge.setAttribute('aria-label',count+' submissions returned for correction');}else badge?.remove(); b.classList.toggle('active', b.dataset.page === (S.page==='history'?'entries':S.page)); b.setAttribute('aria-current', b.dataset.page === (S.page==='history'?'entries':S.page) ? 'page' : 'false'); }
    for(const b of $('workspace').querySelectorAll('[data-action=refresh]')){b.disabled=S.loading;b.textContent=S.loading?'Updating…':'Refresh';}
  }
  function sessionGate(message = '') {
    window.WorkingStanding379?.close();
    window.ReceiptPhone245?.close();window.PhoneTools14242?.close();S.epoch++; S.actor=S.owner = ''; S.session = null; S.data = {}; S.directory=[];S.directoryLoading=false;S.directoryLoaded=false;S.selection=false;S.area='users';S.draft = null; S.loading = S.syncing = S.saving = S.submitting = false; refreshJob = monthJob = enterJob = null;enterOwner=''; touchAt=0;window.activity477?.accessChanged();
    window.phoneLogin210?.show();clearTimeout(draftTimer); $('workspace').replaceChildren(); $('workspace').hidden = true; $('loginForm').hidden = false;$('phoneRecoveryForm').hidden=true; $('bottom').hidden = true; $('accountMenu').hidden = true; $('dialog').close(); loginMessageTarget14293().textContent = message; paintConnection(); notice();
  }
  async function revoke(error) {
    window.deviceVault14334?.revoke();
    const owner = S.owner,actor=S.actor,epoch=S.epoch;
    if (owner) await persist(owner,{access:null}).catch(() => {});if(!current(owner,epoch))return;if(actor&&actor!==owner)await persist(actor,{access:null,directory:[]}).catch(()=>{});if(!current(owner,epoch))return;
    await signout(false);
  }
  async function access() {
    if (!navigator.onLine) throw fail('You are offline. Keep gathering entries and sync them when connected.');
    if (!validSession(S.session) || Number(S.session.expires_at) * 1000 - Date.now() < 30000) {
      const owner = S.owner, epoch = S.epoch, result = await db.auth.refreshSession({refresh_token:S.session?.refresh_token});
      if (!current(owner, epoch)) throw fail('Your account changed.', 'ACCOUNT_CHANGED');
      if (result.error) throw result.error;
      if (!validSession(result.data.session) || result.data.session.user.id !== S.actor) throw fail('Sign in again.', 'ACCESS_REVOKED');
      S.session = result.data.session;
    }
    const owner = S.owner, epoch = S.epoch, value = await rpc('current_access14228');
    if (!current(owner, epoch)) throw fail('Your account changed.', 'ACCOUNT_CHANGED');
    if (value?.profile?.id !== S.actor || value.profile.status !== 'active') throw fail('Your account is no longer active.', 'ACCESS_REVOKED');
    const accessChanged477=JSON.stringify(S.data.access)!==JSON.stringify(value);S.data.access = value;
    if(accessChanged477)window.activity477?.accessChanged();
    if(owner!==S.actor)throw fail('Use your laptop to open another user’s workspace.','ACCESS_REVOKED');
    if (!permission('sub-users-workspace')) throw fail('Your account does not have a phone workspace. Ask the administrator to assign Sub-users Workspace access.', 'ACCESS_REVOKED');
    await persist(owner,{access:value});if(!current(owner,epoch))throw fail('Your account changed.','ACCOUNT_CHANGED');
    if(!current(owner,epoch))throw fail('Your account changed.','ACCOUNT_CHANGED');S.online = true; return value;
  }
  const monthRevision14359=(month,list)=>JSON.stringify(list.filter(j=>String(j.period_start).slice(0,7)===month));
  async function getMonth(month, batchHeaders = headers()) {
    const ids = batchHeaders.filter(j => String(j.period_start).slice(0,7) === month && j.owner_id === S.owner).map(j => j.id);
    const result = ids.length ? await paged('staff_journal_lines', {staff_journal_id:'in.(' + ids.join(',') + ')'}) : [];
    const allowed=new Set(ids);
    if (result.some(l => !allowed.has(l.staff_journal_id) || !l.transaction_date || !Number.isFinite(Number(l.amount)))) throw fail('This period returned incomplete records.', 'INVALID_RESPONSE');
    return {lines:result, savedAt:Date.now(), batchIds:ids,revision14359:monthRevision14359(month,batchHeaders)};
  }
  async function refresh() {
    if (!S.owner || S.owner!==S.actor) return;
    if (refreshJob) return refreshJob;
    const owner = S.owner, epoch = S.epoch, month = S.month; S.loading = true; paintConnection();
    refreshJob = (async () => {
      try {
        await access();if(!current(owner,epoch))return;
        const confirmedKeys=new Set(queue().filter(q=>q.status==='confirmed').map(q=>q.key));const ids = accountIds();
        const [rawAccounts, ownFunds, ownHeaders] = await Promise.all([
          ids.length ? paged('accounts', {id:'in.(' + ids.join(',') + ')'}, 'id,code,name,currency_code,is_posting,is_active') : [],
          rpc('fund_balances136',{p_owner:owner,p_month:null}),
          paged('staff_journals',{owner_id:'eq.' + owner}, 'id,owner_id,period_start,status,submitted_at,return_note,updated_at,report_types14253,reconciliation14345')
        ]);
        if (!current(owner, epoch)) return;
        if (!Array.isArray(ownFunds) || ownFunds.some(f => !rules().fundIds.includes(f.account_id)) || ownHeaders.some(j => j.owner_id !== owner)) throw fail('The workspace response was incomplete.', 'INVALID_RESPONSE');
        const months={...S.data.months},year=today().slice(0,4),needed=new Set([month,...Array.from({length:12},(_,i)=>year+'-'+String(i+1).padStart(2,'0')),...ownHeaders.filter(j=>['draft','returned'].includes(j.status)).map(j=>String(j.period_start).slice(0,7))]);
        for(const m of needed){if(ownHeaders.some(j=>String(j.period_start).slice(0,7)===m&&['draft','returned'].includes(j.status))||months[m]?.revision14359!==monthRevision14359(m,ownHeaders))months[m]=await getMonth(m,ownHeaders);if(!current(owner,epoch))return;}
        const patch = {accounts:rawAccounts.map(a => ({...a,currency:a.currency_code,isPosting:a.is_posting!==false,isActive:a.is_active!==false})),funds:ownFunds,headers:ownHeaders,months,savedAt:Date.now()};
        const stored = await record(owner, old => ({...old,...patch,queue:(old.queue||[]).filter(q=>!confirmedKeys.has(q.key)), months:{...old.months,...months}, pendingSubmit:old.pendingSubmit && ['submitted','approved','posted'].includes(ownHeaders.find(j => j.id === old.pendingSubmit.id)?.status) ? null : old.pendingSubmit}));
        if (!current(owner, epoch)) return;
        S.data = stored; S.error = ''; S.online = true;
        // Routine refresh is silent; connection and queue state remain visible.
        render(S.page !== 'post' || !$('postForm'));

      } catch (e) {
        if (!current(owner, epoch)) return;
        if (denied(e)) await revoke(e);
        else { S.online = false; S.error = e.message; notice((S.data.savedAt ? 'Showing downloaded records. ' : '') + e.message, true); render(S.page !== 'post'); }
      } finally { if (current(owner,epoch)) { S.loading = false; refreshJob = null; paintConnection(); } }
    })();
    return refreshJob;
  }
  async function loadMonth() {
    if (!S.owner || !permission('sub-users-workspace') || !navigator.onLine || S.data.months?.[S.month]) return;
    const owner = S.owner, epoch = S.epoch, month = S.month;
    const task = (async () => {
      try { await access();if(!current(owner,epoch))return;const result = await getMonth(month);if(!current(owner,epoch))return;const stored = await record(owner, old => ({...old, months:{...old.months,[month]:result}})); if (current(owner,epoch)) { S.data.months=stored.months; S.online=true; S.error=''; if(S.month===month)render(); } }
      catch (e) { if (!current(owner,epoch)) return; if (denied(e)) await revoke(e); else { S.online=false; S.error=e.message; notice('Downloaded records are kept. '+e.message,true); if(S.month===month)render(); } }
      finally { if(monthJob===task)monthJob=null;if(current(owner,epoch))paintConnection(); }
    })(); monthJob=task;return task;
  }
  function drawUsers(){const host=$('userTabs');host.replaceChildren();host.hidden=true;}
  async function loadDirectory(verify=true){
    if(!isAdmin()||S.area!=='settings'||S.directoryLoading)return;const actor=S.actor;S.directoryLoading=true;
    try{if(verify)await access();if(S.actor!==actor)return;if(!isAdmin())throw fail('Administrator access required.','ACCESS_REVOKED');const users=await rpc('review_directory14229');if(S.actor!==actor||!isAdmin())return;
      if(!Array.isArray(users)||users.some(u=>!u.id)||new Set(users.map(u=>u.id)).size!==users.length)throw fail('The complete sub-user list was not received.','INVALID_RESPONSE');
      S.directory=users;S.directoryLoaded=true;await persist(actor,{directory:users});if(S.actor!==actor)return;drawUsers();if(S.area==='users'&&!S.selection&&S.page==='home')render();
    }catch(e){if(S.actor===actor){if(denied(e))await revoke(e);else if(e.code!=='ACCOUNT_CHANGED'){notice('Downloaded sub-users are kept. '+e.message,true);if(S.area==='users'&&!S.selection)render();}}}
    finally{if(S.actor===actor)S.directoryLoading=false;}
  }
  async function selectUser(owner){if(owner!==S.actor)throw fail('Use your laptop to open another user’s workspace.');S.area='users';S.page='home';render();}
  let toolsJob;
  async function openTools(area,report){
    if(area!=='settings'||!isAdmin())return;
    WorkingStanding379.close();
    const owner=S.owner,epoch=S.epoch,actor=S.actor;saveMirror();S.area=area;paintConnection();if(!S.directoryLoaded)await loadDirectory();if(!current(owner,epoch)||S.area!==area)return;if(!window.PhoneTools14242){$('workspace').innerHTML=action('tool-back','Back')+empty('Opening '+(area==='settings'?'sub-user settings':'document editor')+'…');toolsJob ||= new Promise((resolve,reject)=>{const script=document.createElement('script'),stop=()=>{clearTimeout(timer);toolsJob=null;script.remove();if('caches'in window)void caches.open('ojm-phone-shell-'+VERSION).then(c=>c.delete(script.src)).catch(()=>{});reject(fail('This area has not downloaded yet. Reconnect and retry.'));},timer=setTimeout(stop,10000);script.src='scripts/phone-tools14242.js?v='+VERSION;script.onload=()=>{if(window.PhoneTools14242){clearTimeout(timer);resolve();}else stop();};script.onerror=stop;document.head.append(script);});await toolsJob;}
    if(!current(owner,epoch)||S.actor!==actor||S.area!==area)return;
    const api={state:()=>({actor:S.actor,owner:S.owner,admin:isAdmin(),profile:S.data.access?.profile,target:S.data.target?.profile,directory:S.directory,online:navigator.onLine}),esc,money,notice,permission,access,rpc,http,paged,refreshUsers:()=>loadDirectory(),selectUser,back:()=>{S.area='users';window.PhoneTools14242?.close();render();drawUsers();},saveDevice:(patch)=>persist(S.actor,patch),device:()=>record(S.actor),confirm:confirmDialog,revoke,denied,ambiguous,request:boundedFetch,session:()=>S.session,scope,anon:window.OJM_SUPABASE_ANON_KEY,resetPassword:async email=>{if(!current(owner,epoch)||S.actor!==actor)throw fail('Account changed.','ACCOUNT_CHANGED');await access();if(!current(owner,epoch)||S.actor!==actor)throw fail('Account changed.','ACCOUNT_CHANGED');if(!isAdmin())throw fail('Administrator access required.');const configured=String(window.OJM_PUBLIC_APP_URL||'').trim(),url=new URL('phone.html',configured||location.href);if(url.protocol!=='https:'||/^(localhost|127\.0\.0\.1|0\.0\.0\.0)$/.test(url.hostname))throw fail('Open the published HTTPS website to request a password reset.');url.search='?password-recovery=1';url.hash='';const result=await db.auth.resetPasswordForEmail(email,{redirectTo:url.href});if(result.error)throw result.error;}};
    await window.PhoneTools14242.open(area,api,report);
  }
  async function openArea(area){if(area==='users'){S.area='users';S.page='home';window.PhoneTools14242?.close();render();drawUsers();}else if(area==='settings'&&isAdmin())await openTools(area);}
  let enterAttempt=0;
  async function enter(session) {
    if(enterJob&&enterOwner===session?.user?.id)return enterJob;
    const attempt=++enterAttempt,startingEpoch=S.epoch;
    const retained=session?.user?.id&&session?.refresh_token?await record(session.user.id).catch(()=>null):null;
    if(attempt!==enterAttempt||S.epoch!==startingEpoch)return;
    const locallyVerified=retained?.access?.profile?.id===session?.user?.id&&retained?.access?.profile?.status==='active';
    // A locked device has no session until its saved password unlocks the vault.
    // Do not block that valid offline sign-in with an unsolicited error dialog.
    if (!validSession(session)&&!locallyVerified) { sessionGate(session?.user?.id&&!navigator.onLine ? 'Reconnect to verify this session. Your saved drafts remain on this device.' : ''); return; }
    const owner = session.user.id;window.phoneLogin210?.start();
    if (enterJob && enterOwner===owner) return enterJob;
    enterOwner=owner;
    const job = (async () => {
      S.epoch++; const epoch = S.epoch;S.actor=owner;S.owner=owner; S.session=session; S.data={};S.area='users';S.selection=false;S.directory=[];S.directoryLoaded=false; S.page='home'; S.error=''; S.draft=null;
      try {
        let data = await record(owner); if (!current(owner,epoch)) return;
        S.data=data;data=await migrateLegacy(owner,data);if(!current(owner,epoch))return;S.data=data;S.directory=[];
        let savedLocation;try{savedLocation=JSON.parse(localStorage.getItem(locationKey(owner)));}catch{}
        S.page = (savedLocation?.page||data.page)==='totals'?'history':pages.includes(savedLocation?.page||data.page) ? savedLocation?.page||data.page : 'home'; S.month = /^\d{4}-\d{2}$/.test(savedLocation?.month||data.month||'') ? savedLocation?.month||data.month : today().slice(0,7);
        let mirrored; try { mirrored=JSON.parse(localStorage.getItem(mirrorKey(owner))); } catch {}
        S.draft=normalizeDraft(mirrored || data.draft || {});
        if(queue().some(q=>q.key===S.draft.requestKey))S.draft=blankDraft();
        touch();$('loginForm').hidden=true;$('workspace').hidden=false;paintConnection();render();drawUsers();
        if(!data.savedAt)await refresh();
        if(current(owner,epoch)&&navigator.onLine&&(data.savedAt||queue().length))void resumePhone();
        if(current(owner,epoch)){
          window.phoneLogin210?.finish();
          const url=new URL(window.location.href);
          if(url.searchParams.get('scan')==='1'){
            url.searchParams.delete('scan');
            history.replaceState(history.state,'',url.href);
            showScanUnavailable();
          }
        }
      } catch(e) { if(current(owner,epoch)){window.phoneLogin210?.finish();notice(e.message,true);$('workspace').innerHTML=empty('Device storage could not open. Retry opening your workspace.')+action('reopen','Retry', '',true)+action('signout','Sign out');$('loginForm').hidden=true;$('workspace').hidden=false;} }
    })().finally(()=>{if(enterJob===job)enterJob=null;});enterJob=job;return job;
  }
  async function boot() {
    if (!window.supabase || !scope || !window.OJM_SUPABASE_ANON_KEY) { sessionGate('Sign-in files could not load. Reconnect and reload this page.');return; }
    await window.deviceVault14334?.ready;
    if (!db) {
      db=window.supabase.createClient(scope,window.OJM_SUPABASE_ANON_KEY,{auth:{autoRefreshToken:false,detectSessionInUrl:recovering},global:{fetch:boundedFetch}});
      try{await window.deviceVault14334?.attach(db);}catch(e){db=null;sessionGate(e.message||'Sign-in storage could not open. Reload and try again.');return;}
      db.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT' && !authBusy)sessionGate();if(event==='TOKEN_REFRESHED'&&session?.user.id===S.actor)S.session=session;});
    }
    if(recovering){try{const result=await db.auth.getSession();if(result.error)throw result.error;if(!validSession(result.data.session))throw fail('This recovery link is unavailable or expired. Request another reset link.');sessionGate();$('loginForm').hidden=true;$('phoneRecoveryForm').hidden=false;const url=new URL(location.href);url.searchParams.delete('password-recovery');url.hash='';history.replaceState(null,'',url.href);return;}catch(e){recovering=false;sessionGate(e.message);return;}}
    const stored=cachedSession();
    if(stored?.user?.id&&stored?.refresh_token)return enter(stored);
    try { const result=await db.auth.getSession();if(result.error)throw result.error;return enter(result.data.session); }
    catch(e){sessionGate(navigator.onLine?'Sign in again. '+e.message:'Reconnect to sign in. Your drafts remain on this device.');}
  }
  async function signout(ask=true,message='') {
    const owner=S.owner,epoch=S.epoch;
    if(ask&&!await confirmDialog('Sign out?','Your saved drafts and pending entries will remain private to this account on this device.','Sign out'))return;
    if(!current(owner,epoch))return;
    saveMirror();authBusy=true;sessionGate(message);
    try{await db?.auth.signOut({scope:'local'});}catch{}finally{localStorage.removeItem(storageKey);authBusy=false;}
  }
  const reopened14348=new Set();
  const correctionKey14348=j=>S.actor+':'+S.owner+':'+j.id;
  const editable14348=j=>(j.status==='draft'||j.status==='returned'&&reopened14348.has(correctionKey14348(j)));
  const returnedReports=()=>headers().filter(j=>j.status==='returned'&&!reopened14348.has(correctionKey14348(j))).sort(StaffJournalView.newestReport);
  function returnedReview14348(){if(S.page!=='entries')return '';const returned=returnedReports();return returned.length?'<section class="card"><h2>Review <span class="returned-badge14347">'+returned.length+'</span></h2>'+returned.map((j,i)=>'<article><p><strong>'+esc(j.period_start)+'</strong></p><p>'+esc(j.return_note||'Returned for correction')+'</p>'+action('reopen-correction','Reopen for correction','data-index="'+i+'"')+'</article>').join('')+'</section>':'';}
  function groupEntries() {
    const visible=S.printing14294?monthHeaders():S.page==='entries'?headers().filter(editable14348):monthHeaders().filter(j=>!['draft','returned'].includes(j.status));
    const batches=new Map(visible.map(j=>[j.id,j]));
    const active=S.page==='entries'&&!S.printing14294;
    const all=active?Object.values(S.data.months||{}).flatMap(m=>m.lines||[]):lines();
    const rows=all.filter(l=>batches.has(l.staff_journal_id)&&!l.voided_at&&l.status!=='voided');
    if(!active){
      const groups=StaffJournalView.groupReceipts(rows,l=>l.editor_group1437||l.id)
        .map(lines=>({batch:batches.get(lines[0].staff_journal_id),lines}));
      return groups.sort((a,b)=>StaffJournalView.newestLine(a.lines[0],b.lines[0]));
    }
    let result=StaffJournalView.activeGroups(rows,S.entryAscending).map(lines=>({batch:batches.get(lines[0].staff_journal_id),lines}));
    if(rules().entryMode==='cashbook'&&S.page==='entries'){
      const ids=rules().fundIds;
      if(!ids.includes(S.cashbookFund240))S.cashbookFund240=ids[0]||'';
      result=result.filter(g=>g.lines.some(l=>l.fund_account_id===S.cashbookFund240||l.account_id===S.cashbookFund240));
    }
    return result;
  }
  function monthControl(){return `<header class="phone-history-header14359"><strong>${esc(new Date(S.month+'-01T12:00:00Z').toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'}))}</strong><label class="no-print"><input id="month" aria-label="History month" type="month" value="${esc(S.month)}"></label></header>`;}
  function commonActions(){return `<div class="actions no-print">${action('submit',S.submitting?'Submitting…':'Submit',S.submitting?'disabled':'',true)}${action('refresh',S.loading?'Updating…':'Refresh',S.loading?'disabled':'')}</div>`;}
  const visualIcon = type => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+({wallet:'M3 6h18v14H3z M3 6V3h14v3 M16 12h5',plus:'M12 4v16 M4 12h16',book:'M4 3h16v18H4z M8 7h8 M8 11h8 M8 15h5',chart:'M4 20V10 M10 20V4 M16 20v-9 M22 20H2'}[type]||'M3 10l9-7 9 7v11h-6v-6H9v6H3z')+'"/></svg>';
  const progress = (remaining,total) => total>0?Math.max(0,Math.min(100,remaining/total*100)):0;
  function fundCards(list=funds()){return list.map(f=>{const total=Number(f.opening||0)+Number(f.received||0),remaining=balance(f);return `<section class="card fund-card1425"><div class="row"><h2>${accountTitle(f.account_id)}</h2></div><small>Remaining Funds</small><strong class="fund-amount132 ${remaining<0?'negative':''}">${money(remaining,f.currency)}</strong><div class="bar"><i style="width:${progress(remaining,total)}%"></i></div><div class="row"><small>${money(remaining,f.currency)} remaining</small><small>${money(total,f.currency)} total</small></div><div class="grid fund-detail1425"><div><small>Funds received</small><b>${money(f.received,f.currency)}</b></div><div><small>Used / handed over</small><b>${money(Number(f.used||0)+Number(f.handover||0),f.currency)}</b></div></div><p class="muted">Available balance includes saved entries awaiting review. ${queue().length?'Includes device entries awaiting sync.':''}</p></section>`;}).join('')||empty(S.data.savedAt?'No fund accounts are assigned to you.':'Your assigned funds have not downloaded yet.');}
  const adminHome=()=>isAdmin()&&S.owner===S.actor;
  function home(){
    const standing=adminHome()?'':'<section class="card" data-standing379></section>';
    const fundNames=adminHome()?'':funds().map(f=>accountTitle(f.account_id)).join(' · ');
    return `${standing}<div class="grid quick-tiles1425">${[['Post','Record an expense','post','plus'],['Accounts','View accounts','accounts','wallet'],['Entries','Unsubmitted entries','entries','book'],['History','Submitted reports','history','chart']].map(([t,d,page,k])=>`<button type="button" class="tile" data-go="${page}"><b>${t}</b><small>${d}</small><span class="tile-arrow" aria-hidden="true">›</span></button>`).join('')}</div>${monthControl()}<p class="muted">${lines().length} entries this period · ${monthHeaders().filter(j=>j.status==='submitted').length} waiting for review · ${queue().length} waiting to sync</p>${commonActions()}${S.data.pendingSubmit?'<p class="submit-note">The last submission needs confirmation. Refresh records before retrying.</p>':''}${fundNames?'<div class="muted">'+fundNames+'</div>':''}`;
  }

  function phoneStanding(){
    const owner=S.owner,epoch=S.epoch;
    const visible=()=>current(owner,epoch)&&S.area==='users'&&(S.page==='accounts'||(S.page==='home'&&!adminHome()))&&permission('sub-users-workspace');
    if(!visible()||document.hidden){WorkingStanding379.close();return}
    WorkingStanding379.open({owner,actor:S.actor,client:db,current:visible,host:()=>$('workspace').querySelector('[data-standing379]'),
      cashier:String(S.data.access?.permissions?.job_title||'').trim().toLowerCase()==='cashier',money,date:d=>typeof formatAppDate==='function'?formatAppDate(d):d,
      cached:S.data.workingStanding,queue:()=>queue().map(q=>({...q.params,deviceStatus:q.status,savedAt:q.createdAt?new Date(q.createdAt).toISOString():''})),read:()=>rpc('workspace_standing379',{p_owner:owner}),
      remember:async data=>{if(visible()){S.data.workingStanding=data;await persist(owner,{workingStanding:data})}}
    });
  }
  window.addEventListener('standing-visible379',()=>{if(S.owner)phoneStanding()});

  function otherAssignedFunds(){
    const isCashier=String(S.data.access?.permissions?.job_title||'').trim().toLowerCase()==='cashier';
    if(!isCashier)return '';
    const cash=new Set(accounts().filter(a=>['1016','1017','1018'].includes(a.code)).map(a=>a.id));
    const others=funds().filter(f=>!cash.has(f.account_id));
    return others.length?'<h2>Other assigned accounts</h2>'+fundCards(others):'';
  }

  function mountPhoneLedger(previous){
    const host=$('workspace').querySelector('[data-phone-ledger]');
    if(!host)return;
    const owner=S.owner,epoch=S.epoch;
    if(previous?.dataset.ledgerOwner===owner&&previous.dataset.epoch===String(epoch)){host.replaceWith(previous);return;}
    host.dataset.ledgerOwner=owner;host.dataset.epoch=String(epoch);
    let request=0;
    const live=()=>host.isConnected&&current(owner,epoch)&&S.area==='users'&&S.page==='ledger'&&permission('sub-users-workspace');
    const select=host.querySelector('select'),month=host.querySelector('[type=month]'),result=host.querySelector('[data-ledger-result]');
    month.value=S.month;
    async function load(){
      if(!live())return;
      const stamp=++request,period=month.value;
      if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(period)){result.textContent='Choose a month.';return;}
      const read=async args=>{
        if(!live()||stamp!==request)throw Error('Ledger view changed.');
        return rpc('assigned_ledger14281',args);
      };
      result.textContent='Loading posted ledger…';
      try{
        const dates={from:period+'-01',to:new Date(Date.UTC(Number(period.slice(0,4)),Number(period.slice(5)),0)).toISOString().slice(0,10)};
        const grants=await read({p_owner:owner,p_account:null,p_from:dates.from,p_to:dates.to,p_offset:0});
        if(!live()||stamp!==request)return;
        if(!Array.isArray(grants?.accounts))throw Error('Ledger access could not be checked.');
        const selected=select.value;
        select.innerHTML=grants.accounts.map(a=>'<option value="'+esc(a.id)+'">'+esc(a.code+' — '+a.name)+'</option>').join('');
        const account=grants.accounts.find(a=>a.id===selected)||grants.accounts[0];
        select.disabled=!account;
        if(!account){result.textContent='No ledger accounts are assigned to you. Ask your administrator to check Ledger viewing access.';return;}
        select.value=account.id;
        const data=await StaffJournalView.ledgerPeriod(read,owner,account.id,dates);
        if(!live()||stamp!==request)return;
        const amount=n=>esc(money(n,account.currency)),balance=n=>StaffJournalView.balance(n,amount);
        result.innerHTML='<p>Opening <b>'+balance(data.opening)+'</b> · Closing <b>'+balance(data.closing)+'</b></p>'+
          (data.rows.map(r=>'<article class="acc-ledger-line"><small>'+esc(dateLabel(r.date))+' · '+esc(r.reference)+'</small><b>'+esc(r.description)+'</b>'+
            '<div class="row"><span>'+ (Number(r.debit)?'Debit '+amount(r.debit):'Credit '+amount(r.credit))+'</span><span>Running balance <b>'+balance(r.balance)+'</b></span></div></article>').join('')||'<p>No posted transactions this month.</p>');
      }catch(error){if(live()&&stamp===request){result.textContent=error.message;}}
    }
    select.onchange=month.onchange=host.querySelector('button').onclick=load;
    void load();
  }
  const maxReceiptParts = 10;

  // Count the top-level line once. Its category allocations occupy A, B, C...
  function numberedReceiptLines(rows) {
    const reserved=new Set(rows.filter(row=>row.splitGroup && row.splitNumber).map(row=>row.splitNumber));
    const groups = new Map();
    let number = 0;
    function nextNumber(){do {number++;} while(reserved.has(number));return number;}
    return rows.map(row => {
      if (!row.splitGroup) return {number:nextNumber()};
      if (!groups.has(row.splitGroup)) {
        const value=row.splitNumber || nextNumber();
        groups.set(row.splitGroup,{number:value,count:0});
        number=Math.max(value,number);
      }
      const group=groups.get(row.splitGroup);
      return {number:group.number, suffix:String.fromCharCode(65 + group.count++)};
    });
  }

  function addReceiptPart(draft, index) {
    const single = draft.mode === 'single', rows = single ? draft.single : draft.lines;
    const parent = rows[index];
    if (!parent || parent.journalLines) return;
    const group = parent.splitGroup || crypto.randomUUID();
    const parts = parent.splitGroup ? rows.filter(l => l.splitGroup === group) : [parent];
    if (parts.length >= maxReceiptParts) return;
    parent.splitNumber=numberedReceiptLines(rows)[index].number;
    parent.splitGroup = group;
    parent.receipt ||= crypto.randomUUID();
    const newLine = single ? {direction:parent.direction, source:parent.source, affected:'', amount:'', memo:''}
                           : {account:'', debit:'', credit:'', memo:''};
    if (single) newLine.split = parent.split ||= parent.direction === 'in' ? 'credit' : 'debit';
    rows.splice(rows.indexOf(parts.at(-1))+1, 0, {...newLine, receipt:parent.receipt, splitGroup:group, splitNumber:parent.splitNumber,
      ...(parent.reference == null ? {} : {reference:parent.reference}),
      ...(draft.multiple ? {date:cardDate(draft,parent)} : {})});
  }

  function removeReceiptPart(draft, index) {
    const rows = draft.mode === 'single' ? draft.single : draft.lines;
    const group = rows[index]?.splitGroup;
    if (!group) return;
    rows.splice(index,1);
    const remaining = rows.filter(row => row.splitGroup === group);
    if (remaining.length === 1) {
      delete remaining[0].splitGroup;
      delete remaining[0].splitNumber;
      delete remaining[0].splitLabel;
      if (draft.mode === 'single' && rows.filter(l=>l.receipt === remaining[0].receipt).length === 1) delete remaining[0].split;
    }
  }

  // A receipt owns its lines. Dates can repeat, and changing a date never merges cards.
  function receiptCards(draft) {
    if (draft.mode === 'single') {
      const groups = new Map();
      draft.single.forEach((row, i) => {
        const key = row.split ? row.receipt : i;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(i);
      });
      return [...groups.values()];
    }
    // Unmarked drafts predate receipt cards. Recognize an explicit shared fund line
    // before assigning those drafts separate receipt IDs by day.
    if (draft.lines.every(line => line.receipt == null) && sharedReceiptPayment(draft, draft.lines)) {
      return [draft.lines.map((_, index) => index)];
    }
    const groups = new Map();
    draft.lines.forEach((line, index) => {
      // Drafts from the previous editor balanced double-entry lines by day.
      const key = line.receipt ?? (draft.multiple ? 'day-' + (line.date ?? draft.date) : 'first');
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(index);
    });
    return [...groups.values()];
  }
  function identifyReceipts(draft) {
    const cards = receiptCards(draft);
    if (draft.mode === 'double') for (const indices of cards) {
      const id = draft.lines[indices[0]].receipt || crypto.randomUUID();
      for (const i of indices) draft.lines[i].receipt = id;
    }
    return cards;
  }
  function cardDate(draft, row) { return draft.multiple ? row.date ?? draft.date : draft.date; }
  function dateLabel(value) {
    if (!value) return 'Choose date';
    return typeof window.formatAppDate === 'function' ? window.formatAppDate(value) :
      new Date(value + 'T12:00:00Z').toLocaleDateString(undefined, {day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
  }
  function chooseReceiptDate(initialDate, multiple) {
    let value=initialDate||today();
    const month=new Date(value.slice(0,7)+'-01T12:00:00Z');
    return phoneDialog14370(() => {
      const body=$('dialogBody');
      body.innerHTML='<div class="receipt-picker-heading"><h2>Choose date</h2><label><input type="checkbox" data-multiple-dates> Multiple dates</label></div><div class="receipt-calendar"><header><button type="button" aria-label="Previous month">‹</button><strong aria-live="polite"></strong><button type="button" aria-label="Next month">›</button></header><div class="receipt-days"></div></div>';
      $('dialogButtons').innerHTML='<button class="btn" value="cancel">Cancel</button>';
      const checkbox=body.querySelector('[data-multiple-dates]');
      checkbox.checked=multiple;
      checkbox.onchange=()=>{multiple=checkbox.checked;$('dialog').close('yes');};
      const calendar=body.querySelector('.receipt-calendar'),grid=calendar.querySelector('.receipt-days');
      function draw() {
        calendar.querySelector('strong').textContent=month.toLocaleDateString(undefined,{month:'long',year:'numeric',timeZone:'UTC'});
        const end = new Date(month); end.setUTCMonth(end.getUTCMonth()+1,0);
        grid.innerHTML = ['Su','Mo','Tu','We','Th','Fr','Sa'].map(day=>'<small>'+day+'</small>').join('')+'<span></span>'.repeat(month.getUTCDay());
        for(let day=1;day<=end.getUTCDate();day++){
          const date=month.toISOString().slice(0,7)+'-'+String(day).padStart(2,'0'), b=document.createElement('button');
          b.type='button'; b.textContent=day; b.dataset.receiptDate=date;
          b.setAttribute('aria-label',dateLabel(date)); b.setAttribute('aria-pressed',String(date===value)); grid.append(b);
        }
      }
      const [prev,next]=calendar.querySelectorAll('header button');
      prev.onclick=()=>{if(month.getUTCFullYear()>1||month.getUTCMonth()>0){month.setUTCMonth(month.getUTCMonth()-1);draw();}};
      next.onclick=()=>{if(month.getUTCFullYear()<9999||month.getUTCMonth()<11){month.setUTCMonth(month.getUTCMonth()+1);draw();}};
      grid.onclick=e=>{const b=e.target.closest('[data-receipt-date]');if(b){value=b.dataset.receiptDate;$('dialog').close('yes');}};
      draw();
    },()=>({multiple,date:value}));
  }

  function sharedReceiptPayment(draft, lines) {
    if (!draft.multiple || draft.mode !== 'double') return null;
    lines = lines.filter(journalLineEntered);
    if (new Set(lines.map(row => row.date ?? draft.date)).size < 2) return null;
    try { return StaffEntry14225.sharedPayment(draft, lines, accounts(), rules()); }
    catch { return null; } // Invalid or partially typed amounts use normal line validation.
  }

  // Offer to combine separate cards only when exactly one assigned payment
  // covers all their expenses. The user confirms by selecting the action.
  function combinedPayment(draft, cards) {
    if (draft.mode !== 'double' || cards.length < 2) return null;
    const rows = [];
    for (const indices of cards) {
      const entered = indices.map(i => draft.lines[i]).filter(journalLineEntered);
      rows.push(...entered);
    }
    try {
      const plan = StaffEntry14225.sharedPayment(draft, rows, accounts(), rules());
      return plan && Number.isSafeInteger(plan.totalCents) &&
        plan.totalCents === Math.round(Number(String(plan.fundLine.credit).replaceAll(',', '')) * 100) ? {rows,plan} : null;
    } catch { return null; }
  }
  function cashbookLineEntered(row, funds) {
    return row.journalLines?.some(journalLineEntered) || row.splitGroup || row.affected || row.amount ||
      row.memo?.trim() || row.description?.trim() || row.reference?.trim() ||
      row.fundMemo?.trim() || row.fundReference?.trim() ||
      row.source && !(funds.length === 1 && row.source === funds[0]);
  }

  function preparePhoneEntry(draft, keepLabels=false) {
    draft={...draft,receiptEditor341:true};
    const list=draft.mode==='double'?'lines':'single', parts=[];
    const labels=numberedReceiptLines(draft[list]);
    draft[list]=draft[list].map((row,i)=>row.splitGroup ? {...row,splitLabel:keepLabels && row.splitLabel || labels[i].number+labels[i].suffix} : row);
    if (draft[list].some(l=>l.splitGroup && !(draft.mode==='double' ? l.debit || l.credit : l.amount)))
      throw Error('Enter an amount for each split line, or remove the unused line.');
    const cards=receiptCards(draft), funds=rules().fundIds, unmatched=[];
    // The personal journal posts balanced movements for each date and currency.
    // Keep separate receipts distinct even when they share a date.
    function prepareCard(indices){
      const active = indices.map(index => draft[list][index]).filter(row => draft.mode === 'double' ?
        journalLineEntered(row) : cashbookLineEntered(row, funds));
      if (!active.length) return;
      if (draft.mode === 'double' && active.some(line=>!line.account))
        throw Error('Choose an account for each journal line you have started.');
      if (draft.mode === 'single' && active.some(line=>!line.journalLines && !line.amount))
        throw Error('Enter an amount for each receipt you have started.');
      const row = draft.mode === 'single' && active[0];
      const pairDetails = row && (row.fundMemo != null || row.fundReference != null || row.fundDate != null);
      const retained = row && (row.journalLines || (row.split ? splitJournalLines(draft, active) :
        pairDetails && journalPair(draft, row, draft.lines.filter(l=>l.receipt===row.receipt))));
      if (retained) {
        const prepared = preparePhoneEntry({...draft, mode:'double', lines:retained},!!row.split);
        const snapshots = prepared.snapshot.receiptCards341;
        if (snapshots) parts.push(...snapshots.map(snapshot => ({items:snapshot.components1437, snapshot})));
        else parts.push(prepared);
        return;
      }
      const shared = sharedReceiptPayment(draft, active);
      if (shared) {
        parts.push(...StaffEntry14225.datedPaymentParts(draft, shared, accounts(), rules()));
        return;
      }
      const days=new Map();
      for(const row of active){
        const date=cardDate(draft,row);
        if(!days.has(date))days.set(date,[]);
        days.get(date).push(row);
      }
      for(const [date,rows] of days){
        const r = rules();
        // Two transfer accounts can both be funds and categories. Preserve
        // the Cashbook fund when its debit and counterpart credit still match.
        const prior = draft.mode === 'double' && rows.length === 2 &&
          draft.single?.find(l => l.receipt && l.receipt === rows[0].receipt && l.direction === 'in');
        const incoming = prior && r.directions.includes('in') && r.fundIds.includes(prior.source) && r.entryIds.includes(prior.affected) &&
          rows.some(l => l.account === prior.source && l.debit && !l.credit) &&
          rows.some(l => l.account === prior.affected && l.credit && !l.debit);
        parts.push(StaffEntry14225.prepare({...draft,date,[list]:rows},accounts(),incoming ? {...r,directions:['in']} : r));
      }
    }
    let originalError;
    const order=new Map();
    cards.forEach((indices,i)=>{
      const start=parts.length;
      try { prepareCard(indices); parts.slice(start).forEach(part=>order.set(part,i)); }
      catch(error) {
        const message=(cards.length>1?'Receipt '+(i+1)+' · ':'')+error.message;
        if(draft.mode!=='double' || error.code!=='STAFF_JOURNAL_MATCH')throw Error(message);
        originalError ||= Error(message);
        parts.length=start;
        unmatched.push(...indices.map(index=>draft.lines[index]).filter(journalLineEntered));
      }
    });
    if(unmatched.length){
      try {
        const cardOrder=new Map(cards.map((indices,i)=>[draft.lines[indices[0]].receipt,i]));
        for(const part of allocatePhoneReceipts(draft,unmatched)){
          order.set(part,cardOrder.get(part.snapshot.receipt));
          parts.push(part);
        }
        parts.sort((a,b)=>order.get(a)-order.get(b));
      }
      catch(error){if(cards.length===1 && error.code==='STAFF_JOURNAL_MATCH')throw originalError;throw error;}
    }
    if(parts.length===1)return parts[0];
    if(!parts.length)return StaffEntry14225.prepare({...draft,[list]:[]},accounts(),rules());
    const items=parts.flatMap(p=>p.items);
    return {items,snapshot:{mode:draft.mode,date:draft.date,memo:draft.memo.trim(),reference:draft.reference||'',
      multiple:!!draft.multiple,components1437:items,receiptCards341:parts.map(p=>p.snapshot)}};
  }

  // Keep already balanced receipt cards independent. For the remaining lines,
  // allocate each fund against its category once and keep both entered dates.
  function allocatePhoneReceipts(draft,lines) {
    const allocations=[];
    const prepared=StaffEntry14225.prepare({...draft,lines},accounts(),rules(),(debit,credit,category,amount)=>{
      allocations.push({debit,credit,category,amount});
    });
    const groups=new Map(), positions=new Map(lines.map((l,i)=>[l,i]));
    allocations.forEach(({debit,credit,category,amount},i)=>{
      const item=prepared.items[i], key=JSON.stringify([category.receipt,item.date]);
      if(!groups.has(key))groups.set(key,{date:item.date,receipt:category.receipt,items:[],amounts:new Map(),splitParts:{}});
      const g=groups.get(key);
      const split=prepared.snapshot.splitParts?.[i];
      if(split)g.splitParts[g.items.length]=split;
      g.items.push(item);
      for(const l of [debit,credit])g.amounts.set(l,(g.amounts.get(l)||0)+Math.round(amount*100));
    });
    return [...groups.values()].map(({date,receipt,items,amounts,splitParts})=>{
      const rows=[...amounts.keys()].sort((a,b)=>positions.get(a)-positions.get(b)).map(line=>{
        const original=prepared.snapshot.rows[positions.get(line)], value=amounts.get(line)/100;
        const currency=Object.keys(original.credits)[0];
        return {...original, dr:original.dr?value:'', credits:{[currency]:original.dr?'':value},
          ...(original.dr===value || original.credits[currency]===value ? {} : {enteredAmount:original.dr || original.credits[currency]})};
      });
      const {splitParts:unused,...base}=prepared.snapshot;
      return {items,snapshot:{...base,date,receipt,rows,components1437:items,...(Object.keys(splitParts).length?{splitParts}:{}),allocatedReceipt:true}};
    });
  }
  function options(ids,selected='') { return '<option value="">Choose account</option>'+accounts().filter(a=>ids.includes(a.id)&&a.isPosting!==false&&a.isActive!==false).map(a=>`<option value="${esc(a.id)}" ${a.id===selected?'selected':''}>${esc(symbol(a.currency)+' '+a.code+' — '+cleanName(a.id))}</option>`).join(''); }
  function field(label,input){return `<div class="field"><label>${label}${input}</label></div>`;}
  function post() {
    if(!permission('sub-users-workspace','edit'))return '<h1>Post entry</h1>'+empty('Posting is not enabled for this account.');
    if(!S.data.savedAt)return '<h1>Post entry</h1>'+empty('Download your assigned accounts once before gathering entries offline.')+action('refresh','Try loading accounts','',true);
    S.draft ||= blankDraft();
    const d=S.draft,r=rules(),disabled=S.saving?'disabled':'',single=d.mode==='single',rows=single?d.single:d.lines,cards=identifyReceipts(d);
    const splitIcon='<svg aria-hidden="true" width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 16V5m0 7c5 0 9-2 9-7M2 7l3-3 3 3m3 0 3-3 3 3"/></svg>';
    const input=(key,value,index,attrs='')=>`<input data-field="${key}" ${index==null?'':'data-index="'+index+'"'} ${attrs} value="${esc(value)}" ${disabled}>`;
    const amountInput=(key,value,i)=>'<span class="phone-amount">'+
      input(key,Receipt245.groupAmount(value ?? ''),i,'inputmode="decimal"')+
      '<span class="phone-amount-display" aria-hidden="true" hidden></span></span>';
    const button=(name,label,attrs='')=>action(name,label,attrs+' '+disabled);
    const method=single?'Cashbook':'Double Entry',next=single?'Double Entry':'Cashbook';
    const switcher=button('switch-method',esc(method)+' <span aria-hidden="true">⇄</span>','data-mode="'+d.mode+'" aria-label="'+method+' — switch to '+next+'"');
    const editableRows = single ? rows.filter(row => !row.journalLines) : [];
    const direction=editableRows.length?`<div class="receipt-segments" aria-label="Cash movement">${['out','in'].map(dir=>button('direction-'+dir,'Money '+dir,'aria-pressed="'+(editableRows.every(row=>row.direction===dir))+'" '+(r.directions.includes(dir)?'':'disabled'))).join('')}</div>`:'';
    const calendarIcon='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/></svg>';
    function dateReference(i,row) {
      const perLine=i!==undefined;
      const date=perLine?cardDate(d,row):d.date, text=dateLabel(date);
      const picker=button(perLine?'line-date':'entry-date',calendarIcon+'<strong>'+esc(text)+'</strong>',
        'data-value="'+esc(date)+'" aria-haspopup="dialog" aria-label="Choose date'+(perLine?' for line '+(i+1):' for all lines')+' · '+esc(text)+'"'+(perLine?' data-index="'+i+'"':''));
      return '<div class="receipt-date-reference"><div class="field"><span>Date</span>'+picker+'</div>'+
        field('Reference',input('reference',perLine?(row.reference??d.reference):d.reference,i))+'</div>';
    }
    function renderCards(rows, single, cards, parentIndex) {
      const labels=numberedReceiptLines(rows);
      const select=(label,key,i,ids)=>field(label,`<select data-field="${key}" data-index="${i}" ${disabled}>${options(ids,rows[i][key])}</select>`);
      function line(i,indices) {
        const row=rows[i],memo=field('Line memo',input('memo',row.memo,i));
        if (single && row.journalLines) {
          const indices = row.journalLines.map((_,j)=>j);
          return '<div data-journal-parent="'+i+'"><h2>Double Entry lines</h2>'+
            renderCards(row.journalLines, false, [indices], i)+'</div>';
        }
        const dating=row.splitGroup?'':d.multiple?dateReference(i,row):row.reference!=null&&row.reference!==d.reference?field('Line reference',input('reference',row.reference,i)):'';
        const partLabel=labels[i].number+(labels[i].suffix || '');
        const splitButton=button('split-receipt',splitIcon+' Split','data-index="'+i+'" aria-label="Split receipt on line '+labels[i].number+'"');
        const partHeading=row.splitGroup ? '<div class="split-line-heading"><strong>'+partLabel+'</strong>'+
          button('remove-part','×','data-index="'+i+'" aria-label="Remove split line '+partLabel+'"')+'</div>' : '';
        const showFund=!row.splitGroup || i===indices.find(j=>rows[j].splitGroup===row.splitGroup);
        if(single)return partHeading+(editableRows.some(l=>l.direction!==row.direction)?'<strong>Money '+(row.direction==='in'?'in':'out')+'</strong>':'')+dating+(row.description && row.description!==d.memo?field('Receipt description',input('description',row.description,i)):'')+(showFund?select('Account / fund','source',i,r.fundIds):'')+select('Category','affected',i,r.entryIds.filter(id=>!row.source||currency(id)===currency(row.source)))+
          field('Amount',amountInput('amount',row.amount,i))+memo+
          (d.multiple && row.fundDate ? '<div class="field fund-date"><span>Fund line date</span>'+button('fund-date',calendarIcon+' '+esc(dateLabel(row.fundDate)),'data-index="'+i+'" data-value="'+esc(row.fundDate)+'" aria-haspopup="dialog"')+'</div>' : '')+
          (row.fundMemo!=null?field('Fund line memo',input('fundMemo',row.fundMemo,i)):'')+
          (row.fundReference!=null?field('Fund reference',input('fundReference',row.fundReference,i)):'')+(row.splitGroup?'':splitButton);
        const label='Account for line '+partLabel, id='phone-account-'+(parentIndex==null?'':parentIndex+'-')+i;
        const controls=row.splitGroup ? '' : splitButton+(indices.length>2?button('remove-line','×','aria-label="Remove line '+labels[i].number+'" data-index="'+i+'"'):'');
        return `<div class="receipt-posting">${partHeading}${dating}<div class="split-line-heading"><label for="${id}">${row.splitGroup?'Account':'Line '+partLabel+' · Account'}</label><div>${controls}</div></div><select id="${id}" aria-label="${label}" data-field="account" data-index="${i}" ${disabled}>${options(accountIds(),row.account)}</select><div class="grid">${field('Debit',amountInput('debit',row.debit,i))}${field('Credit',amountInput('credit',row.credit,i))}</div>${memo}</div>`;
      }
      const receipt=(indices,k)=>{
        const i=indices[0],indexAttr='data-index="'+i+'"';
        const content=indices.map(j=>{
          const group=rows[j].splitGroup;
          if (!group) return line(j,indices);
          const parts=indices.filter(n=>rows[n].splitGroup===group);
          if(j!==parts[0])return '';
          const reference=d.multiple?dateReference(j,rows[j]):field('Receipt reference',input('reference',rows[j].reference??d.reference,j));
          const limit=parts.length>=maxReceiptParts;
          const add=button('split-receipt','+ Add split line','data-index="'+j+'" '+(limit?'disabled':''));
          return '<section class="split-receipt" data-split-number="'+labels[j].number+'"><header><h2>Line '+labels[j].number+' · Split receipt</h2><small>'+parts.length+' / '+maxReceiptParts+' parts</small></header>'+
            reference+parts.map(n=>line(n,indices)).join('')+add+'</section>';
        }).join('');
        if(parentIndex!=null)return content+button('add-line','+ Add line',indexAttr);
        return `<section class="receipt-card" data-receipt-card="${k}">${cards.length>1?`<header><h2>Receipt ${k+1}</h2>${button('remove-receipt','Remove',indexAttr+' aria-label="Remove receipt '+(k+1)+'"')}</header>`:''}${content}${single?'':button('add-line','+ Add line',indexAttr)}${cards.length>1?`<div class="receipt-balance" data-card-balance="${k}"></div>`:''}</section>`;
      };
      return cards.map(receipt).join('');
    }
    return `<form id="postForm" class="receipt-editor"><header class="receipt-heading"><h1>${d.editIds?.length?'Edit Entry':'Post Entry'}</h1>${switcher}</header>${direction}${field('Description',input('memo',d.memo))}${d.multiple?'':dateReference()}${renderCards(rows,single,cards)}${button('add-receipt','+ Add receipt')}${!single&&cards.length>1?'<button type="button" class="btn" data-action="combine-payment" hidden>Use one petty-cash credit for these receipts</button>':''}<span id="entryValidation" class="receipt-validation"></span><div class="receipt-footer"><output id="liveReceiptBalance" aria-live="polite" aria-atomic="true"></output><div class="actions">${button('clear-draft','Clear')}<button type="submit" class="btn primary" ${disabled}>${S.saving?'Saving…':navigator.onLine?(single?'Save Entry':'Post Entry'):'Save on device'}</button></div></div></form>`;
  }
  function receiptHeading(group) {
    const first=group.lines[0], saved=first.editor_snapshot1437;
    const general=String(saved?.memo || '').trim();
    if (saved?.mode==='double' && !saved.receiptEditor341 && rules().entryMode!=='cashbook' && general) return general;
    const memos=new Set();
    for(const line of group.lines){
      const memo=String(line.memo || '').trim();
      if(memo && memo!==general)memos.add(memo);
    }
    return [...memos].join(' · ') || general || cleanName(first.account_id);
  }
  function savedJournalAccount(label){
    const code=String(label||'').split(/\s+[—–-]\s+/)[0];
    return accounts().find(a=>a.id===label||a.code===code);
  }
  function currentJournalSides(line){
    const incoming=line.direction==='in',cash=line.fund_account_id,other=line.account_id;
    if(line.entry_kind==='collection'&&cash===other)return [['Reported collection',cash]];
    return [['Debit',incoming?cash:other],['Credit',incoming?other:cash]];
  }
  function receiptDetails(group) {
    const first=group.lines[0],saved=first.editor_snapshot1437;
    const active=S.page==='entries', snapshot=active?StaffJournalView.validSnapshot(group.lines):saved;
    const number=v=>Number(String(v||0).replaceAll(',',''));
    if(snapshot?.mode==='double'&&snapshot.rows?.length&&(active||snapshot.receiptEditor341&&snapshot.components1437?.length===group.lines.length)){
      const seen=new Set();
      return snapshot.rows.filter(row=>row.account&&(!active||snapshot.allocatedReceipt||!snapshot.multiple||row.date===first.transaction_date)).map(row=>{
        const credit=Object.entries(row.credits||{}).find(([,amount])=>number(amount)>0);
        const side=credit?'Credit':'Debit',currencyCode=credit?.[0]||savedJournalAccount(row.account)?.currency||Object.keys(row.credits||{})[0];
        const firstPart=row.splitGroup && !seen.has(row.splitGroup);
        if(row.splitGroup)seen.add(row.splitGroup);
        const ref=row.reference??saved.reference;
        const groupHeader=firstPart?'<strong>Split receipt'+(ref?' · '+esc(ref):'')+'</strong>':'';
        return groupHeader+'<p'+(row.splitGroup?' class="split-receipt-part"':'')+'><strong>'+(row.splitGroup?esc(row.splitLabel)+' · ':'')+side+' · '+esc(money(number(credit?credit[1]:row.dr),currencyCode))+'</strong><br>'+
          esc(row.account)+(saved.allocatedReceipt&&row.date?'<br>'+esc(dateLabel(row.date)):'')+(row.enteredAmount?'<br>Original line amount · '+esc(money(row.enteredAmount,currencyCode)):'')+(row.memo?'<br>'+esc(row.memo):'')+(!row.splitGroup&&row.reference?'<br>Reference · '+esc(row.reference):'')+'</p>';
      }).join('')+(first.reference&&!saved.splitByLine&&!saved.rows.some(r=>r.reference!=null)?'<p>Reference · '+esc(first.reference)+'</p>':'');
    }
    if(active&&saved?.mode==='double'){
      return group.lines.map(l=>{
        return currentJournalSides(l).map(([label,id])=>`<p><strong>${label} · ${esc(money(l.amount,l.currency_code||currency(l.fund_account_id)))}</strong><br>${accountTitle(id)}${l.memo?'<br>'+esc(l.memo):''}${l.reference?'<br>Reference · '+esc(l.reference):''}</p>`).join('');
      }).join('');
    }
    return group.lines.map(l=>`<p><strong>${(rules().entryMode==='cashbook'&&S.page==='entries'&&l.fund_account_id!==S.cashbookFund240?l.direction!=='in':l.direction==='in')?'Money In':'Money Out'} · ${esc(money(l.amount,l.currency_code||currency(l.fund_account_id)))}</strong><br>${accountTitle(l.fund_account_id)}<br>${l.direction==='out'?accountTitle(l.account_id)+'<br>':''}${saved?.receiptEditor341&&l.memo===saved.memo?'':esc(l.memo)}${l.reference?'<br>Reference: '+esc(l.reference):''}</p>`).join('');
  }
  window.PhoneCashbook240=id=>{if(rules().fundIds.includes(id)){S.cashbookFund240=id;render();}};
  function entries(){
    const groups=groupEntries(),pending=S.page==='history'?[]:queue();
    const visibleGroups=groups.map(group=>({group,line:group.lines[0]}));
    const incomplete=pending.filter(q=>!groups.some(g=>g.lines.some(l=>l.editor_group1437?.startsWith(q.key+':'))));
    const pendingEdits=new Map(incomplete.flatMap(q=>(q.params?.p_edit_ids||[]).map(id=>[id,q])));
    const displayed=new Set();
    const timeline=visibleGroups.flatMap(item=>{
      const q=item.group.lines.map(l=>pendingEdits.get(l.id)).find(Boolean);
      if(!q)return [item];
      if(displayed.has(q))return [];
      displayed.add(q);
      return [{q,line:item.line}];
    });
    for(const q of incomplete){
      if(displayed.has(q))continue;
      const items=q.params?.p_items||[],cashbook=rules().entryMode==='cashbook';
      const relevant=cashbook?items.filter(l=>l.fund===S.cashbookFund240||l.account===S.cashbookFund240):items;
      if(cashbook&&items.length&&!relevant.length)continue;
      timeline.push({q,line:{transaction_date:relevant[0]?.date||q.draft.date}});
    }
    return '<h1>'+ (rules().entryMode==='cashbook'&&S.page==='entries'?'Active Cashbook':'Entries')+'</h1>'+ (rules().entryMode==='cashbook'&&S.page==='entries'?'<label>Account<select data-cashbook-fund240 onchange="PhoneCashbook240(this.value)">'+rules().fundIds.map(id=>'<option value="'+esc(id)+'" '+(id===S.cashbookFund240?'selected':'')+'>'+esc(cleanName(id))+'</option>').join('')+'</select></label>':'')+'<nav class=entry-tabs212 aria-label="Entry views"><button type=button data-page=entries aria-current="'+(S.page==='entries'?'page':'false')+'">Current</button><button type=button data-page=history aria-current="'+(S.page==='history'?'page':'false')+'">History</button></nav>'+(S.page==='entries'?action('sort-entry-id','Entry ID '+(S.entryAscending?'↑':'↓'),'aria-label="Sort by Entry ID, '+(S.entryAscending?'highest':'lowest')+' first"'):'')+returnedReview14348()+(S.page==='history'?monthControl()+'<input id=historySearch14359 type=search placeholder="Search this month" aria-label="Search selected month"><p class=history-summary14359>'+groups.length+' entries · '+new Set(groups.map(g=>g.batch.id)).size+' reports</p>':'')+timeline.slice(0,S.limit).map(({q,group:g,line})=>{if(q)return `<section class="card queue-item"><div class="row"><strong>${line.workspace_entry_no?esc(line.workspace_entry_no)+' · ':''}Saved on this device</strong><span class="status">${q.status==='uncertain'?'Needs confirmation':q.status==='blocked'?'Needs attention':'Pending sync'}</span></div><p>${esc(dateLabel(line.transaction_date))} · ${esc(q.draft.memo)}</p><p class="muted">${esc(q.message||'Saved entries sync automatically when connected. Submission is available after all entries are confirmed.')}</p></section>`;const first=g.lines[0],receiptID=text=>`<button type="button" class="phone-receipt-id" data-scan-line208="${esc(first.id)}" aria-label="Open receipts for ${esc(text)}">${esc(text)}</button>`,canEdit=S.page==='entries'&&editable14348(g.batch)&&permission('sub-users-workspace','edit'),amounts=new Map();for(const l of g.lines){if(S.page==='entries'&&rules().entryMode==='cashbook'&&l.fund_account_id!==S.cashbookFund240&&l.account_id!==S.cashbookFund240)continue;const c=l.currency_code||currency(l.fund_account_id);amounts.set(c,(amounts.get(c)||0)+Number(l.amount));}return `<details class="entry" data-group="${esc(first.id)}" data-batch-description="${esc(first.editor_snapshot1437?.memo||'')}"><summary class="entry-heading"><span class="entry-copy"><small>${first.editor_snapshot1437?.splitByLine?'Split receipt · ':''}${S.page==='entries'&&first.workspace_entry_no?receiptID(first.workspace_entry_no)+' · ':''}${esc(dateLabel(first.transaction_date))}${S.page==='history'&&first.workspace_entry_no?' · '+receiptID(window.submissionHistoryIds.entry(first)):''}</small><b>${esc(receiptHeading(g))}</b></span><span class="entry-value"><span class="amount">${[...amounts].map(([c,n])=>esc(money(n,c))).join(' · ')}</span><span class="status ${esc(g.batch.status)}">${esc(g.batch.status)}</span></span><span class="entry-chevron" aria-hidden="true">⌄</span></summary><div class="entry-body">${receiptDetails(g)}<button type="button" class="scan-support-link208" data-scan-line208="${esc(first.id)}">Documents</button>${S.page==='history'?submissionReconciliation14345.summary(g.batch):''}${g.batch.return_note?'<p>Review note: '+esc(g.batch.return_note)+'</p>':''}${canEdit?`<div class="actions no-print">${action('edit','Edit',`data-entry-line="${esc(first.id)}"`)}${permission('sub-users-workspace','void')?action('void','Void',`data-entry-line="${esc(first.id)}"`):''}</div>`:''}</div></details>`;}).join('')+(timeline.length>S.limit?action('more','Show more'):'')+(!timeline.length?empty(S.data.months?.[S.month]?'No saved entries in this period.':'This period has not downloaded yet.'):'')+commonActions();}
  function render(force=true) {
    paintConnection();if(!S.owner)return;
    if(S.area!=='users')return;
    if(!permission('sub-users-workspace')){$('workspace').innerHTML=empty(S.error||'Checking your account access…')+action('refresh','Retry loading','',true)+action('signout','Sign out');return;}
    if(!force && S.page==='post')return;
    const previousLedger=$('workspace').querySelector('[data-phone-ledger]');
    const content={
      home,
      accounts:()=>'<h1>My accounts</h1><section class="card" data-standing379></section>'+otherAssignedFunds()+'<button type="button" class="btn" data-go="ledger">View ledger</button>',
      ledger:()=>'<h1>My ledger</h1><section class="card" data-phone-ledger><label>Ledger account<select aria-label="Ledger account"></select></label><label>Period<input type="month" aria-label="Ledger month"></label><button type="button" class="btn">Refresh ledger</button><div data-ledger-result role="status"></div></section>',
      post,entries,history:entries
    };
    $('workspace').innerHTML=content[S.page]();phoneStanding();mountPhoneLedger(previousLedger);
    const m=$('month');if(m)m.onchange=()=>{if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(m.value))return;S.month=m.value;S.limit=30;rememberLocation();void persist(S.owner,{month:S.month});render();void loadMonth();};
    const search=$('historySearch14359');if(search)search.oninput=()=>{const q=search.value.trim().toLowerCase();$('workspace').querySelectorAll('details.entry').forEach(row=>row.hidden=!!q&&!row.textContent.toLowerCase().includes(q)&&!row.dataset.batchDescription.toLowerCase().includes(q))};
    const form=$('postForm');if(form){form.addEventListener('beforeinput',skipGroupingComma);form.addEventListener('compositionend',captureDraft);form.addEventListener('input',captureDraft);form.addEventListener('change',captureDraft);form.onsubmit=e=>{e.preventDefault();void saveEntry();};updateValidation();}
  }
  function showScanUnavailable(){
    if(!S.owner || S.owner!==S.actor || !permission('sub-users-workspace'))return;
    $('accountMenu').hidden=true;
    notice('Feature unavailable. Coming soon.');
  }
  function navigate(page){if(!pages.includes(page)||!S.owner||!permission('sub-users-workspace'))return;if(S.page==='post')saveMirror();S.page=page;rememberLocation();$('accountMenu').hidden=true;touch();void persist(S.owner,{page}).catch(()=>{});render();}
  function fieldRows(draft, field) {
    const parent = field.closest('[data-journal-parent]');
    if (parent) return draft.single[Number(parent.dataset.journalParent)].journalLines;
    return draft.mode === 'double' ? draft.lines : draft.single;
  }
  // Mobile keyboards and autofill can commit a visible value without an input event.
  function readPhoneForm() {
    const draft=S.draft,form=$('postForm');
    if(!draft||!form)return;
    const rows=draft.mode==='double'?draft.lines:draft.single;
    for(const field of form.querySelectorAll('[data-field]')) {
      const target=field.dataset.index===undefined?draft:fieldRows(draft,field)[Number(field.dataset.index)];
      if (!target) continue;
      const key = field.dataset.field;
      if (key === 'reference' && target !== draft && target.reference == null && field.value === draft.reference) continue;
      // A previously assigned account can be absent from today's picker.
      if (field.tagName === 'SELECT' && !field.value && target[key] && !Array.from(field.options).some(o => o.value === target[key])) continue;
      target[key] = field.inputMode === 'decimal' ? field.value.replaceAll(',','') : field.value;
    }
    // The split panel exposes one receipt reference and one Cashbook fund.
    for (const group of [rows,...rows.filter(r=>r.journalLines).map(r=>r.journalLines)]) {
      const shared=new Map();
      for(const row of group){
        if(!row.splitGroup)continue;
        if(!shared.has(row.splitGroup)){shared.set(row.splitGroup,row);continue;}
        const first=shared.get(row.splitGroup);
        if(first.reference==null)delete row.reference;else row.reference=first.reference;
        if(draft.mode==='single' && group===rows)row.source=first.source;
      }
    }
  }
  function skipGroupingComma(e) {
    const n=e.target;
    if(n.inputMode!=='decimal'||e.isComposing||n.selectionStart!==n.selectionEnd)return;
    const at=n.selectionStart;
    // Delete the adjacent digit even when the caret touches an inserted comma.
    if(e.inputType==='deleteContentBackward' && n.value[at-1]===',')n.setSelectionRange(at-2,at);
    if(e.inputType==='deleteContentForward' && n.value[at]===',')n.setSelectionRange(at,at+2);
  }
  function formatPhoneAmount(field,composing) {
    const display=field.nextElementSibling;
    const grouped=Receipt245.groupAmount(field.value);
    // Rewriting an active IME value ends its replacement range. Paint the
    // grouped text in place until the keyboard commits its original digits.
    const preview=composing && grouped!==field.value;
    display.hidden=!preview;
    field.classList.toggle('composing-amount',preview);
    if(!preview){if(!composing)Receipt245.formatAmount(field);return;}
    const offset=field.value.slice(0,field.selectionEnd ?? field.value.length).replaceAll(',','').length;
    let at=0,digits=0;
    while(at<grouped.length && digits<offset){if(grouped[at++]!==',')digits++;}
    const caret=document.createElement('i');
    display.replaceChildren(grouped.slice(0,at),caret,grouped.slice(at));
    display.scrollLeft=Math.max(0,caret.offsetLeft-display.clientWidth+2);
  }
  function captureDraft(e){
    const n=e.target;
    if(!n.dataset.field||S.saving)return;
    if(n.inputMode==='decimal')formatPhoneAmount(n,e.isComposing);
    const key=n.dataset.field,d=S.draft,rows=fieldRows(d,n);
    if(n.dataset.index===undefined){
      d[key]=n.value;
      if(key==='reference')for(const field of $('postForm').querySelectorAll('[data-field=reference][data-index]')){
        if(fieldRows(d,field)[Number(field.dataset.index)].reference==null)field.value=n.value;
      }
    }
    else {
      const index=Number(n.dataset.index),previous=rows[index][key];
      rows[index][key]=n.value;
      if(key==='source'&&previous!==n.value){
        const ids=rules().entryIds.filter(id=>!n.value||currency(id)===currency(n.value));
        rows.forEach((row,i)=>{
          if(i!==index && !(rows[index].splitGroup && row.splitGroup===rows[index].splitGroup))return;
          row.source=n.value;
          if(!ids.includes(row.affected))row.affected='';
          const picker=$('postForm').querySelector('[data-field=affected][data-index="'+i+'"]');
          if(picker)picker.innerHTML=options(ids,row.affected);
        });
      }
    }
    readPhoneForm();saveDraftLater();updateValidation(n.dataset.index===undefined?undefined:Number(n.dataset.index));
  }
  function updateValidation(editedIndex){
    if(!$('entryValidation')||!S.draft)return;
    const d=S.draft, single=d.mode==='single',rows=single?d.single:d.lines;
    const totals=new Map(),journalTotals=new Map(),problems=[],cardLabels=[];
    const cards=receiptCards(d);
    cards.forEach((indices,k)=>{
      const journalLines = single && rows[indices[0]].journalLines;
      const cash = single && !journalLines;
      const cardRows = journalLines || indices.map(i=>rows[i]);
      const active = cash ? cardRows.filter(l=>cashbookLineEntered(l,rules().fundIds)) : cardRows.filter(journalLineEntered);
      if (!active.length && cards.length>1) {
        const box=$('postForm').querySelector('[data-card-balance="'+k+'"]');
        if(box){box.textContent='';box.dataset.state='neutral';}
        return;
      }
      const sums=new Map();let invalid=false,started=false;
      const shared = !cash && sharedReceiptPayment({...d,mode:'double'}, active);
      for(const row of active){
        const c=currency(cash?row.source:row.account);
        const raw=cash?[row.amount]:[row.debit,row.credit];
        const values=raw.map(value=>Number(String(value??'').replaceAll(',','')));
        if(!raw.some(value=>String(value??'').trim()))continue;
        started=true;
        if(!c){invalid=true;continue;}
        if(values.some(n=>!Number.isFinite(n)||n<0||!Number.isSafeInteger(Math.round(n*100))||Math.abs(n*100-Math.round(n*100))>0.000001)||!cash&&values.every(n=>n>0)){invalid=true;continue;}
        const [a,b]=values.map(n=>Math.round(n*100));
        const date=d.multiple&&!cash&&!shared?cardDate(d,row):'',key=date+'/'+c;
        const sum=sums.get(key)||{date,c,debit:0,credit:0};
        sum.debit+=a;sum.credit+=b||0;sums.set(key,sum);
        if(!cash){
          const journal=journalTotals.get(c)||{debit:0,credit:0};
          journal.debit+=a;journal.credit+=b||0;journalTotals.set(c,journal);
        }
        if(cash&&c)totals.set(c,(totals.get(c)||0)+a);
      }
      let label=cash?'Enter an amount':'Enter debits and credits',state='neutral';
      if(invalid){label='Check the account and amounts';state='pending';}
      else if(started&&sums.size){
        const lines=[];state='balanced';
        for(const {date,c,debit,credit} of sums.values()){
          if(cash){lines.push(c?money(debit/100,c):'Choose a fund account');continue;}
          const diff=debit-credit;
          const message=diff?'Add '+money(Math.abs(diff)/100,c)+(diff>0?' credit':' debit'):!c?'Choose an account':debit?'Balanced':'Enter an amount';
          if(diff||!debit||!c)state='pending';
          lines.push((date&&sums.size>1?dateLabel(date)+' · ':'')+'Debit '+money(debit/100,c)+' · Credit '+money(credit/100,c)+' · '+message);
        }
        label=lines.join(' / ');
      }
      cardLabels.push(label);
      const box=$('postForm').querySelector('[data-card-balance="'+k+'"]');
      if(box){box.textContent=label;box.dataset.state=state;}
      if(!cash&&state!=='balanced')problems.push({priority:indices.includes(editedIndex)?0:started?1:2,text:(cards.length>1?'Receipt '+(k+1)+' · ':'')+label});
    });
    const combine=$('postForm').querySelector('[data-action="combine-payment"]');
    const combined=combine && combinedPayment(d,cards);
    if(combine)combine.hidden=!combined;
    const validation=$('entryValidation'), alert=$('notice');
    let errorText='', allocated=false;
    try {
      const {items,snapshot}=preparePhoneEntry(d);
      allocated=snapshot.allocatedReceipt || snapshot.receiptCards341?.some(card=>card.allocatedReceipt);
      validation.textContent=items.length+' complete '+(items.length===1?'entry':'entries');
    } catch(error){errorText=error.message;validation.textContent=errorText;}
    const summary=$('liveReceiptBalance');
    const message=combined?StaffEntry14225.balanceMessage(combined.plan.currency,combined.plan.totalCents/100,combined.plan.totalCents/100)+' overall · Check individual receipts or use one shared credit.':single?(totals.size?'Receipt total · '+[...totals].map(([c,n])=>money(n/100,c)).join(' / '):'Receipt total —'):
      (problems.sort((a,b)=>a.priority-b.priority)[0]?.text|| (cards.length===1?cardLabels[0]:'All '+cardLabels.length+' receipts balanced'));
    const overall=!single && cards.length>1 && !combined && journalTotals.size ?
      'Journal '+[...journalTotals].map(([c,t])=>'DR '+money(t.debit/100,c)+' / CR '+money(t.credit/100,c)).join(' · ')+' · ' : '';
    const retainedCount=single ? rows.filter(row=>row.journalLines).length : 0;
    const summaryText=retainedCount ? (problems[0]?.text || (cards.length===1 ? cardLabels[0] : cardLabels.join(' / '))) : overall+message;
    const text=allocated ? [...journalTotals].map(([c,t])=>StaffEntry14225.balanceMessage(c,t.debit/100,t.credit/100)).join(' / ') : summaryText;
    if(allocated)for(const box of $('postForm').querySelectorAll('[data-card-balance][data-state=pending]')){
      box.textContent='Balanced in the full journal';box.dataset.state='balanced';
    }
    if(summary.textContent!==text)summary.textContent=text;
    summary.dataset.state=allocated?'balanced':problems.length?'pending':single?'neutral':'balanced';
    if(alert.dataset.entryValidation) {
      if(!errorText)notice();
      else if(alert.querySelector('span')?.textContent!==errorText)notice(errorText,true,true);
    }
  }
  let pendingDialog14370=null;
  function phoneDialog14370(draw,read){
    if(pendingDialog14370)pendingDialog14370(false);
    const dialog=$('dialog');dialog.onclose=null;dialog.close();$('dialogBody').onchange=null;
    return new Promise(resolve=>{
      const finish=value=>{if(pendingDialog14370!==finish)return;pendingDialog14370=null;dialog.onclose=null;$('dialogBody').onchange=null;resolve(value)};
      pendingDialog14370=finish;
      try{draw();dialog.returnValue='cancel';dialog.onclose=()=>{if(!dialog.open)finish(dialog.returnValue==='yes'?read():false)};dialog.showModal();}
      catch(error){pendingDialog14370=null;dialog.onclose=null;$('dialogBody').onchange=null;throw error;}
    });
  }
  function confirmDialog(title,text,label='Continue',input=false){return phoneDialog14370(()=>{$('dialogBody').innerHTML='<h2>'+esc(title)+'</h2><p>'+esc(text)+'</p>'+(input?'<label>Reason<textarea id="dialogReason" required></textarea></label>':'');$('dialogButtons').innerHTML='<button class="btn" value="cancel">Cancel</button><button class="btn primary" value="yes">'+esc(label)+'</button>';},()=>input?$('dialogReason').value.trim():true);}
  function chooseReportTypes14294(types,batches){return phoneDialog14370(()=>{
    const options=batches.map(j=>'<option value="'+esc(j.id)+'">'+esc(String(j.period_start).slice(0,7))+' · '+j.lineCount+' saved lines</option>').join('');
    $('dialogBody').innerHTML='<h2>Submit for review</h2><label>Reporting period<select id="phoneSubmitPeriod143570">'+options+'</select></label>'+submissionReconciliation14345.types(types,'phoneReportTypes14346');
    $('dialogButtons').innerHTML='<button class="btn" value="cancel">Cancel</button><button class="btn primary" value="yes" disabled>Submit</button>';
    const submit=$('dialogButtons').querySelector('[value=yes]');submissionReconciliation14345.bindTypes($('dialogBody'));
    $('dialogBody').onchange=()=>{submit.disabled=!$('dialogBody').querySelector('input:checked')};
  },()=>{const chosen=[...$('dialogBody').querySelectorAll('input:checked')].map(n=>n.value),id=$('phoneSubmitPeriod143570').value;return chosen.length&&batches.some(j=>j.id===id)?{id,types:chosen}:false});}

  async function openReceipt245(){
    if(!isAdmin()||S.saving||S.submitting)return;
    const actor=S.actor,epoch=S.epoch,check=()=>{if(!isAdmin()||actor!==S.actor||epoch!==S.epoch)throw fail('Administrator access changed. Reopen Receipts.');};
    saveMirror();$('accountMenu').hidden=true;
    await Receipt245.script('scripts/receipt-phone245.js?v=143.547',()=>window.ReceiptPhone245);check();
    await ReceiptPhone245.open({check,today,rpc,
      getDraft:async()=>(await record(actor)).receiptDraft245,
      saveDraft:draft=>{check();return persist(actor,{receiptDraft245:draft})},
      getPending:async()=>(await record(actor)).receiptPending245,
      savePending:request=>{check();return persist(actor,{receiptPending245:request})},
      list:async()=>(await http('vouchers14299',{'data->>documentType':'eq.receipt',select:'id,number,voucher_date,kind,status,version',order:'created_at.desc',limit:'100'})).data
    });
  }
  async function saveEntry(){
    if(S.saving||!permission('sub-users-workspace','edit'))return;
    readPhoneForm();
    let prepared;
    const draft=structuredClone(S.draft);
    try{
      prepared=preparePhoneEntry(draft);
    }
    catch(error){saveDraftLater();updateValidation();notice(error.message,true,true);return;}
    if($('notice').dataset.entryValidation)notice();
    const owner=S.owner,epoch=S.epoch;let savedOnDevice=false;S.saving=true;
    for(const input of $('postForm')?.querySelectorAll('input,select,textarea,button')||[])input.disabled=true;
    try{
      // The staff save RPC retains existing edit IDs and assigns new client
      // keys using their one-based position in this full save request.
      let offset=0;
      for(const card of prepared.snapshot.receiptCards341 || [prepared.snapshot]){
        if(card.splitParts){
          card.splitByLine={};
          for(const [index,part] of Object.entries(card.splitParts)){
            const position=offset+Number(index);
            card.splitByLine[draft.editIds?.[position] || draft.requestKey+':'+(position+1)]=part;
          }
          delete card.splitParts;
        }
        offset+=card.components1437.length;
      }
      prepared.snapshot.correction_journal14347=draft.correction_journal14347||null;
      const item={owner,key:draft.requestKey,draft,params:{p_owner:owner,p_key:draft.requestKey,p_items:prepared.items,p_snapshot:prepared.snapshot,p_edit_ids:draft.editIds||[]},status:'pending',createdAt:Date.now()};
      clearTimeout(draftTimer);saveMirror();
      const stored=await record(owner,old=>{const all=old.queue||[];const previous=all.find(q=>q.key===item.key);if(previous&&JSON.stringify(previous.params)!==JSON.stringify(item.params))throw fail('This save reference is already in use. Sync the pending entry before making another change.');return {...old,queue:previous?all:[...all,item],draft:null};});
      if(!current(owner,epoch))return;savedOnDevice=true;S.data=stored;S.draft=blankDraft();saveMirror();S.saving=false;notice('Entry saved on this device.');render();
      if(navigator.onLine)void sync({automatic:true});
    }catch(e){if(current(owner,epoch))notice(e.message,true);}
    finally{if(!savedOnDevice&&current(owner,epoch)){S.saving=false;paintConnection();if(S.page==='post')render();}}
  }
  async function updateQueue(owner,keyValue,patch,remove=false){return record(owner,old=>({...old,queue:(old.queue||[]).flatMap(q=>q.key!==keyValue?[q]:remove?[]:[{...q,...patch}])}));}
  let phoneSend=Promise.resolve();
  function sync({automatic=false}={}){
    const owner=S.owner,epoch=S.epoch;
    const task=phoneSend.catch(()=>{}).then(()=>current(owner,epoch)&&sendEntries(automatic));
    phoneSend=task;return task;
  }
  async function sendEntries(automatic){
    if(S.syncing||!S.owner)return;if(!navigator.onLine){notice('You are offline. Your device entries are kept.');return;}
    const owner=S.owner,epoch=S.epoch;S.syncing=true;paintConnection();
    const run=async()=>{
      try{
        if(!current(owner,epoch))return;
        const pending=await record(owner);if(!current(owner,epoch))return;
        if(automatic&&!pending.queue?.some(q=>['pending','uncertain'].includes(q.status)))return;
        await access();if(!current(owner,epoch))return;if(!permission('sub-users-workspace','edit'))throw fail('Posting is no longer enabled for this account.');
        const stored=await record(owner);if(!current(owner,epoch))return;S.data.queue=stored.queue||[];
        const blockedEdits=new Set(),problems=[];
        for(const q of queue().filter(q=>q.status!=='confirmed')){
          if(!current(owner,epoch))return;
          const editIds=q.params.p_edit_ids||[];
          if((automatic&&q.status==='blocked')||editIds.some(id=>blockedEdits.has(id))){
            for(const id of editIds)blockedEdits.add(id);
            continue;
          }
          let validating=true;
          try{
            if(q.params.p_owner!==owner||q.owner!==owner)throw fail('This entry belongs to a different account.');
            if(q.legacy){for(const date of new Set(q.params.p_items.map(l=>l.date))){const draft=payloadDraft({...q.params,p_items:q.params.p_items.filter(l=>l.date===date)});StaffEntry14225.prepare(draft,accounts(),rules());}}else if(q.params.p_snapshot.receiptEditor341||q.params.p_snapshot.receiptCards341||q.params.p_snapshot.sharedFundCredit)preparePhoneEntry(q.draft);else StaffEntry14225.prepare(q.draft,accounts(),rules());
            validating=false;
            const response=await rpc('save_staff_editor1437',q.params);
            if(!Array.isArray(response?.line_ids)||response.line_ids.length!==q.params.p_items.length||response.line_ids.some(id=>!id)||new Set(response.line_ids).size!==response.line_ids.length)throw fail('The complete save was not confirmed. Retry with the same reference.','INVALID_RESPONSE');
            const next=await updateQueue(owner,q.key,{status:'confirmed',receipt:response},false);clearLegacy(q);if(current(owner,epoch))S.data.queue=next.queue;
          }catch(e){
            if(!current(owner,epoch))return;
            if(denied(e))throw e;
            const uncertain=!validating&&ambiguous(e);
            const next=await updateQueue(owner,q.key,{status:uncertain?'uncertain':'blocked',message:e.message});
            if(!current(owner,epoch))return;S.data.queue=next.queue;
            if(uncertain)throw e;
            for(const id of editIds)blockedEdits.add(id);
            problems.push((q.draft?.memo||q.key)+' · '+e.message);
          }
        }
        if(current(owner,epoch)){S.online=true;if(!queue().some(q=>q.status!=='confirmed'))notice('All device entries were confirmed.');await Promise.all([refresh(),window.WorkingStanding379?.refresh()]);if(current(owner,epoch)&&problems.length)notice('Needs attention: '+problems.join(' / '),true);}
      }catch(e){if(!current(owner,epoch))return;if(denied(e))await revoke(e);else{S.online=false;notice('Pending entries are kept with their original save references. '+e.message,true);}}
    };
    try{if(navigator.locks)await navigator.locks.request('ojm-phone-sync:'+key(owner),{},run);else await run();}
    finally{if(current(owner,epoch)){S.syncing=false;paintConnection();if(S.page!=='post')render();}}
  }
  async function chooseReconciliation14345(batch){const owner=S.owner,epoch=S.epoch;const c=await rpc('submission_context14345',{p_journal:batch.id});if(!current(owner,epoch))return false;return new Promise(resolve=>{const dialog=$('dialog');dialog.close();$('dialogBody').innerHTML='<h2>Confirm remaining funds</h2>'+submissionReconciliation14345.fields(c);$('dialogButtons').innerHTML='<button class="btn" value="cancel">Cancel</button><button class="btn primary" value="yes" disabled>Submit</button>';submissionReconciliation14345.bind($('dialogBody'),$('dialogButtons').querySelector('[value=yes]'));dialog.onclose=()=>{if(dialog.returnValue!=='yes'){resolve(false);return;}try{resolve({context:c,actuals:submissionReconciliation14345.answers($('dialogBody'))})}catch(e){notice(e.message,true);resolve(false)}};dialog.returnValue='cancel';dialog.showModal()})}
  async function submit(){if(S.submitting)return;const owner=S.owner,epoch=S.epoch;S.submitting=true;render(S.page!=='post');try{return await submitPeriod();}finally{if(current(owner,epoch)){S.submitting=false;render(S.page!=='post');}}}
  // Current Entries spans all open reports; the History/Home month is only a viewing filter.
  function submissionCandidates(){
    return headers().filter(j=>editable14348(j)).map(j=>({
      ...j,lineCount:(S.data.months?.[String(j.period_start).slice(0,7)]?.lines||[])
        .filter(l=>l.staff_journal_id===j.id&&!l.voided_at&&l.status!=='voided'&&!l.journal_entry_id).length
    })).filter(j=>j.lineCount>0).sort((a,b)=>String(b.period_start).localeCompare(String(a.period_start))||String(a.id).localeCompare(String(b.id)));
  }
  async function submitPeriod(){
    if(!permission('sub-users-workspace','edit')){notice('Submission is not enabled for this account.',true);return;}
    if(queue().length||S.syncing||S.saving||draftFilled()){notice('Save or clear your current draft, then sync all device entries before submitting.',true);return;}
    if(!navigator.onLine){notice('Reconnect before submitting. Your entries remain saved on this device.',true);return;}
    const owner=S.owner,epoch=S.epoch;await refresh();if(!current(owner,epoch)||!S.online)return;
    const candidates=submissionCandidates();
    if(!candidates.length){notice('There are no unsubmitted saved entries ready for review.');return;}
    try{
    const available=(await http('report_types14253',{select:'id,name,active',active:'eq.true',order:'name.asc'})).data||[];
    if(!current(owner,epoch))return;
    if(!available.length){notice('Ask the administrator to add an active report type.',true);return;}
    const selection=await chooseReportTypes14294(available,candidates);if(!selection)return;
    if(!current(owner,epoch)||draftFilled())return;
    const batch=submissionCandidates().find(j=>j.id===selection.id);
    if(!batch){notice('This report is no longer available for submission. Refresh your entries.',true);return;}
    const month=String(batch.period_start).slice(0,7),chosen=selection.types;
    const alreadyPending=await record(owner);if(!current(owner,epoch))return;if((alreadyPending.queue||[]).length){notice('Another tab has pending entries. Sync them before submitting.',true);return;}
      await access();if(!current(owner,epoch))return;
      {
        const review=await chooseReconciliation14345(batch);if(!review||!current(owner,epoch))return;
        const latest=await record(owner);if(!current(owner,epoch))return;
        if((latest.queue||[]).length||draftFilled()){notice('Save and sync pending entries before submitting.',true);return;}
        const pending=await persist(owner,{pendingSubmit:{id:batch.id,month,createdAt:Date.now()}});if(!current(owner,epoch))return;S.data=pending;
        const result=await rpc('submit_reconciled14345',{p_journal:batch.id,p_types:chosen,p_as_of:review.context.asOf,p_fingerprint:review.context.fingerprint,p_actuals:review.actuals});if(!current(owner,epoch))return;if(result?.id!==batch.id||result?.status!=='submitted')throw Error('Submission was not confirmed.');
        reopened14348.delete(correctionKey14348(batch));notice('Submitted for review.');
        const stored=await record(owner,old=>({...old,headers:(old.headers||[]).map(j=>j.id===batch.id?{...j,...result}:j),pendingSubmit:null}));if(!current(owner,epoch))return;S.data=stored;
      }
      notice('Submitted for review.');render();void refresh();void window.WorkingStanding379?.refresh();
    }catch(e){if(!current(owner,epoch))return;if(denied(e))await revoke(e);else{if(!ambiguous(e)){const stored=await persist(owner,{pendingSubmit:null});if(!current(owner,epoch))return;S.data=stored}notice('Submission was not confirmed. Refresh to check its status before retrying. '+e.message,true);render();}}
  }
  async function edit(lineId){const owner=S.owner,epoch=S.epoch;const g=groupEntries().find(g=>g.lines[0].id===lineId);if(!g||!permission('sub-users-workspace','edit')||!editable14348(g.batch))return;
    if(queue().some(q=>q.params.p_edit_ids.some(id=>g.lines.some(l=>l.id===id)))){notice('Sync the pending change to this entry first.',true);return;}
    if(draftFilled()&&!await confirmDialog('Replace the current draft?','Save the current draft first if you need to keep it.','Replace'))return;
    if(!current(owner,epoch))return;
    const first=g.lines[0],saved=first.editor_snapshot1437,r=rules();let d;
    if(StaffJournalView.validSnapshot(g.lines)){
      const date=first.transaction_date, onDate=row=>saved.allocatedReceipt || !saved.multiple||(row.date||saved.date)===date;
      d={...blankDraft(),mode:saved.mode,date,multiple:!!saved.multiple,memo:saved.memo,reference:saved.reference||'',
        single:(saved.single||[]).filter(onDate).map(row=>{const copy={...row};if(copy.description===saved.memo)delete copy.description;return copy;}),
        lines:(saved.rows||[]).filter(onDate).map(l=>({...(l.splitGroup?{splitGroup:l.splitGroup,splitNumber:l.splitNumber,splitLabel:l.splitLabel}:{}),date:l.date||date,...(l.reference==null?{}:{reference:l.reference}),account:savedJournalAccount(l.account)?.id||'',debit:l.dr||'',credit:Object.values(l.credits||{}).find(x=>Number(String(x).replaceAll(',',''))>0)||'',memo:l.memo||''}))};
    }
    else if(saved?.mode==='double'&&g.lines.length>1&&g.lines.every(l=>currentJournalSides(l).length===2)){
      // A corrected component supersedes the original form. Reopen all current sides as one receipt.
      const receipt=crypto.randomUUID();
      d={...blankDraft(),mode:'double',date:first.transaction_date,memo:saved.memo||first.memo,reference:first.reference||'',
        lines:g.lines.flatMap(l=>currentJournalSides(l).map(([side,account])=>({receipt,account,date:l.transaction_date,
          debit:side==='Debit'?String(l.amount):'',credit:side==='Credit'?String(l.amount):'',memo:l.memo||'',reference:l.reference||''})))};
    }
    else d={...blankDraft(),mode:'single',date:first.transaction_date,memo:first.memo,reference:first.reference||'',single:g.lines.map(l=>({direction:l.direction,source:l.fund_account_id,affected:l.direction==='in'&&l.account_id===l.fund_account_id?r.counterpart:l.account_id,amount:String(l.amount),memo:l.memo||''}))};
    d.correction_journal14347=g.batch.status==='returned'?g.batch.id:null;d.editIds=g.lines.map(l=>l.id);S.draft=normalizeDraft(d);if(r.entryMode==='cashbook' && d.mode==='double')changeMode243('single');saveDraftLater();navigate('post');
  }
  async function voidEntry(lineId){const g=groupEntries().find(g=>g.lines[0].id===lineId);if(!g||!permission('sub-users-workspace','void')||!editable14348(g.batch))return;
    if(!navigator.onLine||queue().length){notice('Sync pending entries and reconnect before voiding.',true);return;}
    const owner=S.owner,epoch=S.epoch,reason=await confirmDialog('Void this entry?','All lines in this entry will be voided together.','Void',true);if(!reason||!current(owner,epoch))return;
    try{await access();if(!current(owner,epoch))return;await rpc('void_staff_editor1437',{p_owner:owner,p_ids:g.lines.map(l=>l.id),p_reason:reason});if(!current(owner,epoch))return;notice('Entry voided.');await refresh();}catch(e){if(current(owner,epoch)){if(denied(e))await revoke(e);else notice('The result needs confirmation. Refresh before retrying. '+e.message,true);}}
  }
  // Guard stale controls from earlier cached phone releases. Reports stay in the full tablet/desktop app.
  async function printReport(){notice('Use a tablet, iPad or desktop to print reports.');}
  function connectionDialog(){const dialog=$('dialog');dialog.close();dialog.classList.add('phone-connection14246');$('dialogBody').innerHTML='<h2>Connection & sync</h2><p>Saved entries sync automatically. Unfinished form edits stay on this device until saved.</p><section class="sync-section14246"><h3>Connection</h3><p>'+esc(navigator.onLine?(S.online?'Online':'Limited connection'):'Offline')+'</p></section><section class="sync-section14246"><h3>Website files · v'+esc(VERSION)+'</h3><p>'+esc(S.shellReady?'Downloaded for reopening without connection.':'Still preparing for offline reopening.')+'</p>'+(window.ReceiptNative214?.available?'':'<a href="update.html">Check for app update</a>')+'</section><section class="sync-section14246"><h3>Device entries · '+queue().length+'</h3>'+(queue().map(q=>'<article class="sync-entry14246"><strong>'+esc(q.draft.date+' · '+q.draft.memo)+'</strong><p>'+esc(q.status==='uncertain'?'Needs confirmation':q.status==='blocked'?'Needs attention':'Waiting to sync')+'</p>'+(q.message?'<p>'+esc(q.message)+'</p>':'')+'<small>Reference: '+esc(q.key)+'</small></article>').join('')||'<p>No device entries waiting to sync.</p>')+'</section>';$('dialogButtons').innerHTML='<button class="btn" value="close">Close</button>';const update=$('dialogBody').querySelector('a[href="update.html"]');
    if(update)update.onclick=()=>{const label=update.textContent;update.textContent='Opening update…';window.addEventListener('pageshow',()=>{update.textContent=label;},{once:true});};
    dialog.onclose=()=>dialog.classList.remove('phone-connection14246');dialog.showModal();}
  async function handle(name,index,journalParent){const owner=S.owner,epoch=S.epoch;try{
    if(name==='protocols'){
      if(!S.owner)return;
      $('accountMenu').hidden=true;
      $('avatar').setAttribute('aria-expanded','false');
      return await phoneDialog14370(()=>{
        $('dialogBody').innerHTML='<iframe class="phone-protocol-reader" title="Accounting protocols" src="docs/protocols/index.html"></iframe>';
        $('dialogButtons').innerHTML='<button class="btn" value="cancel">Close protocols</button>';
      },()=>false);
    }
    if(name==='sort-entry-id'){S.entryAscending=!S.entryAscending;render();return;}
    if(name==='issue-receipt')return await openReceipt245();
    if(name==='scan'||name==='scan-settings')return showScanUnavailable();
    if(name==='reopen-correction'){const j=returnedReports()[index];if(j&&permission('sub-users-workspace','edit')){reopened14348.add(correctionKey14348(j));render();}return;}if(name==='tool-back'){S.area='users';window.PhoneTools14242?.close();render();drawUsers();return;}if(name==='reopen')return await boot();if(name==='directory-refresh')return await loadDirectory();if(name==='signout')return await signout();if(name==='refresh'){await Promise.all([refresh(),window.WorkingStanding379?.refresh()]);return;}if(name==='sync')return await sync();if(name==='submit')return await submit();if(name==='print')return await printReport();if(name==='edit')return await edit(index);if(name==='void')return await voidEntry(index);if(name==='more'){S.limit+=30;render();return;}
    if(S.page!=='post'||S.saving||!S.draft)return;
    if(name==='switch-method'){
      readPhoneForm();
      if(!changeMode243(S.draft.mode==='single'?'double':'single'))return;
    }
    const d=S.draft;
    const editor=journalParent==null ? d : {...d, mode:'double', lines:d.single[journalParent].journalLines};
    const single=editor.mode==='single', rows=single?editor.single:editor.lines;
    if(name==='split-receipt'||name==='remove-part'){
      readPhoneForm();
      if (name==='split-receipt') addReceiptPart(editor,index);
      else removeReceiptPart(editor,index);
    }
    if(name==='entry-date'||name==='line-date'||name==='fund-date'){
      const perLine=name==='line-date';
      const chosen=await chooseReceiptDate(name==='fund-date'?rows[index].fundDate:perLine?cardDate(d,rows[index]):d.date,d.multiple);
      if(!chosen||!current(owner,epoch)||S.draft!==d||S.saving)return;
      if(chosen.multiple!==d.multiple){
        identifyReceipts(d);
        d.multiple=chosen.multiple;d.date=chosen.date;
        const datedRows = [...d.lines, ...d.single.flatMap(row=>row.journalLines || [row])];
        for(const row of datedRows){
          if(d.multiple)row.date=d.date;
          else {delete row.date;delete row.fundDate;if(row.reference===d.reference)delete row.reference;}
        }
      }else if(name==='fund-date'){
        rows[index].fundDate=chosen.date;
      }else if(perLine){
        const parent=rows[index];
        for(const row of rows)if(row===parent || parent.splitGroup && row.splitGroup===parent.splitGroup)row.date=chosen.date;
      }
      else d.date=chosen.date;
    }
    if(name==='direction-out'||name==='direction-in'){
      const direction=name.slice(10);
      if(!single||!rules().directions.includes(direction))return;
      for(const row of rows)if(!row.journalLines)row.direction=direction;
    }
    if(name==='combine-payment'){
      const payment=combinedPayment(d,receiptCards(d));
      if(!payment)return;
      const receipt=crypto.randomUUID();
      d.lines=payment.rows.map(line=>({...line,receipt}));
    }
    if(name==='add-receipt'){
      const date=cardDate(d,rows.at(-1)), defaults=blankDraft();
      if(single)rows.push({...defaults.single[0],direction:rows[0]?.direction||defaults.single[0].direction,...(d.multiple?{date}:{})});
      else {const receipt=crypto.randomUUID();rows.push(...defaults.lines.map(row=>({...row,receipt,...(d.multiple?{date}:{})})));}
    }
    if(name==='add-line'&&!single){
      const last=rows.findLastIndex(l=>l.receipt===rows[index].receipt),row=rows[last];
      rows.splice(last+1,0,{...blankDraft().lines[0],receipt:row.receipt,...(d.multiple?{date:cardDate(d,row)}:{})});
    }
    if(name==='remove-receipt'){
      const cards=identifyReceipts(d),indices=cards.find(group=>group.includes(index));
      if(cards.length<=1||!indices)return;
      for(const i of [...indices].reverse())rows.splice(i,1);
    }
    if(name==='remove-line'&&!single){
      const group=receiptCards(editor).find(group=>group.includes(index));
      if(group?.length>2)rows.splice(index,1);
    }
    if(name==='clear-draft'){if(draftFilled()&&!await confirmDialog('Clear the draft?','This only clears the unfinished form. Saved and pending entries are kept.','Clear'))return;if(!current(owner,epoch))return;S.draft=blankDraft();}
    saveDraftLater();render();
  }catch(e){if(current(owner,epoch))notice(e.message,true);}}
  document.addEventListener('click',e=>{const owner=e.target.closest('[data-owner]'),area=e.target.closest('[data-area]');if(owner){void selectUser(owner.dataset.owner).catch(e=>notice(e.message,true));return;}if(area){void openArea(area.dataset.area).catch(e=>notice(e.message,true));return;}const page=e.target.closest('[data-page],[data-go]');if(page)return navigate(page.dataset.page||page.dataset.go);const b=e.target.closest('[data-action]');if(b&&!b.disabled){e.preventDefault();void handle(b.dataset.action,b.dataset.entryLine||Number(b.dataset.index||0),b.closest('[data-journal-parent]')?.dataset.journalParent).catch(e=>notice(e.message,true));}});
  $('phoneForgotPassword210').onclick=phonePasswordReset210;
  $('loginForm').onsubmit=async e=>{
    e.preventDefault();if(authBusy)return;authBusy=true;window.phoneLogin210.start();loginMessageTarget14293().textContent='';
    try{
      if(!db)throw Error('Authentication is still loading. Try again in a moment.');
      const result=await db.auth.signInWithPassword({email:$('loginEmail').value.trim(),password:$('loginPassword').value});
      if(result.error)throw result.error;$('loginPassword').value='';
      // Vault sign-in reloads with its unlocked session; keep the same overlay until navigation.
      if(!window.deviceVault14334)await enter(result.data.session);
    }catch(e){releasePhoneLogin210();loginMessageTarget14293().textContent=e.message;}
    finally{authBusy=false;}
  };
  $('phoneRecoveryForm').onsubmit=async e=>{e.preventDefault();if(authBusy)return;const recoveryActor=S.session?.user?.id,password=$('recoveryPassword').value;if(password!==$('recoveryConfirm').value){$('recoveryStatus').textContent='The passwords do not match.';return;}authBusy=true;const button=e.target.querySelector('button');button.disabled=true;$('recoveryStatus').textContent='Updating password…';try{const result=await db.auth.updateUser({password});if(S.session?.user?.id!==recoveryActor)return;if(result.error)throw result.error;$('recoveryPassword').value=$('recoveryConfirm').value='';recovering=false;await signout(false,'Password updated. Sign in with your new password.');}catch(e){$('recoveryStatus').textContent=e.message;}finally{authBusy=false;button.disabled=false;}};
  $('dialog').addEventListener('click',e=>{const dialog=$('dialog');if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close('cancel');});
  $('avatar').onclick=()=>{$('accountMenu').hidden=!$('accountMenu').hidden;$('avatar').setAttribute('aria-expanded',String(!$('accountMenu').hidden));};$('connection').onclick=connectionDialog;
  document.addEventListener('click',e=>{if(!e.target.closest('#avatar,#accountMenu'))$('accountMenu').hidden=true;});
  for(const event of ['pointerdown','keydown','input','touchstart','wheel'])document.addEventListener(event,touch,{passive:true,capture:true});
  document.addEventListener('keydown',e=>{if(e.isComposing||S.page!=='post'||!e.target.closest('#postForm'))return;const inputs=[...$('postForm').querySelectorAll('input:not(:disabled),select:not(:disabled),textarea:not(:disabled)')],i=inputs.indexOf(e.target);if(e.key==='Enter'&&e.target.tagName!=='TEXTAREA'){e.preventDefault();saveDraftLater();inputs[i+1]?.focus();}});
  window.addEventListener('pagehide',saveMirror);document.addEventListener('visibilitychange',()=>{if(document.hidden)saveMirror();});
  window.addEventListener('online',()=>{S.online=true;paintConnection();void resumePhone();});window.addEventListener('offline',()=>{S.online=false;paintConnection();notice('Offline. Downloaded records and your drafts remain available.');});
  window.addEventListener('storage',e=>{if(e.key===storageKey){const session=cachedSession();if(!session?.user||session.user.id!==S.actor){saveMirror();sessionGate();void boot();}else S.session=session;}});
  let pullStart=null;document.addEventListener('touchstart',e=>{if(window.scrollY===0&&!e.target.closest('input,textarea,select,dialog'))pullStart=e.touches[0].clientY;},{passive:true});document.addEventListener('touchend',e=>{if(pullStart!==null&&e.changedTouches[0].clientY-pullStart>90&&S.page!=='post')void refresh();pullStart=null;},{passive:true});
  const icons={camera:'M3 7h4l2-3h6l2 3h4v14H3z M16 14a4 4 0 1 1-8 0 4 4 0 0 1 8 0',home:'M3 10l9-7 9 7v11h-6v-6H9v6H3z',wallet:'M3 6h18v14H3z M3 6V3h14v3 M16 12h5',plus:'M12 4v16 M4 12h16',book:'M4 3h16v18H4z M8 7h8 M8 11h8 M8 15h5',chart:'M4 20V10 M10 20V4 M16 20v-9 M22 20H2'};for(const node of document.querySelectorAll('[data-icon]'))node.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[node.dataset.icon]+'"/></svg>';
  if(window.ReceiptNative214?.available){S.shellReady=true;paintConnection();}else if('serviceWorker'in navigator){navigator.serviceWorker.addEventListener('message',e=>{if(e.data?.type==='ojm-phone-ready'&&e.data.version===VERSION){S.shellReady=true;paintConnection();}});window.addEventListener('load',()=>{navigator.serviceWorker.register('phone-sw.js?v='+VERSION,{scope:'./',updateViaCache:'none'}).then(reg=>{if(reg.active)reg.active.postMessage({type:'ojm-phone-status'});}).catch(()=>notice('Offline reopening is not ready yet. Continue online and reconnect to finish downloading the phone files.',true));},{once:true});}
  window.PhoneWorkspace14242={version:VERSION,ready:()=>!!S.owner&&permission('sub-users-workspace'),offlineReady:()=>S.shellReady,documentSession:async()=>{if(S.owner!==S.actor||!permission('sub-users-workspace'))throw Error('Open your own workspace first.');if(!validSession(S.session)||Number(S.session.expires_at)*1000-Date.now()<30000)await access();return S.session;},refresh,navigate};
  function resumePhone(){
    if(!S.owner||S.owner!==S.actor||!navigator.onLine)return;
    return queue().some(q=>['pending','uncertain'].includes(q.status))?sync({automatic:true}):refresh();
  }
  void boot();
})();
