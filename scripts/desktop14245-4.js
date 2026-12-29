/* scripts/document-export-v108.js */
/* Loaded on demand by scripts/optional-tools14335.js. */
;
/* scripts/document-import-v1422.js */
/* Loaded on demand by scripts/optional-tools14335.js. */
;
/* Internal report notices belong to the editor, never the printable document. */
(()=>{'use strict';
const marker='data-report-notice270';
const notifications='.notice82,.voucher-warning1424,.tax-note102,.tax-error102,[role="status"],[role="alert"]';
function annotate(root){
 for(const node of root.querySelectorAll(notifications))if(!node.closest('table,[data-print-signatures]')&&!node.querySelector('table,form,input,select,textarea')&&!node.hidden)node.setAttribute(marker,'1');
}
const status=/^(?:draft(?:\s*[—–-]\s*not finalized)?|finalized(?: calculation)?|submitted|approved(?:_posted)?|posted|reviewed|completed?|open|closed|final approved|reviewed & forwarded; awaiting final approval|ສະບັບຮ່າງ — ຍັງບໍ່ສຳເລັດ|ສຳເລັດແລ້ວ)$/i;
const standalone=/^(?:DRAFT\s*[—–-]\s*NOT FINALIZED|FINALIZED(?: CALCULATION)?|SAMPLE\s*[—–-]\s*NOT FOR PAYMENT|ສະບັບຮ່າງ — ຍັງບໍ່ສຳເລັດ|ສຳເລັດແລ້ວ|ຕົວຢ່າງ — ບໍ່ໃຊ້ສຳລັບຈ່າຍເງິນ|Printing this voucher does not mark the salary paid or post a journal entry\.)$/i;
const deviceCopy=/^Device copy\s*[—–-]\s*\d+\s+save(?:\(s\)|s)?\s+awaiting database confirmation\.?$/i;
function split(html,existing=[],context={}){
 const root=document.createElement('div');root.innerHTML=String(html||'');annotate(root);
 const notices=Array.isArray(existing)?existing.filter(n=>typeof n==='string'&&n.trim()):[];
 const add=text=>{text=String(text||'').replace(/\s+/g,' ').trim();if(text&&!notices.some(n=>n.toLowerCase()===text.toLowerCase()))notices.push(text)};
 // Old saved copies predate explicit notice markers. Only migrate known generated
 // report headers and exact system messages; table data and user notes are retained.
 const known=context.savedReport1434||/payroll (?:calculation report|register)|salary (?:payment voucher|vouchers)|payroll voucher|account report|bank reconciliation report|period review|petty cash liquidation|daily shift cover sheet|ໃບສຳຄັນຈ່າຍເງິນເດືອນ/i.test([context.title,...[...root.querySelectorAll('h1,h2')].map(n=>n.textContent)].join(' '));
 if(known)for(const node of [...root.querySelectorAll('p')]){
  if(node.closest('table,[data-print-signatures]')||node.hasAttribute(marker))continue;
  const text=node.textContent.trim();
  if(text.includes('Report activity below may await posting.')){const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);let part;while((part=walker.nextNode()))part.data=part.data.replace(/\s*Report activity below may await posting\./g,'');add('Report activity may await posting.');}
  if(deviceCopy.test(text)||standalone.test(text)||/^Source status: .+(?:PROVISIONAL — includes unposted records)?$/i.test(text)){add(text);node.remove();continue}
  const heading=node.previousElementSibling;
  const nearTitle=heading?.matches('h1,h2')||heading?.matches('p')&&heading.previousElementSibling?.matches('h1,h2');
  if(!nearTitle)continue;
  const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);let part;
  while((part=walker.nextNode())){
   const bits=part.data.split(' · ');if(bits.length<2)continue;
   part.data=bits.filter(bit=>{const value=bit.trim().replace(/^Status:\s*/i,'');if(!status.test(value))return true;add(value);return false}).join(' · ');
  }
  if(!node.textContent.trim())node.remove();
 }
 for(const node of [...root.querySelectorAll('['+marker+']')]){
  if(!root.contains(node))continue;add(node.textContent);const parent=node.parentElement;node.remove();
  if(parent!==root&&parent?.matches('p')&&!parent.textContent.trim()&&!parent.querySelector('img'))parent.remove();
 }
 return {html:root.innerHTML,notices};
}
function prepare(model){if(!model)return;const result=split(model.html,model.reportNotices270,model);model.html=result.html;model.reportNotices270=result.notices;}
function draw(host,model){
 const banner=host?.querySelector('.doc-report-notices270');if(!banner)return;
 banner.replaceChildren();banner.removeAttribute('title');banner.removeAttribute('aria-label');banner.hidden=!model?.reportNotices270?.length;if(banner.hidden)return;
 const labels={'DRAFT — NOT FINALIZED':'Draft — not finalized','FINALIZED':'Finalized','SAMPLE — NOT FOR PAYMENT':'Sample — not for payment'};
 const messages=model.reportNotices270.map(message=>{
  if(!deviceCopy.test(message))return labels[message]||message;
  const state=window.offline14239?.state?.(),count=state?Number(state.pending||0):Number(message.match(/\d+/)?.[0]||0);
  return count?count+' app save'+(count===1?'':'s')+' awaiting database confirmation':'';
 }).filter(Boolean);
 if(!messages.length){banner.hidden=true;return;}
 banner.textContent='· '+messages.join(' · ');
 banner.title='Internal notice (not printed)\n'+messages.join('\n');
 banner.setAttribute('aria-label','Internal notice, not printed: '+messages.join('; '));
}
window.reportNotices270={annotate,split,prepare,draw};
})();
;
/* Payroll report fields */
/* Payroll document fields: preserve saved figures; edit names on their lines. */
(()=>{'use strict';
const number='[data-payroll-number273]',name='[data-payroll-signature-name273]';
function isPayroll(model){return model?.category==='Payroll'&&(/^(Payroll Calculation Report|Payroll Register|Salary Vouchers|Payroll Vouchers)(?:\s|$)/i.test(model.title||'')||model.source==='payroll-entries'||model.payrollVouchers);}
function prepare(model){
 if(!isPayroll(model))return;
 const root=document.createElement('div');root.innerHTML=model.html||'';
 // Migrate only the exact generated legacy attendance key in saved payroll reports.
 for(const note of root.querySelectorAll('p'))if(!note.closest('table,[data-print-signatures]')&&note.textContent.trim()==="Late min.: actual / deducted. Absence and unpaid leave: days / deduction. Paid leave: days / value (included in salary). Missed time: count / deduction. “+ charge”: additional charge."){note.replaceChildren();const label=document.createElement('strong');label.textContent='Attendance basis: ';note.append(label,"Attendance amounts are stated in LAK. Late minutes distinguish actual time from deductible time. Absence, unpaid leave and missed-time figures show days or incidents and the corresponding deduction. Paid-leave values form part of salary; additional charges are shown separately.");}
 if(!model.payrollVouchers)for(const group of root.querySelectorAll('[data-print-signatures]'))for(const column of [...group.children])if(column.lastElementChild?.textContent.trim()==='Received by')column.remove();
 if(!model.payrollVouchers&&/Payroll Calculation Report/i.test(model.title||'')){for(const row of root.querySelector('table')?.querySelectorAll('tbody tr')||[]){const cell=row.cells[0];if(cell&&/^(?:OJM?[-\s]*)?[A-Z]{1,4}[-\s]?\d{1,5}\s*·\s*\S/.test(cell.textContent.trim())){const walker=document.createTreeWalker(cell,NodeFilter.SHOW_TEXT);let node;while(node=walker.nextNode())if(node.nodeValue.trim()){node.nodeValue=node.nodeValue.replace(/^(\s*)(?:OJM?[-\s]*)?([A-Z]{1,4})[-\s]?(\d{1,5})(?=\s*·)/,'$1OJM-$2$3');break;}}}}
 // The approved report generator aligns calculated columns right. Migrate the
 // saved presentation in place; never regenerate it from newer payroll data.
 for(const cell of root.querySelectorAll('td')){
  if(cell.style.textAlign!=='right'&&!cell.matches(number))continue;
  cell.dataset.payrollNumber273='1';cell.setAttribute('contenteditable','false');
  cell.title='Calculated in Payroll';
  const text=cell.textContent.trim(),symbols={USD:'$',LAK:'₭',THB:'฿',EUR:'€'};
  const prefixed=text.match(/^(USD|LAK|THB|EUR)(?=\s+[−-]?[\d.,]+$)/);
  if(prefixed){const walker=document.createTreeWalker(cell,NodeFilter.SHOW_TEXT);let node;while(node=walker.nextNode())if(node.nodeValue.includes(prefixed[1])){node.nodeValue=node.nodeValue.replace(prefixed[1],symbols[prefixed[1]]);break;}}
  else if(model.payrollVouchers&&/^[−-]?[\d.,]+$/.test(text)&&symbols[cell.nextElementSibling?.textContent.trim()])cell.prepend(symbols[cell.nextElementSibling.textContent.trim()]+' ');
  const header=cell.closest('table')?.querySelector('thead tr')?.cells[cell.cellIndex];
  if(header)header.dataset.payrollNumberHeader273='1';
 }
 // Voucher receiver identity and its existing per-employee chooser are retained.
 // The calculation report's freely entered signatories are editable on the line.
 if(!model.payrollVouchers)for(const group of root.querySelectorAll('[data-print-signatures]')){
  [...group.children].forEach((column,index)=>{
   if(column.querySelector(name+', [data-report-signature-name275]'))return;
   const line=column.children[0],oldName=column.children[1];
   if(!line||!oldName||!line.style.borderBottom)return;
   const field=document.createElement('span');field.dataset.payrollSignatureName273=String(index);
   field.setAttribute('contenteditable','true');field.style.cssText='display:block;width:100%;min-height:1.2em;line-height:1.2;font-size:10pt';
   field.innerHTML=oldName.innerHTML.trim()||'<br>';
   line.dataset.payrollSignatureLine273='1';
   line.style.display='flex';line.style.alignItems='flex-end';line.style.paddingBottom='1mm';
   line.append(field);oldName.remove();
  });
 }
 model.html=root.innerHTML;
}
function names(model){
 if(!isPayroll(model)||model.payrollVouchers)return null;
 const root=document.createElement('div');root.innerHTML=model.html||'';
 const columns=[...root.querySelector('[data-print-signatures]')?.children||[]],value=label=>columns.find(c=>c.lastElementChild?.textContent.trim()===label)?.querySelector(name)?.textContent.trim()||'';
 return columns.some(c=>c.querySelector(name))?{prepared:value('Prepared by'),receiver:'',approver:value('Approved by')}:null;
}
function intersects(range,root){
 if(!range||!root)return false;
 const anchor=range.startContainer.nodeType===1?range.startContainer:range.startContainer.parentElement;
 if(anchor?.closest(number))return true;
 if(range.collapsed)return false;
 return [...root.querySelectorAll(number)].some(n=>{try{return range.intersectsNode(n)}catch{return false}});
}
function blocked(doc,event){
 const root=doc.getElementById('body105');if(!root?.querySelector(number))return false;
 if(event?.target?.closest?.(number))return true;
 for(const target of event?.getTargetRanges?.()||[]){const range=doc.createRange();try{range.setStart(target.startContainer,target.startOffset);range.setEnd(target.endContainer,target.endOffset);if(intersects(range,root))return true}catch{}}
 const selection=doc.getSelection();return !!selection?.rangeCount&&intersects(selection.getRangeAt(0),root);
}
function stop(event,doc,status){if(!blocked(doc,event))return false;event?.preventDefault();status?.('Calculated figures stay unchanged. Edit them in Payroll, then generate a new report.');return true;}
function focusName(event,doc){
 const line=event.target.closest?.('[data-payroll-signature-line273],[data-report-signature-line275]'),field=line?.parentElement?.querySelector(name+', [data-report-signature-name275]');if(!field)return;
 const selection=doc.getSelection();if(field.contains(selection?.anchorNode))return;
 field.focus({preventScroll:true});const range=doc.createRange();range.selectNodeContents(field);range.collapse(false);selection.removeAllRanges();selection.addRange(range);
}
const css='[data-report-signature-line275],[data-payroll-signature-line273]{align-items:flex-end}[data-payroll-number273]{cursor:default}[data-report-signature-name275]:focus,[data-payroll-signature-name273]:focus{outline:1px solid #008563;outline-offset:2px}@media print{[data-report-signature-name275]:focus,[data-payroll-signature-name273]:focus{outline:0}}';
window.payrollFields273={prepare,names,blocked,stop,focusName,css};
})();
;
/* scripts/document-editor-v105.js */
/* Shared company document workspace. Document edits never write source ledger/payroll rows. */
(function(){
'use strict';const ID='document-editor105',docCan1434=(action='view')=>!!liveProfile&&liveProfile.status!=='inactive'&&liveProfile.is_active!==false&&!!window.access113?.can(ID,action),esc=v=>escapeHtml(String(v??''));
let record=null,model=null,frame=null,range=null,cell=null,lastElement=null,dirty=false,undo=[],cursor=-1,timer=null,owner=null,queued=false,saving=false,switchingDocument=false;
const presets={A0:[841,1189],A1:[594,841],A2:[420,594],A3:[297,420],A4:[210,297],A5:[148,210],A6:[105,148],A7:[74,105],A8:[52,74],A9:[37,52],A10:[26,37],B0:[1000,1414],B1:[707,1000],B2:[500,707],B3:[353,500],B4:[250,353],B5:[176,250],B6:[125,176],B7:[88,125],B8:[62,88],B9:[44,62],B10:[31,44],Letter:[215.9,279.4],Legal:[215.9,355.6],Executive:[184.15,266.7],Tabloid:[279.4,431.8],Ledger:[431.8,279.4],Folio:[215.9,330.2],Custom:[210,297]};let zoom108=1,laying108=false,overflow108=false,generation108=0;
const docIcons107={
"columns":["Columns", "<path d=\"M3 4h7v16H3zM14 4h7v16h-7z\"/>"],"image109":["Insert image", "<rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"1\"/><circle cx=\"8\" cy=\"9\" r=\"2\"/><path d=\"m4 19 6-6 4 4 3-5 4 7\"/>"],"table109":["Insert table", "<rect x=\"3\" y=\"4\" width=\"18\" height=\"16\"/><path d=\"M3 9h18M3 14h18M9 4v16M15 4v16\"/>"],"link109":["Insert link", "<path d=\"m10 14 4-4M8 16l-1 1a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0m0 12a4 4 0 0 0 6 0l5-5a4 4 0 0 0-6-6l-1 1\"/>"],"rule":["Horizontal line", "<path d=\"M3 12h18\"/>"],"page-break":["Page break", "<path d=\"M5 9V3h14v6M5 15v6h14v-6M2 12h3m3 0h3m3 0h3m3 0h2\"/>"],"chart109":["Insert chart", "<path d=\"M3 3v18h19M7 18V9h3v9M13 18V5h3v13M19 18v-6h3v6\"/>"],"removeFormat":["Clear formatting", "<path d=\"m4 16 9-12 8 6-9 12H8zm3-4 8 6M3 22h19\"/>"],"design":["Paragraph spacing and design", "<path d=\"M9 5h12M9 10h12M9 15h12M9 20h12M4 3v19m-2-17 2-2 2 2m-4 15 2 2 2-2\"/>"],

 undo:['Undo','<path d="M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12"/>'],redo:['Redo','<path d="m15 5 5 5-5 5m5-5H10a6 6 0 0 0 0 12"/>'],
 justifyLeft:['Align left','<path d="M3 5h18M3 10h12M3 15h18M3 20h12"/>'],justifyCenter:['Center','<path d="M3 5h18M6 10h12M3 15h18M6 20h12"/>'],justifyRight:['Align right','<path d="M3 5h18M9 10h12M3 15h18M9 20h12"/>'],justifyFull:['Justify','<path d="M3 5h18M3 10h18M3 15h18M3 20h18"/>'],
 insertUnorderedList:['Bullets','<path d="M8 5h13M8 12h13M8 19h13"/><circle cx="3" cy="5" r="1"/><circle cx="3" cy="12" r="1"/><circle cx="3" cy="19" r="1"/>'],insertOrderedList:['Numbering','<path d="M9 5h12M9 12h12M9 19h12M2 3h1v4M2 10h3v2l-3 2h3M2 17h3v4H2m0-2h3"/>'],indent:['Increase indent','<path d="M3 4h18M10 9h11M10 14h11M3 20h18m0-12 4 4-4 4"/>'],outdent:['Decrease indent','<path d="M3 4h18M10 9h11M10 14h11M3 20h18m4-12-4 4 4 4"/>']};
const btn=(text,action)=>{const icon=docIcons107[action],label=icon?.[0]||({bold:'Bold',italic:'Italic',underline:'Underline'}[action]);return `<button type="button" data-doc-action="${action}"${label?` class="doc-icon107" title="${label}" aria-label="${label}"`:''}>${icon?`<svg viewBox="0 0 24 26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon[1]}</svg>`:text}</button>`};
const opt=(values,value)=>values.map(v=>`<option value="${esc(v)}" ${String(v)===String(value)?'selected':''}>${esc(v)}</option>`).join('');
const input=(label,name,value,type='number',extra='')=>{const unit=label.match(/\((mm|%)\)/)?.[1];return `<label>${label.replace(/\s*\((mm|%)\)/,'')}<span class="doc-value110"><input data-doc-setting="${name}" value="${esc(value)}" type="${type}" ${extra}>${unit?`<span>${unit}</span>`:''}</span></label>`};
function activeUser(){return liveProfile?.id||null}
function defaults(){const p=ApplicationSettings.printing||{};const margin={narrow:8,normal:14,wide:22}[p.marginSize]||14;return {paper:p.paperSize||'A4',orientation:'portrait',top:margin,right:margin,bottom:margin,left:margin,headerGap:5,footerGap:5,headerHeight:18,footerHeight:12,headerPlacement:p.headerPlacement||'first',footerPlacement:p.footerPlacement||'last',footerPosition:'bottom',footerContentLines275:2,pageNumbers:p.showPageNumbers!==false,showBusinessName:p.showBusinessName!==false,pageNumberFormat:p.pageNumberFormat||'page-total',headerImage:imageSafe(PrintSettings.headerImage),footerImage:imageSafe(PrintSettings.footerImage),headerWidth:100,footerWidth:100,headerImageHeight110:0,footerImageHeight110:0,headerX:0,headerY:0,footerX:0,footerY:0,applyHeader:true,applyFooter:true,customWidth:210,customHeight:297,font:'Arial',size:11,line:1.4}}
function normalizeSettings(input={}){const out=defaults();for(const k of ['top','right','bottom','left','headerGap','footerGap','headerHeight','footerHeight'])if(Number.isFinite(Number(input[k])))out[k]=Math.max(0,Math.min(70,Number(input[k])));for(const k of ['pageNumbers','showBusinessName','applyHeader','applyFooter','headerBorder143151','footerBorder143151','paymentModern549'])if(typeof input[k]==='boolean')out[k]=input[k];if([2,3].includes(Number(input.footerContentLines275)))out.footerContentLines275=Number(input.footerContentLines275);for(const [k,allowed] of Object.entries({paper:Object.keys(presets),orientation:['portrait','landscape'],headerPlacement:['first','all','none'],footerPlacement:['last','all','none'],footerPosition:['bottom','after-content'],pageNumberFormat:['page','page-total','number'],font:['Arial','Georgia','Times New Roman','Verdana']}))if(allowed.includes(input[k]))out[k]=input[k];if(Number.isFinite(Number(input.size)))out.size=Math.max(6,Math.min(72,Number(input.size)));if(Number.isFinite(Number(input.line)))out.line=Math.max(1,Math.min(3,Number(input.line)));for(const k of ['customWidth','customHeight'])if(Number.isFinite(Number(input[k])))out[k]=Math.max(20,Math.min(1500,Number(input[k])));for(const k of ['headerImage','footerImage'])if(typeof input[k]==='string')out[k]=imageSafe(input[k]);for(const k of ['headerWidth','footerWidth'])if(Number.isFinite(Number(input[k])))out[k]=Math.max(5,Math.min(100,Number(input[k])));for(const k of ['headerImageHeight110','footerImageHeight110'])if(Number.isFinite(Number(input[k])))out[k]=Math.max(0,Math.min(70,Number(input[k])));for(const k of ['headerX','headerY','footerX','footerY'])if(Number.isFinite(Number(input[k])))out[k]=Math.max(-100,Math.min(100,Number(input[k])));
 const design=input.paymentDesignSize;
 if(Array.isArray(design)&&design.length===2&&design.every(n=>Number.isFinite(n)&&n>=20&&n<=1500))out.paymentDesignSize=[...design];
 return out}
// Payment forms keep their original design coordinates across paper changes.
function paperDimensions(settings){
 const size=settings.paper==='Custom'?[settings.customWidth,settings.customHeight]:presets[settings.paper]||presets.A4;
 return settings.orientation==='landscape'?[size[1],size[0]]:[...size];
}
function isPaymentForm(doc){
 return !!doc&&(!!doc.voucher14299||!!doc.settings?.paymentDesignSize||/data-voucher-table14298="payment-(?:receipt|voucher|invoice)"|data-handwritten-sheet14303=|data-receipt-field245="signatures"/.test(doc.html));
}
function designSurface(element){return element.closest('.payment-design, .page')}
function blank(){return {title:'Untitled document',category:'Reports',employeeId:'',source:'',capturedAt:'',html:'<p><br></p>',settings:defaults()}}
function editor(){return frame?.contentDocument?.getElementById('body105')}
window.addEventListener('record-confirmed421',({detail})=>{
 if(detail.actor!==activeUser())return;
 const budget=model?.budget14316,doc=detail.kind==='documents'?record:detail.kind==='reports'?budget:null;
 if(!doc||doc.id!==detail.id||doc.version!==detail.version)return;
 delete doc._pending14333;
 const node=document.getElementById('docStatus105');
 if(node?.textContent.includes('waiting for automatic sync'))status((budget?'Budget request':'Document')+' saved to company records.'+(dirty?' Newer edits remain on this device.':''));
});
function artworkNotice548(){return model?.artworkFallback548?.length?'Original artwork unavailable · current company artwork shown. Review before saving or printing.':''}
function status(text){const node=document.getElementById('docStatus105');if(node)node.textContent=[text,artworkNotice548()].filter(Boolean).join(' · ')}
function safeHTML(html){
 const template=document.createElement('template');template.innerHTML=String(html||'');window.reportNotices270?.annotate(template.content);
 const allowed=new Set('P DIV SPAN STRONG B EM I U S STRIKE BR H1 H2 H3 H4 H5 H6 UL OL LI BLOCKQUOTE HR TABLE THEAD TBODY TFOOT TR TD TH IMG A SUP SUB COLGROUP COL'.split(' '));
 const styles=new Set(['color','background-color','font-family','font-size','font-weight','font-style','text-decoration','text-align','line-height','letter-spacing','margin-left','margin-right','margin-top','margin-bottom','padding','padding-left','padding-right','padding-top','padding-bottom','border','border-top','border-bottom','border-left','border-right','border-color','border-width','border-style','border-top-width','border-top-style','border-top-color','border-bottom-width','border-bottom-style','border-bottom-color','border-left-width','border-left-style','border-left-color','border-right-width','border-right-style','border-right-color','border-collapse','width','max-width','height','min-height','vertical-align','table-layout','break-before','break-after','break-inside','column-count','column-gap','column-rule','float','position','top','left','z-index','clear','display','margin','object-fit','flex','flex-grow','flex-shrink','flex-basis','gap','min-width','white-space','justify-content','align-items','flex-direction','align-self','box-sizing','overflow-wrap']);
 for(const node of [...template.content.querySelectorAll('*')]){
  if(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','SVG','MATH','LINK','META','FORM','INPUT','BUTTON','SELECT','TEXTAREA'].includes(node.tagName)){node.remove();continue}
  if(!allowed.has(node.tagName)){node.replaceWith(...node.childNodes);continue}
  const retained=[];for(const property of Array.from(node.style)){const value=node.style.getPropertyValue(property);if((styles.has(property)||(node.hasAttribute('data-payment-compact-details562')&&node.closest('[data-payment-header560]')&&((property==='transform'&&value==='scale(0.7)')||(property==='transform-origin'&&['top left','left top'].includes(value)))))&&!/(url\s*\(|expression|javascript)/i.test(value))retained.push([property,value])}
  const attrs={};for(const a of [...node.attributes]){if(['colspan','rowspan','start','alt'].includes(a.name))attrs[a.name]=a.value;if(a.name==='src'&&node.tagName==='IMG'&&/^data:image\/(png|jpeg|webp);base64,/i.test(a.value))attrs.src=a.value;if(a.name==='href'&&node.tagName==='A'&&/^(https?:|mailto:)/i.test(a.value))attrs.href=a.value;if(['data-leave-form-page','data-payment-modern549','data-payment-header560','data-payment-compact-details562','data-payment-role-custom560','data-payment-party-name565','data-receipt-choice249','data-handwritten-sheet14303','data-receipt-field245','data-voucher-table14298','data-voucher-total14298','data-voucher-date14299','data-voucher-number14299','data-voucher-link14299','data-budget-table14316','data-budget-field14316','data-budget-key14316','data-budget-total14316','data-budget-summary290'].includes(a.name))attrs[a.name]=a.value.slice(0,64);if(a.name==='contenteditable'&&(node.hasAttribute('data-payment-header560')||node.hasAttribute('data-voucher-total14298')||node.hasAttribute('data-voucher-number14299')||node.hasAttribute('data-receipt-choice249')||node.getAttribute('data-receipt-field245')==='words'))attrs[a.name]='false';if(['data-payroll-number273','data-payroll-number-header273','data-payroll-signature-line273','data-payroll-signature-name273'].includes(a.name))attrs[a.name]=a.value.slice(0,8);if(a.name==='contenteditable'&&node.hasAttribute('data-payroll-number273'))attrs[a.name]='false';if(a.name==='contenteditable'&&node.hasAttribute('data-payroll-signature-name273'))attrs[a.name]='true';if(['data-report-signature-name275','data-report-signature-role275','data-report-signature-line275'].includes(a.name))attrs[a.name]='1';if(a.name==='data-report-signature-name275'||a.name==='data-payroll-signature-name273'||a.name==='data-report-signature-role275'){attrs.tabindex='0';attrs.role='textbox';attrs['aria-label']=a.name==='data-report-signature-role275'?'Signatory job title':'Signatory name';}if(a.name==='contenteditable'&&(node.hasAttribute('data-report-signature-name275')||node.hasAttribute('data-report-signature-role275')))attrs[a.name]='true';if(a.name==='data-report-notice270')attrs[a.name]='1';if(a.name==='data-page-break')attrs[a.name]='1';if(a.name==='data-signature-layout277'||a.name==='data-payroll-metadata277')attrs[a.name]='1';if(a.name==='data-print-signatures')attrs[a.name]='1';if(a.name==='data-print-receiver'||a.name==='data-print-receiver-id')attrs[a.name]=a.value.slice(0,120);if(a.name==='data-image-wrap'&&['inline','left','right','topbottom','behind','front'].includes(a.value))attrs[a.name]=a.value}
  for(const a of [...node.attributes])node.removeAttribute(a.name);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);for(const [k,v] of retained)node.style.setProperty(k,v);if(node.tagName==='A'){node.rel='noopener noreferrer';node.target='_blank'}if(node.tagName==='IMG'&&!attrs.src)node.remove();
 }
 return template.innerHTML;
}
function collect(){if(!model)return;const root=document.getElementById(ID);if(root&&root.dataset.documentTab1432===activeTab1432&&root.dataset.documentOwner1432===owner){model.title=root.querySelector('[name=docTitle]')?.value||model.title;model.category=root.querySelector('[name=docCategory]')?.value||model.category;model.employeeId=root.querySelector('[name=docEmployee]')?.value??model.employeeId}if(editor()){recalculateVoucher14298(editor());window.budgetWorkflow14316?.recalculate(editor())}if(editor()?.querySelector('.page-content')&&!laying108)model.html=contentHTML108()}
function contentHTML108(){const out=document.createElement('div');let last,lastPage;for(const content of editor()?.querySelectorAll('.page-content')||[])for(const node of content.childNodes){const copy=node.cloneNode(true);if(lastPage!==content&&copy.dataset?.flow108&&last?.dataset?.flow108===copy.dataset.flow108){if(copy.tagName==='TABLE'){const tbody=last.querySelector('tbody');tbody?.append(...copy.querySelectorAll('tbody>tr'));const foot=copy.querySelector('tfoot');if(foot)last.append(foot)}else last.append(...copy.childNodes)}else{out.append(copy);last=copy}lastPage=content}if(model?.budget14316&&(!model.budget14316.id||out.querySelector('[data-budget-summary290]')))window.BudgetReport290?.layout(out,model.budget14316.data);out.querySelectorAll('.payment-date-picker551,.payment-row-controls560,.payment-role-picker560').forEach(n=>n.remove());return safeHTML(out.innerHTML)}
const durableTabs14297=new Map();
let documentTabs1432=[],activeTab1432=null,tabOwner1432=null,loadingTabs1432=null,tabClient14370=null,tabsGeneration14370=0;
function documentGuard14370(){const user=activeUser(),client=ojmDb;return()=>!!user&&activeUser()===user&&ojmDb===client&&owner===user&&tabClient14370===client}
function captureTab1432(){if(!activeTab1432||!model)return;collect();const tab=documentTabs1432.find(t=>t.id===activeTab1432);if(tab)Object.assign(tab,{model:structuredClone(model),record:record?structuredClone(record):null,dirty,undo:undo.slice(),cursor,bookmark:structuredClone(bookmark108()),zoom:zoom108});}
function drawTabs1432(){drawTemplateSave14298();const host=document.querySelector('#'+ID+' .doc-shell105');if(!host)return;let bar=host.querySelector('.doc-worktabs1432');if(!bar){bar=document.createElement('div');bar.className='doc-worktabs1432';bar.setAttribute('aria-label','Document workspaces');host.prepend(bar)}const signature=JSON.stringify([activeTab1432,...documentTabs1432.map(t=>[t.id,t.id===activeTab1432?model.title:t.model.title,t.id===activeTab1432?dirty:t.dirty])]);if(bar.dataset.signature===signature)return;bar.dataset.signature=signature;bar.innerHTML=documentTabs1432.map(t=>`<span class="doc-worktab1432 ${t.id===activeTab1432?'active':''}"><button type="button" role="tab" aria-selected="${t.id===activeTab1432}" data-document-tab1432="${esc(t.id)}" title="${esc(t.id===activeTab1432?model.title:t.model.title)}">${esc(t.id===activeTab1432?model.title:t.model.title)}${(t.id===activeTab1432?dirty:t.dirty)?' •':''}</button><button type="button" data-close-document1432="${esc(t.id)}" aria-label="Close ${esc(t.id===activeTab1432?model.title:t.model.title)}">×</button></span>`).join('')+'<button type="button" class="doc-addtab1432" aria-label="Add document tab">+ Add tab</button>';
 bar.querySelectorAll('[data-document-tab1432]').forEach(b=>b.onclick=()=>activateTab1432(b.dataset.documentTab1432));bar.querySelectorAll('[data-close-document1432]').forEach(b=>b.onclick=()=>closeTab1432(b.dataset.closeDocument1432));bar.querySelector('.doc-addtab1432').onclick=()=>newTab1432();
 const selected=activeTab1432;if(bar.dataset.revealedTab!==selected)requestAnimationFrame(()=>{if(!bar.isConnected||activeTab1432!==selected||!bar.clientWidth)return;const tab=bar.querySelector('.doc-worktab1432.active');if(!tab)return;const bounds=bar.getBoundingClientRect(),rect=tab.getBoundingClientRect();if(rect.left<bounds.left||rect.width>bar.clientWidth)bar.scrollLeft+=rect.left-bounds.left;else if(rect.right>bounds.left+bar.clientWidth)bar.scrollLeft+=rect.right-bounds.left-bar.clientWidth;bar.dataset.revealedTab=selected;});}
function loadTab1432(tab){clearTimeout(timer);generation108++;revision1428++;laying108=false;range=null;cell=null;lastElement=null;frame=null;historyGroup1429=null;mergeHistory1429=false;activeTab1432=tab.id;model=structuredClone(tab.model);record=tab.record?structuredClone(tab.record):null;dirty=!!tab.dirty;undo=(tab.undo||[]).slice();cursor=tab.cursor??undo.length-1;bookmark1424=structuredClone(tab.bookmark||null);zoom108=tab.zoom||1;render(true);}
async function activateTab1432(id){if(id===activeTab1432)return;if(saving){status('Wait for the document save to finish.');return}const tab=documentTabs1432.find(t=>t.id===id);if(!tab)return;captureTab1432();loadTab1432(tab);await localWrite().catch(()=>status('Could not save the device tabs. Save or download your work.'));}
async function newTab1432(options={}){if(saving){status('Wait for the document save to finish.');return}captureTab1432();const next={id:crypto.randomUUID(),model:{...blank(),...options,html:safeHTML(options.html||'<p><br></p>'),settings:normalizeSettings(options.settings)},record:null,dirty:!!options.html,undo:[],cursor:-1,bookmark:null,zoom:1};documentTabs1432.push(next);loadTab1432(next);await localWrite().catch(()=>{});return next;}
async function closeTab1432(id){const current=documentGuard14370();if(saving)return status('Wait for the document save to finish.');captureTab1432();const tab=documentTabs1432.find(t=>t.id===id);if(!tab)return;if(tab.dirty&&!admin82()){if(!await ui108.confirm('Close temporary document','Discard this temporary document and close it?'))return;}else if(tab.dirty){const choice=await ui108.modal('Close document tab',`<p>Save ${esc(tab.model.title)} to company records before closing?</p>`,[{label:'Cancel',value:false},{label:'Discard and close',value:'discard'},{label:'Save and close',value:'save',primary:true}]);if(!choice||!current()||!documentTabs1432.includes(tab))return;if(choice==='save'){await activateTab1432(id);if(!await save())return;}}
 if(!current()||!documentTabs1432.includes(tab))return;const wasActive=id===activeTab1432,index=documentTabs1432.indexOf(tab);documentTabs1432.splice(index,1);if(!documentTabs1432.length){activeTab1432=null;await newTab1432()}else if(wasActive)loadTab1432(documentTabs1432[Math.min(index,documentTabs1432.length-1)]);else drawTabs1432();await localWrite().catch(()=>{});}
async function ensureTabs1432(){const user=activeUser(),client=ojmDb;if(tabOwner1432===user&&tabClient14370===client&&documentTabs1432.length)return;if(loadingTabs1432?.user===user&&loadingTabs1432.client===client)return loadingTabs1432.promise;const generation=++tabsGeneration14370;
 const promise=(async()=>{tabOwner1432=user;tabClient14370=client;owner=user;documentTabs1432=[];activeTab1432=null;model=null;record=null;frame=null;dirty=false;undo=[];cursor=-1;clearTimeout(timer);generation108++;const draft=await localRead().catch(()=>null);if(activeUser()!==user||ojmDb!==client||generation!==tabsGeneration14370)return;const list=draft?.tabs1432?.length?draft.tabs1432:draft?.model?[{id:crypto.randomUUID(),model:draft.model,record:draft.record,dirty:true}]:[];documentTabs1432=list.filter(t=>t.model).map(t=>({...t,id:t.id||crypto.randomUUID(),model:{...blank(),...t.model,html:safeHTML(t.model.html),settings:normalizeSettings(t.model.settings)},undo:[],cursor:-1}));if(!documentTabs1432.length)documentTabs1432=[{id:crypto.randomUUID(),model:blank(),record:null,dirty:false,undo:[],cursor:-1}];activeTab1432=draft?.activeTab1432||documentTabs1432[0].id;const tab=documentTabs1432.find(t=>t.id===activeTab1432)||documentTabs1432[0];activeTab1432=tab.id;model=structuredClone(tab.model);record=tab.record;dirty=!!tab.dirty;})();loadingTabs1432={user,client,promise};try{await promise}finally{if(loadingTabs1432?.promise===promise)loadingTabs1432=null}}
async function chooseTabTarget1432(title){captureTab1432();
 const pending=ui108.modal('Open in Document Editor',`<p>Where should <strong>${esc(title||'this document')}</strong> open?</p><label>Tab to replace<select id="docTarget1432">${documentTabs1432.map(t=>`<option value="${esc(t.id)}" ${t.id===activeTab1432?'selected':''}>${esc(t.model.title)}</option>`).join('')}</select></label>`,[{label:'Cancel',value:false},{label:'Replace selected tab',value:'replace'},{label:'Add new tab',value:'new',primary:true}]);const picker=document.getElementById('docTarget1432'),choice=await pending;return choice==='new'?'new':choice==='replace'?picker.value:null;}
async function receiveDocument1432(options={}){const user=activeUser(),client=ojmDb;if(options.savedRecord?.summary143198){try{options={...options,savedRecord:await localFirst14333.loadDocument(options.savedRecord)};}catch(e){status(e.message);return false;}}await ensureTabs1432();const current=documentGuard14370();if(activeUser()!==user||ojmDb!==client||!current())return false;if(saving){status('Wait for the document save to finish.');return false}const target=await chooseTabTarget1432(options.savedRecord?.data?.title||options.title);if(!target||!current())return false;if(target==='new'){captureTab1432();documentTabs1432.push({id:crypto.randomUUID(),model:blank(),record:null,dirty:false,undo:[],cursor:-1});loadTab1432(documentTabs1432.at(-1));}else{if(!documentTabs1432.some(t=>t.id===target))return false;await activateTab1432(target);if(!current()||!await replace108('Replace the selected document tab?')||!current()||activeTab1432!==target)return false;}
 clearTimeout(timer);generation108++;frame=null;range=null;laying108=false;const previousHost=document.getElementById(ID);if(previousHost){delete previousHost.dataset.documentTab1432;delete previousHost.dataset.documentOwner1432;}if(options.savedRecord){record=options.savedRecord;model={...blank(),...record.data,html:safeHTML(record.data.html),settings:normalizeSettings(record.data.settings)};dirty=false}else{record=null;model={...blank(),...options,html:safeHTML(options.html||'<p><br></p>'),settings:normalizeSettings(options.settings)};dirty=true}undo=[];cursor=-1;bookmark1424=null;historyGroup1429=null;const received=documentTabs1432.find(t=>t.id===activeTab1432);if(received)Object.assign(received,{model:structuredClone(model),record,dirty});return true;}

let colorPopup1432=null;
function closeColor1432(){colorPopup1432?.remove();colorPopup1432=null;}
function colorPalettes1432(host){
 const families=[['Red',['f4cccc','ea9999','e06666','cc0000','990000','660000']],['Orange',['fce5cd','f9cb9c','f6b26b','e69138','b45f06','783f04']],['Yellow',['fff2cc','ffe599','ffd966','f1c232','bf9000','7f6000']],['Green',['d9ead3','b6d7a8','93c47d','6aa84f','38761d','274e13']],['Cyan',['d0e0e3','a2c4c9','76a5af','45818e','134f5c','0c343d']],['Blue',['cfe2f3','9fc5e8','6fa8dc','3d85c6','0b5394','073763']],['Indigo',['c9daf8','a4c2f4','6d9eeb','3c78d8','1c4587','1c4587']],['Purple',['d9d2e9','b4a7d6','8e7cc3','674ea7','351c75','20124d']],['Pink',['ead1dc','d5a6bd','c27ba0','a64d79','741b47','4c1130']],['Brown',['efdfd0','dbc0a4','bf9369','9b683d','714625','4c2b13']]];
 const colors=['000000','434343','666666','999999','b7b7b7','cccccc','d9d9d9','efefef','f3f3f3','ffffff'].map((hex,i)=>({hex:'#'+hex,name:i===0?'Black':i===9?'White':'Gray '+i}));for(let row=0;row<6;row++)for(const [name,shades] of families)colors.push({hex:'#'+shades[row],name:name+' shade '+(row+1)});
 for(const input of host.querySelectorAll('[data-format=foreColor],[data-format=hiliteColor]')){const trigger=input.closest('label');input.hidden=true;input.style.display='none';trigger.classList.add('palette-trigger1432');trigger.setAttribute('role','button');trigger.tabIndex=0;trigger.setAttribute('aria-label',input.dataset.format==='foreColor'?'Font color palette':'Highlight color palette');trigger.setAttribute('aria-haspopup','dialog');
  const open=()=>{if(colorPopup1432?.dataset.format===input.dataset.format){closeColor1432();return}closeColor1432();remember();bookmark108();const pop=document.createElement('section');pop.className='doc-palette1432';pop.dataset.format=input.dataset.format;pop.setAttribute('role','dialog');pop.setAttribute('aria-label',trigger.getAttribute('aria-label'));pop.innerHTML=`<strong>${input.dataset.format==='foreColor'?'Font color':'Highlight color'}</strong><button type="button" class="palette-reset1432">${input.dataset.format==='foreColor'?'Automatic':'None'}</button><div class="palette-grid1432">${colors.map(c=>`<button type="button" style="background:${c.hex}" data-color1432="${c.hex}" aria-label="${c.name} ${c.hex}" title="${c.name} · ${c.hex}" ${input.value.toLowerCase()===c.hex?'aria-pressed="true"':''}></button>`).join('')}</div><div class="palette-custom1432"><label>Custom<input aria-label="Custom color hex" value="${esc(input.value)}" maxlength="7" placeholder="#123456"></label><button type="button">Apply</button></div><p role="alert"></p>`;document.body.append(pop);colorPopup1432=pop;const rect=trigger.getBoundingClientRect();pop.style.left=Math.max(8,Math.min(innerWidth-280,rect.left))+'px';pop.style.top=Math.max(8,Math.min(innerHeight-pop.offsetHeight-8,rect.bottom+6))+'px';
   const apply=color=>{input.value=/^#[0-9a-f]{6}$/i.test(color)?color:'#ffffff';trigger.querySelector('.color-bar1429').style.background=color;closeColor1432();command(input.dataset.format,color)};
   pop.addEventListener('mousedown',e=>{if(e.target.tagName==='BUTTON')e.preventDefault()});pop.querySelectorAll('[data-color1432]').forEach(b=>b.onclick=()=>apply(b.dataset.color1432));pop.querySelector('.palette-reset1432').onclick=()=>apply(input.dataset.format==='foreColor'?'#21382d':'transparent');pop.querySelector('.palette-custom1432>button').onclick=()=>{const hex=pop.querySelector('input').value.trim();if(!/^#[0-9a-f]{6}$/i.test(hex)){pop.querySelector('[role=alert]').textContent='Enter a six-digit hex color, such as #336699.';return}apply(hex)};pop.addEventListener('keydown',e=>{if(e.key==='Escape'){closeColor1432();trigger.focus()}const choices=[...pop.querySelectorAll('[data-color1432]')],index=choices.indexOf(document.activeElement);if(index>=0&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();choices[(index+({ArrowLeft:-1,ArrowRight:1,ArrowUp:-10,ArrowDown:10}[e.key])+choices.length)%choices.length].focus()}});
  };trigger.onmousedown=e=>e.preventDefault();trigger.onclick=e=>{e.preventDefault();open()};trigger.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();open()}};
 }
}
document.addEventListener('pointerdown',e=>{if(colorPopup1432&&!e.target.closest('.doc-palette1432,.palette-trigger1432'))closeColor1432()});

async function replace108(message){const current=documentGuard14370(),tab=activeTab1432;if(!dirty)return true;if(!admin82())return ui108.confirm('Replace temporary document',message+' Unsaved edits will be discarded.');const result=await ui108.modal('Replace current document',`<p>${esc(message)}</p><p>Save the current document to keep a company copy.</p>`,[{label:'Cancel',value:false},{label:'Replace without saving',value:'replace'},{label:'Save and replace',value:'save',primary:true}]);return current()&&activeTab1432===tab&&(result==='replace'||result==='save'&&await save())}
function db(){return new Promise((resolve,reject)=>{const req=indexedDB.open('oonjai-documents105',1);req.onupgradeneeded=()=>req.result.createObjectStore('drafts');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function localWrite(){if(!admin82())return;if(!model||owner!==activeUser())return;captureTab1432();const user=owner,client=ojmDb,payload={savedAt:new Date().toISOString(),model:structuredClone(model),record:record?{id:record.id,version:record.version}:null,activeTab1432,tabs1432:documentTabs1432.map(({id,model,record,dirty,zoom})=>({id,model:structuredClone(model),record:record?{id:record.id,version:record.version}:null,dirty,zoom}))};const database=await db();if(activeUser()!==user||ojmDb!==client){database.close();return}try{await new Promise((resolve,reject)=>{const tx=database.transaction('drafts','readwrite');tx.objectStore('drafts').put(window.deviceVault14334?deviceVault14334.pack(payload,'oonjai-documents105:'+user):payload,user);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error("Device draft save interrupted"))})}finally{database.close()}if(activeUser()===user&&ojmDb===client){durableTabs14297.clear();for(const tab of payload.tabs1432)durableTabs14297.set(tab.id,JSON.stringify(tab.model))}}
async function localRead(){if(!admin82())return null;const user=activeUser(),client=ojmDb,database=await db();try{if(activeUser()!==user||ojmDb!==client)return null;return await new Promise((resolve,reject)=>{const req=database.transaction('drafts').objectStore('drafts').get(user);req.onsuccess=()=>{try{if(activeUser()!==user||ojmDb!==client)return resolve(null);resolve(window.deviceVault14334?deviceVault14334.unpack(req.result,'oonjai-documents105:'+user):req.result)}catch(e){reject(e)}};req.onerror=()=>reject(req.error)})}finally{database.close()}}

let pendingLayout1428=false,revision1428=0,frameEvents1428=null,composing1428=false;
let historyGroup1429=null,mergeHistory1429=false;
function beforeEdit1429(e){if(!/^history/.test(e.inputType||'')&&window.payrollFields273?.stop(e,frame.contentDocument,status))return;if(e.inputType==='historyUndo'||e.inputType==='historyRedo'){e.preventDefault();historyMove(e.inputType==='historyUndo'?-1:1);return}remember();checkpoint();const type=e.inputType||'',kind=/^insert(Text|CompositionText|FromComposition|Paragraph|LineBreak)$/.test(type)?'typing':/^delete/.test(type)?'delete':type,mark=JSON.stringify(bookmark108()),now=Date.now();mergeHistory1429=!!historyGroup1429&&kind===historyGroup1429.kind&&['typing','delete'].includes(kind)&&now-historyGroup1429.time<10000&&mark===historyGroup1429.mark;historyGroup1429={kind,time:now,mark:null};}

function changed(event){recalculateVoucher14298(editor());installPaymentRolePickers560(editor());positionFooters();if(model?.settings.footerPosition==='after-content')pendingLayout1428=true;window.budgetWorkflow14316?.recalculate(editor());revision1428++;dirty=true;remember();checkpoint(!!event?.inputType&&mergeHistory1429);drawTabs1432();if(event?.inputType&&historyGroup1429)historyGroup1429.mark=JSON.stringify(bookmark108());else historyGroup1429=null;mergeHistory1429=false;clearTimeout(timer);updateCounts1428();const current=documentGuard14370(),tab=activeTab1432;timer=setTimeout(async()=>{if(!current()||tab!==activeTab1432)return;if(composing1428){changed({inputType:'insertCompositionText'});return}try{await localWrite();if(!current()||tab!==activeTab1432)return;status(admin82()?'Device draft saved · Save Document stores a company copy':'Temporary document · Edit and print · Nothing is saved');if(!laying108&&(pendingLayout1428||[...editor()?.querySelectorAll('.page-content')||[]].some(n=>n.scrollHeight>n.clientHeight+1))){pendingLayout1428=false;collect();await renderFrame(true)}}catch{status('Draft could not be stored on this device. Use Save Document or Download Draft.')}},450)}
function updateCounts1428(){recalculateVoucher14298(editor());const pages=[...editor()?.querySelectorAll('.page-content')||[]],words=pages.map(p=>p.innerText||p.textContent).join(' ').trim().split(/\s+/).filter(Boolean).length;const count=document.getElementById('docCount108'),label=document.getElementById('docWords109');if(count)count.textContent=pages.length+' page'+(pages.length===1?'':'s')+' · '+words+' words';if(label)label.textContent=words+' words'}
function pathPoint1428(node,offset){const content=(node?.nodeType===1?node:node?.parentElement)?.closest('.page-content');if(!content)return null;const path=[];for(let n=node;n!==content;n=n.parentNode)path.unshift([...n.parentNode.childNodes].indexOf(n));return {page:[...editor().querySelectorAll('.page-content')].indexOf(content),path,offset}}
function resolvePoint1428(point){if(!point)return null;let node=editor().querySelectorAll('.page-content')[point.page];for(const index of point.path)node=node?.childNodes[index];if(!node||point.offset>(node.nodeType===3?node.length:node.childNodes.length))return null;return [node,point.offset]}

function sameHistoryState14370(a,b){const {_caret1428:ac,...left}=a,{_caret1428:bc,...right}=b;return JSON.stringify(left)===JSON.stringify(right)}
function checkpoint(merge=false){if(!model)return;if(!laying108)collect();const state=structuredClone(model),previous=undo[cursor];const mark=bookmark108();if(previous&&sameHistoryState14370(state,previous)){previous._caret1428=mark;return}state._caret1428=mark;undo=undo.slice(0,cursor+1);if(merge&&cursor>0)undo[cursor]=state;else undo.push(state);if(undo.length>60)undo.shift();cursor=undo.length-1;historyButtons110()}
function historyButtons110(){const root=document.getElementById(ID);root?.querySelectorAll('[data-doc-action=undo]').forEach(b=>b.disabled=cursor<=0);root?.querySelectorAll('[data-doc-action=redo]').forEach(b=>b.disabled=cursor>=undo.length-1)}
function syncSettings110(){document.querySelectorAll('#'+ID+' [data-doc-setting],.page-setup1427 [data-doc-setting],.doc-images-dialog112 [data-doc-setting]').forEach(n=>{const v=model.settings[n.dataset.docSetting];if(n.type==='checkbox')n.checked=!!v;else n.value=v;if(['customWidth','customHeight'].includes(n.dataset.docSetting))n.disabled=model.settings.paper!=='Custom'});const title=document.querySelector('#'+ID+' [name=docTitle]');if(title)title.value=model.title}

let bookmark1424=null, selectedCells1424=new Set(), anchorCell1424=null, selectedImage1424=null, ribbonIdle1424=null;
function textPosition1424(node,offset){let total=0;for(const content of editor()?.querySelectorAll('.page-content')||[]){if(content.contains(node)){const r=frame.contentDocument.createRange();r.selectNodeContents(content);try{r.setEnd(node,offset);return total+r.toString().length}catch{return total}}total+=content.textContent.length}return total}
function bookmark108(){const r=range;if(!r||!r.startContainer?.isConnected||!editor()?.contains(r.startContainer))return bookmark1424;const tables=[...editor().querySelectorAll('.page-content table')];bookmark1424={startPoint:pathPoint1428(r.startContainer,r.startOffset),endPoint:pathPoint1428(r.endContainer,r.endOffset),start:textPosition1424(r.startContainer,r.startOffset),end:textPosition1424(r.endContainer,r.endOffset),table:cell?tables.indexOf(cell.closest('table')):-1,row:cell?.parentElement.rowIndex,col:cell?.cellIndex,cells:[...selectedCells1424].filter(c=>c.isConnected).map(c=>({table:tables.indexOf(c.closest('table')),row:c.parentElement.rowIndex,col:c.cellIndex})),image:selectedImage1424?[...editor().querySelectorAll('.page-content img')].indexOf(selectedImage1424):-1};return bookmark1424}
function caret108(mark){if(mark==null)return;if(typeof mark==='number')mark={start:mark,end:mark,table:-1};const doc=frame.contentDocument,contents=[...editor().querySelectorAll('.page-content')],point=value=>{let remaining=value;for(const content of contents){const walk=doc.createTreeWalker(content,NodeFilter.SHOW_TEXT);let node;while(node=walk.nextNode()){if(remaining<=node.length)return [node,remaining];remaining-=node.length}}const content=contents.at(-1);return [content,content?.childNodes.length||0]};let [start,a]=resolvePoint1428(mark.startPoint)||point(mark.start),[end,b]=resolvePoint1428(mark.endPoint)||point(mark.end);if(!start)return;const selected=mark.table>=0?[...editor().querySelectorAll('.page-content table')][mark.table]?.rows[mark.row]?.cells[mark.col]:null;if(selected&&!selected.textContent.trim()){start=end=selected;a=b=0}const r=doc.createRange();try{r.setStart(start,a);r.setEnd(end,b)}catch{return}const content=(start.nodeType===1?start:start.parentElement)?.closest('.page-content');content?.focus({preventScroll:true});const sel=frame.contentWindow.getSelection();sel.removeAllRanges();sel.addRange(r);range=r;remember();if(mark.cells?.length)selectCells1424(mark.cells.map(c=>[...editor().querySelectorAll('.page-content table')][c.table]?.rows[c.row]?.cells[c.col]).filter(Boolean));else selectCells1424([]);if(mark.image>=0)selectedImage1424=[...editor().querySelectorAll('.page-content img')][mark.image]||null}
function cssColor1424(value,fallback='#21382d'){if(value==='transparent'||/^rgba\([^)]*,\s*0\s*\)$/.test(value||''))return fallback;if(/^#[0-9a-f]{6}$/i.test(value||''))return value;const rgb=String(value).match(/rgba?\(\s*(\d+)[, ]+\s*(\d+)[, ]+\s*(\d+)/);return rgb?'#'+rgb.slice(1,4).map(n=>Number(n).toString(16).padStart(2,'0')).join(''):fallback}
function syncToolbar1424(){if(!frame?.contentDocument||!lastElement)return;const doc=frame.contentDocument,style=frame.contentWindow.getComputedStyle(lastElement),block=selectedBlock(),bs=frame.contentWindow.getComputedStyle(block),root=document.getElementById(ID);const set=(query,value)=>{const n=root?.querySelector(query);if(!n||document.activeElement===n)return;if(n.tagName==='SELECT'&&![...n.options].some(o=>o.value===value)){const o=document.createElement('option');o.value=o.textContent=value;n.append(o)}n.value=value;if(n.type==='color')n.closest('.doc-color107')?.querySelector('.color-bar1429')?.style.setProperty('background',value)};set('[data-format="fontName"]',style.fontFamily.split(',')[0].replace(/["']/g,'').trim());set('[data-style="fontSize"]',Math.round(parseFloat(style.fontSize)*.75*10)/10);set('[data-format="foreColor"]',cssColor1424(style.color));let highlight=style.backgroundColor,parent=lastElement;while((highlight==='rgba(0, 0, 0, 0)'||highlight==='transparent')&&parent.parentElement?.closest('.page-content')){parent=parent.parentElement;highlight=frame.contentWindow.getComputedStyle(parent).backgroundColor}set('[data-format="hiliteColor"]',cssColor1424(highlight,'#ffffff'));set('[data-format="formatBlock"]',block?.tagName==='DIV'?'p':block?.tagName.toLowerCase()||'p');set('[data-block="lineHeight"]',bs.lineHeight==='normal'?1.4:Math.round(parseFloat(bs.lineHeight)/parseFloat(bs.fontSize)*100)/100);set('[data-block="marginTop"]',Math.round(parseFloat(bs.marginTop)*.75));set('[data-block="marginBottom"]',Math.round(parseFloat(bs.marginBottom)*.75));for(const action of ['bold','italic','underline','justifyLeft','justifyCenter','justifyRight','justifyFull']){const n=root?.querySelector('[data-doc-action="'+action+'"]');if(n){const active=doc.queryCommandState(action);n.setAttribute('aria-pressed',String(active));n.classList.toggle('format-active1424',active)}}syncTable1424();syncImage1424()}
function selectCells1424(cells){editor()?.querySelectorAll('.cell-selected1424').forEach(n=>n.classList.remove('cell-selected1424'));selectedCells1424=new Set(cells.filter(n=>n?.isConnected));selectedCells1424.forEach(n=>n.classList.add('cell-selected1424'));syncTable1424()}
function grid1424(table){const rows=[...table.rows],grid=rows.map(()=>[]);for(const [y,row] of rows.entries()){let x=0;const remaining=row.parentElement.rows.length-row.sectionRowIndex;for(const td of row.cells){while(grid[y][x])x++;const height=Math.min(td.rowSpan||remaining,remaining,rows.length-y);for(let dy=0;dy<height;dy++)for(let dx=0;dx<td.colSpan;dx++)grid[y+dy][x+dx]=td;x+=td.colSpan}}return grid}
function changeTableStructure14370(table,selected,type){
 for(const row of table.rows){const remaining=row.parentElement.rows.length-row.sectionRowIndex;for(const td of row.cells)if(td.rowSpan>remaining)td.rowSpan=remaining}
 const rows=[...table.rows],grid=grid1424(table),row=selected.parentElement,y=row.rowIndex,x=grid[y].indexOf(selected),doc=table.ownerDocument;
 const make=r=>{const td=doc.createElement(r.parentElement?.tagName==='THEAD'?'th':'td');td.innerHTML='<br>';return td};
 if(type==='add-row'){
  const next=doc.createElement('tr'),width=Math.max(0,...grid.map(r=>r.length)),extended=new Set();
  for(let col=0;col<width;col++){const above=grid[y][col],continues=above&&(above.rowSpan===0||grid[y+1]?.[col]===above)&&above.parentElement.parentElement===row.parentElement;if(continues){if(above.rowSpan&& !extended.has(above))above.rowSpan++;extended.add(above)}else next.append(make(row))}
  row.after(next);
 }
 if(type==='delete-row'){
  const next=rows[y+1]?.parentElement===row.parentElement?rows[y+1]:null;
  for(const td of new Set(grid[y].filter(Boolean))){if(td.parentElement!==row){if(td.rowSpan)td.rowSpan--;continue}if(next&&(td.rowSpan===0||td.rowSpan>1)){const column=grid[y].indexOf(td),before=[...next.cells].find(c=>grid[y+1].indexOf(c)>column);if(td.rowSpan)td.rowSpan--;next.insertBefore(td,before||null)}}
  row.remove();
 }
 if(type==='add-col'){
  const column=x+selected.colSpan,extended=new Set();
  for(const [i,r] of rows.entries()){const left=grid[i][column-1],right=grid[i][column];if(left&&left===right){if(!extended.has(left))left.colSpan++;extended.add(left)}else{const before=[...r.cells].find(c=>grid[i].indexOf(c)>=column);r.insertBefore(make(r),before||null)}}
 }
 if(type==='delete-col')for(const td of new Set(grid.map(r=>r[x]).filter(Boolean))){if(td.colSpan>1)td.colSpan--;else td.remove()}
 if(type==='add-col'||type==='delete-col')for(const group of table.querySelectorAll(':scope > colgroup'))group.remove();
 if(!table.rows.length||![...table.rows].some(r=>r.cells.length))table.remove();
}
function syncTable1424(){const root=document.getElementById(ID),table=cell?.closest('table');const label=root?.querySelector('#docCellSelection1424');if(label)label.textContent=selectedCells1424.size?selectedCells1424.size+' cell'+(selectedCells1424.size>1?'s':'')+' selected':cell?'Row '+(cell.parentElement.rowIndex+1)+', column '+(cell.cellIndex+1):'Click a cell to edit; Shift selects a range';if(!table)return;const style=frame.contentWindow.getComputedStyle(cell);const set=(id,value)=>{const n=document.getElementById(id);if(n&&document.activeElement!==n)n.value=value};set('docTableWidth105',Math.round(table.getBoundingClientRect().width/table.closest('.page-content').getBoundingClientRect().width*100));set('docColumnWidth105',Math.round(cell.getBoundingClientRect().width/table.getBoundingClientRect().width*100));set('docRowHeight105',Math.round(cell.parentElement.getBoundingClientRect().height));set('docPadding105',parseFloat(style.paddingTop)||0);set('docCellColor105',cssColor1424(style.backgroundColor,'#ffffff'));set('docBorderColor105',cssColor1424(style.borderTopColor,'#a8bfae'));set('docCellAlign105',style.textAlign)}
function border1424(kind){const cells=[...selectedCells1424].filter(c=>c.isConnected);if(!cells.length&&cell?.isConnected)cells.push(cell);if(!cells.length){status('Select the cells to format first.');return}checkpoint();const width=Math.max(0,Math.min(10,Number(value('docBorderWidth105')))),line=width+'px solid '+value('docBorderColor105'),selected=new Set(cells),grid=grid1424(cells[0].closest('table')),opposite={left:'Right',right:'Left',top:'Bottom',bottom:'Top'};for(const td of cells){const y=grid.findIndex(row=>row.includes(td)),x=grid[y].indexOf(td);for(const side of ['left','right','top','bottom']){const neighbor=side==='left'?grid[y]?.[x-1]:side==='right'?grid[y]?.[x+td.colSpan]:side==='top'?grid[y-1]?.[x]:grid[y+td.rowSpan]?.[x];const apply=kind==='none'||kind==='all'||kind===side||kind==='outer'&&!selected.has(neighbor);if(apply){const border=kind==='none'?'0 none':line;td.style['border'+side[0].toUpperCase()+side.slice(1)]=border;if(neighbor)neighbor.style['border'+opposite[side]]=border}}}changed()}

function onFrame1428(target,type,handler){target.addEventListener(type,handler,{signal:frameEvents1428?.signal})}
function installTable1424(doc){let resizing=null;const root=editor();onFrame1428(root,'click',e=>{const td=e.target.closest('td,th');if(!td){selectCells1424([]);anchorCell1424=null;return}if(e.shiftKey&&anchorCell1424?.closest('table')===td.closest('table')){const grid=grid1424(td.closest('table')),aY=grid.findIndex(r=>r.includes(anchorCell1424)),bY=grid.findIndex(r=>r.includes(td)),aX=grid[aY].indexOf(anchorCell1424),bX=grid[bY].indexOf(td),cells=[];for(let y=Math.min(aY,bY);y<=Math.max(aY,bY);y++)for(let x=Math.min(aX,bX);x<=Math.max(aX,bX);x++)if(grid[y]?.[x])cells.push(grid[y][x]);selectCells1424([...new Set(cells)])}else if(e.ctrlKey||e.metaKey){const cells=new Set([...selectedCells1424].filter(c=>c.closest('table')===td.closest('table')));cells.has(td)?cells.delete(td):cells.add(td);selectCells1424([...cells]);anchorCell1424=td}else{anchorCell1424=td;selectCells1424([])}cell=td;syncTable1424()});
 onFrame1428(root,'pointermove',e=>{if(resizing)return;const td=e.target.closest('td,th');if(!td)return;const rect=td.getBoundingClientRect();td.style.cursor=Math.abs(e.clientX-rect.right)<5?'col-resize':Math.abs(e.clientY-rect.bottom)<5?'row-resize':''});
 onFrame1428(root,'pointerdown',e=>{const td=e.target.closest('td,th');if(!td||e.button!==0)return;const rect=td.getBoundingClientRect(),horizontal=Math.abs(e.clientX-rect.right)<5,vertical=Math.abs(e.clientY-rect.bottom)<5;if(!horizontal&&!vertical)return;e.preventDefault();checkpoint();cell=td;selectCells1424([td]);const table=td.closest('table'),grid=grid1424(table),y=grid.findIndex(r=>r.includes(td)),index=grid[y].indexOf(td)+td.colSpan-1,scale=table.getBoundingClientRect().width/table.offsetWidth;let cols=table.querySelector('colgroup');if(horizontal){if(!cols){cols=doc.createElement('colgroup');for(const current of grid[0]){const col=doc.createElement('col');col.style.width=current.getBoundingClientRect().width/scale/current.colSpan+'px';cols.append(col)}table.prepend(cols)}cols.querySelectorAll('col').forEach((col,i)=>{col.style.width=(grid[0][i]?.getBoundingClientRect().width||24)/scale/(grid[0][i]?.colSpan||1)+'px'});table.style.tableLayout='fixed'}resizing={table,row:td.parentElement,cols,index,startX:e.clientX,startY:e.clientY,width:parseFloat(cols?.children[index]?.style.width)||rect.width/scale,next:parseFloat(cols?.children[index+1]?.style.width)||0,height:td.parentElement.offsetHeight,horizontal,scale}});
 onFrame1428(doc,'pointermove',e=>{if(!resizing)return;e.preventDefault();const r=resizing;if(r.horizontal){const diff=(e.clientX-r.startX)/r.scale,newWidth=Math.max(24,r.width+Math.min(diff,r.next? r.next-24:diff));r.cols.children[r.index].style.width=newWidth+'px';if(r.cols.children[r.index+1])r.cols.children[r.index+1].style.width=Math.max(24,r.next-(newWidth-r.width))+'px'}else r.row.style.height=Math.max(18,r.height+(e.clientY-r.startY)/r.scale)+'px'});
 const finish=()=>{if(resizing){resizing=null;changed();syncTable1424()}};onFrame1428(doc,'pointerup',finish);onFrame1428(doc,'pointercancel',finish)
}
const wraps1424={inline:['In line with text','M3 5h18M3 10h5M16 10h5M3 15h5M16 15h5M3 20h18M9 9h6v7H9z'],left:['Wrap text to the right','M3 4h8v10H3zM14 5h7M14 9h7M14 13h7M3 18h18'],right:['Wrap text to the left','M13 4h8v10h-8zM3 5h7M3 9h7M3 13h7M3 18h18'],topbottom:['Top and bottom','M3 3h18M7 7h10v10H7zM3 21h18'],behind:['Behind text','M5 4h14v16H5zM2 8h20M2 12h20M2 16h20'],front:['In front of text','M2 5h20M2 10h20M2 15h20M2 20h20M7 6h10v12H7z']};
function imageWrapUI1424(){return '<fieldset class="doc-image-wrap1424"><legend>Selected image</legend><div class="doc-icon-row1424">'+Object.entries(wraps1424).map(([key,[title,path]])=>`<button type="button" data-image-wrap1424="${key}" title="${title}" aria-label="${title}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="${path}"/></svg></button>`).join('')+'</div><div class="doc-image-tools143151">'+[['rotate-left','↶','Rotate left 90°'],['rotate-right','↷','Rotate right 90°'],['left','Left','Align image left'],['center','Center','Center image'],['right','Right','Align image right'],['border','Border','Add image border'],['no-border','No border','Remove image border'],['delete','Delete','Delete selected image']].map(([action,label,title])=>'<button type="button" data-image-action143151="'+action+'" title="'+title+'" aria-label="'+title+'">'+label+'</button>').join('')+'</div></fieldset>'}
function syncImage1424(){document.querySelectorAll('[data-image-action143151]').forEach(b=>b.disabled=!selectedImage1424?.isConnected||!docCan1434('edit')||imageBusy143151);document.querySelectorAll('[data-image-wrap1424]').forEach(b=>{b.disabled=!selectedImage1424?.isConnected||!!selectedImage1424?.dataset.pageImage109||!docCan1434('edit');b.setAttribute('aria-pressed',String(selectedImage1424?.getAttribute('data-image-wrap')===b.dataset.imageWrap1424))})}
let imageBusy143151=false;
async function formatImage143151(action){
 const img=selectedImage1424;if(!img?.isConnected||!docCan1434('edit')||imageBusy143151)return;
 const kind=img.dataset.pageImage109,current=documentGuard14370(),tab=activeTab1432;
 if(action.startsWith('rotate-')){
  imageBusy143151=true;syncImage1424();
  try{const source=new Image();source.src=img.src;await source.decode();if(!current()||tab!==activeTab1432||!img.isConnected||selectedImage1424!==img)return;
   const canvas=document.createElement('canvas');canvas.width=source.naturalHeight;canvas.height=source.naturalWidth;const ctx=canvas.getContext('2d');ctx.translate(canvas.width/2,canvas.height/2);ctx.rotate((action==='rotate-left'?-1:1)*Math.PI/2);ctx.drawImage(source,-source.naturalWidth/2,-source.naturalHeight/2);
   const width=img.offsetWidth,height=img.offsetHeight,parent=img.closest('.page-content')||img.parentElement,scale=Math.min(1,parent.clientWidth/Math.max(1,height));checkpoint();img.src=canvas.toDataURL('image/png');img.style.width=height*scale+'px';img.style.height=width*scale+'px';
   if(kind){model.settings[kind+'Image']=img.src;model.settings[kind+'Width']=height*scale/parent.clientWidth*100;model.settings[kind+'ImageHeight110']=width*scale*25.4/96;}
  }catch(error){status('Image rotation failed: '+error.message);return}finally{imageBusy143151=false;syncImage1424();}
 }else{
  checkpoint();
  if(action==='delete'){
   if(kind)model.settings[kind+'Image']='';
   const parent=img.parentElement;img.remove();if(parent?.matches('p')&&!parent.textContent.trim()&&!parent.querySelector('img,table'))parent.remove();
   editor()?.querySelectorAll('.image-handle109').forEach(n=>n.remove());selectedImage1424=null;bookmark1424=null;range=null;
  }else if(['left','center','right'].includes(action)){
   if(kind){const parent=img.parentElement;model.settings[kind+'X']=(action==='center'?0:(action==='left'?-1:1)*(parent.clientWidth-img.offsetWidth)/2)*25.4/96;}
   else {img.setAttribute('data-image-wrap','topbottom');for(const key of ['float','position','top','left','zIndex'])img.style[key]='';img.style.display='block';img.style.clear='both';img.style.marginTop='0';img.style.marginBottom='0';img.style.marginLeft=action==='left'?'0':'auto';img.style.marginRight=action==='right'?'0':'auto';}
  }else if(action==='border'||action==='no-border'){
   const border=action==='border'?'1px solid #21382d':'0 none';img.style.border=border;if(kind)model.settings[kind+'Border143151']=action==='border';
  }else return;
 }
 pendingLayout1428=true;changed();syncImage1424();if(img.isConnected)img.dispatchEvent(new Event('image-position143151'));
}
function imageDeleteKey143151(e){
 if(e.defaultPrevented||e.isComposing||e.ctrlKey||e.metaKey||e.altKey||!['Backspace','Delete'].includes(e.key)||!selectedImage1424?.isConnected||!docCan1434('edit'))return;
 if(e.target?.closest?.('input,textarea,select'))return;
 e.preventDefault();e.stopPropagation();void formatImage143151('delete');
}
// Size newly inserted pictures to the usable space at the insertion point.
function imageSize143151(width,height){
 const node=range?.startContainer,content=(node?.nodeType===1?node:node?.parentElement)?.closest('.page-content')||editor()?.querySelector('.page-content');if(!content)return {width,height};
 const page=designSurface(content),scale=page.getBoundingClientRect().width/page.offsetWidth,box=content.getBoundingClientRect();let top=box.top;
 if(range){const caret=range.cloneRange();caret.collapse(true);const rect=caret.getBoundingClientRect();if(rect.height)top=rect.top;else {const previous=node?.nodeType===1&&range.startOffset>0?node.childNodes[range.startOffset-1]:null,anchor=previous?.getBoundingClientRect?previous:(node?.nodeType===1?node:node?.parentElement);if(anchor?.getBoundingClientRect)top=previous===anchor?anchor.getBoundingClientRect().bottom:anchor.getBoundingClientRect().top;}}
 const container=(node?.nodeType===1?node:node?.parentElement)?.closest('td,th')||content,remaining=(box.bottom-top)/scale-32,available=remaining>=80?remaining:content.clientHeight-32,factor=Math.min(1,container.clientWidth/width,available/height);
 return {width:Math.max(1,Math.round(width*factor)),height:Math.max(1,Math.round(height*factor))};
}
// A paragraph containing a picture and trailing text may split between children.
function splitImageBlock143151(node,over){
 if(!node.matches?.('p,div,blockquote')||!node.querySelector('img')||node.querySelector('table')||node.hasAttribute('data-print-signatures'))return null;
 const style=node.ownerDocument.defaultView.getComputedStyle(node);if(['avoid','avoid-page'].includes(style.breakInside)||['flex','grid'].includes(style.display)||Number(style.columnCount)>1)return null;
 const children=[...node.childNodes];if(children.length<2)return null;node.replaceChildren();let fitted=false;
 for(let i=0;i<children.length;i++){node.append(children[i]);if(over()){if(!fitted){node.replaceChildren(...children);return null}children[i].remove();const rest=node.cloneNode(false);rest.append(...children.slice(i));return rest;}if(children[i].nodeType===1||children[i].textContent.trim())fitted=true;}
 return null;
}
function applyImageWrap1424(kind){const img=selectedImage1424;if(!docCan1434('edit')||img?.dataset.pageImage109)return;if(!img?.isConnected){status('Click the image you want to format first.');return}checkpoint();img.setAttribute('data-image-wrap',kind);for(const key of ['float','position','top','left','zIndex','display','clear'])img.style[key]='';img.style.margin='6px';if(kind==='left'||kind==='right')img.style.float=kind;else if(kind==='topbottom'){img.style.display='block';img.style.clear='both';img.style.margin='8px auto'}else if(kind==='behind'||kind==='front'){const parent=img.closest('.page-content'),a=img.getBoundingClientRect(),b=parent.getBoundingClientRect(),scale=parent.closest('.page').getBoundingClientRect().width/parent.closest('.page').offsetWidth;img.style.position='absolute';img.style.left=Math.max(0,(a.left-b.left)/scale)+'px';img.style.top=Math.max(0,(a.top-b.top)/scale)+'px';img.style.zIndex=kind==='behind'?'-1':'2'}pendingLayout1428=true;changed();syncImage1424()}
function bindRibbon1424(host){clearTimeout(ribbonIdle1424);const tabs=[...host.querySelectorAll('[data-doc-tab]')];host.openRibbon1424=index=>{tabs.forEach((tab,i)=>{tab.setAttribute('aria-selected',String(i===index));tab.setAttribute('aria-expanded',String(i===index));host.querySelector('#docPanel107-'+i).hidden=i!==index});schedule()};const close=()=>{host.querySelectorAll('[role=tabpanel]').forEach(p=>p.hidden=true);tabs.forEach(t=>t.setAttribute('aria-expanded','false'));host.querySelector('#docTablePanel113').hidden=true};function schedule(){clearTimeout(ribbonIdle1424);ribbonIdle1424=setTimeout(close,12000)}tabs.forEach((tab,i)=>{tab.onclick=()=>{const panel=host.querySelector('#docPanel107-'+i);if(!panel.hidden)close();else host.openRibbon1424(i)};tab.setAttribute('aria-expanded',String(i===0))});for(const event of ['pointerdown','input','keydown','focusin'])host.querySelector('.doc-ribbon107').addEventListener(event,schedule);host.querySelectorAll('[data-doc-border1424]').forEach(b=>{b.onmousedown=e=>e.preventDefault();b.onclick=()=>border1424(b.dataset.docBorder1424)});host.querySelectorAll('[data-image-action143151]').forEach(b=>{b.onmousedown=e=>e.preventDefault();b.onclick=()=>void formatImage143151(b.dataset.imageAction143151)});host.querySelectorAll('[data-image-wrap1424]').forEach(b=>{b.onmousedown=e=>e.preventDefault();b.onclick=()=>applyImageWrap1424(b.dataset.imageWrap1424)});syncImage1424();schedule()}

function remember(){const sel=frame?.contentWindow?.getSelection();if(sel?.rangeCount&&editor()?.contains(sel.anchorNode)){range=sel.getRangeAt(0).cloneRange();lastElement=sel.anchorNode.nodeType===1?sel.anchorNode:sel.anchorNode.parentElement;cell=lastElement.closest('td,th');bookmark108();syncToolbar1424()}}
function restore(){const scroll=frame.contentWindow.scrollY;const existing=range&&editor()?.contains(range.commonAncestorContainer);const content=existing?(range.startContainer.nodeType===1?range.startContainer:range.startContainer.parentElement)?.closest('.page-content'):null;frame.focus({preventScroll:true});if(existing){content?.focus({preventScroll:true});const sel=frame.contentWindow.getSelection();sel.removeAllRanges();sel.addRange(range)}else if(bookmark1424)caret108(bookmark1424);else{const target=[...editor().querySelectorAll('.page-content')].at(-1);target?.focus({preventScroll:true});const r=frame.contentDocument.createRange();r.selectNodeContents(target||editor());r.collapse(false);const sel=frame.contentWindow.getSelection();sel.removeAllRanges();sel.addRange(r);range=r}frame.contentWindow.scrollTo(0,scroll)}
function command(name,value){if(selectedImage1424?.isConnected&&['justifyLeft','justifyCenter','justifyRight'].includes(name))return formatImage143151(name.replace('justify','').toLowerCase());historyGroup1429=null;restore();if(/^(insert|delete|cut)/i.test(name)&&window.payrollFields273?.blocked(frame.contentDocument)){status('Calculated figures stay unchanged. Edit them in Payroll, then generate a new report.');return}frame.contentDocument.execCommand('styleWithCSS',false,true);frame.contentDocument.execCommand(name,false,value);remember();checkpoint();changed()}
function selectedBlock(){let n=lastElement;while(n&&n!==editor()){if(/^(P|DIV|H[1-6]|LI|BLOCKQUOTE|TD|TH)$/.test(n.tagName))return n;n=n.parentElement}return editor()}
function blockStyle(name,value){restore();const block=selectedBlock();block.style[name]=value;checkpoint();changed()}
function spanStyle(name,value){restore();const s=frame.contentWindow.getSelection();if(s.isCollapsed){blockStyle(name,value);return}const r=s.getRangeAt(0),span=frame.contentDocument.createElement('span');span.style[name]=value;span.append(r.extractContents());r.insertNode(span);r.selectNodeContents(span);s.removeAllRanges();s.addRange(r);remember();checkpoint();changed()}
function insert(html){pendingLayout1428=true;command('insertHTML',safeHTML(html))}
function baseStyle(){const s=model.settings;return `*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{margin:0;color:#21382d;font:${s.size}pt ${s.font},Arial,sans-serif;line-height:${s.line}}p{margin:0 0 8pt}h1,h2,h3{color:#174f3d;line-height:1.2}table{border-collapse:collapse;width:100%;table-layout:fixed;margin:8pt 0}td,th{border:1px solid #a8bfae;padding:5px;vertical-align:top;overflow-wrap:anywhere}th{background:#e1eee2;color:#174f3d;text-align:left;font-weight:700!important}blockquote{margin:10pt 0;padding:10pt 14pt;border-left:4px solid #008563;background:#eaf2e6}img{max-width:100%;height:auto}hr{border:0;border-top:2px solid #008563;margin:12pt 0}a{color:#007454}[data-page-break]{break-before:page;border-top:1px dashed #b0bbae;min-height:8px;margin:12px 0}li{margin-bottom:4pt}`}
function historyMove(delta){historyGroup1429=null;mergeHistory1429=false;clearTimeout(timer);if(laying108)return;if(delta<0)checkpoint();const index=cursor+delta;if(index<0||index>=undo.length)return;cursor=index;const {_caret1428,...state}=undo[cursor];model=structuredClone(state);bookmark1424=structuredClone(_caret1428);range=null;cell=null;dirty=true;syncSettings110();historyButtons110();return renderFrame(true).then(()=>localWrite().catch(()=>{}))}

function placementUI241(kind){const key=kind+'Placement',label=kind==='header'?'Header on':'Footer on',single=kind==='header'?['first','First page only']:['last','Last page only'];return `<label>${label}<select data-plain14285 data-doc-setting="${key}" aria-label="${label}">${[['all','Every page'],single,['none','None']].map(([value,text])=>`<option value="${value}" ${model.settings[key]===value?'selected':''}>${text}</option>`).join('')}</select></label>`}
function footerPositionUI(){return `<label>Footer position<select data-plain14285 data-doc-setting="footerPosition" aria-label="Footer position">${[['bottom','Bottom of page'],['after-content','Below content']].map(([value,label])=>`<option value="${value}" ${model.settings.footerPosition===value?'selected':''}>${label}</option>`).join('')}</select></label><label>Space above footer (below content)<select data-plain14285 data-doc-setting="footerContentLines275" aria-label="Space above footer">${[2,3].map(n=>`<option value="${n}" ${Number(model.settings.footerContentLines275)===n?'selected':''}>${n} lines</option>`).join('')}</select></label>`}
function footerGap275(s){return s.footerPosition==='after-content'?Math.max(s.footerGap,Number(s.footerContentLines275||2)*s.size*s.line*25.4/72):s.footerGap}
function numberArea275(s){return s.pageNumbers?7:0}
function footerReserve275(s,visible,area){return numberArea275(s)+(visible?area+footerGap275(s):0)}
function settingsUI(){const s=model.settings;return `<details><summary>Page, header and footer</summary><div class="doc-options105"><label>Paper<select data-doc-setting="paper">${opt(Object.keys(presets),s.paper)}</select></label>${input('Custom width (mm)','customWidth',s.customWidth,'number','min=20 max=1500')}${input('Custom height (mm)','customHeight',s.customHeight,'number','min=20 max=1500')}<label>Orientation<select data-doc-setting="orientation">${opt(['portrait','landscape'],s.orientation)}</select></label>${['top','right','bottom','left'].map(k=>input(k[0].toUpperCase()+k.slice(1)+' margin (mm)',k,s[k],'number','min="0" max="70"')).join('')}${input('Header gap (mm)','headerGap',s.headerGap,'number','min="0" max="30"')}${input('Header area (mm)','headerHeight',s.headerHeight,'number','min="0" max="60"')}${input('Footer gap (mm)','footerGap',s.footerGap,'number','min="0" max="30"')}${input('Footer area (mm)','footerHeight',s.footerHeight,'number','min="0" max="60"')}<label><input type="checkbox" data-doc-setting="applyHeader" ${s.applyHeader?'checked':''}> Apply header</label><label><input type="checkbox" data-doc-setting="applyFooter" ${s.applyFooter?'checked':''}> Apply footer</label>${placementUI241('header')}${placementUI241('footer')}${footerPositionUI()}<label>Page numbers<input type="checkbox" data-doc-setting="pageNumbers" ${s.pageNumbers?'checked':''}></label><label>Company name<input type="checkbox" data-doc-setting="showBusinessName" ${s.showBusinessName?'checked':''}></label>${btn('Defaults','defaults')}</div></details>`}
function toolbar(){return `<div class="doc-toolbar105" role="toolbar" aria-label="Text formatting"><div class="doc-group107"><div>${btn('Undo','undo')}${btn('Redo','redo')}</div><small>History</small></div><div class="doc-group107"><div><label>Font<select data-format="fontName">${opt(['Arial','Georgia','Times New Roman','Verdana'],'Arial')}</select></label><label>Size<input type="number" min="6" max="72" value="11" data-style="fontSize" data-unit="pt"></label></div><div>${btn('<b>B</b>','bold')}${btn('<i>I</i>','italic')}${btn('<u>U</u>','underline')}<label class="doc-color107" title="Text color"><span class="color-symbol1429" aria-hidden="true">A</span><span class="color-bar1429" style="background:#21382d"></span><input aria-label="Font color" type="color" value="#21382d" data-format="foreColor"></label><label class="doc-color107" title="Highlight color"><svg class="highlight-symbol1429" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m14 3 7 7-9 9-7-7zM5 12l-2 6 3 3 6-2M3 21h7"/></svg><span class="color-bar1429" style="background:#fff0c2"></span><input aria-label="Text highlight color" type="color" value="#fff0c2" data-format="hiliteColor"></label></div><small>Font</small></div><div class="doc-group107"><div>${btn('Bullets','insertUnorderedList')}${btn('Numbers','insertOrderedList')}${btn('Outdent','outdent')}${btn('Indent','indent')}</div><div>${btn('Left','justifyLeft')}${btn('Center','justifyCenter')}${btn('Right','justifyRight')}${btn('Justify','justifyFull')}</div><small>Paragraph</small></div><div class="doc-group107"><label>Style<select data-format="formatBlock">${[['p','Normal'],['h1','Heading 1'],['h2','Heading 2'],['h3','Heading 3'],['blockquote','Quotation']].map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></label><small>Styles</small></div><div class="doc-group107">${btn('Clear formatting','removeFormat')}${btn('Columns…','columns')}${btn('Spacing & design…','design')}<small>Layout</small></div></div>
 <details><summary>Paragraph spacing and design</summary><div class="doc-options105"><label>Line spacing<input type="number" min="1" max="3" step=".1" value="1.4" data-block="lineHeight"></label><label>Before (pt)<input type="number" min="0" max="80" value="0" data-block="marginTop" data-unit="pt"></label><label>After (pt)<input type="number" min="0" max="80" value="8" data-block="marginBottom" data-unit="pt"></label><label>Letter spacing (pt)<input type="number" min="-1" max="10" step=".1" value="0" data-style="letterSpacing" data-unit="pt"></label><label>Block background<input type="color" value="#eaf2e6" data-block="backgroundColor"></label><label>Line color<input id="docLineColor105" type="color" value="#008563"></label><label>Line thickness (px)<input id="docLineWidth105" type="number" min="1" max="12" value="2"></label>${btn('Quotation box','quote')}${btn('Horizontal line','rule')}${btn('Update selected line','rule-update')}${btn('Page break','page-break')}</div></details>
 <details><summary>Table controls</summary><div class="doc-options105 doc-table-controls1424">
<fieldset><legend>Insert</legend><label>Rows<input id="docRows105" type="number" value="3" min="1" max="100"></label><label>Columns<input id="docCols105" type="number" value="3" min="1" max="15"></label>${btn('Insert table','table')}</fieldset>
<fieldset><legend>Structure</legend><div class="doc-icon-row1424">${btn('Add row below','add-row')}${btn('Add column right','add-col')}${btn('Delete row','delete-row')}${btn('Delete column','delete-col')}${btn('Delete table','delete-table')}</div><small id="docCellSelection1424">Select a cell; Shift selects a range</small></fieldset>
<fieldset><legend>Size</legend><label>Table (%)<input id="docTableWidth105" type="number" min="10" max="100" value="100"></label><label>Column (%)<input id="docColumnWidth105" type="number" min="1" max="100" placeholder="Auto"></label><label>Row height (px)<input id="docRowHeight105" type="number" min="0" max="500" value="26"></label><label>Padding (px)<input id="docPadding105" type="number" min="0" max="40" value="5"></label>${btn('Apply sizes','table-style')}${btn('Fit row to content','row-auto1428')}<small>0 fits the row to its text. Reduce padding for a tighter row.</small></fieldset>
<fieldset><legend>Borders</legend><label>Width (px)<input id="docBorderWidth105" type="number" min="0" max="10" value="1"></label><label>Color<input id="docBorderColor105" type="color" value="#a8bfae"></label><div class="doc-icon-row1424">${['left','right','top','bottom','outer','all','none'].map(k=>`<button type="button" data-doc-border1424="${k}" title="${k==='none'?'Remove borders':k[0].toUpperCase()+k.slice(1)+' border'+(['all','outer'].includes(k)?'s':'')}" aria-label="${k} borders"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="4" y="4" width="16" height="16" stroke-dasharray="2 2" opacity=".3"/><path stroke-width="2.5" d="${({left:'M4 4v16',right:'M20 4v16',top:'M4 4h16',bottom:'M4 20h16',outer:'M4 4h16v16H4z',all:'M4 4h16v16H4zM12 4v16M4 12h16',none:'M5 5l14 14M19 5L5 19'})[k]}"/></svg></button>`).join('')}</div></fieldset>
<fieldset><legend>Selected cells</legend><label>Fill<input id="docCellColor105" type="color" value="#ffffff"></label><label>Alignment<select id="docCellAlign105">${opt(['left','center','right','justify'],'left')}</select></label>${btn('Apply fill & alignment','cell-style')}</fieldset>
</div></details>`}
function ribbonUI(){const temp=document.createElement('div');temp.innerHTML=toolbar();const details=[...temp.querySelectorAll(':scope>details')],home=temp.querySelector('.doc-toolbar105'),page=document.createElement('div');page.innerHTML=settingsUI();page.querySelectorAll('[data-doc-setting="applyHeader"],[data-doc-setting="applyFooter"]').forEach(n=>n.closest('label').remove());
const pageOptions=page.querySelector('.doc-options105');
for(const [title,keys] of [['Paper',['paper','orientation','customWidth','customHeight']],['Margins',['top','bottom','right','left']],['Header',['headerPlacement','headerHeight','headerGap']],['Footer',['footerPlacement','footerPosition','footerContentLines275','footerHeight','footerGap']],['Options',['pageNumbers','showBusinessName']]]){
 const group=document.createElement('fieldset');group.className='doc-page-group111';group.dataset.pageGroup137=title.toLowerCase();const legend=document.createElement('legend');legend.textContent=title;group.append(legend);
 for(const key of keys){const label=pageOptions.querySelector('[data-doc-setting="'+key+'"]')?.closest('label');if(label)group.append(label)}
 if(title==='Options')group.append(pageOptions.querySelector('[data-doc-action="defaults"]'));
 pageOptions.append(group);
}
const labels=['Home','Insert','Page Setup'];const toggle=(label,key)=>`<label class="doc-toggle109"><input type="checkbox" data-doc-setting="${key}" ${model.settings[key]?'checked':''}>${label}</label>`;home.insertAdjacentHTML('beforeend',`<div class="doc-group109"><div class="doc-toggle-row109">${toggle('Header','applyHeader')}${toggle('Footer','applyFooter')}</div>${btn('Images','images109')}<span id="docWords109">0 words</span></div>`);const columns=home.querySelector('[data-doc-action=columns]'),wrap=document.createElement('div');wrap.className='doc-columns110';columns.before(wrap);wrap.append(columns);wrap.insertAdjacentHTML('beforeend',`<div id="docColumns110" class="doc-columns-menu110" hidden role="menu">${[1,2,3].map(n=>`<button type="button" data-column110="${n}" role="menuitem" title="${n} column${n>1?'s':''}"><span class="column-preview110">${'<i></i>'.repeat(n)}</span><span>${n} column${n>1?'s':''}</span></button>`).join('')}</div>`);const insert=`<div class="doc-insert-tab110" role="toolbar" aria-label="Insert elements">${[['Image','image109'],['Table','table109'],['Link','link109'],['Horizontal line','rule'],['Page break','page-break'],['Chart','chart109']].map(([t,a])=>btn(t,a)).join('')}</div>`;const content=[home.outerHTML,insert+imageWrapUI1424()+'<section id="docTablePanel113" class="doc-table-panel113" hidden><div class="doc-table-panel-title113"><strong>Table settings</strong><button type="button" data-doc-action="close-table113" aria-label="Close table settings">×</button></div>'+details[1].querySelector('.doc-options105').outerHTML+'</section>',page.querySelector('.doc-options105').outerHTML];return `<div class="doc-ribbon107"><div class="doc-tabs107" role="tablist">${labels.map((label,i)=>`<button type="button" role="tab" aria-selected="${i===0}" data-doc-tab="${i}">${label}</button>`).join('')}</div>${content.map((html,i)=>`<div role="tabpanel" id="docPanel107-${i}"${i?' hidden':''}>${html}</div>`).join('')}</div><div id="docDesign108" hidden>${details[0].innerHTML.replace(/<summary>.*?<\/summary>/,'')}</div>`}
function bindSettings108(root){root.querySelectorAll('[data-doc-setting]').forEach(n=>n.onchange=()=>{collect();const k=n.dataset.docSetting;
 if(['paper','orientation','customWidth','customHeight'].includes(k)&&isPaymentForm(model)&&!model.settings.paymentDesignSize)model.settings.paymentDesignSize=paperDimensions(model.settings);
 model.settings[k]=n.type==='checkbox'?n.checked:typeof defaults()[k]==='number'?Math.max(0,Math.min(Number(n.max)||1500,Number(n.value)||0)):n.value;if(k==='headerPlacement'||k==='footerPlacement')model.settings[k==='headerPlacement'?'applyHeader':'applyFooter']=n.value!=='none';if((k==='applyHeader'||k==='applyFooter')&&n.checked){const placement=k==='applyHeader'?'headerPlacement':'footerPlacement';if(model.settings[placement]==='none')model.settings[placement]=k==='applyHeader'?'first':'last';}model.settings=normalizeSettings(model.settings);document.querySelectorAll('[data-doc-setting="'+k+'"]').forEach(x=>{if(x!==n){if(x.type==='checkbox')x.checked=n.checked;else x.value=n.value}});dirty=true;checkpoint();drawTemplateSave14298();syncSettings110();renderFrame(true).then(()=>localWrite());});syncSettings110()}
let menuController1426;
function compactMenus1426(host){
 menuController1426?.abort();const events=new AbortController();menuController1426=events;const on=(n,type,fn)=>n.addEventListener(type,fn,{signal:events.signal});clearTimeout(ribbonIdle1424);
 const shell=host.querySelector('.doc-shell105'),ribbon=host.querySelector('.doc-ribbon107'),home=host.querySelector('.doc-toolbar105'),insertPanel=host.querySelector('#docPanel107-1'),pagePanel=host.querySelector('#docPanel107-2'),tablePanel=host.querySelector('#docTablePanel113'),design=host.querySelector('#docDesign108');
 host.classList.add('menus1426');const bar=document.createElement('nav');bar.className='doc-menu-bar1426';bar.setAttribute('aria-label','Document menus');bar.setAttribute('role','menubar');ribbon.before(bar);
 const quick=document.createElement('div');quick.className='doc-quick1426';quick.setAttribute('role','toolbar');quick.setAttribute('aria-label','Text formatting');bar.after(quick);
 const panels=new Map(),buttons=new Map();let active=null,anchor=null;
 function close(focus=false){const lastButton=anchor;anchor?.setAttribute('aria-expanded','false');panels.forEach(p=>p.hidden=true);buttons.forEach(b=>b.setAttribute('aria-expanded','false'));active=null;anchor=null;if(focus)lastButton?.focus({preventScroll:true})}
 function position(){if(!active)return;const p=panels.get(active),a=anchor.getBoundingClientRect();p.style.left=Math.max(8,Math.min(a.left,innerWidth-p.offsetWidth-8))+'px';const above=innerWidth<=700&&a.top>innerHeight/2;const space=above?a.top-16:innerHeight-a.bottom-16;p.style.maxHeight=Math.max(100,space)+'px';p.style.top=(above?Math.max(8,a.top-p.offsetHeight-6):Math.min(a.bottom+3,innerHeight-100))+'px';}
 function open(key,source=buttons.get(key),focus=false){if(key==='table'){close();remember();bookmark108();return setTableSidebar14298(true)}if(key==='reports'){close();window.ReportLibrary14285?.open();return}if(key==='page'){close();pageSetup1427();return}remember();bookmark108();close();const p=panels.get(key);if(!p)return;active=key;anchor=source;anchor?.setAttribute('aria-expanded','true');p.hidden=false;buttons.get(key)?.setAttribute('aria-expanded','true');position();if(focus)p.querySelector('button:not(:disabled),select,input')?.focus({preventScroll:true})}
 host.menu1426={open,close};host.openRibbon1424=index=>open(index===2?'page':index===1?'insert':'format');
 for(const [key,label] of [['file','File'],['edit','Edit'],['view','View'],['insert','Insert'],['format','Layout'],['reports','Reports'],...(admin82()?[['documents','Documents']]:[])]){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.id='docMenuButton1426-'+key;b.dataset.menu1426=key;b.setAttribute('role','menuitem');b.setAttribute('aria-haspopup','true');b.setAttribute('aria-expanded','false');b.setAttribute('aria-controls','docMenu1426-'+key);bar.append(b);buttons.set(key,b);
  const panel=document.createElement('div');panel.id='docMenu1426-'+key;panel.className='doc-menu1426 doc-menu-'+key+'1426';panel.dataset.popup1426=key;panel.setAttribute('role',['table','page','format'].includes(key)?'dialog':'menu');panel.setAttribute('aria-label',label);panel.hidden=true;shell.append(panel);panels.set(key,panel);
  on(b,'mousedown',e=>e.preventDefault());on(b,'click',()=>active===key?close():open(key));
  on(b,'keydown',e=>{const order=[...buttons.keys()],index=order.indexOf(key);if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const next=order[e.key==='Home'?0:e.key==='End'?order.length-1:(index+(e.key==='ArrowRight'?1:-1)+order.length)%order.length];buttons.get(next).focus();if(active)open(next)}else if(e.key==='ArrowDown'){e.preventDefault();open(key,b,true)}});
  on(panel,'keydown',e=>{if(e.key==='Escape'){e.preventDefault();close(true)}else if(['ArrowDown','ArrowUp'].includes(e.key)&&e.target.tagName==='BUTTON'){const items=[...panel.querySelectorAll('button:not(:disabled)')].filter(n=>n.getClientRects().length);e.preventDefault();items[(items.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus()}})
 }
 const pageStore=document.createElement('div');pageStore.hidden=true;pageStore.id='docPageStore1427';shell.append(pageStore);panels.set('page',pageStore);
 const line=p=>{const n=document.createElement('hr');n.setAttribute('role','separator');p.append(n)};
 const menuPaths14311={"new": "M5 3h10l4 4v14H5zM15 3v5h4M8 14h8M12 10v8", "list": "M3 7h7l2 3h10l-3 10H3zM3 7V4h7l2 3h8v3", "import112": "M5 3h14v18H5M2 12h13m-4-4 4 4-4 4", "restore": "M4 9a8 8 0 1 1-1 7M4 3v6h6M12 7v6l4 2", "save": "M4 3h14l3 3v15H3V3zM7 3v6h10V3M7 21v-8h10v8", "company-templates14298": "M3 3h18v18H3zM3 9h18M9 9v12", "duplicate": "M8 8h13v13H8zM16 8V3H3v13h5", "export": "M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5", "page-setup": "M5 3h14v18H5zM8 7h8M8 12h8M8 17h5", "print": "M6 8V3h12v5M6 17H3V8h18v9h-3M6 13h12v8H6z", "select-all1426": "M3 8V3h5m8 0h5v5m0 8v5h-5M8 21H3v-5M7 8h10M7 12h10M7 16h10", "zoom-in": "M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14M15 15l6 6M6 10h8M10 6v8", "zoom-out": "M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14M15 15l6 6M6 10h8", "fit": "M3 4v16M21 4v16M4 12h16M8 8l-4 4 4 4m8-8 4 4-4 4", "expand": "M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6", "compact1426": "M3 5h18v14H3zM3 10h18M7 7h1m3 0h1m3 0h1", "signatories14297": "M3 21h18M5 17l1-5L17 1l5 5-11 11-6 1M14 4l5 5", "images109": "M4 3h16v18H4zM4 8h16M4 16h16M8 5h8M8 19h8"};
 function item(key,label,type,shortcut='',custom){const b=document.createElement('button');b.type='button';b.className='doc-menu-item1426';b.dataset.docAction=type;b.setAttribute('role','menuitem');const original=home.querySelector('[data-doc-action="'+type+'"]')||host.querySelector('[data-doc-action="'+type+'"]');const svg=original?.querySelector('svg');b.innerHTML=`<span class="doc-menu-icon1426">${svg?.outerHTML||(menuPaths14311[type]?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+menuPaths14311[type]+'"/></svg>':'')}</span><span>${label}</span>${shortcut?'<kbd>'+shortcut+'</kbd>':''}`;on(b,'mousedown',e=>e.preventDefault());on(b,'click',()=>{close();if(custom)custom();else action(type)});panels.get(key).append(b);return b}
 for(const [label,type,shortcut] of [['New document','new',''],['Open…','list',''],['Import…','import112',''],['Restore device draft…','restore',''],['Save document','save','Ctrl+S'],['Templates…','company-templates14298',''],['Copy document','duplicate',''],['Download…','export',''],['Adjust page…','page-setup',''],['Print…','print','Ctrl+P']])item('file',label,type,shortcut);
 for(const [label,type,shortcut] of [['Undo','undo','Ctrl+Z'],['Redo','redo','Ctrl+Y'],['Clear formatting','removeFormat','']])item('edit',label,type,shortcut);
 item('edit','Select all text','select-all1426','Ctrl+A',()=>{restore();const sel=frame.contentWindow.getSelection(),r=frame.contentDocument.createRange();r.selectNodeContents(editor());sel.removeAllRanges();sel.addRange(r);remember()});
 for(const [label,type] of [['Magnify','zoom-in'],['Reduce zoom','zoom-out'],['Fit to width','fit'],['Expand workspace','expand']])item('view',label,type);
 item('view','Toolbar visibility','compact1426','Ctrl+Shift+F',()=>{quick.hidden=!quick.hidden;resizeCanvas()});
 for(const [label,type] of [['Signatories…','signatories14297'],['Image…','image109'],['Table…','table109'],['Link…','link109'],['Horizontal line','rule'],['Page break','page-break'],['Chart…','chart109'],['Banners / header & footer…','images109']])item('insert',label,type);
 const wraps=insertPanel.querySelector('.doc-image-wrap1424');line(panels.get('insert'));panels.get('insert').append(wraps);
 if(admin82()){
  for(const [label,type] of [['Invoice','invoice'],['Receipt','receipt'],['Voucher','voucher']]){
   item('documents',label,'create-'+type,'',()=>window.vouchers14299?.createDocument(type).catch(error=>status(error.message)));
  }
  line(panels.get('documents'));item('documents','Reference numbers…','reference-numbers547','',()=>window.vouchers14299?.open());
 }
 const format=panels.get('format');for(const [label,type] of [['Bulleted list','insertUnorderedList'],['Numbered list','insertOrderedList'],['Increase indent','indent'],['Decrease indent','outdent']])item('format',label,type);line(format);
 const alignment=document.createElement('div');alignment.className='doc-menu-alignment1426';alignment.setAttribute('aria-label','Text alignment');for(const key of ['justifyLeft','justifyCenter','justifyRight','justifyFull'])alignment.append(home.querySelector('[data-doc-action='+key+']'));format.append(alignment);
 const columnButtons=home.querySelector('#docColumns110');columnButtons.hidden=false;columnButtons.className='doc-menu-columns1426';columnButtons.removeAttribute('role');const colLabel=document.createElement('small');colLabel.textContent='Text columns';format.append(colLabel,columnButtons);design.hidden=false;format.append(design);
 tablePanel.hidden=false;tablePanel.querySelector('.doc-table-panel-title113')?.remove();const sidebar=document.createElement('aside');sidebar.id='docTableSidebar14298';sidebar.className='doc-table-sidebar14298';sidebar.hidden=true;sidebar.setAttribute('aria-label','Table Settings');sidebar.innerHTML='<header><strong>Table Settings</strong><button type="button" aria-label="Close Table Settings">×</button></header>';sidebar.querySelector('button').onclick=()=>setTableSidebar14298(false);sidebar.append(tablePanel);host.querySelector('.doc-canvas105').append(sidebar);pagePanel.hidden=false;panels.get('page').append(...pagePanel.childNodes);
 const toggleRow=home.querySelector('.doc-toggle-row109');panels.get('page').prepend(toggleRow);
 let pageDialogOpen=false;async function pageSetup1427(){if(pageDialogOpen)return;pageDialogOpen=true;remember();bookmark108();const done=ui108.modal('Page setup','<div class="doc-page-dialog1427"></div>',[{label:'Done',value:true,primary:true}],true);const overlay=document.querySelector('.ui-overlay108:last-child');overlay.classList.add('page-setup1427');overlay.querySelector('.doc-page-dialog1427').append(...pageStore.childNodes);try{await done}finally{pageStore.append(...overlay.querySelector('.doc-page-dialog1427').childNodes);pageDialogOpen=false}}
 function quickAction(type){const b=home.querySelector('[data-doc-action="'+type+'"]')||host.querySelector('.doc-actions105 [data-doc-action="'+type+'"]');if(b){b.title=b.getAttribute('aria-label')||({save:'Save document',print:'Print','voucher-save14299':'Save'}[type])||type;b.setAttribute('aria-label',b.title);quick.append(b)}return b}
 const separator=()=>{const span=document.createElement('span');span.className='doc-quick-separator1426';span.setAttribute('aria-hidden','true');quick.append(span)};
 quickAction('undo');quickAction('redo');if(model?.voucher14299){quickAction('receipt-details245');quickAction('receipt-pdf245');quickAction('receipt-share245');}if(model?.voucher14299)quickAction('voucher-save14299');const print=quickAction('print');if(print&&!print.querySelector('svg'))print.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 8V3h12v5M6 17H3V8h18v9h-3M6 13h12v8H6zM17 11h1"/></svg>';
 separator();const zoom=host.querySelector('#docZoom108');zoom.title='Document zoom';zoom.setAttribute('aria-live','polite');const zoomOut=host.querySelector('.doc-bottom108 [data-doc-action=zoom-out]'),zoomIn=host.querySelector('.doc-bottom108 [data-doc-action=zoom-in]');for(const [button,label] of [[zoomOut,'Zoom out'],[zoomIn,'Zoom in']]){button.title=label;button.setAttribute('aria-label',label)}quick.append(zoomOut,zoom,zoomIn);separator();
 for(const selector of ['[data-format="fontName"]','[data-style="fontSize"]']){const node=home.querySelector(selector),label=node.closest('label');label.classList.add('doc-inline-field1426');for(const child of [...label.childNodes])if(child.nodeType===3)child.remove();node.setAttribute('aria-label',selector.includes('fontName')?'Font':'Font size');quick.append(label)}
 separator();for(const key of ['bold','italic','underline'])quickAction(key);for(const key of ['foreColor','hiliteColor'])quick.append(home.querySelector('[data-format="'+key+'"]').closest('label'));separator();
 const styles=home.querySelector('[data-format="formatBlock"]');styles.setAttribute('aria-label','Paragraph style');quick.append(styles);
 for(const [key,title,path] of [['format','Alignment and spacing','M4 5h16M4 10h11M4 15h16M4 20h11']]){const b=document.createElement('button');b.type='button';b.dataset.openMenu1426=key;b.title=title;b.setAttribute('aria-label',title);b.setAttribute('aria-haspopup','true');b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="'+path+'"/></svg>';on(b,'mousedown',e=>e.preventDefault());on(b,'click',()=>active===key?close():open(key,b));quick.append(b)}
 const title=host.querySelector('.doc-title105'),name=title.querySelector('.doc-name107');title.querySelector('h2')?.remove();title.prepend(name);const statusNode=host.querySelector('#docStatus105');statusNode.title='Device drafts save automatically. Use File → Save document to store a company copy.';
 const wordCount=home.querySelector('#docWords109');if(wordCount)host.querySelector('.doc-bottom108').append(wordCount);
 const actions=host.querySelector('.doc-actions105');for(const input of actions.querySelectorAll('input'))shell.append(input);actions.remove();ribbon.remove();historyButtons110();
 on(document,'pointerdown',e=>{if(active&&!e.target.closest('.doc-menu1426,.doc-menu-bar1426,[data-open-menu1426],[data-mobile-doc1443]'))close()});on(document,'keydown',e=>{if(e.key==='Escape'&&active){e.preventDefault();close(true)}if(e.ctrlKey&&e.shiftKey&&e.key.toLowerCase()==='f'&&host.classList.contains('active')){e.preventDefault();close();quick.hidden=!quick.hidden;resizeCanvas()}});
 function resizeCanvas(){if(!frame?.isConnected)return;const top=frame.getBoundingClientRect().top;frame.style.setProperty('height',Math.max(260,innerHeight-top-34)+'px','important')}
 on(window,'resize',()=>{position();resizeCanvas();if(host.classList.contains('table-open14298'))requestAnimationFrame(()=>action('fit'))});host.resizeCanvas1426=resizeCanvas;requestAnimationFrame(resizeCanvas);
}

function render(keepHistory=false){closeColor1432();const host=document.getElementById(ID);host.classList.toggle('payment-form-editor',isPaymentForm(model));host.dataset.documentTab1432=activeTab1432||'';host.dataset.documentOwner1432=owner||'';host.innerHTML=`<section class="doc-shell105"><div class="doc-title105"><h2>Document Workspace</h2><span id="docStatus105" class="doc-status105" role="status">${model?.voucher14299?(model.voucher14299.id?'Voucher recorded':'Draft · No voucher IDs recorded'):artworkNotice548()|| (admin82()?'Device drafts stay on this device · Save stores a company copy':'Temporary workspace · Edit and print · Documents are not saved')}</span><label class="doc-name107"><input aria-label="Document name" name="docTitle" value="${esc(model.title)}"></label></div><div class="doc-actions105">${btn('New','new')}${btn('Open','list')}${btn('Restore','restore')}${btn('Import…','import112')}<button type="button" class="doc-primary105" data-doc-action="save" title="${admin82()?'Save a company document':'Save a device draft'}">Save</button>${btn('Duplicate','duplicate')}${model.voucher14299?'<button type="button" class="doc-primary105" data-doc-action="voucher-save14299">Save</button>':''}${model.voucher14299?btn('Details','receipt-details245'):''}${model.voucher14299?btn('Download','receipt-pdf245')+btn('Share','receipt-share245'):''}${btn('Print','print')}${btn('Download…','export')}<input id="docImport105" type="file" aria-label="Import document draft" hidden><input id="docImage105" type="file" aria-label="Insert document image" accept="image/png,image/jpeg,image/webp" hidden></div>${ribbonUI()}<div class="doc-canvas105"><iframe id="docFrame105" title="Editable document" sandbox="allow-same-origin allow-modals allow-scripts"></iframe></div><div class="doc-bottom108"><span class="doc-info271"><span id="docCount108"></span><span class="doc-report-notices270 no-print" role="status" hidden></span></span><span>${btn('−','zoom-out')}<output id="docZoom108">${Math.round(zoom108*100)}%</output>${btn('+','zoom-in')}${btn('Fit width','fit')}</span></div><div id="docLibrary105" class="doc-list105"></div></section>`;const layout14285=renderFrame(keepHistory);
 const tablePanel=host.querySelector('#docTablePanel113');
 const tabs=[...host.querySelectorAll('[data-doc-tab]')];const selectTab=index=>{closeColumns110();if(index!==1)tablePanel.hidden=true;tabs.forEach((tab,i)=>{tab.setAttribute('aria-selected',String(i===index));tab.tabIndex=i===index?0:-1;host.querySelector('#docPanel107-'+i).hidden=i!==index})};tabs.forEach((tab,i)=>{tab.onclick=()=>selectTab(i);tab.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;selectTab(next);tabs[next].focus()}});
 host.querySelectorAll('[data-doc-action]').forEach(b=>{b.addEventListener('mousedown',e=>e.preventDefault());b.onclick=()=>action(b.dataset.docAction)});
 host.querySelectorAll('[data-format]').forEach(n=>n.onchange=()=>{n.closest('.doc-color107')?.querySelector('.color-bar1429')?.style.setProperty('background',n.value);command(n.dataset.format,n.value)});host.querySelectorAll('[data-style]').forEach(n=>n.onchange=()=>spanStyle(n.dataset.style,n.value+(n.dataset.unit||'')));host.querySelectorAll('[data-block]').forEach(n=>n.onchange=()=>blockStyle(n.dataset.block,n.value+(n.dataset.unit||'')));
 host.querySelectorAll('[data-column110]').forEach(b=>{b.onmousedown=e=>e.preventDefault();b.onclick=()=>applyColumns110(Number(b.dataset.column110))});bindSettings108(host);bindRibbon1424(host);host.querySelector('[name=docTitle]').oninput=changed;
 host.querySelector('#docImport105').onchange=async e=>{const current=documentGuard14370(),tab=activeTab1432;try{const file=e.target.files[0];if(!file)return;status('Importing document…');let pdfMode='text';if(/\.pdf$/i.test(file.name)||file.type==='application/pdf'){pdfMode=await ui108.modal('Open PDF','<p>Choose editable text to change the words. Original appearance keeps the full page design as an image. Scanned pages require text recognition to edit their words.</p>',[{label:'Cancel',value:false},{label:'Original appearance',value:'layout'},{label:'Editable text',value:'text',primary:true}],true);if(!pdfMode||!current()||tab!==activeTab1432)return;}const data=await window.importDocument1422(file,{pdfMode});if(!current()||tab!==activeTab1432)return;if(!await receiveDocument1432({...data,title:String(data.title||'Imported document')}))return;await render();changed();if(data.importNote)status(data.importNote)}catch(error){status(error.message)}};
 host.querySelector('#docImage105').onchange=async e=>{const current=documentGuard14370(),tab=activeTab1432,file=e.target.files[0];if(!file)return;try{if(file.size>8*1024*1024)throw Error('Choose an image under 8 MB.');const bitmap=await createImageBitmap(file),c=document.createElement('canvas'),scale=Math.min(1,1200/Math.max(bitmap.width,bitmap.height));c.width=Math.round(bitmap.width*scale);c.height=Math.round(bitmap.height*scale);c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);bitmap.close?.();if(!current()||tab!==activeTab1432)return;const imageData=c.toDataURL('image/png'),size=imageSize143151(c.width,c.height);insert(`<img data-image-wrap="inline" style="width:${size.width}px;height:${size.height}px;vertical-align:bottom" src="${imageData}" alt="${esc(file.name)}"><p><br></p>`);selectedImage1424=[...editor().querySelectorAll('.page-content img')].find(img=>img.src===imageData); selectedImage1424?.dispatchEvent(new Event('image-select110'));syncImage1424();document.getElementById(ID).openRibbon1424(1)}catch(error){status(error.message)}};
 compactMenus1426(host);if(!admin82())host.querySelectorAll('[data-doc-action=save],[data-doc-action=list],[data-doc-action=restore],[data-doc-action=export],[data-doc-action=download],[data-doc-action=save-template14297],[data-doc-action=open-template14297],[data-doc-action=edit-template14297],[data-doc-action=company-templates14298]').forEach(n=>n.remove());window.mobileDocument1443?.install(host);colorPalettes1432(host);drawTabs1432();window.enhanceEditorNumbers1428?.();window.budgetWorkflow14316?.decorateEditor();return layout14285;
}
function setZoom108(value){const next=Number(value);if(!Number.isFinite(next))return;zoom108=Math.max(.2,Math.min(3,Math.round(next*100)/100));if(editor())editor().style.zoom=zoom108;const output=document.getElementById('docZoom108');if(output)output.textContent=Math.round(zoom108*100)+'%';}
function value(id){return document.getElementById(id).value}
function tableAction(type){if(!cell?.isConnected){status('Select a cell inside the document table first.');return}const table=cell.closest('table'),row=cell.parentElement,doc=frame.contentDocument;
 if(['add-row','add-col','delete-row','delete-col','delete-table'].includes(type)&&table.querySelector('[data-payroll-number273]')){status('Calculated payroll tables keep their rows and columns.');return}
 if(['add-row','add-col','delete-row','delete-col'].includes(type)){changeTableStructure14370(table,cell,type);if(!cell.isConnected)cell=null;selectCells1424([])}
 if(type==='delete-table'){table.remove();cell=null;selectCells1424([])}
 if(type==='table-style'){table.style.width=Math.max(10,Math.min(100,Number(value('docTableWidth105'))))+'%';const width=value('docColumnWidth105');if(width){const pct=Math.max(1,Math.min(100,Number(width)));let group=table.querySelector('colgroup');if(!group){group=doc.createElement('colgroup');const count=grid1424(table)[0].length;for(let i=0;i<count;i++){const col=doc.createElement('col');col.style.width=100/count+'%';group.append(col)}table.prepend(group)}const cols=[...group.children],chosen=grid1424(table)[row.rowIndex].indexOf(cell),remaining=100-pct;cols.forEach((col,i)=>col.style.width=(i===chosen?pct:remaining/Math.max(1,cols.length-1))+'%')}const cells=selectedCells1424.size?[...selectedCells1424]:[cell];for(const row of new Set(cells.map(c=>c.parentElement))){const height=Math.max(0,Math.min(500,Number(value('docRowHeight105'))));row.style.height=height?height+'px':'';row.style.minHeight='';for(const td of row.cells){td.style.height='';td.style.minHeight='';td.style.padding=Math.max(0,Math.min(40,Number(value('docPadding105'))))+'px'}}}
 if(type==='row-auto1428'){for(const row of new Set((selectedCells1424.size?[...selectedCells1424]:[cell]).map(c=>c.parentElement))){row.style.height='';row.style.minHeight='';for(const td of row.cells){td.style.height='';td.style.minHeight=''}}syncTable1424()}
 if(type==='cell-style')for(const current of selectedCells1424.size?selectedCells1424:[cell]){current.style.backgroundColor=value('docCellColor105');current.style.textAlign=value('docCellAlign105')}
 checkpoint();changed();
}
async function save(){if(saving)return;const current=documentGuard14370(),tab=activeTab1432;if(model?.budget14316){collect();if(!admin82()||!docCan1434('edit'))return false;const before=JSON.stringify({html:model.html,title:model.title,settings:model.settings}),saveOwner=activeUser(),saveTab=activeTab1432;model.budget14316.draftId14317||=model.budget14316.id||crypto.randomUUID();saving=true;try{await localWrite();if(!current()||tab!==activeTab1432)return false;const result=await window.budgetWorkflow14316.saveDocument(structuredClone(model));if(!current()||saveOwner!==activeUser()||saveTab!==activeTab1432)return false;collect();model.budget14316={...model.budget14316,...result};dirty=JSON.stringify({html:model.html,title:model.title,settings:model.settings})!==before;await localWrite();status(result._pending14333?'Budget request: Saved on this device; waiting for automatic sync.'+(dirty?' Newer edits remain in this draft.':''):dirty?'Budget saved · Save your newer edits before sending.':'Budget request saved.');window.budgetWorkflow14316.decorateEditor();return !dirty}catch(e){if(current()){status(e.message);showCenterStatus(e.message,true)}return false}finally{saving=false;if(current())drawTabs1432()}}if(model?.voucher14299)return saveVoucher14299();if(model?.documentKind14297==='template'){status('Editing a template · Use Save Template at the top right, or Make a copy to create a document.');return false;}collect();clearTimeout(timer);if(!activeUser()||!docCan1434('edit')){status('Edit permission is required to save this document.');return}if(!admin82()){status('Only administrators can save documents. You can edit and print this temporary copy.');return false;}const user=activeUser();if(record&&model.artworkFallback548?.length){if(!await ui108.confirm('Review document artwork','The original artwork is unavailable. Save with the currently displayed company artwork?')||!current()||tab!==activeTab1432||saving)return false;}saving=true;document.querySelector('[data-doc-action=save]')?.setAttribute('disabled','');status('Saving document…');try{const savedState=JSON.stringify(model),payload={...structuredClone(model),html:safeHTML(model.html),updatedAt:new Date().toISOString()};delete payload.documentKind14297;delete payload.voucher14299;delete payload.budget14316;delete payload.artworkFallback548;let query=record?ojmDb.from('company_documents105').update({data:payload,version:record.version+1}).eq('id',record.id).eq('version',record.version):ojmDb.from('company_documents105').insert({data:payload});const result=window.localFirst14333?await localFirst14333.saveDocument(payload,record):await query.select('*');if(result.error)throw result.error;if(!result.data?.length)throw Error('This document changed elsewhere. Open the saved version before replacing it.');if(!current()||tab!==activeTab1432||user!==activeUser())return;record=result.data[0];collect();dirty=JSON.stringify(model)!==savedState;if(!dirty)delete model.artworkFallback548;await localWrite();const confirmation=record._pending14333?'Document: Saved on this device; waiting for automatic sync.':'Document saved to company records.';status(confirmation+(dirty?' Newer edits remain in this device draft.':''));showCenterStatus(confirmation);return !dirty}catch(error){if(!current()||tab!==activeTab1432)return false;await localWrite().catch(()=>{});status('Company save failed: '+(error.message||'connection error')+'. Your device draft is retained. If the document table is missing, read setup/SETUP-GUIDE-v142.20.txt.')}finally{saving=false;if(current()){drawTabs1432();document.querySelector('[data-doc-action=save]')?.removeAttribute('disabled')}}}

let tableZoom14298=null;
function setTableSidebar14298(open){const host=document.getElementById(ID),sidebar=host?.querySelector('#docTableSidebar14298');if(!sidebar)return;const wasOpen=!sidebar.hidden;sidebar.hidden=!open;host.classList.toggle('table-open14298',open);if(open&&!wasOpen){tableZoom14298=zoom108;sidebar.querySelector('#docTablePanel113')?.dispatchEvent(new Event('open113'));requestAnimationFrame(()=>{if(!sidebar.hidden&&frame?.contentDocument)action('fit')})}else if(!open&&wasOpen&&tableZoom14298!==null){window.documentWorkspace105?.setZoom(tableZoom14298);tableZoom14298=null}}
function recalculateVoucher14298(root){if(!root||model?.voucher14299?.kind==='H')return true;const groups=new Map();for(const table of root.querySelectorAll('table[data-voucher-table14298]')){const key=table.dataset.voucherTable14298,group=groups.get(key)||{cents:0,valid:true,outputs:[]};for(const row of table.querySelectorAll(':scope>tbody>tr')){const raw=row.cells[2]?.textContent.trim()||'';if(!raw)continue;const n=/^[\d.,\s]+$/.test(raw)?parseAppNumber(raw):NaN,cents=Math.round(n*100);if(!Number.isFinite(n)||n<0||!Number.isSafeInteger(cents)){group.valid=false;continue}group.cents+=cents;if(!Number.isSafeInteger(group.cents))group.valid=false}group.outputs.push(...table.querySelectorAll('[data-voucher-total14298]'));groups.set(key,group)}for(const group of groups.values())for(const cell of group.outputs){const value=group.valid?(model?.voucher14299&&window.Receipt245?Receipt245.fmt(group.cents/100,model.voucher14299.currency):formatAppNumber(group.cents/100)):'—';if(cell.textContent!==value)cell.textContent=value;cell.contentEditable='false';cell.title=group.valid?'Calculated from the amount rows':'Enter numeric amounts in every amount row';}if(model?.voucher14299&&groups.size===1&&window.Receipt245){const group=[...groups.values()][0];Receipt245.syncFields(root,model.voucher14299,group.valid?group.cents/100:null);}return [...groups.values()].every(g=>g.valid)}
const align14298=(value,fallback)=>['left','center','right'].includes(value)?value:fallback;
function signatureHTML14297(rows){return '<div style="display:flex;gap:18px;break-inside:avoid;margin-top:28px">'+rows.map(r=>`<div style="flex:1;min-width:0"><p style="text-align:${align14298(r.roleAlign,'left')}">${esc(r.role)}</p><div style="margin-top:36px;border-top:1px solid #333;padding-top:6px"><p style="text-align:${align14298(r.nameAlign,'center')};margin:0"><strong>${esc(r.name)}</strong></p><p style="text-align:${align14298(r.positionAlign,'center')};margin:0">${esc(r.position)}</p></div></div>`).join('')+'</div><p><br></p>'}
const signerFields=[['releaser','release-role'],['receiver','receive-role']];
function paymentField(root,key){return root.querySelector('[data-receipt-field245="'+key+'"]')}
function preparePaymentSignatures(root){
 const forms=root.querySelectorAll('[data-handwritten-sheet14303]');
 for(const form of forms.length?forms:[root]){
  if(paymentField(form,'signatures'))continue;
  const doc=form.ownerDocument,previous=paymentField(form,'receiver'),block=previous?.parentElement;
  const pair=doc.createElement('div');pair.dataset.receiptField245='signatures';
  pair.style.cssText='display:flex;gap:8mm;justify-content:space-between;break-inside:avoid';
  if(block&&block!==form)block.before(pair);else form.append(pair);
  const invoice=model.voucher14299?.documentType==='invoice';
  const receipt=model.voucher14299?.documentType==='receipt'||!!form.querySelector('[data-voucher-table14298="payment-receipt"]');
  for(const [key,roleKey] of signerFields){
   const reuse=key==='receiver'&&previous;
   const column=reuse&&block!==form?block:doc.createElement('div');
   column.style.flex='0 1 80mm';column.style.minWidth='0';
   const name=reuse||doc.createElement('div'),label=(reuse&&name.nextElementSibling)||doc.createElement('p');
   if(!reuse){name.dataset.receiptField245=key;name.style.cssText='min-height:8mm;border-bottom:1px solid #7b867e';name.append(doc.createElement('br'))}
   if(!label.textContent.trim())label.textContent=(key==='receiver'?(invoice?'Acknowledged by':'Received by'):invoice?'Issued by':receipt?'Paid by':'Released by')+' (name and signature)';
   label.dataset.receiptField245=roleKey;if(!label.style.margin)label.style.margin='0';if(!label.style.paddingTop)label.style.paddingTop='3mm';
   column.append(name,label);pair.append(column);
  }
 }
}
async function editPaymentSignatures(){
 const root=editor(),pairs=[...root.querySelectorAll('[data-receipt-field245="signatures"]')];
 if(!pairs.length)return;
 const node=range?.startContainer,focus=node?.nodeType===1?node:node?.parentElement;
 const sheet=focus?.closest('[data-handwritten-sheet14303]'),pair=(sheet&&paymentField(sheet,'signatures'))||pairs[0];
 const index=pairs.indexOf(pair),current=documentGuard14370(),tab=activeTab1432;
 const fieldsForPair=paymentField(pair,'preparer')?[['preparer','prepare-role'],...signerFields]:signerFields;
 const fields=fieldsForPair.map(([key,role],i)=>`<fieldset><legend>Signatory ${i+1}</legend><label>Role / label<input name="${role}" value="${esc(paymentField(pair,role).textContent)}"></label><label>Full name<input name="${key}" value="${esc(paymentField(pair,key).textContent.trim())}"></label></fieldset>`).join('');
 const pending=ui108.modal('Payment signatories','<div class="payment-signers">'+fields+'</div>',[{label:'Cancel',value:false},{label:'Apply',value:true,primary:true}]);
 const form=document.querySelector('.ui-overlay108:last-child .payment-signers');
 if(!await pending||!current()||activeTab1432!==tab||!docCan1434('edit'))return;
 const target=editor().querySelectorAll('[data-receipt-field245="signatures"]')[index];
 if(!target)return;
 for(const key of fieldsForPair.flat()){
  const field=paymentField(target,key),value=form.querySelector('[name="'+key+'"]').value.trim();
  if(field.textContent.trim()===value)continue;
  field.replaceChildren(value||field.ownerDocument.createElement('br'));
  if(key==='release-role'||key==='receive-role')field.setAttribute('data-payment-role-custom560','1');
 }
 changed();await localWrite();
}
async function signatories14297(){if(!docCan1434('edit'))return status('Edit permission is required.');if(isPaymentForm(model))return editPaymentSignatures();if(model.budget14316||model.reportSignatories275||model.printPreview&&!model.payrollVouchers&&!model.voucher14299){const current=documentGuard14370(),tab=activeTab1432;collect();const choices=await ReportSignatories275.choose({...model,previous:ReportSignatories275.read(model),actionLabel:'Apply signatories'});if(!choices||!current()||tab!==activeTab1432)return;model=ReportSignatories275.apply(model,choices);dirty=true;checkpoint();await renderFrame(true);await localWrite();return;}remember();bookmark108();const actor=activeUser(),tab=activeTab1432;ui108.modal('Insert signatories','<div id="signatoryRows14297"></div><div class="doc-signatory-actions14298"><button type="button" id="addSignatory14297">Add Signatory</button><button type="button" id="insertSignatories14297">Insert Signatories</button></div><p role="alert"></p>');const root=document.querySelector('.ui-overlay108:last-child'),rows=root.querySelector('#signatoryRows14297');root.classList.add('doc-signatories14298');const alignment=(key,label,value)=>`<label>${label}<select data-signatory="${key}">${['left','center','right'].map(v=>`<option value="${v}" ${v===value?'selected':''}>${v[0].toUpperCase()+v.slice(1)}</option>`).join('')}</select></label>`;const add=(role='')=>{const row=document.createElement('div');row.className='doc-signatory-row14298';row.innerHTML=`<label>Role / Label<input data-signatory="role" value="${esc(role)}" placeholder="Prepared by"></label>${alignment('roleAlign','Role Alignment','left')}<label>Full Name<input data-signatory="name" maxlength="180"></label>${alignment('nameAlign','Name Alignment','center')}<label>Position<input data-signatory="position" maxlength="180"></label>${alignment('positionAlign','Position Alignment','center')}<button type="button" class="doc-signatory-remove14298">Remove</button>`;row.querySelector('button').onclick=()=>{row.remove();root.querySelector('#addSignatory14297').disabled=false};rows.append(row);root.querySelector('#addSignatory14297').disabled=rows.children.length>=6};add('Prepared by');add('Approved by');root.querySelector('#addSignatory14297').onclick=()=>add();root.querySelector('#insertSignatories14297').onclick=()=>{if(actor!==activeUser()||tab!==activeTab1432||!docCan1434('edit')){root.querySelector('[role=alert]').textContent='Document or access changed. Reopen Insert Signatories.';return}const values=[...rows.children].map(r=>Object.fromEntries([...r.querySelectorAll('input,select')].map(n=>[n.dataset.signatory,n.value.trim()])));if(!values.length||values.some(r=>!r.name)){root.querySelector('[role=alert]').textContent='Enter a full name for each signatory, or remove the unused row.';return}root.resolve108();insert(signatureHTML14297(values))};}
function starters14297(){const letter={...blank(),title:'Letter',html:'<p>[Date]</p><p>[Recipient full name]<br>[Position]<br>[Organisation / address]</p><p><strong>Subject: [Letter subject]</strong></p><p>Dear [Recipient],</p><p>[Write your letter here.]</p><p>Sincerely,</p><p><strong>[Full name]</strong><br>[Position]</p>'};const contract={...blank(),title:'Employment Contract',category:'Human Resources',html:window.hrWorkspace14306?.contractTemplate()||'<h1>Employment Agreement</h1><p>[Employer and employee details]</p>'};return [letter,contract].map((data,i)=>({id:'starter-'+i,data,starter:true}));}
function drawTemplateSave14298(){const host=document.querySelector('#'+ID+' .doc-title105');if(!host)return;let button=host.querySelector('.doc-template-save14298');if(!button){button=document.createElement('button');button.type='button';button.className='doc-template-save14298';button.dataset.docAction='save-template14297';button.textContent='Save Template';button.onclick=()=>action('save-template14297');host.append(button)}button.hidden=!admin82()||!docCan1434('edit')||model?.documentKind14297!=='template'||(!dirty&&!!record&&!model?.templateDraft14298);button.disabled=saving;}
async function templates14297(){const current=documentGuard14370();if(!admin82())return status('Administrator access required for company templates.');if(saving)return status('Wait for the save to finish.');ui108.modal('Company Templates','<div class="doc-template-tools14298"><button type="button" id="createTemplate14298">Create Template</button></div><div id="companyTemplates14298"><p>Starter Templates</p></div>',undefined,true);const root=document.querySelector('.ui-overlay108:last-child'),body=root.querySelector('#companyTemplates14298'),actor=activeUser();root.querySelector('#createTemplate14298').onclick=async()=>{if(saving||!current()||actor!==activeUser()||!docCan1434('edit'))return;const choice=await ui108.modal('Create Template','<p>Start with a blank template or a copy of your current document?</p>',[{label:'Cancel',value:false},{label:'Blank Template',value:'blank'},{label:'Use Current Document',value:'current',primary:true}]);if(!choice||!current()||actor!==activeUser())return;collect();const data=choice==='current'?structuredClone(model):blank();delete data.documentKind14297;delete data.templateDraft14298;delete data.voucher14299;delete data.budget14316;const next=await newTab1432({...data,title:choice==='current'?data.title+' — Template':'Untitled Template',documentKind14297:'template',templateDraft14298:true});if(!next||!current()||activeTab1432!==next.id)return;root.resolve108();drawTemplateSave14298();status('Creating template · Save Template appears at the top right.');};const add=r=>{const line=document.createElement('div');line.className='doc-library-row105';const label=document.createElement('span');label.textContent=r.data.title+(r.starter?' · Starter':'');const actions=document.createElement('span');actions.className='doc-library-actions14297';for(const edit of [false,true]){const b=document.createElement('button');b.textContent=edit?'Edit':'Open';b.onclick=async()=>{if(saving||!current()||actor!==activeUser())return;if(!docCan1434('edit'))return status('Edit permission is required.');b.disabled=true;try{r=await window.localFirst14333?.loadDocument(r)||r;if(!current()||actor!==activeUser())return;const data=structuredClone(r.data);delete data.voucher14299;delete data.budget14316;delete data.documentKind14297;delete data.templateDraft14298;if(edit){data.documentKind14297='template';data.templateDraft14298=!!r.starter}const next=await newTab1432(data);if(!next||!current()||activeTab1432!==next.id)return;if(edit&&!r.starter){record=structuredClone(r);dirty=false;captureTab1432();await localWrite()}root.resolve108();drawTemplateSave14298();status(edit?(r.starter?'Editing starter copy · Save Template creates your company template':'Editing template · Save Template appears when you make changes'):'Template copy opened · Save Document creates a separate document')}catch(e){status(e.message)}finally{b.disabled=false}};actions.append(b)}line.append(label,actions);body.append(line)};starters14297().forEach(add);const loading=document.createElement('p');loading.textContent='Loading Company Templates…';body.append(loading);try{const result=window.localFirst14333?await localFirst14333.loadDocuments():await ojmDb.from('company_documents105').select('*').order('updated_at',{ascending:false});if(!current()||actor!==activeUser()){root.resolve108();return}if(result.error)throw result.error;loading.textContent='Company Templates';const rows=(window.localFirst14333?.documents(result.data||[])||result.data||[]).filter(r=>r.data?.documentKind14297==='template');rows.forEach(add);if(!rows.length)loading.textContent='No Company Templates Yet. Choose Create Template.';}catch(e){loading.textContent='Company templates could not be loaded: '+(e.message||'connection error')+' · Starter templates remain available.'}}

async function saveTemplate14297(){if(saving)return;const current=documentGuard14370();if(!admin82()||!docCan1434('edit'))return status('Administrator edit access is required to save templates.');collect();const tab=activeTab1432,user=activeUser(),editing=!!record&&model?.documentKind14297==='template';const pending=ui108.modal(editing?'Save template changes':'Save as Template',`<label>Template name<input id="templateName14297" maxlength="180" value="${esc(model.title)}"></label><p>${editing?'This updates the template opened through Edit Template.':'This creates a reusable company template. Your current document remains separate.'}</p>`,[{label:'Cancel',value:false},{label:editing?'Update template':'Save template',value:true,primary:true}]);const name=document.getElementById('templateName14297');if(!await pending)return;if(saving)return status('Wait for the save to finish.');if(!admin82()||!docCan1434('edit'))return status('Administrator edit access is required.');if(!current()||user!==activeUser()||tab!==activeTab1432)return status('Document changed. Start Save Template again.');const title=name.value.trim();if(!title)return status('Enter a template name.');if(editing&&model.artworkFallback548?.length){if(!await ui108.confirm('Review template artwork','The original artwork is unavailable. Save with the currently displayed company artwork?')||!current()||tab!==activeTab1432||saving)return false;}collect();clearTimeout(timer);const state=JSON.stringify(model),payload={...structuredClone(model),title,html:safeHTML(model.html),documentKind14297:'template',updatedAt:new Date().toISOString()};delete payload.templateDraft14298;delete payload.voucher14299;delete payload.budget14316;delete payload.artworkFallback548;saving=true;const button=document.querySelector('[data-doc-action=save-template14297]');button?.setAttribute('disabled','');button?.setAttribute('aria-busy','true');status('Saving template…');try{const query=editing?ojmDb.from('company_documents105').update({data:payload,version:record.version+1}).eq('id',record.id).eq('version',record.version):ojmDb.from('company_documents105').insert({data:payload});const result=window.localFirst14333?await localFirst14333.saveDocument(payload,editing?record:null):await query.select('*');if(result.error)throw result.error;if(!result.data?.length)throw Error('The template changed elsewhere. Reopen it before updating.');if(!current()||user!==activeUser()||tab!==activeTab1432)return;if(editing||model.documentKind14297==='template'){record=result.data[0];collect();if(JSON.stringify(model)===state){model.title=title;delete model.templateDraft14298;delete model.artworkFallback548;document.querySelector('#'+ID+' [name=docTitle]').value=title;dirty=false}await localWrite()}const confirmation=result.data[0]._pending14333?'Template: Saved on this device; waiting for automatic sync.':editing?'Template updated in company records.':'Template saved to company records.';status(confirmation);showCenterStatus(confirmation);return true}catch(e){const message='Template save was not confirmed: '+(e.message||'connection error')+'. Your document is retained. Check Synchronization before saving again.';status(message);showCenterStatus(message,true);return false}finally{saving=false;button?.removeAttribute('disabled');button?.removeAttribute('aria-busy');if(current()&&tab===activeTab1432)drawTabs1432()}}

async function list(employeeId=''){const current=documentGuard14370();if(!admin82()){status('Administrator access required for company documents.');return}const pending=ui108.modal('Saved company documents','<p data-list108>Loading saved documents…</p>',undefined,true);const root=document.querySelector('.ui-overlay108:last-child'),body=root.querySelector('.ui-body108');try{const result=window.localFirst14333?await localFirst14333.loadDocuments():await ojmDb.from('company_documents105').select('*').order('updated_at',{ascending:false});if(!current()){root.resolve108();return}if(result.error)throw result.error;const rows=(window.localFirst14333?.documents(result.data||[])||result.data||[]).filter(r=>r.data.documentKind14297!=='template'&&(!employeeId||r.data.employeeId===employeeId));body.replaceChildren();for(const r of rows){const line=document.createElement('div');line.className='doc-library-row105';const text=document.createElement('span');text.textContent=(r.data.title||'Untitled')+' · '+formatAppDate(r.updated_at,true);const b=document.createElement('button');b.textContent='Open';b.onclick=async()=>{if(!current()||!await receiveDocument1432({savedRecord:r}))return;root.resolve108();render();localWrite().catch(()=>{})};const del=document.createElement('button');del.textContent='Delete';del.onclick=async()=>{if(del.disabled||!current())return;if(!await ui108.confirm('Delete document','Permanently delete '+r.data.title+'?')||!current())return;del.disabled=true;try{const out=await ojmDb.rpc('delete_record108',{p_table:'company_documents105',p_id:r.id,p_version:r.version});if(!current())return;if(out.error)throw out.error;line.remove();if(record?.id===r.id){record=null;dirty=true}if(!body.children.length)body.textContent='No saved company documents.'}catch(e){await ui108.modal('Could not delete',`<p>${esc(e.message)}</p>`)}finally{del.disabled=false}};const actions=document.createElement('span');actions.className='doc-library-actions14297';actions.append(b,del);line.append(text,actions);body.append(line)}if(!rows.length)body.textContent='No saved company documents. Use Save Document to add one. Device drafts appear under Restore device draft.'}catch(error){body.textContent='Saved documents could not be loaded: '+error.message}return pending}
// Use the finished physical pages for native printing and PDF capture. Editor zoom,
// scroll positions, editing handles and the phone reading layout belong to the screen.
async function printSnapshot(){
 const source=frame.contentDocument,pages=source.getElementById('body105')?.cloneNode(true);
 if(!pages?.querySelector('.page'))throw Error('No document pages are ready to print.');
 pages.style.zoom='1';
 pages.querySelectorAll('[contenteditable]').forEach(node=>node.removeAttribute('contenteditable'));
 pages.querySelectorAll('.image-handle109,.payment-date-picker551,.payment-row-controls560,.payment-role-picker560').forEach(node=>node.remove());
 pages.querySelectorAll('.cell-selected1424,.page-image-selected109').forEach(node=>node.classList.remove('cell-selected1424','page-image-selected109'));
 const [w,h]=paperDimensions(model.settings),snapshot=document.createElement('iframe');
 snapshot.dataset.documentPrint='';snapshot.title=model.title;snapshot.setAttribute('aria-hidden','true');snapshot.tabIndex=-1;
 snapshot.setAttribute('sandbox','allow-same-origin allow-modals');
 snapshot.style.cssText='position:fixed;left:-100000px;top:0;border:0;pointer-events:none;width:'+w+'mm;height:'+h+'mm';
 const ready=new Promise(resolve=>snapshot.addEventListener('load',resolve,{once:true}));
 snapshot.srcdoc=`<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:"></head><body></body></html>`;
 const style=source.head.querySelector('style').cloneNode(true);
 style.textContent+=' body{margin:0;padding:0;background:white}#body105{zoom:1!important}.page{margin:0;box-shadow:none;break-inside:avoid}.page-content{outline:none}';
 // Chromium can omit the bottom of a transformed A4 box on intermediate A5 sheets.
 // Layout zoom gives the paginator the scaled box size as well as the painted size.
 if(isPaymentForm(model)){
  const [dw,dh]=model.settings.paymentDesignSize||[w,h],scale=Math.min(w/dw,h/dh);
  style.textContent+=' @media print{.payment-design{transform:none;zoom:'+scale+';left:'+((w/scale-dw)/2)+'mm;top:'+((h/scale-dh)/2)+'mm}}';
 }
 document.body.append(snapshot);
 try{
  await ready;
  const doc=snapshot.contentDocument;doc.title=snapshot.title;doc.head.append(style);doc.body.append(pages);
  await Promise.all(Array.from(doc.images,img=>img.decode()));
  return snapshot;
 }catch(error){snapshot.remove();throw error}
}
function showPrintSnapshot(snapshot){
 const win=snapshot.contentWindow;
 document.querySelectorAll('iframe[data-native-print]').forEach(old=>{if(old!==snapshot)old.remove()});
 snapshot.dataset.nativePrint='';
 const previous=document.activeElement;
 win.addEventListener('afterprint',()=>setTimeout(()=>{
  const restore=document.activeElement===snapshot;snapshot.remove();
  if(restore&&previous?.isConnected)previous.focus({preventScroll:true});
 },0),{once:true});
 win.print();
}
let paymentOutputPending=false,lastPaymentLayout=null;
async function confirmPaymentOutput(rows,check){
 check();
 const expected=new Map(rows.map(row=>[row.id,row.version]));
 const {data,error}=await ojmDb.from('vouchers14299').select('id,version,status').in('id',[...expected.keys()]);
 check();if(error)throw error;
 if(data?.length!==expected.size||data.some(row=>row.version!==expected.get(row.id)||row.status==='void'))
  throw Error('The document changed or is unavailable. Reopen it before printing.');
}
async function receiptOutput245(output=true){
 if(paymentOutputPending||!model?.voucher14299||!admin82()||!docCan1434('export'))return;
 const current=documentGuard14370(),tab=activeTab1432,actor=activeUser(),check=()=>{if(!current()||tab!==activeTab1432||activeUser()!==actor||!docCan1434('export'))throw Error('Account or document changed. Reopen the document.');};
 let snapshot;
 paymentOutputPending=true;
 try{
  if(!await recordBeforeOutput14303())return;
  check();const revision=revision1428;
  const checkRevision=()=>{check();if(revision1428!==revision)throw Error('The document changed during print preparation. Print again to use the latest changes.');};
  if(lastPaymentLayout?.generation!==generation108||lastPaymentLayout?.revision!==revision||laying108){
   collect();await renderFrame(true);checkRevision();
  }
  if(overflow108)throw Error('Fix oversized content before printing.');
  const meta=model.voucher14299,group=false;
  if(!meta.detailVersion552||!await vouchers14299.confirmDetails552(meta.id,meta.detailVersion552))throw Error('The issued document details changed or are unavailable. Reopen the reference before printing.');checkRevision();
  const rows=group?meta.batchIds.map(id=>({id,version:1})):[{id:meta.id,version:meta.version||1}];
  if(meta.local401){
   if(!meta.held401)throw Error('Sync to confirm these document numbers before printing.');
  }else await confirmPaymentOutput(rows,checkRevision);
  status('Preparing document…');
  snapshot=await printSnapshot();checkRevision();
  const dom=snapshot.contentDocument;
  if(group&&dom.querySelectorAll('.page').length!==rows.length)throw Error('Each blank form must fit on one page. Check page setup.');
  if(output){
   const name=group?(meta.documentType==='receipt'?'Receipts-':meta.documentType==='invoice'?'Invoices-':'Vouchers-')+meta.batchNumbers[0]:meta.number;
   const file=new File([await Receipt245.pdf(dom)],name+'.pdf',{type:'application/pdf'});
   checkRevision();Receipt245.release(file,check,output===true?'choose':output);
  }else{showPrintSnapshot(snapshot);snapshot=null}
  status(meta.local401?'Document saved on this device.':'Document recorded.');
  return true;
 }catch(e){if(current()&&tab===activeTab1432)status(e.message||String(e));}
 finally{snapshot?.remove();paymentOutputPending=false}
}
async function receiptDetails245(){
 if(saving||!model?.voucher14299||!docCan1434('edit'))return;
 const current=documentGuard14370(),tab=activeTab1432,meta=model.voucher14299;
 if(meta.kind!=='E'){status('Handwritten forms are retired. Create a new document.');return;}
 const pending=ui108.modal('Details',`<div id="receiptDetails245"><label>Date<input name="date" type="date" value="${esc(meta.date)}"></label><label>Currency<select name="currency"><option value="">Select</option>${opt(['LAK','USD','THB'],meta.currency)}</select></label><label>Payment type<select name="method"><option value="">Select</option>${opt(['Cash','Bank transfer','Credit','Other'],meta.paymentMethod)}</select></label></div>`,[{label:'Cancel',value:false},{label:'Apply',value:true,primary:true}]);
 const form=document.getElementById('receiptDetails245');
 if(!await pending||!current()||activeTab1432!==tab)return;
 meta.date=form.querySelector('[name=date]').value;meta.currency=form.querySelector('[name=currency]').value;meta.paymentMethod=form.querySelector('[name=method]').value;
 editor().querySelectorAll('[data-voucher-date14299]').forEach(n=>n.textContent=meta.date?formatAppDate(meta.date):'');changed();
}
async function refreshPaymentIdentity401(){
 const meta=model?.voucher14299;if(!meta?.local401)return;
 const current=documentGuard14370(),tab=activeTab1432;
 const rows=await vouchers14299.numbering.confirmed(meta.requestKey);
 if(!current()||activeTab1432!==tab||model?.voucher14299!==meta)throw Error('The document changed. Reopen it.');
 if(!rows)return;
 meta.id=rows[0].id;meta.version=rows[0].version;meta.number=rows[0].number;meta.local401=false;
 meta.batchIds=rows.map(r=>r.id);meta.batchNumbers=rows.map(r=>r.number);
 editor()?.querySelectorAll('[data-voucher-number14299]').forEach((el,i)=>{if(rows[i])el.textContent=rows[i].number});
 const label=meta.documentType==='receipt'?'Receipt':meta.documentType==='invoice'?'Invoice':'Voucher';
 model.title=rows.length===1?label+' '+meta.number:label+'s '+meta.number+' – '+rows.at(-1).number;
 const title=document.querySelector('#'+ID+' [name=docTitle]');if(title)title.value=model.title;
 collect();await localWrite();drawTabs1432();
}
// Inline rows are draft-only editing controls; never print or persist them.
const paymentRowSelector560='table[data-payment-modern549][data-voucher-table14298] tbody tr';
function installPaymentRows560(root){
 if(!root||!model?.voucher14299||model.voucher14299.kind==='H'||!docCan1434('edit'))return;
 const doc=root.ownerDocument;
 for(const row of root.querySelectorAll(paymentRowSelector560)){
  if(row.cells.length!==3||row.querySelector('.payment-row-controls560'))continue;
  const controls=doc.createElement('span');controls.className='payment-row-controls560';controls.contentEditable='false';
  for(const [kind,label] of [['add','Add description row below'],['remove','Remove description row']]){
   const button=doc.createElement('button');button.type='button';button.className='payment-row-'+kind+'560';button.setAttribute('aria-label',label);button.title=label;
   button.addEventListener('mousedown',event=>event.preventDefault());button.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();editPaymentRow560(root,row,kind)});controls.append(button);
  }
  row.cells[0].append(controls);
 }
 const rows=[...root.querySelectorAll(paymentRowSelector560)];
 rows.forEach(row=>{const remove=row.querySelector('.payment-row-remove560');if(remove)remove.disabled=rows.filter(r=>r.closest('table').dataset.voucherTable14298===row.closest('table').dataset.voucherTable14298).length<=1;});
}
function editPaymentRow560(root,row,kind){
 if(!docCan1434('edit')||!root.contains(row)||!row.matches(paymentRowSelector560)||row.cells.length!==3)return;
 const table=row.closest('table'),rows=[...root.querySelectorAll(paymentRowSelector560)].filter(r=>r.closest('table').dataset.voucherTable14298===table.dataset.voucherTable14298);
 if(kind==='remove'&&rows.length<=1)return;
 remember();checkpoint();
 let next;
 if(kind==='add'){
  next=row.cloneNode(false);for(const cell of row.cells){const blank=cell.cloneNode(false);blank.removeAttribute('class');blank.replaceChildren(root.ownerDocument.createElement('br'));next.append(blank)}row.after(next);
 }else{next=rows[rows.indexOf(row)+1]||rows[rows.indexOf(row)-1];row.remove();}
 installPaymentRows560(root);
 const doc=root.ownerDocument,cell=next?.cells[0];if(cell){cell.closest('.page-content')?.focus();const range=doc.createRange();range.selectNodeContents(cell);range.collapse(true);doc.getSelection()?.removeAllRanges();doc.getSelection()?.addRange(range);}
 changed();
}
function paymentRowEnter560(root,event){
 if(event.key!=='Enter'||event.shiftKey||event.ctrlKey||event.altKey||event.metaKey||event.isComposing||!model?.voucher14299||model.voucher14299.kind==='H'||!docCan1434('edit'))return;
 const node=root.ownerDocument.getSelection()?.anchorNode,cell=(node?.nodeType===1?node:node?.parentElement)?.closest('td');
 if(cell?.cellIndex!==0||!cell.parentElement.matches(paymentRowSelector560)||event.target.closest('button,input'))return;
 event.preventDefault();editPaymentRow560(root,cell.parentElement,'add');
}
// A native select emits input before change. Let the role picker commit its
// selection before recalculating or reinstalling the editor controls.
function handleDocumentInput560(root,event){
 if(event.target?.closest?.('.payment-role-picker560'))return;
 if(!composing1428&&model?.voucher14299?.kind!=='H'){
  const sel=root.ownerDocument.getSelection(),n=sel?.anchorNode,td=(n?.nodeType===1?n:n?.parentElement)?.closest('td');
  if(td?.cellIndex===2&&td.closest('tbody')&&td.closest('[data-voucher-table14298]'))Receipt245.formatAmount(td);
  if(model?.voucher14299)Receipt245.syncPartyName565(root,model.voucher14299,n);
 }
 changed(event);
}
function installPaymentRolePickers560(root){
 if(!root||!model?.voucher14299||model.voucher14299.kind==='H'||!docCan1434('edit'))return;
 const doc=root.ownerDocument,meta=model.voucher14299,credit=meta.paymentMethod==='Credit',invoice=meta.documentType==='invoice';
 for(const label of root.querySelectorAll('[data-receipt-field245="release-role"],[data-receipt-field245="receive-role"]')){
  const column=label.parentElement,receive=label.dataset.receiptField245==='receive-role',compact=!!label.closest('[data-payment-modern549]');
  const suffix=compact?'':' (name and signature)';
  const fallback=(receive?(invoice||credit?'Acknowledged by':'Received by'):invoice?'Issued by':credit?'Authorized by':compact||meta.documentType==='receipt'?'Paid by':'Released by')+suffix;
  const current=label.textContent.trim(),roles=['Paid by','Received by','Verified by','Approved by','Prepared by','Authorized by','Acknowledged by','Issued by','Released by'].filter(role=>!credit||!['Paid by','Received by'].includes(role)).map(role=>role+suffix);
  if(current&&!roles.includes(current)&&current!==fallback)roles.push(current);
  let select=column.querySelector(':scope > .payment-role-picker560');
  if(!select){
   select=doc.createElement('select');select.className='payment-role-picker560';select.contentEditable='false';select.setAttribute('aria-label',receive?'Receiving signatory label':'Paying signatory label');
   select.addEventListener('change',()=>{const target=select.parentElement?.querySelector('[data-receipt-field245="release-role"],[data-receipt-field245="receive-role"]');if(!docCan1434('edit')||!target||!root.contains(target))return;const value=select.value;remember();checkpoint();target.textContent=value||select.options[0].textContent.replace(/^Default: /,'');if(value)target.setAttribute('data-payment-role-custom560','1');else target.removeAttribute('data-payment-role-custom560');changed();});column.append(select);
  }
  const options=[['','Default: '+fallback],...roles.filter(r=>r!==fallback).map(r=>[r,r])],signature=JSON.stringify(options);
  if(select.dataset.roleOptions560!==signature){select.replaceChildren(...options.map(([value,text])=>{const o=doc.createElement('option');o.value=value;o.textContent=text;return o}));select.dataset.roleOptions560=signature;}
  select.value=current===fallback?'':current;
 }
}
function installPaymentDatePickers551(root){
 if(!root||!model?.voucher14299||model.voucher14299.kind==='H'||!docCan1434('edit'))return;
 root.querySelectorAll('.payment-date-picker551').forEach(n=>n.remove());
 for(const date of root.querySelectorAll('[data-voucher-date14299]')){
  const doc=date.ownerDocument,box=doc.createElement('span'),picker=doc.createElement('input');
  date.parentElement.style.position='relative';
  box.className='payment-date-picker551';box.contentEditable='false';
  box.style.cssText='position:absolute;right:0;top:0;bottom:0;width:29mm;display:flex;align-items:center;justify-content:flex-end;color:#376d47';
  const prompt=doc.createElement('span');prompt.textContent='Select date';prompt.hidden=!!date.textContent.trim();box.append(prompt);
  picker.type='date';picker.title='Choose document date';picker.setAttribute('aria-label','Choose document date');picker.value=model.voucher14299.date||'';picker.style.cssText='position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer';
  box.append(picker);date.after(box);
  const current=()=>date.isConnected&&model?.voucher14299&&docCan1434('edit');
  const synchronize=()=>{if(current()&&readPaymentDate549())picker.value=model.voucher14299.date||'';};
  picker.addEventListener('pointerdown',synchronize);
  picker.addEventListener('focus',()=>{synchronize();box.style.outline='2px solid #477b4d';});
  picker.addEventListener('blur',()=>{box.style.outline='';});
  picker.addEventListener('click',()=>{if(current())try{picker.showPicker?.()}catch{}});
  picker.addEventListener('keydown',e=>{if(['Enter',' ','ArrowDown'].includes(e.key)&&picker.showPicker){try{picker.showPicker();e.preventDefault()}catch{}}});
  picker.addEventListener('input',e=>e.stopPropagation());
  picker.addEventListener('change',e=>{e.stopPropagation();if(!current())return;model.voucher14299.date=picker.value;date.textContent=picker.value?formatAppDate(picker.value):'\u00a0';prompt.hidden=!!picker.value;changed();});
 }
}
function readPaymentDate549(){
 const meta=model?.voucher14299,node=editor()?.querySelector('[data-voucher-date14299]');
 if(!meta||meta.kind==='H'||!node)return true;
 const raw=node.textContent.trim();if(!raw){meta.date='';return true}
 if(meta.date&&formatAppDate(meta.date)===raw)return true;
 let y,m,d;const iso=raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/),local=raw.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);
 if(iso){[,y,m,d]=iso}else if(local){if(ApplicationSettings.system?.dateFormat==='MM/DD/YYYY'){[,m,d,y]=local}else{[,d,m,y]=local}}else return false;
 const value=y+'-'+m.padStart(2,'0')+'-'+d.padStart(2,'0'),date=new Date(value+'T00:00:00Z');
 if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==value)return false;
 meta.date=value;return true;
}
async function saveVoucher14299(){
 if(saving)return false;const original=model,viewer=activeUser();await refreshPaymentIdentity401();if(saving||model!==original||viewer!==activeUser())return false;collect();if(!recalculateVoucher14298(editor())){status('Enter numeric voucher amounts before saving.');return false}if(!model?.voucher14299)return false;if(!readPaymentDate549()){status('Enter a valid date using the System date format or YYYY-MM-DD.');return false}
 const current=documentGuard14370(),savedModel=model,actor=activeUser(),savedHTML=model.html,savedDate=model.voucher14299.date;saving=true;const b=document.querySelector('[data-doc-action=voucher-save14299]');b?.setAttribute('disabled','');status('Recording reference number…');
 try{const result=await window.vouchers14299.saveEditor(model);if(!result){status('Voucher correction canceled.');return false}if(!current()||actor!==activeUser()||savedModel!==model)return false;collect();const newerEdits=model.html!==savedHTML||model.voucher14299.date!==savedDate;const confirmedNumber=['shared245','separate401'].includes(result.data?.id_format?.scheme)||model.voucher14299.documentType==='receipt'?result.number:(result.journal_number||result.number);model.voucher14299.number=confirmedNumber;
 const numbers=result.batchNumbers||[confirmedNumber];const apply=root=>root.querySelectorAll('[data-voucher-number14299]').forEach((n,i)=>{if(numbers[i])n.textContent=numbers[i]});const node=document.createElement('div');node.innerHTML=model.html;apply(node);model.html=node.innerHTML;if(editor())apply(editor());
 model.title=numbers.length>1?(model.voucher14299.documentType==='receipt'?'Receipts ':model.voucher14299.documentType==='invoice'?'Invoices ':'Vouchers ')+numbers[0]+' – '+numbers.at(-1):(model.voucher14299.documentType==='receipt'?'Receipt ':model.voucher14299.documentType==='invoice'?'Invoice ':'Voucher ')+confirmedNumber;document.querySelector('#'+ID+' [name=docTitle]').value=model.title;dirty=newerEdits;await localWrite();status(confirmedNumber+(model.voucher14299.local401?(model.voucher14299.held401?' saved on this device. Ready to print offline.':' saved on this device. Sync to confirm before printing.'):newerEdits?' saved. Newer edits remain; save again before printing.':' recorded. Ready to print or download.'));return !newerEdits;
 }catch(error){status('Document reference failed: '+error.message);return false}finally{saving=false;b?.removeAttribute('disabled')}
}
let voucherOutputPending14303=false;
async function recordBeforeOutput14303(){
 const meta=model?.voucher14299;if(!meta)return true;
 if(meta.kind!=='E'){status('Handwritten forms are retired. Create a new document.');return false;}
 if(navigator.onLine===false||window.deviceVault14334?.offline===true||window.sessionCache14333?.localMode===true){status('Connect to save and confirm the document number before printing or downloading.');return false;}
 await refreshPaymentIdentity401();
 if(meta.id&&meta.detailVersion552&&!dirty&&!meta.local401)return true;
 if(voucherOutputPending14303||saving)return false;
 voucherOutputPending14303=true;try{return await saveVoucher14299()}finally{voucherOutputPending14303=false}
}
async function action(type){const current=documentGuard14370(),tab=activeTab1432,valid=()=>current()&&tab===activeTab1432;try{if(['export','download'].includes(type)&&window.permissions1441?.verify){const actor=liveProfile?.id;await window.permissions1441.verify();if(!valid()||!window.permissions1441.verified||liveProfile?.id!==actor||!docCan1434('export')){status('Current Export permission is required.');return;}}if(!admin82()&&['save','list','restore','export','download','save-template14297','open-template14297','edit-template14297','company-templates14298'].includes(type)){status('Only administrators can save documents. Use Print for this temporary copy.');return;}if(['receipt-pdf245','receipt-share245'].includes(type))return receiptOutput245(type==='receipt-pdf245'?'download':'share');if(type==='receipt-details245')return receiptDetails245();if(type==='voucher-save14299'||type==='save'&&model?.voucher14299)return saveVoucher14299();if(model?.voucher14299&&['download'].includes(type)&&!await recordBeforeOutput14303())return;if(type==='signatories14297')return signatories14297();if(type==='save-template14297')return saveTemplate14297();if(['company-templates14298','open-template14297','edit-template14297'].includes(type))return templates14297();if(type==='row-auto1428')return tableAction(type);
 const menus=document.getElementById(ID)?.menu1426;if(menus&&['table109','page-setup','design','close-table113'].includes(type)){if(type==='close-table113')setTableSidebar14298(false);else menus.open(type==='table109'?'table':type==='page-setup'?'page':'format');return}
 if(type==='insert-menu'){const menu=document.getElementById('docInsert109');menu.hidden=!menu.hidden;return}
 if(type==='images109')return pageImages109();
 if(type==='image109'){remember();bookmark108();document.getElementById('docImage105').value='';document.getElementById('docImage105').click();return}
 if(type==='import112'){document.getElementById('docImport105').click();return}
 if(type==='table109'){remember();bookmark108();document.getElementById(ID).openRibbon1424(1);const panel=document.getElementById('docTablePanel113');panel.hidden=false;panel.dispatchEvent(new Event('open113'));return}
 if(type==='close-table113'){document.getElementById('docTablePanel113').hidden=true;return}
 if(type==='link109'){remember();ui108.modal('Insert link','<label>Link address<input id="docLink109" type="url" placeholder="https://"></label><button id="docLinkApply109">Insert link</button>');const box=document.querySelector('.ui-overlay108:last-child');box.querySelector('button#docLinkApply109').onclick=()=>{if(!valid())return;const href=box.querySelector('input').value.trim();if(!/^(https?:|mailto:)/i.test(href)){status('Use an https:// or mailto: link.');return}box.resolve108();restore();if(frame.contentWindow.getSelection().isCollapsed)insert(`<a href="${esc(href)}">${esc(href)}</a>`);else command('createLink',href)};return}
 if(type==='chart109'){remember();ui108.modal('Insert bar chart','<label>Title<input id="chartTitle109" value="Chart"></label><label>One label, value per line<textarea id="chartValues109" rows="5">Item A, 10\nItem B, 20</textarea></label><button id="chartApply109">Insert chart</button><p role="alert"></p>');const box=document.querySelector('.ui-overlay108:last-child');box.querySelector('#chartApply109').onclick=()=>{if(!valid())return;const rows=box.querySelector('textarea').value.split(/\n/).filter(x=>x.trim()).map(x=>{const at=x.lastIndexOf(',');return [x.slice(0,at).trim(),Number(x.slice(at+1))]});if(!rows.length||rows.length>20||rows.some(([l,v])=>!l||!Number.isFinite(v)||v<0)){box.querySelector('[role=alert]').textContent='Enter up to 20 labels with nonnegative numbers.';return}const c=document.createElement('canvas');c.width=1000;c.height=100+rows.length*42;const ctx=c.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#174f3d';ctx.font='bold 24px Arial';ctx.fillText(box.querySelector('input').value,20,35);const max=Math.max(...rows.map(x=>x[1]),1);rows.forEach(([l,v],i)=>{ctx.fillStyle='#21382d';ctx.font='18px Arial';ctx.fillText(l.slice(0,23),20,85+i*42);ctx.fillStyle='#008563';ctx.fillRect(260,65+i*42,v/max*600,28);ctx.fillStyle='#21382d';ctx.fillText(String(v),870,85+i*42)});box.resolve108();insert(`<img src="${c.toDataURL('image/png')}" alt="Bar chart"><p><br></p>`)};return}
 const commands=['removeFormat','bold','italic','underline','justifyLeft','justifyCenter','justifyRight','justifyFull','insertUnorderedList','insertOrderedList','indent','outdent'];if(commands.includes(type))return command(type);
 if(type==='undo'||type==='redo')return historyMove(type==='undo'?-1:1);
 if(['add-row','add-col','delete-row','delete-col','delete-table','table-style','cell-style'].includes(type))return tableAction(type);
 if(type==='table'){const rows=Math.max(1,Math.min(100,Number(value('docRows105')))),cols=Math.max(1,Math.min(15,Number(value('docCols105'))));insert('<table><thead><tr>'+Array.from({length:cols},(_,i)=>'<th>Column '+(i+1)+'</th>').join('')+'</tr></thead><tbody>'+Array.from({length:rows},()=>'<tr>'+Array.from({length:cols},()=>'<td><br></td>').join('')+'</tr>').join('')+'</tbody></table><p><br></p>');return}
 if(type==='quote'){command('formatBlock','blockquote');blockStyle('borderLeft',value('docLineWidth105')+'px solid '+value('docLineColor105'));return}
 if(type==='rule'){insert(`<hr style="border:0;border-top:${Math.max(1,Math.min(12,Number(value('docLineWidth105'))))}px solid ${value('docLineColor105')}"><p><br></p>`);return}
 if(type==='rule-update'){if(lastElement?.tagName!=='HR'){status('Click a horizontal line first.');return}lastElement.style.borderTop=value('docLineWidth105')+'px solid '+value('docLineColor105');changed();return}
 if(type==='page-break'){insert('<div data-page-break="1"><br></div><p><br></p>');return}
 if(type==='new')return newTab1432();
 if(type==='defaults'){collect();model.settings=defaults();await render();changed();return}
 if(type==='duplicate'){collect();const copy=structuredClone(model);delete copy.documentKind14297;delete copy.templateDraft14298;delete copy.voucher14299;delete copy.budget14316;return newTab1432({...copy,title:model.title+' — copy'})}
 if(type==='save')return save();if(type==='list')return list();if(type==='print')return print108();
 if(type==='restore'){const draft=await localRead();if(!valid())return;if(!draft){await ui108.modal('Device draft','<p>No draft is saved for this account on this device.</p>');return}const yes=await ui108.modal('Restore device draft',`<p>${esc(draft.model.title)} · ${esc(draft.savedAt?formatAppDate(draft.savedAt,true):'Date unavailable')}</p>`,[{label:'Cancel',value:false},{label:'Restore',value:true,primary:true}]);if(!yes||!valid()||!await receiveDocument1432(draft.model))return;record=draft.record;render();dirty=true;return}
 if(type==='page-setup'){const temp=document.createElement('div');temp.innerHTML=settingsUI();ui108.modal('Page setup',temp.querySelector('.doc-options105').outerHTML,undefined,true);bindSettings108(document.querySelector('.ui-overlay108:last-child'));return}
 if(type==='design'){const area=document.getElementById('docDesign108');area.hidden=!area.hidden;return}
 if(type==='columns'){remember();clearTimeout(timer);const menu=document.getElementById('docColumns110');menu.hidden=!menu.hidden;return}
 if(type==='expand'){window.workspaceFullscreen1440?.toggle();return}
 if(['zoom-in','zoom-out','fit'].includes(type)){if(!frame?.contentDocument)return;setZoom108(type==='fit'?Math.max(.25,Math.min(2,(frame.clientWidth-24)/(frame.contentDocument.querySelector('.page')?.offsetWidth||794))):zoom108+(type==='zoom-in'?.1:-.1));return}
 if(type==='export'&&model?.voucher14299)return receiptOutput245();if(type==='export'){const option=await documentDownloads14311.options(model.title,model.exportPayload14337);if(!option||!valid())return;if(!await recordBeforeOutput14303()||!valid())return;collect();await renderFrame(true);if(!valid())return;if(overflow108)throw Error('Fix oversized content or page margins before exporting.');let blob;if(option.original14337){const payload=model.exportPayload14337;if(!payload||payload.owner!==liveProfile?.id)throw Error('Reopen the original export with its owner account.');blob=await fetch(payload.data).then(r=>r.blob());}else if(option.format==='docx')blob=await exportDocx108(model,frame.contentDocument,presets,true);else if(option.format==='pdf'){const snapshot=await printSnapshot();try{if(!valid())return;blob=await documentDownloads14311.pdf(snapshot.contentDocument)}finally{snapshot.remove()}}else if(option.format==='json')blob=new Blob([JSON.stringify({format:'oonjai-document105',...model},null,2)],{type:'application/json'});else if(option.format==='txt')blob=new Blob([editor().innerText],{type:'text/plain;charset=utf-8'});else blob=new Blob(['<!doctype html><html><head><meta charset="utf-8"><title>'+esc(model.title)+'</title></head><body>'+safeHTML(model.html)+'</body></html>'],{type:'text/html;charset=utf-8'});if(!valid())return;const name=await documentDownloads14311.deliver(blob,option);if(!valid())return;status('Download prepared: '+name);return}

 if(type==='download')return action('export');
}catch(error){status(error.message)}}
function imageSafe(src){return /^data:image\/(png|jpeg|webp);base64,/i.test(src||'')?src:''}
function reconcile1428(current,next){if(current.nodeType!==next.nodeType||current.nodeName!==next.nodeName){current.replaceWith(next);return next}if(current.nodeType===3){if(current.data!==next.data)current.data=next.data;return current}if(current.nodeType!==1)return current;for(const a of [...current.attributes])if(!next.hasAttribute(a.name))current.removeAttribute(a.name);for(const a of [...next.attributes])if(current.getAttribute(a.name)!==a.value)current.setAttribute(a.name,a.value);const old=[...current.childNodes],children=[...next.childNodes];children.forEach((child,i)=>{if(old[i])reconcile1428(old[i],child);else current.append(child)});old.slice(children.length).forEach(n=>n.remove());return current}
function positionFooters(root=editor()){
 if(!root||!model)return;const s=model.settings;
 for(const page of root.querySelectorAll('.page')){
  const footer=page.querySelector('.page-footer'),main=page.querySelector('.page-content');if(!footer||!main)continue;
  if(s.footerPosition!=='after-content'||footer.style.visibility==='hidden'){footer.style.removeProperty('top');footer.style.removeProperty('bottom');footer.style.removeProperty('align-items');continue;}
  const pageRect=designSurface(main).getBoundingClientRect(),mainRect=main.getBoundingClientRect();
  if(!pageRect.height)continue;
  let end=mainRect.top;const doc=root.ownerDocument,walker=doc.createTreeWalker(main,NodeFilter.SHOW_TEXT);let text;
  while((text=walker.nextNode())){if(!text.textContent.trim())continue;const range=doc.createRange();range.selectNodeContents(text);for(const rect of range.getClientRects())if(rect.height)end=Math.max(end,rect.bottom);}
  for(const el of main.querySelectorAll('*')){const style=doc.defaultView.getComputedStyle(el);if(style.display==='none'||style.visibility==='hidden')continue;if(['TABLE','IMG','HR'].includes(el.tagName)||parseFloat(style.borderBottomWidth)>0&&style.borderBottomStyle!=='none')end=Math.max(end,el.getBoundingClientRect().bottom);}
  const pxPerMM=pageRect.height/(s.paymentDesignSize||paperDimensions(s))[1];
  const top=(end-pageRect.top)/pxPerMM+footerGap275(s),max=(pageRect.height-footer.getBoundingClientRect().height)/pxPerMM-s.bottom-numberArea275(s);
  footer.style.top=Math.max(0,Math.min(top,max))+'mm';footer.style.bottom='auto';footer.style.alignItems='flex-start';
 }
}
async function renderFrame(keep=false){
 window.reportNotices270?.prepare(model);window.payrollFields273?.prepare(model);window.ReportSignatories275?.prepare277(model);window.reportNotices270?.draw(document.getElementById(ID),model);
 frame?.contentDocument?.documentElement.classList.remove('doc-reflow1443');
 const renderId108=++generation108,revisionAtStart1428=revision1428;const caret=keep?bookmark108():null,scroll108=keep?(frame?.contentWindow?.scrollY||0):0;frame=document.getElementById('docFrame105');if(!frame)return;const s=model.settings,[paperWidth,paperHeight]=paperDimensions(s),paymentForm=isPaymentForm(model);
 const [w,h]=paymentForm&&s.paymentDesignSize?s.paymentDesignSize:[paperWidth,paperHeight];
 const scale=Math.min(paperWidth/w,paperHeight/h);
 const designStyle=paymentForm?`.payment-design{position:absolute;left:${(paperWidth-w*scale)/2}mm;top:${(paperHeight-h*scale)/2}mm;width:${w}mm;height:${h}mm;transform-origin:top left;transform:scale(${scale})}`:'';

 if(s.left+s.right>w-Math.min(40,w*.4)||s.top+s.bottom+(s.applyHeader?s.headerHeight+s.headerGap:0)+(s.applyFooter?s.footerHeight+s.footerGap:0)>h-Math.min(40,h*.4)){overflow108=true;status('Margins and header/footer leave too little room. Reduce them in Page setup.');laying108=false;return}
 const output=frame;
 const company=BusinessSettings.current?.companyName||AccountingStore.companyName||'';
 const modern=paymentForm&&s.paymentModern549,header=modern?'':imageSafe(s.headerImage),footer=modern?'':imageSafe(s.footerImage),logo='';const sizes={};for(const kind of ['header','footer']){const src=kind==='header'?header:footer;if(!src)continue;const image=new Image();image.src=src;try{await image.decode()}catch{}const ratio=image.naturalHeight/Math.max(1,image.naturalWidth),requested=(w-s.left-s.right)*s[kind+'Width']/100,width=s[kind+'ImageHeight110']?requested:Math.min(requested,Math.min(70,h*.3)/Math.max(.01,ratio));sizes[kind]={width,height:s[kind+'ImageHeight110']||width*ratio}}if(renderId108!==generation108||revisionAtStart1428!==revision1428)return;const headerArea=header?Math.max(s.headerHeight,sizes.header?.height||0):s.showBusinessName&&company?8:0,footerArea=modern?7:footer?Math.max(s.footerHeight,sizes.footer?.height||0):0;if(s.top+s.bottom+(s.applyHeader&&s.headerPlacement!=='none'&&headerArea>0?headerArea+s.headerGap:0)+footerReserve275(s,s.applyFooter&&s.footerPlacement!=='none'&&footerArea>0,footerArea)>h-Math.min(40,h*.4)){laying108=false;overflow108=true;status('Reduce image size or page margins to leave room for the document.');return}
 const reuse1428=keep&&!!editor();const html1428=`<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src 'none'; base-uri 'none'; form-action 'none'"><title>${esc(model.title)}</title><style>${baseStyle()}${window.payrollFields273?.css||''}body{background:#e5e9df;padding:10px}#body105{zoom:${zoom108}}.page-content{outline:none;isolation:isolate}.cell-selected1424{outline:2px solid #0b7959!important;outline-offset:-2px} table[data-payment-modern549][data-voucher-table14298] tbody td:first-child{position:relative;white-space:pre-wrap;overflow-wrap:anywhere}.payment-row-controls560{position:absolute;right:1px;top:0;display:none;gap:2px;background:white;z-index:2;white-space:nowrap}.payment-row-controls560 button{height:24px;width:24px;padding:0;border:1px solid #9ab4a4;border-radius:4px;background:#fff;color:#175b40;cursor:pointer;font:18px Arial}.payment-row-add560:before{content:"+"}.payment-row-remove560:before{content:"−"}.payment-row-controls560 button:disabled{opacity:.35;cursor:default}tr:hover .payment-row-controls560,tr:focus-within .payment-row-controls560,.payment-row-controls560:focus-within{display:inline-flex}@media(pointer:coarse){.payment-row-controls560{display:inline-flex}}[data-receipt-field245="signatures"]>div{position:relative}.payment-role-picker560{position:absolute;bottom:0;left:0;width:100%;height:19px;opacity:0;cursor:pointer} [data-receipt-field245="signatures"]>div:focus-within [data-receipt-field245$="-role"]{outline:1px dotted #175b40}@media print{.cell-selected1424{outline:none!important}.payment-date-picker551,.payment-row-controls560,.payment-role-picker560{display:none!important}}.page-content:focus{outline:none}.page{position:relative;background:white;width:${paperWidth}mm;height:${paperHeight}mm;margin:0 auto 16px;overflow:hidden;box-shadow:0 2px 8px #203b2420}.page-header{position:absolute;top:${s.top}mm;left:${s.left}mm;right:${s.right}mm;height:${headerArea}mm;display:flex;align-items:center;justify-content:center;gap:10px}.page-header>strong{font-size:16pt;line-height:1.3;text-align:center;color:#21382d}.page-header img{max-height:none;max-width:none;flex:none;display:block}.page-header .logo{width:40mm}.page-content{position:absolute;top:${s.top}mm;left:${s.left}mm;right:${s.right}mm;bottom:${s.bottom}mm;overflow:hidden}.page-footer{position:absolute;bottom:${s.bottom+numberArea275(s)}mm;left:${s.left}mm;right:${s.right}mm;height:${footerArea}mm;display:flex;align-items:end;justify-content:center;gap:10px;font-size:9pt}.page-footer img{max-height:none;max-width:none;flex:none;display:block}.leave-audit-footer524{position:absolute;bottom:8mm;left:${s.left}mm;right:${s.right}mm;color:#56615b;font:7pt Arial,sans-serif;line-height:1.25;border-top:1px solid #c9d2cc;padding-top:2mm}.page-number{position:absolute;right:${s.right}mm;bottom:${s.bottom}mm;font-size:9pt;line-height:1.2}.page-image-selected109{outline:2px solid #008563;cursor:move}.image-handle109{position:absolute;width:14px;height:14px;background:#008563;border:1px solid white;cursor:nwse-resize;z-index:10;touch-action:none}@media print{.image-handle109{display:none!important}.page-image-selected109{outline:0}}thead{display:table-header-group}tr{break-inside:avoid}[data-page-break]{display:none}${designStyle}@page{size:${paperWidth}mm ${paperHeight}mm;margin:0}@media print{body{background:white;padding:0}#body105{zoom:1!important}.page{box-shadow:none;margin:0;break-after:page}.page:last-child{break-after:auto}}</style></head><body><div id="body105"></div></body></html>`;
 if(!reuse1428){const loaded108=new Promise(resolve=>output.addEventListener('load',resolve,{once:true}));output.srcdoc=html1428;await loaded108}else{const next=new DOMParser().parseFromString(html1428,'text/html');output.contentDocument.head.querySelector('style').textContent=next.head.querySelector('style').textContent;output.contentDocument.title=model.title;}if(renderId108!==generation108||revisionAtStart1428!==revision1428)return;const doc=output.contentDocument;window.bindSessionActivity1434?.(doc);const pages=[],oldRoot1428=doc.getElementById('body105'),stage1428=doc.createElement('div');stage1428.style.cssText='position:absolute;left:10px;right:10px;top:10px;visibility:hidden;zoom:'+zoom108;doc.body.append(stage1428);let content;
 let lastFooterPass14285=false;const headerOn14285=i=>s.applyHeader&&headerArea>0&&s.headerPlacement!=='none'&&(s.headerPlacement==='all'||i===0),footerOn14285=i=>s.applyFooter&&footerArea>0&&s.footerPlacement!=='none'&&(s.footerPlacement==='all'||lastFooterPass14285);
 function page(){const node=doc.createElement('section');node.className='page';node.innerHTML=`<header class="page-header">${header?`<img data-page-image109="header" draggable="false" src="${header}" alt="Company header" style="width:${sizes.header?.width}mm;height:${sizes.header?.height}mm;border:${s.headerBorder143151?'1px solid #21382d':'0'};transform:translate(${s.headerX}mm,${s.headerY}mm)">`:(logo?`<img class="logo" src="${logo}" alt="Company logo">`:'')+(s.showBusinessName?`<strong>${esc(company)}</strong>`:'')}</header><main class="page-content" contenteditable="${docCan1434('edit')}" spellcheck="true" aria-label="Editable page"></main><footer class="page-footer">${footer?`<img data-page-image109="footer" draggable="false" src="${footer}" alt="Company footer" style="width:${sizes.footer?.width}mm;height:${sizes.footer?.height}mm;border:${s.footerBorder143151?'1px solid #21382d':'0'};transform:translate(${s.footerX}mm,${s.footerY}mm)">` :modern?window.Receipt245.paymentFooter549:'<span></span>'}</footer><span class="page-number" aria-label="Page number"></span>`;if(paymentForm){
  const design=doc.createElement('div');design.className='payment-design';
  design.dataset.paperWidthMm=paperWidth;design.dataset.paperHeightMm=paperHeight;
  design.append(...node.childNodes);node.append(design);
 }
 if(model.leaveRequest459&&model.leaveAudit524){const audit=doc.createElement('small');audit.className='leave-audit-footer524';audit.textContent=model.leaveAudit524;node.append(audit)}
 stage1428.append(node);pages.push(node);content=node.querySelector('main');content.style.top=(s.top+(headerOn14285(pages.length-1)?headerArea+s.headerGap:0))+'mm';content.style.bottom=(s.bottom+footerReserve275(s,footerOn14285(pages.length-1),footerArea))+'mm';return content}
 const over=()=>content.scrollHeight>content.clientHeight+1;page();
 // Keep section headings with the first content that follows them.
 function continuationPage14286(){const keep=[];let last=content.lastElementChild;while(last&&(/^H[1-6]$/.test(last.tagName)||['avoid','avoid-page'].includes(doc.defaultView.getComputedStyle(last).breakAfter))){keep.unshift(last);last.remove();last=content.lastElementChild;}page();content.append(...keep);}
 const source=doc.createElement('div');source.innerHTML=safeHTML(model.html);if(model.budget14316&&!model.budget14316.id)window.BudgetReport290?.layout(source,model.budget14316.data);if(paymentForm){if(model.voucher14299&&!model.voucher14299.id)window.Receipt245?.upgradeHeader551(source);window.Receipt245?.upgradeLayout(source);preparePaymentSignatures(source);}await Promise.all([...source.querySelectorAll('img')].map(img=>img.decode().catch(()=>{})));if(renderId108!==generation108||revisionAtStart1428!==revision1428){stage1428.remove();return}laying108=true;let oversized=false;
 // Split long text by a DOM Range, preserving inline formatting across pages.
 function cutText(element){const nodes=[];const walker=doc.createTreeWalker(element,NodeFilter.SHOW_TEXT);let n,total=0;while((n=walker.nextNode())){nodes.push({n,start:total});total+=n.length}if(total<2)return null;let lo=1,hi=total-1,best=0;const original=element.cloneNode(true);
 function part(count){const copy=original.cloneNode(true),walk=doc.createTreeWalker(copy,NodeFilter.SHOW_TEXT);let t,remaining=count;while((t=walk.nextNode())){if(remaining<=t.length){const r=doc.createRange();r.setStart(t,remaining);r.setEnd(copy,copy.childNodes.length);const remainder=r.extractContents();return {copy,remainder}}remaining-=t.length}return null}
 while(lo<=hi){const mid=Math.floor((lo+hi)/2),p=part(mid);element.replaceChildren(...p.copy.childNodes);if(over()){hi=mid-1}else{best=mid;lo=mid+1}}
 if(!best){element.replaceChildren(...original.childNodes);return null}const text=original.textContent,lastSpace=text.lastIndexOf(' ',best);if(lastSpace>best*.65)best=lastSpace+1;const p=part(best);element.replaceChildren(...p.copy.childNodes);const rest=original.cloneNode(false);rest.append(p.remainder);return rest}
 function append(node){if(node.nodeType===3&&!node.textContent.trim())return;if(node.nodeType===1&&node.hasAttribute('data-page-break')){content.append(node);page();return}
 if(node.nodeType===1&&node.tagName==='TABLE'){const rows=[...node.querySelectorAll('tbody>tr')];if(!rows.length){content.append(node);if(over()){node.remove();continuationPage14286();content.append(node);if(over())oversized=true;}return}let table=node.cloneNode(false);table.append(...[...node.querySelectorAll(':scope>colgroup,:scope>thead')].map(n=>n.cloneNode(true)));let body=doc.createElement('tbody');table.append(body);content.append(table);const groups=[];for(let i=0;i<rows.length;){let end=i+1;for(let j=i;j<end&&j<rows.length;j++)for(const c of rows[j].cells)end=Math.max(end,Math.min(rows.length,j+(c.rowSpan||1)));groups.push(rows.slice(i,end));i=end}for(const group of groups){body.append(...group);if(over()){group.forEach(row=>row.remove());if(!body.children.length)table.remove();continuationPage14286();table=node.cloneNode(false);table.append(...[...node.querySelectorAll(':scope>colgroup,:scope>thead')].map(n=>n.cloneNode(true)));body=doc.createElement('tbody');table.append(body);content.append(table);body.append(...group);if(over())oversized=true}}const foot=node.querySelector('tfoot');if(foot){table.append(foot);if(over()){foot.remove();page();const last=node.cloneNode(false);last.append(foot);content.append(last)}}return}
 content.append(node);
 if(node.nodeType===1&&node.hasAttribute('data-leave-form-page')&&over()){
  // Measure the form inside the actual space between the saved letterhead and footer.
  let low=0.1,high=1;
  for(let step=0;step<10;step++){
   const scale=(low+high)/2;node.style.zoom=scale;
   if(over())high=scale;else low=scale;
  }
  node.style.zoom=low;
 }
 if(!over())return;
 const imageRest=splitImageBlock143151(node,over);if(imageRest){page();append(imageRest);return;}
 if(content.childNodes.length>1){node.remove();continuationPage14286();content.append(node)}
 if(over()&&node.nodeType===1&&node.textContent.length>100&&!node.querySelector('img,table')){const rest=cutText(node);if(rest){page();append(rest);return}}
 if(over())oversized=true;
 }
 [...source.children].forEach((n,i)=>n.dataset.flow108=String(i));[...source.childNodes].forEach(append);
 if(s.applyFooter&&s.footerPlacement==='last'&&footerArea>0){const tail=pages.pop(),nodes=[...tail.querySelector('main').childNodes];tail.remove();lastFooterPass14285=true;page();nodes.forEach(append);}
 pages.forEach((p,i)=>{const headerVisible=headerOn14285(i),footerVisible=s.applyFooter&&footerArea>0&&s.footerPlacement!=='none'&&(s.footerPlacement==='all'||i===pages.length-1);p.querySelector('main').style.top=(s.top+(headerVisible?headerArea+s.headerGap:0))+'mm';p.querySelector('main').style.bottom=(s.bottom+footerReserve275(s,footerVisible,footerArea))+'mm';p.querySelector('.page-footer').style.visibility=footerVisible?'visible':'hidden';p.querySelector('.page-header').style.visibility=headerVisible?'visible':'hidden';p.querySelector('.page-footer img')?.style.setProperty('visibility',(!s.applyFooter||s.footerPlacement==='none')||s.footerPlacement==='last'&&i<pages.length-1?'hidden':'visible');p.querySelector('.page-number').textContent=s.pageNumbers?(s.pageNumberFormat==='number'?String(i+1):s.pageNumberFormat==='page'?'Page '+(i+1):'Page '+(i+1)+' of '+pages.length):''});
 const priorPages1428=[...oldRoot1428.children];pages.forEach((p,i)=>{const old=priorPages1428[i];if(old&&old.innerHTML===p.innerHTML&&old.className===p.className){p.remove();pages[i]=old}else if(old){reconcile1428(old,p);p.remove();pages[i]=old}else oldRoot1428.append(p)});priorPages1428.slice(pages.length).forEach(p=>p.remove());stage1428.remove();oldRoot1428.style.zoom=zoom108;positionFooters(oldRoot1428);
 frameEvents1428?.abort();frameEvents1428=new frame.contentWindow.AbortController();const listen1428=(target,type,handler)=>target.addEventListener(type,handler,{signal:frameEvents1428.signal});
 installPageImages109(doc);overflow108=oversized;laying108=false;range=null;cell=null;lastElement=null;selectedCells1424.clear();selectedImage1424=null;if(!keep){bookmark1424=null;undo=[];cursor=-1;}if(!undo.length)checkpoint();historyButtons110();const root=editor();installPaymentDatePickers551(root);installPaymentRows560(root);installPaymentRolePickers560(root);listen1428(root,'keydown',event=>paymentRowEnter560(root,event));listen1428(root,'beforeinput',beforeEdit1429);listen1428(root,'compositionstart',()=>composing1428=true);listen1428(root,'compositionend',()=>{composing1428=false;handleDocumentInput560(root,{inputType:'insertCompositionText'})});listen1428(root,'input',event=>handleDocumentInput560(root,event));listen1428(doc,'selectionchange',remember);listen1428(doc,'pointerdown',()=>{closeColor1432();window.mobileDocument1443?.closeFormatting();historyGroup1429=null;document.getElementById(ID)?.menu1426?.close()});listen1428(doc,'keydown',e=>{window.navigationWorkflow14316?.keydown(e);if(e.defaultPrevented)return;if(e.key==='Escape'){document.getElementById(ID)?.menu1426?.close();if(document.body.classList.contains('workspace-full1439'))window.workspaceFullscreen1440?.set(false);}if(e.ctrlKey&&e.shiftKey&&e.key.toLowerCase()==='f'){e.preventDefault();const n=document.querySelector('#'+ID+' .doc-quick1426');if(n){n.hidden=!n.hidden;document.getElementById(ID)?.resizeCanvas1426?.()}}});for(const kind of ['cut','drop','dragstart'])listen1428(root,kind,e=>window.payrollFields273?.stop(e,doc,status));listen1428(root,'click',e=>{window.payrollFields273?.focusName(e,doc);const choice=e.target.closest('[data-receipt-choice249]');if(choice&&model?.voucher14299&&model.voucher14299.kind!=='H'&&docCan1434('edit')){const [key,value]=choice.dataset.receiptChoice249.split(':');if(['currency','paymentMethod'].includes(key)){model.voucher14299[key]=model.voucher14299[key]===value?'':value;changed();}return;}remember();lastElement=e.target;cell=e.target.closest('td,th');if(e.target.closest('a'))e.preventDefault()});listen1428(root,'dblclick',e=>{const node=e.target.closest('[data-voucher-date14299]');if(!node||!model?.voucher14299||!docCan1434('edit'))return;const visible=node.nextElementSibling?.querySelector('input[type=date]');if(visible){visible.focus();try{visible.showPicker?.()}catch{}return}const picker=document.createElement('input');picker.type='date';picker.value=model.voucher14299.date;picker.className='je-input';picker.style.maxWidth='160px';node.replaceWith(picker);picker.focus();picker.showPicker?.();let finished=false;const finish=()=>{if(finished||!picker.isConnected)return;finished=true;const date=picker.value||model.voucher14299.date;model.voucher14299.date=date;const label=node.cloneNode(false);label.dataset.voucherDate14299='1';label.title='Double-click to choose a date';label.textContent=date?formatAppDate(date):'\u00a0';picker.replaceWith(label);changed()};picker.addEventListener('change',finish,{once:true});picker.addEventListener('blur',()=>{if(picker.isConnected)finish()},{once:true})});listen1428(root,'paste',e=>{e.preventDefault();const html=e.clipboardData.getData('text/html');insert(html||esc(e.clipboardData.getData('text/plain')).replace(/\n/g,'<br>'))});listen1428(doc,'keydown',e=>{if(!e.defaultPrevented&&!e.altKey&&(e.ctrlKey||e.metaKey)){if(e.shiftKey&&!['z','Z'].includes(e.key))return;if(e.key.toLowerCase()==='s'){e.preventDefault();model?.voucher14299?saveVoucher14299():save()}if(e.key.toLowerCase()==='p'){e.preventDefault();print108()}if(e.key.toLowerCase()==='z'){e.preventDefault();historyMove(e.shiftKey?1:-1)}if(e.key.toLowerCase()==='y'){e.preventDefault();historyMove(1)}}});installTable1424(doc);caret108(caret);if(selectedImage1424?.isConnected)selectedImage1424.dispatchEvent(new Event('image-select110'));frame.contentWindow.scrollTo(0,scroll108);syncToolbar1424();const words=pages.map(p=>p.querySelector('main').innerText).join(' ').trim().split(/\s+/).filter(Boolean).length;if(document.getElementById('docWords109'))document.getElementById('docWords109').textContent=words+' words';document.getElementById('docCount108').textContent=`${pages.length} page${pages.length===1?'':'s'} · ${words} words`+(oversized?' · Oversized content: reduce image, table row or block size':'');window.mobileDocument1443?.frameReady(frame);
 lastPaymentLayout=paymentForm?{generation:renderId108,revision:revisionAtStart1428}:null;
}
function closeColumns110(){const menu=document.getElementById('docColumns110');if(menu)menu.hidden=true}
function applyColumns110(count){restore();const sel=frame.contentWindow.getSelection();let block=sel.anchorNode?.nodeType===1?sel.anchorNode:sel.anchorNode?.parentElement,existing=block?.closest('[style*="column-count"]');checkpoint();if(existing){existing.style.columnCount=count;existing.style.columnGap='6mm'}else if(!sel.isCollapsed){const r=sel.getRangeAt(0),div=frame.contentDocument.createElement('div');div.style.columnCount=count;div.style.columnGap='6mm';div.append(r.extractContents());r.insertNode(div)}else{status('Highlight the paragraphs you want to arrange in columns.');closeColumns110();return}closeColumns110();remember();changed()}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.doc-columns110'))closeColumns110()});document.addEventListener('keydown',e=>{if(e.key==='Escape')closeColumns110()});
function installPageImages109(doc){onFrame1428(doc,'keydown',imageDeleteKey143151);onFrame1428(document.getElementById(ID),'keydown',imageDeleteKey143151);onFrame1428(doc,'beforeinput',e=>{if(selectedImage1424?.isConnected&&/^deleteContent(?:Backward|Forward)$/.test(e.inputType)&&docCan1434('edit')&&!e.target.closest?.('input,textarea,select')){e.preventDefault();void formatImage143151('delete');}});let handles=[],selected=null;const clear=()=>{handles.forEach(h=>h.remove());handles=[];selected?.classList.remove('page-image-selected109');selected=null;selectedImage1424=null;syncImage1424()};const position=()=>{if(!selected?.isConnected)return;const a=selected.getBoundingClientRect(),page=designSurface(selected),b=page.getBoundingClientRect(),scale=b.width/page.offsetWidth;handles.forEach(h=>{const corner=h.dataset.corner,x=corner.includes('e')?a.right:corner.includes('w')?a.left:(a.left+a.right)/2,y=corner.includes('s')?a.bottom:corner.includes('n')?a.top:(a.top+a.bottom)/2;h.style.left=(x-b.left)/scale-7+'px';h.style.top=(y-b.top)/scale-7+'px'})};const images=()=>[...doc.querySelectorAll('[data-page-image109],.page-content img')];const select=img=>{clear();selected=img;selectedImage1424=img;frame.focus({preventScroll:true});const main=img.closest('.page-content');if(main){main.focus({preventScroll:true});const r=doc.createRange();r.selectNode(img);const selection=frame.contentWindow.getSelection();selection.removeAllRanges();selection.addRange(r);range=r;}syncImage1424();img.classList.add('page-image-selected109');for(const corner of ['nw','n','ne','e','se','s','sw','w']){const h=doc.createElement('span');h.className='image-handle109';h.dataset.corner=corner;h.setAttribute('role','button');h.setAttribute('aria-label','Resize '+(img.dataset.pageImage109||'image')+' '+corner);h.style.cursor=corner+'-resize';designSurface(img).append(h);handles.push(h);h.onpointerdown=e=>{e.preventDefault();e.stopPropagation();clearTimeout(timer);checkpoint();if(!docCan1434('edit'))return;const kind=img.dataset.pageImage109,a=img.getBoundingClientRect(),page=designSurface(img),scale=page.getBoundingClientRect().width/page.offsetWidth,startX=e.clientX,startY=e.clientY,oldW=a.width/scale,oldH=a.height/scale,ratio=oldH/oldW,parent=kind?img.parentElement.clientWidth:img.closest('.page-content').clientWidth,maxH=kind?70*96/25.4:img.closest('.page-content').clientHeight,index=images().indexOf(img);h.setPointerCapture(e.pointerId);h.onpointermove=ev=>{let width=oldW,height=oldH;if(corner.includes('e')||corner.includes('w'))width=Math.max(20,Math.min(parent,oldW+(corner.includes('w')?-1:1)*(ev.clientX-startX)/scale));if(corner.length===2){height=width*ratio;if(height>maxH){height=maxH;width=height/ratio}}else if(corner==='n'||corner==='s')height=Math.max(12,Math.min(maxH,oldH+(corner==='n'?-1:1)*(ev.clientY-startY)/scale));if(kind){model.settings[kind+'Width']=width/parent*100;model.settings[kind+'ImageHeight110']=height*25.4/96}const nodes=kind?doc.querySelectorAll('[data-page-image109="'+kind+'"]'):[img];nodes.forEach(n=>{n.style.width=width+'px';n.style.height=height+'px'});position()};const end=()=>{h.onpointermove=null;h.onpointerup=null;h.onpointercancel=null;collect();dirty=true;checkpoint();renderFrame(true).then(()=>{const next=kind?frame.contentDocument.querySelector('[data-page-image109="'+kind+'"]'):[...frame.contentDocument.querySelectorAll('[data-page-image109],.page-content img')][index];next?.dispatchEvent(new Event('image-select110'));localWrite()})};h.onpointerup=end;h.onpointercancel=end}}position()};onFrame1428(doc,'pointerdown',e=>{closeColumns110();if(!e.target.closest('[data-page-image109],.page-content img,.image-handle109'))clear()});images().forEach(img=>{const kind=img.dataset.pageImage109;img.style.touchAction='none';img.style.userSelect='none';img.title='Drag to move; corners keep proportions; side handles change width or height';onFrame1428(img,'image-select110',()=>select(img));onFrame1428(img,'image-position143151',position);img.onpointerdown=e=>{e.preventDefault();clearTimeout(timer);checkpoint();select(img);if(!docCan1434('edit'))return;const startX=e.clientX,startY=e.clientY,x=kind?model.settings[kind+'X']:parseFloat(img.style.marginLeft)||0,y=kind?model.settings[kind+'Y']:parseFloat(img.style.marginTop)||0,page=designSurface(img),scale=page.getBoundingClientRect().width/page.offsetWidth;img.setPointerCapture(e.pointerId);img.onpointermove=ev=>{const dx=(ev.clientX-startX)/scale,dy=(ev.clientY-startY)/scale;if(kind){model.settings[kind+'X']=Math.max(-100,Math.min(100,x+dx*25.4/96));model.settings[kind+'Y']=Math.max(-100,Math.min(100,y+dy*25.4/96));doc.querySelectorAll('[data-page-image109="'+kind+'"]').forEach(n=>n.style.transform=`translate(${model.settings[kind+'X']}mm,${model.settings[kind+'Y']}mm)`)}else{img.style.marginLeft=Math.max(0,x+dx)+'px';img.style.marginTop=Math.max(0,y+dy)+'px'}position()};const end=()=>{img.onpointermove=null;img.onpointerup=null;img.onpointercancel=null;dirty=true;checkpoint();localWrite().catch(()=>{})};img.onpointerup=end;img.onpointercancel=end}})}
async function pageImages109(){const current=documentGuard14370(),tab=activeTab1432,valid=()=>current()&&activeTab1432===tab;const fields=kind=>{const saved=imageSafe(localStorage.getItem(kind==='header'?'ojm_print_header':'ojm_print_footer')||PrintSettings[kind+'Image']),current=imageSafe(model.settings[kind+'Image']);return `<fieldset class="doc-image-card112" data-image-card112="${kind}"><legend>${kind==='header'?'Header':'Footer'}</legend><div class="doc-image-previews112"><div><strong>In this document</strong><div data-image-preview112="current">${current?`<img src="${current}" alt="Current image">`:'<span>No image in this document</span>'}</div></div><div><strong>Saved in Settings</strong><div data-image-preview112="settings">${saved?`<img src="${saved}" alt="Image saved in Settings">`:'<span>No image saved in Settings</span>'}</div></div></div><div class="doc-image-actions112"><button type="button" data-original109="${kind}" ${saved?'':'disabled'}>Use Settings image</button><button type="button" data-pick112="${kind}">Upload another image</button><input type="file" data-upload109="${kind}" accept="image/png,image/jpeg,image/webp" hidden></div><div class="doc-image-fields112">${placementUI241(kind)}${kind==='footer'?footerPositionUI():''}${input('Scale (%)',kind+'Width',model.settings[kind+'Width'],'number','min=5 max=100 step=1')}</div><small>100% fills the available page width. The image keeps its proportions.</small><div class="doc-image-actions112">${input('Horizontal offset (mm)',kind+'X',model.settings[kind+'X'],'number','min=-100 max=100')}${input('Vertical offset (mm)',kind+'Y',model.settings[kind+'Y'],'number','min=-100 max=100')}<button type="button" data-fit111="${kind}">Fit width</button><button type="button" data-center109="${kind}">Center</button><button type="button" data-remove112="${kind}" ${current?'':'disabled'}>Remove image</button></div></fieldset>`};ui108.modal('Header and footer images',`<p class="doc-image-intro112">Use an image saved in Settings or upload a different image for this document. Choose which pages show each image. Header and footer can also be turned on or off in Page Setup.</p><div class="doc-image-settings109">${fields('header')}${fields('footer')}</div>`,[],true);const root=document.querySelector('.ui-overlay108:last-child');root.classList.add('doc-images-dialog112');const preview=kind=>{const card=root.querySelector('[data-image-card112="'+kind+'"]'),saved=imageSafe(localStorage.getItem(kind==='header'?'ojm_print_header':'ojm_print_footer')||PrintSettings[kind+'Image']),current=imageSafe(model.settings[kind+'Image']);for(const [which,src] of [['current',current],['settings',saved]]){const target=card.querySelector('[data-image-preview112="'+which+'"]');target.replaceChildren();if(src){const img=document.createElement('img');img.src=src;img.alt=which+' '+kind+' image';target.append(img)}else{const span=document.createElement('span');span.textContent=which==='current'?'No image in this document':'No image saved in Settings';target.append(span)}}card.querySelector('[data-original109]').disabled=!saved;card.querySelector('[data-remove112]').disabled=!current};root.querySelectorAll('[data-doc-setting]').forEach(n=>n.onchange=()=>{if(!valid())return;collect();model.settings[n.dataset.docSetting]=n.tagName==='SELECT'?n.value:Number(n.value);if(/^(header|footer)Width$/.test(n.dataset.docSetting))model.settings[n.dataset.docSetting.replace('Width','ImageHeight110')]=0;if(['headerPlacement','footerPlacement'].includes(n.dataset.docSetting))model.settings[n.dataset.docSetting==='headerPlacement'?'applyHeader':'applyFooter']=n.value!=='none';model.settings=normalizeSettings(model.settings);syncSettings110();dirty=true;checkpoint();renderFrame(true).then(()=>valid()?localWrite():undefined).catch(e=>{if(valid())status(e.message)})});root.querySelectorAll('[data-fit111]').forEach(b=>b.onclick=()=>{if(!valid())return;collect();const k=b.dataset.fit111;model.settings[k+'Width']=100;model.settings[k+'ImageHeight110']=0;model.settings[k+'X']=0;model.settings[k+'Y']=0;root.querySelectorAll('[data-doc-setting]').forEach(n=>n.value=model.settings[n.dataset.docSetting]);dirty=true;checkpoint();renderFrame(true).then(()=>valid()?localWrite():undefined).catch(e=>{if(valid())status(e.message)})});root.querySelectorAll('[data-center109]').forEach(b=>b.onclick=()=>{if(!valid())return;collect();const k=b.dataset.center109;model.settings[k+'X']=0;model.settings[k+'Y']=0;root.querySelectorAll('[data-doc-setting="'+k+'X"],[data-doc-setting="'+k+'Y"]').forEach(n=>n.value=0);dirty=true;checkpoint();renderFrame(true).then(()=>valid()?localWrite():undefined).catch(e=>{if(valid())status(e.message)})});root.querySelectorAll('[data-original109]').forEach(b=>b.onclick=()=>{if(!valid())return;collect();const k=b.dataset.original109;const src=imageSafe(localStorage.getItem(k==='header'?'ojm_print_header':'ojm_print_footer')||PrintSettings[k+'Image']);if(!src){status('Upload a '+k+' image in Settings first.');return}model.settings[k+'Image']=src;model.settings[k+'ImageHeight110']=0;model.settings[k==='header'?'applyHeader':'applyFooter']=true;if(model.settings[k+'Placement']==='none')model.settings[k+'Placement']=k==='header'?'first':'last';syncSettings110();dirty=true;checkpoint();preview(k);renderFrame(true).then(()=>valid()?localWrite():undefined).catch(e=>{if(valid())status(e.message)})});root.querySelectorAll('[data-remove112]').forEach(b=>b.onclick=()=>{if(!valid())return;collect();const k=b.dataset.remove112;model.settings[k+'Image']='';dirty=true;checkpoint();preview(k);renderFrame(true).then(()=>valid()?localWrite():undefined).catch(e=>{if(valid())status(e.message)})});root.querySelectorAll('[data-pick112]').forEach(b=>b.onclick=()=>root.querySelector('[data-upload109="'+b.dataset.pick112+'"]').click());root.querySelectorAll('[data-upload109]').forEach(n=>n.onchange=async()=>{try{const file=n.files[0];if(!file)return;if(file.size>8*1024*1024)throw Error('Choose an image under 8 MB.');const bitmap=await createImageBitmap(file),c=document.createElement('canvas'),scale=Math.min(1,2000/Math.max(bitmap.width,bitmap.height));c.width=bitmap.width*scale;c.height=bitmap.height*scale;c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);bitmap.close();if(!valid())return;collect();model.settings[n.dataset.upload109+'Image']=c.toDataURL('image/png');model.settings[n.dataset.upload109+'ImageHeight110']=0;model.settings[n.dataset.upload109==='header'?'applyHeader':'applyFooter']=true;if(model.settings[n.dataset.upload109+'Placement']==='none')model.settings[n.dataset.upload109+'Placement']=n.dataset.upload109==='header'?'first':'last';syncSettings110();dirty=true;checkpoint();preview(n.dataset.upload109);await renderFrame(true);if(valid())await localWrite()}catch(e){status(e.message)}})
 // Commit focused field values before closing; a dismissed dialog must not lose them.
 const saveButton=document.createElement('button');saveButton.type='button';saveButton.className='primary108';saveButton.textContent='Save changes';root.querySelector('footer').append(saveButton);
 const saveNotice=document.createElement('p');saveNotice.setAttribute('role','status');root.querySelector('.ui-body108').append(saveNotice);
 let closing255=false;
 const finishImages255=async()=>{
  if(closing255)return;if(!valid()){root.resolve108(false);return}
  const controls=[...root.querySelectorAll('[data-doc-setting]')];
  const invalid=controls.find(n=>!n.checkValidity()||(n.type==='number'&&n.value.trim()===''));
  if(invalid){invalid.focus();invalid.reportValidity();saveNotice.textContent='Enter a valid scale or offset before saving.';return}
  closing255=true;saveButton.disabled=true;saveNotice.textContent='Saving header and footer…';
  try{
   clearTimeout(timer);collect();
   for(const n of controls)model.settings[n.dataset.docSetting]=n.tagName==='SELECT'?n.value:Number(n.value);
   for(const kind of ['header','footer']){model.settings[kind+'ImageHeight110']=0;model.settings[kind==='header'?'applyHeader':'applyFooter']=model.settings[kind+'Placement']!=='none'}
   model.settings=normalizeSettings(model.settings);dirty=true;checkpoint();syncSettings110();
   await renderFrame(true);if(!valid())return;
   await localWrite();if(!valid())return;
   root.resolve108(true);status(admin82()?'Header and footer saved in this document draft.':'Header and footer applied to this document.');
  }catch(e){if(valid()){saveNotice.textContent='Could not save: '+e.message;saveNotice.setAttribute('role','alert')}}
  finally{closing255=false;saveButton.disabled=false}
 };
 saveButton.onclick=finishImages255;root.querySelector('[data-dismiss]').onclick=finishImages255;
 root.addEventListener('pointerdown',e=>{if(e.target===root){e.preventDefault();e.stopImmediatePropagation();void finishImages255()}},true);
 root.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();void finishImages255()}},true);
}

async function print108(){if(!model)return;if(model.voucher14299)return receiptOutput245(false);const current=documentGuard14370(),tab=activeTab1432,client=ojmDb,valid=()=>current()&&activeTab1432===tab;if(!valid())return;if(!recalculateVoucher14298(editor())){status('Enter numeric voucher amounts before printing. The total cannot be calculated yet.');return}const printActor=liveProfile?.id,printSource=model.sourceJournal1434;if(window.permissions1441?.verify){await window.permissions1441.verify();if(!valid()||!model||!window.permissions1441.verified||liveProfile?.id!==printActor){status('Current access could not be verified.');return}}if(printSource){const access=await client.rpc('approved_report1443',{p_journal:printSource});if(!valid())return;if(access.error){const legacy=await client.rpc('staff_report1434',{p_journal:printSource});if(legacy.error){status('This report is no longer available to your account.');return}}if(!valid()||liveProfile?.id!==printActor||model.sourceJournal1434!==printSource)return;}if(!docCan1434('export')){status('Export / Print permission is required.');return}clearTimeout(timer);collect();if((!model.reportSignatories275||model.payrollVouchers)){const employee=Work82.employees?.find(e=>e.id===model.employeeId)?.data;const voucherContent=document.createElement('div');voucherContent.innerHTML=model.html;const voucherReceivers=model.payrollReceivers1433||[...voucherContent.querySelectorAll('[data-print-signatures]')].map(n=>({name:n.dataset.printReceiver||model.receiverName,employeeId:n.dataset.printReceiverId||''}));const payrollNames273=window.payrollFields273?.names(model);const choices=await window.choosePrintSignatories1424({...model,voucherOnly1433:!!model.payrollVouchers,receivers:voucherReceivers,previous:model.payrollVouchers?model.voucherSignatories1433:ReportSignatories275.read(model),prepared:payrollNames273?.prepared??model.reportSigner1434,approver:payrollNames273?.approver??model.reportApprover1434,payroll:model.category==='Payroll',payrollReport275:model.category==='Payroll'&&!model.payrollVouchers,enabled:!!model.employeeId||model.category==='Payroll'||!!model.savedReport1434,perEmployee:!!model.payrollVouchers,receiver:payrollNames273?.receiver??(employee?.name||model.receiverName||'')});if(!choices||!valid())return;const content=document.createElement('div');content.innerHTML=model.html;if(model.payrollVouchers){model.voucherSignatories1433=choices;content.querySelectorAll('[data-print-signatures]').forEach(n=>{const receiver=n.dataset.printReceiver||model.receiverName||'';const wrapper=document.createElement('div');wrapper.innerHTML=window.printSignatures1424(choices,receiver,n.dataset.printReceiverId||'');const signature=wrapper.firstElementChild;if(signature){signature.dataset.printReceiver=receiver;if(n.style.marginTop)signature.style.marginTop=n.style.marginTop;n.replaceWith(signature)}})}else{model.reportSignatories275=choices;model.reportKey275=ReportSignatories275.key(model);content.querySelectorAll('[data-print-signatures]').forEach(n=>n.remove());if(choices.enabled)content.insertAdjacentHTML('beforeend',window.printSignatures1424(choices));}model.html=safeHTML(content.innerHTML);}dirty=true;await renderFrame(true);if(!valid())return;if(overflow108){status('A block exceeds the printable page. Reduce it before printing.');return}clearTimeout(timer);collect();await localWrite().catch(()=>{});if(!valid())return;const snapshot=await printSnapshot();try{if(!valid()){snapshot.remove();return}showPrintSnapshot(snapshot)}catch(error){snapshot.remove();throw error}}
function copySource(source){source=source.cloneNode(true);window.reportNotices270?.annotate(source);window.cleanPrintSource1434?.(source);const result=document.createElement('div');function walk(n){if(n.nodeType!==1)return;if(n.hidden||n.matches('.area-banner113,.dash-hero112,.legacy82,.no-print,.doc-source-action105,button,form,input,select,textarea,script,style,[role=toolbar]'))return;
 if(n.hasAttribute('data-report-notice270')){const notice=document.createElement('p');notice.setAttribute('data-report-notice270','1');notice.textContent=n.textContent;result.append(notice);return}
 if(n.matches('table')){const table=n.cloneNode(true);table.querySelectorAll('input,select,textarea').forEach(input=>input.replaceWith(document.createTextNode(input.tagName==='SELECT'?input.selectedOptions?.[0]?.textContent||input.value:input.value)));const heads=[...table.querySelectorAll('thead tr:last-child th')],remove=heads.map((h,i)=>/^actions?$/i.test(h.textContent.trim())?i:-1).filter(i=>i>=0).reverse();for(const row of table.rows)for(const i of remove)if(row.cells.length===heads.length||row.parentElement.tagName==='THEAD')row.cells[i]?.remove();table.querySelectorAll('button').forEach(b=>b.replaceWith(document.createTextNode(b.textContent)));table.querySelectorAll('details.row-menu99,.row-menu-panel99').forEach(n=>n.remove());result.append(table);return}
 if(n.matches('h1,h2,h3,h4,p,summary')){const clone=n.cloneNode(true);clone.querySelectorAll('button,input,select').forEach(x=>x.remove());if(n.tagName==='SUMMARY'){const h=document.createElement('h3');h.textContent=clone.textContent;result.append(h)}else result.append(clone);return}
 [...n.children].forEach(walk)}walk(source);return safeHTML(result.innerHTML)}
window.openDocumentEditor105=async function(options={}){window.mobileDocument1443?.rememberLocation();if(!docCan1434()){showCenterStatus('Document Editor access is required. Ask the administrator to enable Documents in Module Access.',true);return}if(options.html&&options.printPreview&&!docCan1434('export')){showCenterStatus('Export / Print permission is required.',true);return}if(options.html&&options.printPreview&&window.headingCase14297)options={...options,html:headingCase14297.html(options.html)};if(options.html&&options.printPreview&&window.cleanPrint1434&&!options.payrollVouchers)options={...options,html:cleanPrint1434(options.html)};if(window.ReportSignatories275){options=await ReportSignatories275.before(options);if(!options)return;}await ensureTabs1432();if(!model||owner!==activeUser())return;if(options.html||options.savedRecord){if(!await receiveDocument1432(options))return;}else captureTab1432();
 switchingDocument=true;try{if(!admin82()&&options.printPreview){document.querySelectorAll('.tab-content.active').forEach(n=>n.classList.remove('active'));document.getElementById(ID).classList.add('active')}else switchTab(ID)}finally{switchingDocument=false}await render(!(options.html||options.savedRecord));if(model?.voucher14299&&!document.querySelector('#'+ID+' [data-doc-action=voucher-save14299]')){const button=document.createElement('button');button.type='button';button.className='doc-primary105';button.dataset.docAction='voucher-save14299';button.textContent='Save';button.onclick=()=>action('voucher-save14299');document.querySelector('#'+ID+' .doc-quick1426')?.append(button)}if(model?.voucher14299?.reopened401){delete model.voucher14299.reopened401;dirty=false;drawTabs1432()}await localWrite().catch(()=>{});if(options.list)await list(options.employeeId||'');return true;
};
window.copyReportToEditor105=function(){const source=document.querySelector('.tab-content.active');if(!source)return;const title=source.querySelector('h2,h3')?.textContent||document.querySelector('#transactionsHeading98 h1')?.textContent||'Report';const category=document.querySelector('#transactionsHeading98 h1')?.textContent||'Reports';openDocumentEditor105({title,source:source.id,category:['Reports','Human Resources','Payroll','Accounts','Transactions','Tax & SSO','Inventory','Menu'].includes(category)?category:'Reports',capturedAt:new Date().toISOString(),printPreview:true,html:copySource(source)})};
function decorate(){queued=false;const active=document.querySelector('.tab-content.active');if(!active||active.id===ID||!docCan1434('export')||active.dataset.module==='settings'||['dashboard','transactions-voided','period-review'].includes(active.id))return;if(!active.querySelector('table')||active.querySelector(':scope>.doc-source-action105'))return;const bar=document.createElement('div');bar.className='doc-source-action105 no-print';const button=document.createElement('button');button.type='button';button.className='je-btn je-btn-secondary';button.textContent='Open in Document Editor';button.onclick=copyReportToEditor105;bar.append(button);active.append(bar)}
function ready(){document.addEventListener('keydown',e=>{if(!e.defaultPrevented&&!e.altKey&&!e.shiftKey&&(e.ctrlKey||e.metaKey)&&['s','p'].includes(e.key.toLowerCase())&&document.getElementById(ID)?.classList.contains('active')){e.preventDefault();if(e.key.toLowerCase()==='p')print108();else model?.voucher14299?saveVoucher14299():save()}});const reports=document.querySelector('#nav-module-reports');if(!reports)return;const category=document.createElement('div');category.id='nav-module-documents';category.className='nav-category';category.dataset.module='documents';category.innerHTML=`<button type="button" class="nav-header" onclick="activateCategory(this, 'document-editor105')"><span class="nav-icon100" aria-hidden="true">▤</span> Documents</button><div class="nav-links"></div>`;reports.after(category);const nav=category.querySelector('.nav-links');const b=document.createElement('button');b.type='button';b.className='tab-btn';b.textContent='Document Editor';b.setAttribute('onclick',`openDocumentEditor105()`);nav.append(b);const panel=document.createElement('div');panel.id=ID;panel.dataset.module='documents';panel.className='tab-content';document.getElementById('payroll-overview').parentElement.append(panel);
 const change=switchTab;window.switchTab=function(id,...args){if(id===ID&&!switchingDocument&&docCan1434()){openDocumentEditor105();return}if(!switchingDocument&&document.querySelector('#'+ID+'.active')){collect();localWrite().catch(()=>{})}const result=change.call(this,id,...args);if(!queued){queued=true;requestAnimationFrame(decorate)}return result};
 new MutationObserver(()=>{if(!queued){queued=true;requestAnimationFrame(decorate)}}).observe(document.querySelector('.workspace-scroll')||document.body,{childList:true,subtree:true});window.addEventListener('beforeunload',e=>{captureTab1432();if(documentTabs1432.some(t=>t.dirty&&durableTabs14297.get(t.id)!==JSON.stringify(t.model))){e.preventDefault();e.returnValue=''}});
 window.documentWorkspace105={async prepareUpdate(){await localWrite();captureTab1432();if(documentTabs1432.some(t=>t.dirty&&durableTabs14297.get(t.id)!==JSON.stringify(t.model)))throw Error('A document draft has not finished saving. Save it before updating.');},prepare:ensureTabs1432,closeTools(){closeColor1432();document.getElementById(ID)?.menu1426?.close();},revokeAccess14228(){document.querySelectorAll('iframe[data-document-print]').forEach(node=>node.remove());window.ReceiptPhone245?.close();document.querySelectorAll('.receipt-delivery245').forEach(d=>d.remove());clearTimeout(timer);generation108++;revision1428++;frameEvents1428?.abort();laying108=false;durableTabs14297.clear();tabsGeneration14370++;tabClient14370=null;documentTabs1432=[];activeTab1432=null;tabOwner1432=null;model=null;record=null;dirty=false;owner=null;frame?.remove();frame=null;},action,command,relocate(move){collect();move();return renderFrame(true);},setZoom:setZoom108,get zoom(){return zoom108},get model(){collect();return model?structuredClone(model):null},get dirty(){return dirty},get voucher(){return model?.voucher14299||null},sanitize:safeHTML,copySource,preview:print108,save,flush:localWrite,newTab:newTab1432,activateTab:activateTab1432,get tabs(){captureTab1432();return documentTabs1432.map(t=>({id:t.id,title:t.model.title,dirty:t.dirty,active:t.id===activeTab1432}))}};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();

/* Numeric controls stay local to the document editor and its dialogs. */
(function(){'use strict';if(window.enhanceEditorNumbers1428)return;
const style=document.createElement('style');style.id='editor-numbers1428';style.textContent=".doc-stepper1428{display:inline-flex!important;align-items:stretch;vertical-align:middle;max-width:100%;gap:0!important;flex-wrap:nowrap!important}\n.doc-stepper1428>input{appearance:textfield;-moz-appearance:textfield;min-width:0!important;border-radius:5px 0 0 5px!important}\n.doc-stepper1428>input::-webkit-inner-spin-button,.doc-stepper1428>input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}\n.doc-step-buttons1428{display:flex!important;flex-direction:column;flex:0 0 22px;gap:0!important;align-self:stretch}\n.doc-step-buttons1428>button{display:flex!important;align-items:center;justify-content:center;width:22px!important;min-width:22px!important;min-height:0!important;height:auto!important;flex:1;padding:0!important;margin:0!important;line-height:1!important;font-size:13px!important;background:#edf3e9!important;color:#174c3b!important;border:1px solid #c3cfba!important;border-radius:0!important;box-shadow:none!important}\n.doc-step-buttons1428>button:hover{background:#d9e8d5!important}.doc-step-buttons1428>button:focus-visible{outline:2px solid #167257;outline-offset:1px}\n.doc-step-buttons1428>button:first-child{border-radius:0 5px 0 0!important}.doc-step-buttons1428>button:last-child{border-radius:0 0 5px 0!important}\n\nbody #document-editor105.menus1426 .doc-stepper1428,body .ui-overlay108 .doc-stepper1428{height:28px!important;max-height:28px!important}\nbody #document-editor105.menus1426 .doc-stepper1428>input,body .ui-overlay108 .doc-stepper1428>input{height:28px!important;min-height:28px!important}\nbody #document-editor105.menus1426 .doc-stepper1428 .doc-step-buttons1428>button,body .ui-overlay108 .doc-stepper1428 .doc-step-buttons1428>button{height:14px!important;min-height:14px!important;max-height:14px!important;min-width:22px!important;padding:0!important}\n\nbody #document-editor105.menus1426 .doc-value110 .doc-stepper1428,body .ui-overlay108 .doc-value110 .doc-stepper1428{flex:0 1 88px!important;min-width:70px!important;width:88px!important}\nbody #document-editor105.menus1426 .doc-value110 .doc-stepper1428>input,body .ui-overlay108 .doc-value110 .doc-stepper1428>input{flex:1 1 0!important;width:calc(100% - 22px)!important;max-width:calc(100% - 22px)!important;min-width:0!important}\nbody #document-editor105.menus1426 .doc-value110>span:not(.doc-stepper1428),body .ui-overlay108 .doc-value110>span:not(.doc-stepper1428){position:static!important;pointer-events:none;flex:0 0 auto!important}\n";document.head.append(style);

const scope='#document-editor105,.page-setup1427,.doc-images-dialog112';
function enhance(){document.querySelectorAll(scope).forEach(root=>root.querySelectorAll('input[type=number],input[data-numeric88]').forEach(input=>{
 if(input.closest('.doc-stepper1428'))return;
 const value=input.value;
 if(input.dataset.numeric88){delete input.value;delete input.valueAsNumber;delete input.dataset.numeric88;delete input.dataset.precision88;}
 input.type='number';input.value=value;
 const wrap=document.createElement('span');wrap.className='doc-stepper1428';input.before(wrap);wrap.append(input);
 const controls=document.createElement('span');controls.className='doc-step-buttons1428';wrap.append(controls);
 const label=input.getAttribute('aria-label')||input.closest('label')?.textContent.trim()||input.id||'value';
 for(const [direction,symbol] of [[1,'▴'],[-1,'▾']]){const button=document.createElement('button');button.type='button';button.textContent=symbol;button.title=button.ariaLabel=(direction>0?'Increase ':'Decrease ')+label;button.dataset.step1428=direction;button.onmousedown=e=>e.preventDefault();button.onclick=()=>{if(input.disabled||input.readOnly)return;try{direction>0?input.stepUp():input.stepDown()}catch{return}input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));};controls.append(button)}
}));}
window.enhanceEditorNumbers1428=enhance;
let queued=false;new MutationObserver(records=>{if(queued||!records.some(r=>r.target.closest?.(scope)||[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches(scope)||n.querySelector(scope)))))return;queued=true;queueMicrotask(()=>{queued=false;enhance()})}).observe(document.documentElement,{childList:true,subtree:true});enhance();
})()
;
;
/* scripts/shared-v108.js */
/* Shared dialogs, navigation, safe record actions and contract-date leave accrual. */
(function(){'use strict';
const esc=v=>escapeHtml(String(v??''));
function modal(title,html,buttons=[{label:'Close',value:false}],wide=false){return new Promise(resolve=>{const prior=document.activeElement,root=document.createElement('dialog');root.className='ui-overlay108';root.setAttribute('aria-label',title);root.innerHTML=`<section class="ui-dialog108 ${wide?'wide':''}"><header><h3>${esc(title)}</h3><button type="button" data-dismiss aria-label="Close">×</button></header><div class="ui-body108">${html}</div><footer></footer></section>`;let finished=false;const done=value=>{if(finished)return;finished=true;root.close();root.remove();prior?.isConnected&&prior.focus?.();resolve(value)};root.querySelector('[data-dismiss]').onclick=()=>done(false);buttons.filter(item=>!(/^(close|done)$/i.test(item.label)&&item.value===false)).forEach(item=>{const b=document.createElement('button');b.type='button';b.textContent=item.label;b.className=item.primary?'primary108':item.danger?'danger108':'';b.onclick=()=>done(item.value);root.querySelector('footer').append(b)});root.addEventListener('pointerdown',e=>{if(e.target===root)done(false)});root.addEventListener('cancel',e=>{e.preventDefault();done(false)});root.addEventListener('keydown',e=>{if(e.key==='Tab'){const list=[...root.querySelectorAll('button,input,select,textarea,a[href]')].filter(n=>!n.disabled&&n.getClientRects().length);const a=list[0],z=list.at(-1);if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}});document.body.append(root);root.showModal();(root.querySelector('footer button')||root.querySelector('[data-dismiss]'))?.focus();root.resolve108=done})}
window.ui108={modal,confirm:(title,message)=>modal(title,`<p>${esc(message)}</p>`,[{label:'Cancel',value:false},{label:'Delete',value:true,danger:true}]),esc};
// Annual vacation is earned on each completed service month. Each year's
// entitlement has its own expiry, so unused grace never becomes new accrual.
window.vacationLedger = (() => {
  const date = value => new Date(value+'T00:00:00Z');
  const iso = d => d.toISOString().slice(0,10);
  function addMonths(start,n) {
    const d=date(start), day=d.getUTCDate();
    d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth()+n);
    const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
    d.setUTCDate(Math.min(day,last)); return iso(d);
  }
  const types={vacation:'Vacation',sick:'Sick',minorSick:'Minor sick',personal:'Personal',bereavement:'Bereavement'};
  const round=n=>Math.round((n+Number.EPSILON)*1000)/1000;
  function serviceStart(d,through){
    if(HRCalendarModel14306.valid(d.contractStart))return d.contractStart;
    const contracts=(d.contracts99||[]).filter(c=>HRCalendarModel14306.valid(c.start)&&!['draft','cancelled'].includes(c.status));
    let current=contracts.filter(c=>c.start<=through).sort((a,b)=>b.start.localeCompare(a.start))[0];
    while(current?.renewedFrom){
      const prior=contracts.find(c=>c.id===current.renewedFrom&&c.start<current.start);
      if(!prior)break;
      current=prior;
    }
    return current?.start||d.renewal;
  }
  function calculate(start,annual,grace,through,usage,opening=[],options={}){
    const {monthly=true,grants=[],extensions=[]}=options;
    const events=new Map(),buckets=opening.map(b=>({...b,carry:true})),byYear=new Map();
    const event=day=>{
      if(!events.has(day))events.set(day,{earned:[],extensions:[],manual:[],used:[]});
      return events.get(day);
    };
    function bucket(year){
      if(!byYear.has(year)){
        const end=addMonths(start,(year+1)*12),months=typeof grace==='function'?grace(end):grace;
        const item={year,end,expiry:addMonths(start,(year+1)*12+months),amount:0};
        byYear.set(year,item);buckets.push(item);
      }
      return byYear.get(year);
    }
    let yearStart=start;
    for(let month=0;;month++){
      const anniversary=addMonths(start,month),part=(month-1)%12+1;
      const day=monthly&&month>0&&month%12===0?HRCalendarModel14306.addDays(anniversary,-1):anniversary;
      if(day>through)break;
      if(month%12===0&&anniversary<=through)yearStart=anniversary;
      if(monthly&&month>0){
        const amount=Math.round(annual*part/12*100)/100-Math.round(annual*(part-1)/12*100)/100;
        event(day).earned.push({year:Math.floor((month-1)/12),amount});
      }else if(!monthly&&month%12===0)event(day).earned.push({year:month/12,amount:annual});
    }
    for(const grant of grants)if(grant.from<=through){
      event(grant.from).manual.push({grantId:grant.id,expiry:HRCalendarModel14306.addDays(grant.until,1),amount:grant.days,restricted:options.type==='sick'&&grant.type==='minorSick'});
    }
    // A later approval for the same service year replaces the earlier validity.
    // Keep the earlier approval in the employee record for the audit trail.
    const latestExtensions=new Map();
    for(const extension of extensions)latestExtensions.set(extension.anniversary,extension);
    for(const extension of latestExtensions.values()){
      const effective=extension.effective||extension.approvedOn;
      if(effective<=through)event(effective).extensions.push(extension);
    }
    const firstCoverage=opening.reduce((day,b)=>b.end&&b.end<day?b.end:day,start);
    for(const row of usage)if(row.date>=firstCoverage&&row.date<=through)event(row.date).used.push(row);
    for(const [day,row] of [...events].sort(([a],[b])=>a.localeCompare(b))){
      for(const c of row.earned)bucket(c.year).amount+=c.amount;
      buckets.push(...row.manual);
      for(const x of row.extensions){
        const item=buckets.find(b=>b.end===x.anniversary&&!b.grantId);
        const expiry=addMonths(x.anniversary,x.months);
        if(item&&x.anniversary<=day&&expiry>item.expiry)item.expiry=expiry;
      }
      for(const use of row.used){
        let debit=Number(use.days);
        for(const item of [...buckets].sort((a,b)=>a.expiry.localeCompare(b.expiry))){
          if(item.expiry<=day||day<start&&item.end>day||debit<=0||(item.restricted&&use.type!=='minorSick'))continue;
          const spent=Math.min(Math.max(0,item.amount),debit);item.amount-=spent;debit-=spent;
        }
        if(debit>0&&day>=start){
          let year=0;while(addMonths(start,(year+1)*12)<=day)year++;
          bucket(year).amount-=debit;
        }
      }
    }
    const active=buckets.filter(b=>b.expiry>through);
    const used=usage.filter(r=>r.date>=yearStart&&r.date<=through).reduce((n,r)=>n+Number(r.days),0);
    const carry=active.filter(b=>(b.carry||b.end<=through)&&round(b.amount)>0);
    return {available:round(active.filter(b=>!b.restricted).reduce((n,b)=>n+b.amount,0)),used:round(used),yearStart,carry,
      expired:round(buckets.filter(b=>b.expiry<=through).reduce((n,b)=>n+Math.max(0,b.amount),0)),buckets};
  }
  function graceAt(d,end){
    const history=d.vacationGraceHistory;
    if(Array.isArray(history))return history.filter(x=>x.from<=end).at(-1)?.months||0;
    return d.vacationGraceEnabled?Number(d.vacationGraceMonths)||0:0;
  }
  function leaveLines(d){
    if(!d.days)return [];
    if(Array.isArray(d.dayFractions))return d.dayFractions.map((days,i)=>({date:HRCalendarModel14306.addDays(d.from,i),days})).filter(x=>x.days>0);
    const basis=d.calendarBasis14306, result=[];
    let total=0;
    for(let day=d.from;day<=d.to;day=HRCalendarModel14306.addDays(day,1)){
      const n=HRCalendarModel14306.dayInfo(day,d.employeeId,basis?.settings||window.hrCalendar14306?.config?.(),basis?.events||window.hrCalendar14306?.state.rows||[],ApplicationSettings.payroll).fraction;
      if(n>0){result.push({date:day,days:n});total+=n;}
    }
    if(!total)return [{date:d.from,days:Number(d.days)}];
    return result.map(x=>({...x,days:x.days*Number(d.days)/total}));
  }
  function matches(type,kind){return type===kind||type==='sick'&&kind==='minorSick'}
  function usageFor(id,type,excludeRun){
    const usage=Work82.leaves.filter(r=>r.data.employeeId===id&&r.data.status==='approved'&&matches(type,r.data.type)).flatMap(r=>leaveLines(r.data).map(x=>({...x,type:r.data.type})));
    const loaded=new Set(Work82.runs.map(r=>r.id));
    for(const r of Work82.runs.filter(r=>r.id!==excludeRun&&r.data.status==='finalized'&&!r.data.isSample))
      for(const row of (r.data.results||[]).filter(x=>x.employeeId===id))
        for(const a of row.attendance95||[])if(!a.linked&&matches(type,a.leaveType))usage.push({date:a.date,days:Number(a.scheduleFraction??1),type:a.leaveType});
    for(const r of Work82.leaveCarry14334||[])if(r.runId!==excludeRun&&!loaded.has(r.runId)&&r.employeeId===id&&matches(type,r.type))usage.push({date:r.date,days:Number(r.days),type:r.type});
    return usage;
  }
  function balance(employee,through,extra=[],excludeRun='',type='vacation',usage){
    const d=employee.data||employee,id=employee.id||d.employeeId,start=serviceStart(d,through);
    if(!HRCalendarModel14306.valid(start))return null;
    const vacation=type==='vacation',grace=end=>vacation?graceAt(d,end):0,opening=[];
    // A retained closed contract can provide a certified balance only after a whole service year.
    if(vacation)for(const p of d.leaveHistory200?.closedPeriods||[]){
      if(!p.endConfirmed||!HRCalendarModel14306.valid(p.end)||!HRCalendarModel14306.valid(p.sourcePeriodDate)||p.end>=start)continue;
      const end=HRCalendarModel14306.addDays(p.end,1);
      if(addMonths(p.sourcePeriodDate,12)>end)continue;
      const amount=Number(p.vacationAtClose??Math.min(Number(p.remainingAgainstAllowance?.vacation)||0,window.leaveAccrual108(p.sourcePeriodDate,p.end,Number(p.allowance?.vacation)||0)-Number(p.used?.vacation||0)));
      if(amount>0)opening.push({end,expiry:addMonths(end,grace(end)),amount});
    }
    const all=d.leaveBalanceApprovals||[];
    if(vacation)for(const x of all){
      if(x.kind==='extension'&&(x.effective||x.approvedOn)<=through&&x.anniversary<=start&&x.priorUnused>0&&!opening.some(b=>b.end===x.anniversary))
        opening.push({end:x.anniversary,expiry:x.anniversary,amount:x.priorUnused});
    }
    const grants=all.filter(x=>x.kind==='grant'&&matches(type,x.type)&&x.from>=start);
    const annual=Number(d[type]??(vacation?15:ApplicationSettings.payroll[type+'Allowance'])??0);
    return calculate(start,annual,grace,through,(usage||usageFor(id,type,excludeRun)).concat(extra),opening,
      {type,monthly:vacation,grants,extensions:vacation?all.filter(x=>x.kind==='extension'):[]});
  }
  function check(employee,extra,excludeRun,type='vacation'){
    if(!extra.length)return;
    const id=employee.id||employee.data.employeeId,usage=usageFor(id,type,excludeRun);
    const first=extra.reduce((s,x)=>s<x.date?s:x.date,extra[0].date);
    const dates=[...new Set([...extra,...usage.filter(x=>x.date>=first)].map(x=>x.date))].sort();
    for(const day of dates){
      const row=balance(employee,day,extra,excludeRun,type,usage);
      if(!row||row.available<0||day<serviceStart(employee.data||employee,day))throw Error('Insufficient '+(type==='vacation'?'accrued vacation':types[type]+' allowance')+' on '+day+'. Review this employee’s leave balance.');
    }
  }
  function completed(employee,day){
    const v=balance(employee,day);
    const years=(v?.buckets||[]).filter(x=>x.end&&x.end<=day&&round(x.amount)>0);
    const start=serviceStart(employee.data,day),history=employee.data.leaveHistory200||{};
    for(const snapshot of [...(history.snapshots||[])].sort((a,b)=>String(b.sourceMonth).localeCompare(String(a.sourceMonth)))){
      const from=snapshot.sourcePeriodDate;
      if(!HRCalendarModel14306.valid(from))continue;
      const end=addMonths(from,12),annual=Number(snapshot.allowance?.vacation);
      if(end>day||end>start||!Number.isFinite(annual)||annual<=0||snapshot.sourceMonth<HRCalendarModel14306.addDays(end,-1).slice(0,7))continue;
      if(years.some(b=>b.end===end)||v?.buckets.some(b=>b.end===end)||history.closedPeriods?.some(p=>p.sourcePeriodDate===from&&p.endConfirmed))continue;
      years.push({end,expiry:end,needsConfirmation:true,annual,sourceMonth:snapshot.sourceMonth,remaining:snapshot.remainingAgainstAllowance?.vacation,cached:snapshot.cachedVacationAvailable});
    }
    return years.sort((a,b)=>b.end.localeCompare(a.end));
  }
  function approval(employee,input,day){
    const start=serviceStart(employee.data,day);
    if(!HRCalendarModel14306.valid(start))throw Error('Set the employee’s contract start first.');
    if(input.kind==='grant'){
      if(!Object.hasOwn(types,input.type)||!Number.isFinite(input.days)||input.days<=0||!Number.isSafeInteger(Math.round(input.days*1000))||round(input.days)!==input.days)throw Error('Enter a positive number of leave days, up to three decimal places.');
      if(!HRCalendarModel14306.valid(input.from)||input.from<start||!HRCalendarModel14306.valid(input.until)||input.until<input.from)throw Error('Choose valid effective and expiry dates within employment, with expiry on or after the effective date.');
    }else if(input.kind==='extension'){
      const year=completed(employee,day).find(x=>x.end===input.anniversary);
      if(!year)throw Error('A completed service year with unused earned vacation is required.');
      if(year.needsConfirmation){
        if(!(input.priorUnused>0&&input.priorUnused<=year.annual&&round(input.priorUnused)===input.priorUnused))throw Error('Enter the verified unused days from the completed year, within its annual allowance.');
      }else if(input.priorUnused!=null)throw Error('This service year already has a recorded balance.');
      if(!Number.isSafeInteger(input.months)||input.months<1||input.months>1200)throw Error('Enter a valid number of whole months.');
      const effective=input.effective||day;
      if(!HRCalendarModel14306.valid(effective)||effective<year.end||effective>day)throw Error('The effective date must be between the anniversary and today.');
      const expiry=addMonths(year.end,input.months);
      if(expiry<=year.expiry||expiry<=effective)throw Error('Choose an extension that covers the effective date and extends the prior expiry.');
    }else throw Error('Choose a balance action.');
    return {...input,approvedOn:day};
  }
  return {calculate,balance,leaveLines,check,completed,approval,types,serviceStart,addMonths,matches};

})();

window.leaveAccrual108=function(start,asOf=today82(),annual=15){if(!/^\d{4}-\d{2}-\d{2}$/.test(start||'')||asOf<start)return 0;const [y,m,d]=start.split('-').map(Number),[ay,am,ad]=asOf.split('-').map(Number);let months=(ay-y)*12+am-m;const anniversary=Math.min(d,new Date(ay,am,0).getDate());if(ad<anniversary)months--;return Math.round(Math.max(0,months)*Number(annual)/12*100)/100};
leaveSummary82=function(e){
  const asOf=today82(),v=vacationLedger.balance(e,asOf),fmt=leaveDayNumber466;
  const carry=(v?.carry||[]).map(b=>fmt(b.amount)+' through '+esc(formatAppDate(HRCalendarModel14306.addDays(b.expiry,-1))));
  const used=type=>fmt(vacationLedger.balance(e,asOf,[],'',type)?.used||0);
  if(v?.available<0&&vacationLedger.completed(e,asOf).some(y=>y.needsConfirmation||y.expiry<=asOf))carry.push('Carryover awaiting confirmation');
  return [esc(e.data.name),fmt(v?.available||0)+(carry.length?'<br><small>'+carry.join('<br>')+'</small>':''),fmt(v?.used||0),used('sick'),used('personal'),used('bereavement'),esc(v?formatAppDate(v.yearStart):'Set contract start')];
};

window.deleteWork108=async function(kind,id){const actor=liveProfile?.id,db=ojmDb,current=()=>actor===liveProfile?.id&&db===ojmDb;const r=Work82[kind]?.find(r=>r.id===id);if(!r)return;const name=r.data.name||r.data.reference||r.data.title||r.data.from||'record';const linked=kind==='employees'&&(window.payrollWindow14334?.hasEmployee(id)||Work82.leaves.some(l=>l.data.employeeId===id)||Work82.runs.some(p=>p.data.rows?.some(x=>x.employeeId===id))||r.data.contracts99?.length||r.data.assessments99?.length);if(kind==='leaves'&&r.data.status==='approved'){await modal('Approved leave','<p>Cancel the approved leave before deleting it. Leave used in finalized payroll remains protected.</p>');return}if(kind==='runs'&&r.data.status==='finalized'){await modal('Finalized payroll','<p>This finalized calculation is preserved. Use a correction in the next payroll period and reverse any related posted journal through Transactions.</p>');return}const yes=await modal(linked?'Archive employee':'Delete record',`<p>${esc(linked?name+' has linked history. Archive the employee while preserving records?':'Permanently delete '+name+'?')}</p>`,[{label:'Cancel',value:false},{label:linked?'Archive':'Delete',value:true,danger:true}]);if(!yes||!current())return;return runAction82(async()=>{if(!current())return;if(linked){await saveWork82('employees',{...r.data,active:false},r)}else{const out=await db.rpc('delete_record108',{p_table:tables82[kind],p_id:id,p_version:r.version});if(!current())return;if(out.error)throw Error(out.error.message+' See setup/SETUP-GUIDE-v142.20.txt if the function is missing.');Work82[kind]=Work82[kind].filter(x=>x.id!==id);if(kind==='runs'&&Work82.runRecord?.id===id){Work82.run=null;Work82.runRecord=null}}if(current())renderWork82()})};
const oldAction=action82;action82=function(label,fn,primary){let html=oldAction(label,fn,primary);const m=fn.match(/^(openEmployee82|openRun82|openReport82)\('([^']+)'\)/);if(m)html+=oldAction('Delete',`deleteWork108('${{openEmployee82:'employees',openRun82:'runs',openReport82:'reports'}[m[1]]}','${m[2]}')`);return html};
const formBefore=employeeForm82;employeeForm82=function(r){return formBefore(r).replace('Contract renewal / entitlement start','Contract start / entitlement start').replace('Vacation allowance (days)','Annual vacation allowance (days)').replace(!r?.data?'name="vacation" type="number" value="0"':'__never__','name="vacation" type="number" value="15"')};
// Forms remain open until an explicit action; no idle collapse timer.
function arm(form){if(!form||form.dataset.watched1440)return;form.dataset.watched1440='1';for(const type of ['input','change'])form.addEventListener(type,()=>form.dataset.dirty108='true');}
window.armNewForm108=arm;
window.traceSchedule108=function(node){node.querySelector('.schedule-trace108')?.remove();node.classList.remove('schedule-focus89','schedule-focus91');const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','schedule-trace108');svg.setAttribute('aria-hidden','true');svg.innerHTML='<rect x="2" y="2" width="calc(100% - 4px)" height="calc(100% - 4px)" rx="7" pathLength="100"/>';node.append(svg);setTimeout(()=>svg.remove(),10000)};
function shortcuts(){
 let dock=document.getElementById('workspaceTools108');
 if(!dock){
  dock=document.createElement('div');dock.id='workspaceTools108';dock.className='no-print';document.body.append(dock);
  const audit=document.getElementById('auditMode101');
  if(audit){dock.append(audit);audit.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10" cy="10" r="7"/><path d="m15 15 7 7M6 10l3 3 5-6"/></svg>';audit.title='Audit current tables';audit.setAttribute('aria-label',audit.title)}
 }
 const active=document.querySelector('.tab-content.active');
 dock.hidden=!liveProfile;
 const audit=document.getElementById('auditMode101');
 if(audit)audit.hidden=!active?.querySelector('table')||active.id==='document-editor105';
 window.updateDashboardDock112?.();
}
function searchInstall(){
 document.querySelector('.universal-search97')?.remove();
 const box=document.createElement('div');box.className='universal-search108';box.innerHTML='<input type="search" name="app-navigation-query" autocomplete="off" autocapitalize="off" spellcheck="false" readonly data-lpignore="true" data-1p-ignore aria-label="Search entire system" placeholder="Search entire system…"><div hidden></div>';
 document.getElementById('nav-module-dashboard')?.before(box);
 const input=box.firstChild,list=box.lastChild;for(const event of ['pointerdown','focus'])input.addEventListener(event,()=>{input.readOnly=false});let timer,revision=0;
 if(document.documentElement.dataset.device132==='desktop'){
  const button=document.createElement('button');
  button.type='button';
  button.className='rail-search-button';
  button.setAttribute('aria-label','Search');
  box.id='railSearchPanel';
  button.setAttribute('aria-controls',box.id);
  button.setAttribute('aria-expanded','false');
  button.innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5"/></svg>';
  box.before(button);
  function closeSearch(){
   if(!box.classList.contains('rail-search-open'))return;
   box.classList.remove('rail-search-open');
   button.setAttribute('aria-expanded','false');
   clearTimeout(timer);revision++;list.hidden=true;input.value='';
  }
  button.onclick=()=>{
   if(box.classList.contains('rail-search-open')){closeSearch();return;}
   box.style.setProperty('--rail-search-top',Math.max(4,button.getBoundingClientRect().top)+'px');
   box.classList.add('rail-search-open');
   button.setAttribute('aria-expanded','true');
   input.focus();
  };
  box.addEventListener('keydown',event=>{
   if(event.key==='Escape'){event.preventDefault();closeSearch();button.focus();}
  });
  box.addEventListener('click',event=>{if(event.target.closest('button'))closeSearch();});
  box.addEventListener('focusout',event=>{if(event.relatedTarget&&!box.contains(event.relatedTarget)&&event.relatedTarget!==button)closeSearch();});
  document.addEventListener('pointerdown',event=>{if(!box.contains(event.target)&&!button.contains(event.target))closeSearch();});
  window.addEventListener('page113',closeSearch);
  window.addEventListener('resize',closeSearch);
 }
 input.oninput=()=>{clearTimeout(timer);const generation=++revision;timer=setTimeout(()=>{
  const actor=liveProfile?.id,db=ojmDb,q=input.value.trim().toLowerCase(),results=[];
  const current=()=>generation===revision&&actor===liveProfile?.id&&db===ojmDb&&input.isConnected&&input.value.trim().toLowerCase()===q;
  list.replaceChildren();list.hidden=!q;if(!q)return;
  const permitted=id=>!!document.getElementById(id)&&canAccessAppTarget(id);
  const matches=value=>q.split(/\s+/).every(word=>String(value).toLowerCase().includes(word));
  const add=(group,label,fn,terms='')=>{if(matches(label+' '+terms))results.push({group,label,fn})};
  const go=(root,element)=>{if(!permitted(root.id)||!element.isConnected)return;switchTab(root.id);const key=element.closest('[data-settings-section143176]')?.dataset.settingsSection143176;if(key)window.settingsStack143176?.open(key);for(let n=element.parentElement;n&&n!==root;n=n.parentElement)if(n.tagName==='DETAILS')n.open=true;element.scrollIntoView({block:'center'});element.animate?.([{outline:'3px solid #bd8845'},{outline:'3px solid transparent'}],{duration:1800});};
  // Index the live Settings sections and controls, including extensions added later.
  const aliases={installation:'website update version release install handover deployment',google:'Google Sheets database connection receipts',appearance:'logo banner branding quotations images',preferences:'date number format opening page text size',printing:'print paper header footer',recovery:'recovery emergency credentials password',mandatory:'tax PIT SSO VAT statutory'};
  for(const root of document.querySelectorAll('.tab-content[id^="settings-"]')){
   if(!permitted(root.id))continue;
   for(const el of root.querySelectorAll('.settings-stack-heading143176 strong,h2,h3,h4,button,label')){
    if(el.closest('.permission-hidden')||el.matches('[type=submit]'))continue;
    const label=(el.tagName==='LABEL'?[...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join(' '):el.textContent).replace(/\s+/g,' ').trim();
    if(!label||label.length>90||/^(save|close|delete|cancel|edit|add|remove|reset)$/i.test(label))continue;
    const key=el.closest('[data-settings-section143176]')?.dataset.settingsSection143176;
    add('Settings',label,()=>go(root,el),el.matches('strong,h2,h3,h4')?aliases[key]||'':'');
   }
  }
  add('Tools','Sync / Connection details',()=>window.offline14239?.open(),'synchronize database pending uploads offline');
  document.querySelectorAll('#appSidebar .tab-btn').forEach(b=>{const target=(b.getAttribute('onclick')||'').match(/(?:switchTab|openDocumentEditor105)\('([^']+)'/);if(b.hidden||b.closest('[hidden],.permission-hidden')||target&&!permitted(target[1]))return;add('Pages',b.textContent,()=>b.click())});
  if(admin82()){
   if(permitted('payroll-employees'))Work82.employees.forEach(r=>add('Employees',r.data.name,()=>{switchTab('payroll-employees');openEmployee82(r.id)}));
   if(permitted('journal'))JournalModule.entries.forEach(r=>add('Transactions',r.id+' · '+r.memo,()=>{switchTab('journal');showJournalSource69(encodeURIComponent(r.id))}));
   AccountingStore.accounts.forEach(r=>add('Accounts',r.code+' · '+r.name,()=>scrollToAccountModule('sec-chart-accounts')));
   Work82.reports.forEach(r=>add('Reports',r.data.title||r.data.reference||r.data.kind,()=>openReport82(r.id)));
  }
  const render=()=>{if(!current())return;list.replaceChildren();const seen=new Set();for(const r of results){const key=r.group+r.label;if(seen.has(key))continue;seen.add(key);if(seen.size>25)break;const b=document.createElement('button');b.type='button';const group=document.createElement('small'),label=document.createElement('span');group.textContent=r.group;label.textContent=r.label;b.append(group,label);b.onclick=()=>{list.hidden=true;if(current())r.fn()};list.append(b)}if(!list.children.length){const empty=document.createElement('p');empty.setAttribute('role','status');empty.textContent='No matching pages or loaded records. Try another name or keyword.';list.append(empty)}};
  // Navigation and loaded records never wait for an unrelated database download.
  render();
  if(navigator.onLine&&admin82()&&q.length>=2&&permitted('document-editor105'))Promise.resolve(db.from('company_documents105').select('id,data,version').ilike('data->>title','%'+q.replace(/[%_]/g,'')+'%').limit(10)).then(out=>{if(!current()||out.error)return;for(const r of out.data||[])add('Documents',r.data.title,()=>openDocumentEditor105({savedRecord:r}));render()}).catch(()=>{});
 },140)};
 input.onkeydown=e=>{if(e.key==='Escape'){revision++;list.hidden=true}if(e.key==='ArrowDown')list.querySelector('button')?.focus()};document.addEventListener('pointerdown',e=>{if(!box.contains(e.target))list.hidden=true});
}
function polish(){shortcuts();const active=document.querySelector('.tab-content.active');if(!active)return;active.querySelectorAll('button[onclick^="leaveStatus82"]').forEach(b=>{const row=b.closest('tr');if(!row||row.querySelector('[data-leave-delete108]'))return;const id=b.getAttribute('onclick').match(/'([^']+)'/)?.[1];if(!id)return;const del=document.createElement('button');del.type='button';del.dataset.leaveDelete108='1';del.textContent='Delete';del.onclick=()=>deleteWork108('leaves',id);b.parentElement.append(del)});const leave=active.querySelector('#leaveForm82');if(leave&&!leave.closest('#leaveEditor95')&&!leave.dataset.collapsed108){leave.dataset.collapsed108='1';leave.hidden=true;const add=document.createElement('button');add.type='button';add.textContent='Add Leave Request';add.className='primary82';add.onclick=()=>{leave.hidden=!leave.hidden;if(!leave.hidden)arm(leave,()=>leave.hidden=true,true)};const head=active.querySelector('.work82>header .actions82');head?.append(add);head?.closest('header').after(leave);}const emp=active.querySelector('#employeeForm82');if(emp&&!Work82.employee?.id)arm(emp,()=>{Work82.employee=null;renderWork82()});const schedule=document.getElementById('scheduledForm91');if(schedule&&!schedule.elements.start.disabled)arm(schedule,()=>closeScheduledEditor91());}
// Audit and deletion summaries share the bounded audit_page143198 request.

const showEntry=window.showJournalEntry98;window.showJournalEntry98=function(show=true,...args){const out=showEntry.call(this,show,...args);if(show&&!JournalModule.editingEntryId)arm(document.getElementById('journalEntry98'),()=>showEntry(false,false),true);return out};
const sw=switchTab;window.switchTab=function(...args){const out=sw.apply(this,args);document.body.classList.toggle('document-work108',args[0]==='document-editor105');polish();return out};
function ready(){searchInstall();const brand=document.querySelector('.sidebar-brand');if(brand&&!(()=>{try{return localStorage.getItem('ojm_company_logo101')}catch{return null}})()){const monogram=document.createElement('span');monogram.className='brand-monogram108';monogram.textContent='OJ';monogram.setAttribute('aria-hidden','true');brand.prepend(monogram)}const footer=document.createElement('div');footer.className='sidebar-quote108';footer.textContent='Count with care. Serve with heart.';document.getElementById('appSidebar')?.append(footer);polish();let queued=false;new MutationObserver(rs=>{if(!rs.some(r=>[...r.addedNodes].some(n=>n.nodeType===1)))return;if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;polish()})}).observe(document.querySelector('.workspace-scroll')||document.body,{childList:true,subtree:true})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})()
;

;
/* scripts/refinements-v109.js */
/* Shared module geometry, immediate navigation feedback, account tools and recovery. */
(function(){'use strict';
window.showRecoveryCode109=function(email){let box=document.getElementById('recoveryCode109');box?.remove();box=document.createElement('section');box.id='recoveryCode109';box.innerHTML='<p>Have a recovery code from your email?</p><label>Email recovery code<input autocomplete="one-time-code" inputmode="numeric" maxlength="12"></label><button type="button">Verify code</button><p role="status"></p>';document.getElementById('loginForm').append(box);const button=box.querySelector('button');button.onclick=async()=>{const code=box.querySelector('input').value.trim();if(!/^\d{6,12}$/.test(code)){box.querySelector('[role=status]').textContent='Enter the numeric recovery code from the email.';return}button.disabled=true;passwordRecoveryMode=true;try{const r=await ojmDb.auth.verifyOtp({email,token:code,type:'recovery'});if(r.error)throw r.error;if(!r.data?.session)throw Error('No recovery session was returned. Request a fresh code.');box.remove();showPasswordRecoveryForm();document.querySelector('#passwordRecoveryForm [type=submit]').disabled=false}catch(e){passwordRecoveryMode=false;box.querySelector('[role=status]').textContent=e.message}finally{button.disabled=false}}};
const moduleSelector='.je-card,.work82,.block82,.im-card104,.settings-section-card,.workspace-main-card,.module-card,.ledger-account69,.pay-group95,.schedule-card91,.im-menu106,.r79,.r79-group,.menu-shell109';
const tableWrappers='.table-container,.data-table82,.im-scroll104,.schedule-table91,.r79-table,.final-scroll-table,.attendance-scroll99,.tax-table-scroll102';
const groups=new WeakSet();function decorate(){const active=document.querySelector('.tab-content.active');if(!active)return;
 if(active.id.startsWith('menu-')&&!['menu-details','menu-recipe'].includes(active.id)&&!active.querySelector('.menu-shell109')){const shell=document.createElement('section');shell.className='menu-shell109 module109';shell.append(...[...active.childNodes].filter(n=>!n.classList?.contains('area-banner113')));active.append(shell)}const filters=active.querySelector('.engineering-filter108');if(filters&&!filters.parentElement.classList.contains('engineering-filter109')){const box=document.createElement('section');box.className='engineering-filter109';filters.before(box);box.append(filters)}
 active.querySelectorAll(moduleSelector).forEach(m=>{if(!m.classList.contains('module109'))m.classList.add('module109');m.classList.toggle('inner-module109',!!m.parentElement.closest(moduleSelector))});
 active.querySelectorAll('table').forEach(table=>{if(table.closest('#document-editor105,.legacy82,[hidden]'))return;const wrap=table.parentElement.matches(tableWrappers)?table.parentElement:table;const module=wrap.closest(moduleSelector);if(!module)return;if(module.classList.contains('inner-module109')||module.matches('details')){if(!wrap.classList.contains('edge-table109'))wrap.classList.add('edge-table109');return}if(!wrap.classList.contains('edge-table109'))wrap.classList.add('edge-table109')});
 const parents=new Set([...active.querySelectorAll('details:not(.row-menu99):not(.nav-category):not(.cash-picker14230):not(.settings-stack-section143176):not(.settings-stack-prefix143176)')].filter(d=>!d.closest('#document-editor105,form,.legacy82,.quotation-library138,.personal-history-list1437,#todos136.todo-workflows1438,#carryForward142')).map(d=>d.parentElement));for(const parent of parents){if(groups.has(parent))continue;groups.add(parent);const items=[...parent.children].filter(n=>n.tagName==='DETAILS'&&!n.classList.contains('row-menu99'));if(!items.length)continue;items.forEach((d,i)=>{d.classList.add('collapse109');d.open=i===0});}
 const dock=document.getElementById('workspaceTools108');if(dock){dock.hidden=!liveProfile;const has=!!active.querySelector('table')&&active.id!=='document-editor105';const audit=document.getElementById('auditMode101');if(audit)audit.hidden=!has}
}
function installDock(){const dock=document.getElementById('workspaceTools108');if(!dock)return;const profile=document.getElementById('topHeaderProfile104'),sidebar=document.getElementById('appSidebar'),quote=sidebar?.querySelector('.sidebar-quote108');if(profile&&sidebar){profile.classList.add('sidebar-profile109');sidebar.append(profile);const trigger=document.getElementById('headerAccountTrigger');trigger?.removeAttribute('onclick');if(trigger){trigger.onclick=()=>document.querySelector('[data-profile105]')?.click();trigger.setAttribute('aria-label','View profile')}}const bell=document.getElementById('upcomingBell101');if(bell){bell.title='Notifications';bell.querySelectorAll(':scope>span:not(#headerNoticeBadge104)').forEach(n=>n.remove());dock.append(bell)}for(const [id,label,path,fn] of [['switchAccount110','Switch account','<path d="M4 7h15m-4-4 4 4-4 4M20 17H5m4-4-4 4 4 4"/>',()=>switchAccount()],['signOut110','Sign out','<path d="M10 4H4v16h6M9 12h12m-5-5 5 5-5 5"/>',()=>confirmSignOut()]]){const b=document.createElement('button');b.type='button';b.id=id;b.title=label;b.setAttribute('aria-label',label);b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">'+path+'</svg>';b.onclick=fn;dock.append(b)}}
// Collapse repeated table renders within one navigation operation, without caching data edits.
function installNavigation(){const names=['renderJournalHistoryTable','renderAllTransactionsTable','renderNewTransactionsTable','renderReopened67','renderTransactionReviewTable'];let batch=null;for(const name of names){const fn=window[name];if(typeof fn!=='function')continue;window[name]=function(...args){if(batch&&name!=='renderTransactionReviewTable'){if(batch.has(name))return;batch.add(name)}return fn.apply(this,args)}}const sw=window.switchTab;window.switchTab=function(...args){const prior=batch;batch=new Set();try{return sw.apply(this,args)}finally{batch=prior;document.querySelectorAll('#appSidebar .nav-selected109').forEach(n=>n.classList.remove('nav-selected109'));queueMicrotask(decorate)}};
 // Keep selected navigation and its content in the same update.
 document.getElementById('appSidebar')?.addEventListener('click',e=>{const target=e.target.closest('[onclick]');if(!target||e.__nav109)return;const code=target.getAttribute('onclick'),match=code.match(/(?:switchTab|activateCategory)\([^']*'([^']+)'/);if(!match||!canAccessAppTarget(match[1]))return;e.preventDefault();e.stopImmediatePropagation();document.querySelectorAll('#appSidebar .nav-selected109').forEach(n=>n.classList.remove('nav-selected109'));target.classList.add('nav-selected109');const click=new MouseEvent('click',{bubbles:true,cancelable:true});click.__nav109=true;target.dispatchEvent(click);},true);}
function ready(){document.getElementById('settings-integration82')?.remove();document.querySelectorAll('[onclick*="settings-integration82"]').forEach(n=>n.remove());const setting=APP_PERMISSION_TREE.find(p=>p.id==='settings');if(setting)setting.children=setting.children.filter(c=>c[0]!=='settings-integration82');installDock();installNavigation();decorate();let queued=false;new MutationObserver(rs=>{const active=document.querySelector('.tab-content.active');if(!active||!rs.some(r=>active.contains(r.target)&&[...r.addedNodes].some(n=>n.nodeType===1)))return;if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;decorate()})}).observe(document.querySelector('.workspace-scroll')||document.body,{childList:true,subtree:true});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();

;
/* scripts/visual-consistency-v110.js */
/* Section tabs use their native horizontal scrollbar. */

(function(){const labels=new Map([['save business information','Save'],['undo changes','Reset'],['save employee','Save'],['save payroll settings','Save'],['save settings','Save'],['save changes','Save'],['save record','Save'],['add new employee','Add employee'],['edit future entries','Edit future'],['finish editing','Finish'],['print / save pdf','Print'],['export csv','Export'],['reload records','Reload'],['upload documents','Upload']]);let pending=false;const polish=()=>{pending=false;const root=document.querySelector('.tab-content.active');root?.querySelectorAll('button').forEach(b=>{if(b.querySelector('svg,img'))return;const old=b.textContent.trim(),name=labels.get(old.toLowerCase());if(name&&old!==name){if(!b.title)b.title=old;b.textContent=name}})};function ready(){polish();new MutationObserver(records=>{if(pending||!records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1)))return;pending=true;requestAnimationFrame(polish)}).observe(document.querySelector('.workspace-scroll')||document.body,{childList:true,subtree:true})}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready()})();

;
/* scripts/dashboard-warm-v112.js */
/* Editable graph boards use posted ledger figures in the selected account currency. */
window.createLedgerGraphs=function(context){
 'use strict';
 const {owner,allowed,state,money,esc,valueFor,flowAccount,groups,render,model}=context;
 const presets={
  performance:{name:'Income & expenses',lines:['income','expense']},
  sales:{name:'Sources of income',lines:['revenue','otherIncome']},
  costs:{name:'Cost of sales & other expenses',lines:['cogs','operating']},
  position:{name:'Financial position',lines:['assets','liabilities','equity']},
  cash:{name:'Cash & bank balances',lines:['cash','bank']},
  result:{name:'Net income',lines:['net']}
 };
 const palette=['#186448','#ad5628','#365b9e','#89529a','#247483','#865819','#a54763','#545bbe'];
 const icons={size:'M5 19 19 5M11 19l8-8M17 19l2-2',grip:'M8 5h1m6 0h1M8 12h1m6 0h1M8 19h1m6 0h1',edit:'M4 20l4-1L20 7l-3-3L5 16l-1 4zM14 7l3 3',add:'M12 4v16M4 12h16',layout:'M3 4h18v16H3zM10 4v16M3 12h7'};
 const icon=name=>`<svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="${name==='grip'?3:1.7}" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`;
 const types={line:'Line',smooth:'Smooth line (wave)',area:'Area',bar:'Vertical bars',horizontal:'Horizontal bars'};
 const intervals={daily:'Daily',weekly:'Weekly',monthly:'Monthly'};
 const make=(preset,id=crypto.randomUUID())=>({id,title:presets[preset].name,type:'line',interval:'monthly',lines:[...presets[preset].lines]});
 const defaults=()=>({months:6,side:'right',width:63,cards:[make('performance','main'),make('cash','cash'),make('position','position')]});
 let board=null,scope='',resize=null,popup=null,plots=new Map(),sequence=0,drag=null,host=null;
 const key=()=>['ojm-graph-layout-v1',window.OJM_SUPABASE_URL||location.origin,owner()].join(':');
 const canView=()=>allowed('dashboard')&&allowed('sec-chart-accounts');
 function reset(){popup?.close();resize?.disconnect();plots.clear();board=null;scope='';sequence++;drag=null}
 function settings(){
  if(scope===key()&&board)return board;
  scope=key();board=defaults();
  try{
   const saved=JSON.parse(localStorage.getItem(scope));
   if(saved&&Array.isArray(saved.cards)){
    const ids=new Set();
    board.cards=saved.cards.filter(c=>c&&typeof c.id==='string'&&!ids.has(c.id)&&ids.add(c.id)&&typeof c.title==='string'&&Array.isArray(c.lines)).map(c=>({...c,type:types[c.type]?c.type:'line',interval:intervals[c.interval]?c.interval:'monthly',lines:[...new Set(c.lines.filter(l=>typeof l==='string'))]}));
    if([3,6,12].includes(saved.months))board.months=saved.months;
    if(saved.side==='left')board.side='left';
    if(Number.isFinite(saved.width))board.width=Math.max(40,Math.min(75,saved.width));
   }
  }catch{}
  return board;
 }
 function persist(){
  if(!canView()||scope!==key())return;
  try{localStorage.setItem(scope,JSON.stringify(board))}catch{window.showCenterStatus?.('The graph layout is available for this session. Device storage could not save it.',true)}
 }
 function changed(){persist();render()}
 function periods(end,count){
  const last=new Date(end+'-01T12:00:00Z');
  return Array.from({length:count},(_,i)=>new Date(Date.UTC(last.getUTCFullYear(),last.getUTCMonth()+i+1-count,1)).toISOString().slice(0,7));
 }
 async function prepareRange(){
  if(!canView()||state.tab!=='Graphs')return;
  const request=++sequence,actor=owner(),end=state.month,start=periods(end,settings().months)[0],win=window.yearWindow14333;
  const current=()=>actor===owner()&&request===sequence&&state.tab==='Graphs'&&canView();
  if(!win)return;
  try{
   const w=win.state();
   if(!w.available||!win.loading&&w.from.slice(0,7)<=start&&w.to.slice(0,7)>=end)return;
   await win.ensure(start,end);
   if(current())render();
  }catch(error){if(current())window.showCenterStatus?.(error.message,true)}
 }
 const monthly='Monthly activity',closing='Month-end balance';
 function choices(m){
  const list=new Map();
  const summary=(id,section,basis)=>list.set(id,{id,label:groups[id]||'Net income',section,basis,rows:m.buckets.get(id)||[]});
  for(const id of ['income','revenue','otherIncome','cogs','operating','expense','net'])summary(id,'Income statement',monthly);
  for(const id of ['assets','liabilities','equity','cash','bank'])summary(id,'Balance sheet',closing);
  summary('support','Equity movements',monthly);
  const parents=new Map();
  for(const row of m.entries.filter(r=>r.posting)){
   for(const a of row.path.slice(0,-1)){if(!parents.has(a))parents.set(a,[]);parents.get(a).push(row)}
   const id='account:'+String(row.a.id||row.a.code);
   list.set(id,{id,label:row.a.code+' · '+row.a.name,section:'Individual accounts',basis:flowAccount(row)?monthly:closing,currency:row.a.currency,rows:[row]});
  }
  for(const [a,rows] of parents){
   const id='group:'+String(a.id||a.code);
   list.set(id,{id,label:a.code+' · '+a.name,section:'Account groups',basis:flowAccount(rows[0])?monthly:closing,rows});
  }
  return list;
 }
 function timePoints(interval){
  const month=state.month,[year,mm]=month.split('-').map(Number),last=new Date(Date.UTC(year,mm,0)).getUTCDate();
  const date=d=>month+'-'+String(d).padStart(2,'0');
  if(interval==='monthly')return periods(month,settings().months).map(m=>({month:m,from:m+'-01',to:m+'-31',label:shortMonth(m,true),short:shortMonth(m)}));
  const points=[];
  for(let day=1;day<=last;){
   // Calendar weeks run Monday–Sunday and are clipped to the selected month.
   const weekday=new Date(date(day)+'T12:00:00Z').getUTCDay();
   const end=interval==='weekly'?Math.min(last,day+(7-weekday)%7):day;
   const label=interval==='weekly'?day+'–'+end+' '+shortMonth(month,true):day+' '+shortMonth(month,true);
   points.push({month,from:date(day),to:date(end),label,short:interval==='weekly'?day+'–'+end:String(day)});day=end+1;
  }
  return points;
 }
 function values(item,points,m,interval){
  if(!item)return points.map(()=>null);
  const scoped=rows=>rows.filter(r=>r.posting&&r.a.currency===state.currency);
  function amount(row,point,movement){
   if(interval==='monthly')return Math.round(valueFor(row,point.month,movement)*100);
   if(movement)return [...row.days].reduce((n,[date,value])=>n+(date>=point.from&&date<=point.to?value:0),0);
   const january=point.month.slice(0,4)+'-01';
   let cents=row.openingMonth>=january&&row.openingMonth<=point.month?row.opening:0;
   for(const [date,value] of row.balanceDays)if(date>=january+'-01'&&date<=point.to)cents+=value;
   return cents;
  }
  const part=(rows,point,basis)=>rows.reduce((n,r)=>n+amount(r,point,basis===monthly),0),rows=scoped(item.rows);
  if(item.id==='net'){
   const income=scoped(m.buckets.get('income')||[]),expense=scoped(m.buckets.get('expense')||[]);
   return points.map(p=>m.hasMonth(p.month)&&(income.length||expense.length)?(part(income,p,monthly)-part(expense,p,monthly))/100:null);
  }
  return points.map(p=>rows.length&&m.hasMonth(p.month)?part(rows,p,item.basis)/100:null);
 }
 const seriesColor=i=>palette[i]||`hsl(${Math.round((i*137.5)%360)} 52% 36%)`;
 const dash=i=>['','7 3','2 3','10 3 2 3'][i%4];
 const shortMonth=(p,year=false)=>new Date(p+'-01T12:00:00Z').toLocaleDateString('en-GB',{month:'short',...(year?{year:'2-digit'}:{}),timeZone:'UTC'});
 function swatch(s){return `<svg aria-hidden="true" viewBox="0 0 24 8"><path d="M1 4H23" fill="none" stroke="${s.color}" stroke-width="3" stroke-dasharray="${s.dash}"/></svg>`}
 function card(c,main,context){
  const {m,catalog}=context,interval=c.interval||'monthly',points=timePoints(interval),type=c.type||'line';
  const lines=c.lines.map((id,i)=>{
   const item=catalog.get(id);
   const basis=item?.basis===monthly?({daily:'Daily activity',weekly:'Weekly activity',monthly})[interval]:({daily:'Day-end balance',weekly:'Week-end balance',monthly:closing})[interval];
   return {label:item?.label||'Unavailable account',basis:item?basis:'',color:seriesColor(i),dash:dash(i),data:values(item,points,m,interval)};
  });
  plots.set(c.id,{points,lines,type,active:points.length-1});
  return `<article class="ledger-graph ${main?'graph-main':'graph-small'}" data-graph-id="${esc(c.id)}">
   <header><div class="graph-title"><button type="button" class="graph-grip" aria-label="Move ${esc(c.title)}" title="Drag to move or click for placement" data-graph-action="move">${icon('grip')}</button><h3>${esc(c.title)}</h3></div>
   <button type="button" class="graph-edit" aria-label="Settings for ${esc(c.title)}" data-graph-action="edit">${icon('edit')} Settings</button></header>
   <div class="graph-plot" data-graph-plot aria-label="${esc(c.title)} ${interval} ${esc(types[type])} graph"></div>
   <div class="graph-readout"><div><span data-graph-month>${esc(points.at(-1).label)}</span><span>${esc(state.currency)} · ${intervals[interval]}</span></div>
   <ul>${lines.map(s=>`<li>${swatch(s)}<span>${esc(s.label)}<small>${esc(s.basis)}</small></span><strong>${esc(money(s.data.at(-1)))}</strong></li>`).join('')}</ul></div>
   <button type="button" class="graph-size" aria-label="Resize ${esc(c.title)}" title="Drag to resize. Arrow keys adjust the size. Home restores the default size.">${icon('size')}</button></article>`;
 }
 function view(m){
  const b=settings();plots=new Map();
  const months=periods(state.month,b.months),context={months,m,catalog:choices(m)};
  const primary=b.cards[0],secondary=b.cards.slice(1);
  const missing=months.some(p=>!m.hasMonth(p));
  return `<section class="graph-workspace"><header class="graph-toolbar"><h2>Comparison board</h2>
   <div><label>Period <select data-plain14285 data-graph-period>${[3,6,12].map(n=>`<option value="${n}" ${n===b.months?'selected':''}>${n} months</option>`).join('')}</select></label>
   <button type="button" data-graph-action="layout">${icon('layout')} Layout</button>
   <button type="button" data-graph-action="add">${icon('add')} Add graph</button></div></header>
   ${missing?'<p class="graph-empty" role="status">Some months are outside the journal currently loaded on this device.</p>':''}
   ${primary?`<div class="graph-board ${b.side==='left'?'main-left':''} ${secondary.length?'':'single'}" style="--graph-main:${b.width}fr;--graph-side:${100-b.width}fr">
   <div class="graph-primary">${card(primary,true,context)}</div><div class="graph-stack">${secondary.map(c=>card(c,false,context)).join('')}</div></div>`:
   '<p class="graph-empty">Add a graph to start a comparison.</p>'}</section>`;
 }
 function drawPlot(node){
  const chart=plots.get(node.closest('[data-graph-id]').dataset.graphId);if(!chart)return;
  const w=node.clientWidth,h=node.clientHeight;if(w<20||h<20)return;
  const {points,lines,type}=chart,known=lines.flatMap(s=>s.data.filter(v=>v!==null));
  if(!known.length){node.innerHTML='<p class="graph-empty">No figures for the selected lines, period and currency.</p>';return;}
  const horizontal=type==='horizontal',bars=horizontal||type==='bar';
  const min=known.reduce((v,n)=>Math.min(v,n),0),max=known.reduce((v,n)=>Math.max(v,n),0);
  const rough=(max-min||1)/3,base=10**Math.floor(Math.log10(rough)),step=([1,2,2.5,5,10].find(v=>v*base>=rough)||10)*base;
  const lo=Math.floor(min/step)*step,hi=Math.ceil(max/step)*step||(!min?step:0);
  const top=10,bottom=h-24,left=52,right=w-12,count=points.length;
  const pos=i=>horizontal?top+(bottom-top)*(i+.5)/count:bars?left+(right-left)*(i+.5)/count:left+(right-left)*i/Math.max(1,count-1);
  const value=v=>horizontal?left+(v-lo)*(right-left)/(hi-lo):bottom-(v-lo)*(bottom-top)/(hi-lo);
  const compact=new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:2}),axis=[];
  for(let i=0;i<=Math.round((hi-lo)/step);i++){
   const n=lo+i*step,v=value(n),label=esc(compact.format(n));
   axis.push(horizontal?`<path d="M${v} ${top}V${bottom}" class="graph-gridline"/><text x="${v}" y="${h-6}" text-anchor="middle">${label}</text>`:`<path d="M${left} ${v}H${right}" class="graph-gridline"/><text x="${left-6}" y="${v+4}" text-anchor="end">${label}</text>`);
  }
  const stride=Math.max(1,Math.ceil(count*(horizontal?18:42)/(horizontal?bottom-top:right-left)));
  const labels=points.map((p,i)=>(i%stride===0&&i<count-(stride>1?1:0)||i===count-1)?(horizontal?`<text x="${left-6}" y="${pos(i)+4}" text-anchor="end">${esc(p.short)}</text>`:`<text x="${pos(i)}" y="${h-6}" text-anchor="${i===0?'start':i===count-1?'end':'middle'}">${esc(p.short)}</text>`):'').join('');
  const paths=lines.map((s,j)=>{
   if(bars){
    const band=(horizontal?bottom-top:right-left)/count*.8,size=band/lines.length;
    return s.data.map((v,i)=>{
     if(v===null)return '';const p=pos(i)-band/2+j*size,z=value(0),end=value(v);
     const attrs=horizontal?`x="${Math.min(z,end)}" y="${p}" width="${Math.abs(end-z)}" height="${size*.9}"`:`x="${p}" y="${Math.min(z,end)}" width="${size*.9}" height="${Math.abs(end-z)}"`;
     return `<rect ${attrs} fill="${s.color}" opacity=".9"><title>${esc(points[i].label+' · '+s.label+' '+money(v))}</title></rect>`;
    }).join('');
   }
   const segments=[];let segment=[];
   s.data.forEach((v,i)=>{if(v===null){if(segment.length)segments.push(segment);segment=[]}else segment.push([pos(i),value(v)])});if(segment.length)segments.push(segment);
   return segments.map(pts=>{
    let path='M'+pts[0].join(' ');
    for(let i=1;i<pts.length;i++){
     const [x0,y0]=pts[i-1],[x1,y1]=pts[i],mid=(x0+x1)/2;
     path+=type==='smooth'||type==='area'?` C${mid} ${y0} ${mid} ${y1} ${x1} ${y1}`:` L${x1} ${y1}`;
    }
    const area=type==='area'?`<path d="${path} L${pts.at(-1)[0]} ${value(0)} L${pts[0][0]} ${value(0)} Z" fill="${s.color}" opacity=".14"/>`:'';
    return area+`<path d="${path}" fill="none" stroke="${s.color}" stroke-width="2.5" stroke-linejoin="round" stroke-dasharray="${s.dash}"/>`+pts.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.6" fill="${s.color}"/>`).join('');
   }).join('');
  }).join('');
  node.innerHTML=`<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${axis.join('')}${labels}${paths}<line class="graph-cursor"/></svg>`;
  node.tabIndex=0;node.setAttribute('role','slider');node.setAttribute('aria-label','Inspection period');node.setAttribute('aria-valuemin','1');node.setAttribute('aria-valuemax',String(count));
  function inspect(index){
   const i=Math.max(0,Math.min(count-1,index));chart.active=i;
   const cursor=node.querySelector('.graph-cursor'),v=pos(i);
   for(const [k,n] of Object.entries(horizontal?{x1:left,x2:right,y1:v,y2:v}:{x1:v,x2:v,y1:top,y2:bottom}))cursor.setAttribute(k,n);
   const readout=node.nextElementSibling;readout.querySelector('[data-graph-month]').textContent=points[i].label;
   readout.querySelectorAll('li strong').forEach((el,j)=>el.textContent=money(lines[j].data[i]));
   node.setAttribute('aria-valuenow',String(i+1));node.setAttribute('aria-valuetext',points[i].label+', '+lines.map(l=>l.label+' '+money(l.data[i])).join(', '));
  }
  const inspectEvent=e=>{const r=node.getBoundingClientRect(),v=horizontal?(e.clientY-r.top)*h/r.height:(e.clientX-r.left)*w/r.width,start=horizontal?top:left,span=horizontal?bottom-top:right-left;inspect(Math.round((v-start)/span*(bars?count:count-1)-(bars?.5:0)))};
  node.onpointermove=e=>{if(e.pointerType==='mouse')inspectEvent(e)};node.onclick=inspectEvent;
  node.onkeydown=e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key)){e.preventDefault();inspect(e.key==='Home'?0:e.key==='End'?count-1:chart.active+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1))}};
  inspect(chart.active);
 }
 function dialog(title,content,done,submitLabel='Save'){
  const previous=document.activeElement,actor=owner(),originalScope=scope;
  const d=document.createElement('dialog');popup?.close();popup=d;d.className='graph-dialog';d.setAttribute('aria-label',title);
  d.innerHTML=`<form><header><h2>${esc(title)}</h2><button type="button" data-close aria-label="Close">×</button></header><div class="graph-form">${content}</div><footer><button type="button" data-close>Cancel</button><button type="submit">${esc(submitLabel)}</button></footer></form>`;
  document.body.append(d);
  d.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>d.close());
  d.querySelector('form').onsubmit=e=>{e.preventDefault();if(actor!==owner()||originalScope!==key()||!canView()){d.close();return;}if(done(d)!==false){d.close();changed()}};
  const gate=document.getElementById('loginGate');
  const guard=new MutationObserver(()=>{if(actor!==owner()||!canView()||!gate?.classList.contains('is-authenticated'))d.close()});
  if(gate)guard.observe(gate,{attributes:true,attributeFilter:['class']});
  d.addEventListener('close',()=>{guard.disconnect();d.remove();if(popup===d)popup=null;if(previous?.isConnected)previous.focus();else host?.querySelector('[data-graph-action="add"]')?.focus()},{once:true});
  d.showModal();return d;
 }
 function edit(id){
  const c=board.cards.find(v=>v.id===id),draft=c?{...c,lines:[...c.lines]}:make('performance'),catalog=choices(model()),selected=new Set(draft.lines);
  const form=`<label>Graph title<input name="title" maxlength="90" required value="${esc(draft.title)}"></label>
   <div class="graph-settings-row"><label>Graph type<select data-plain14285 name="type">${Object.entries(types).map(([k,v])=>`<option value="${k}" ${k===draft.type?'selected':''}>${v}</option>`).join('')}</select></label>
   <label>Group by<select data-plain14285 name="interval">${Object.entries(intervals).map(([k,v])=>`<option value="${k}" ${k===draft.interval?'selected':''}>${v}</option>`).join('')}</select></label></div>
   <p class="graph-period-help">Daily and weekly use the selected month. Monthly uses the board’s comparison period. Weeks run Monday–Sunday.</p>
   <label>Report preset<select data-plain14285 name="preset"><option value="">Custom comparison</option>${Object.entries(presets).map(([k,v])=>`<option value="${k}">${esc(v.name)}</option>`).join('')}</select></label>
   <label>Find lines<input type="search" data-graph-search placeholder="Search report lines, account codes or names"></label><div class="graph-line-head"><strong>Lines on this graph</strong><span data-count></span></div>
   <div class="graph-options"></div><p data-error role="alert"></p>`;
  const d=dialog(c?'Graph settings':'Add graph',form,root=>{
   const title=root.querySelector('[name=title]').value.trim();
   if(!title||!selected.size){root.querySelector('[data-error]').textContent=title?'Select at least one line.':'Enter a graph title.';return false}
   const saved={...draft,title,type:root.querySelector('[name=type]').value,interval:root.querySelector('[name=interval]').value,lines:[...selected]};if(c)board.cards[board.cards.indexOf(c)]=saved;else board.cards.push(saved);
  },c?'Save graph':'Add graph');
  const f=d.querySelector('form'),options=d.querySelector('.graph-options'),search=d.querySelector('[data-graph-search]');
  const all=[...catalog.values()];
  for(const id of selected)if(!catalog.has(id))all.push({id,label:'Unavailable account',section:'Saved lines',basis:''});
  const count=()=>d.querySelector('[data-count]').textContent=selected.size+' selected';
  const paint=()=>{
   const query=search.value.trim().toLowerCase();let html='';
   for(const group of ['Income statement','Balance sheet','Equity movements','Account groups','Individual accounts','Saved lines']){
    const items=all.filter(o=>o.section===group&&(!o.currency||o.currency===state.currency||selected.has(o.id))&&(o.label+' '+o.section).toLowerCase().includes(query));
    if(items.length)html+=`<fieldset><legend>${group}</legend>${items.map(o=>`<label><input type="checkbox" value="${esc(o.id)}" ${selected.has(o.id)?'checked':''}><span>${esc(o.label)}<small>${esc([o.currency,o.basis].filter(Boolean).join(' · '))}</small></span></label>`).join('')}</fieldset>`;
   }
   options.innerHTML=html||'<p>No matching lines.</p>';count();
  };
  f.elements.preset.value=Object.keys(presets).find(k=>JSON.stringify(presets[k].lines)===JSON.stringify(draft.lines))||'';
  f.elements.preset.onchange=()=>{const p=presets[f.elements.preset.value];if(!p)return;selected.clear();p.lines.forEach(k=>selected.add(k));f.elements.title.value=p.name;search.value='';paint()};
  search.oninput=paint;options.onchange=e=>{const input=e.target;if(input.checked)selected.add(input.value);else selected.delete(input.value);f.elements.preset.value='';d.querySelector('[data-error]').textContent='';count()};paint();
 }
 function layout(){
  const d=dialog('Board layout',`<label>Main graph position<select data-plain14285 name="side"><option value="right">Right</option><option value="left">Left</option></select></label>
   <label>Main graph width <output>${board.width}%</output><input name="width" type="range" min="40" max="75" value="${board.width}"></label>`,root=>{const f=root.querySelector('form');board.side=f.elements.side.value;board.width=Number(f.elements.width.value)});
  const f=d.querySelector('form');f.elements.side.value=board.side;f.elements.width.oninput=()=>d.querySelector('output').textContent=f.elements.width.value+'%';
 }
 function move(id){
  const index=board.cards.findIndex(c=>c.id===id);
  if(index<0)return;
  const d=dialog('Place graph',`<label>${esc(board.cards[index].title)}<select data-plain14285 name="position">${board.cards.map((c,i)=>`<option value="${i}">${i?'Small graph '+i:'Main graph'}</option>`).join('')}</select></label><button type="button" class="graph-remove">Remove graph</button>`,root=>{
   const to=Number(root.querySelector('[name=position]').value);board.cards.splice(to,0,board.cards.splice(index,1)[0]);
  },'Apply');
  d.querySelector('select').value=String(index);
  d.querySelector('.graph-remove').onclick=()=>{if(scope!==key()||!canView())return;board.cards.splice(index,1);d.close();changed()};
 }
 function bindGrip(button){
  const card=button.closest('[data-graph-id]');
  let suppress=false;
  button.onpointerdown=e=>{if(e.button!==0)return;drag={x:e.clientX,y:e.clientY,id:card.dataset.graphId,active:false};button.setPointerCapture(e.pointerId)};
  button.onpointermove=e=>{
   if(!drag||drag.id!==card.dataset.graphId)return;
   if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6)drag.active=true;
   if(!drag.active)return;card.classList.add('graph-dragging');
   const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-graph-id]');
   host.querySelectorAll('.graph-drop').forEach(n=>n.classList.remove('graph-drop'));
   if(target&&target!==card)target.classList.add('graph-drop');
  };
  function end(e,cancel=false){
   if(!drag)return;const active=drag.active;drag=null;card.classList.remove('graph-dragging');
   host.querySelectorAll('.graph-drop').forEach(n=>n.classList.remove('graph-drop'));
   if(!active||cancel)return;
   suppress=true;
   const to=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-graph-id]')?.dataset.graphId;
   if(!to||to===card.dataset.graphId||!canView())return;
   const source=board.cards.findIndex(c=>c.id===card.dataset.graphId),target=board.cards.findIndex(c=>c.id===to);
   if(source>=0&&target>=0){[board.cards[source],board.cards[target]]=[board.cards[target],board.cards[source]];changed()}
  }
  button.onpointerup=end;button.onpointercancel=e=>end(e,true);
  button.onclick=e=>{e.stopPropagation();if(suppress){suppress=false;return}move(card.dataset.graphId)};
 }
 // Use the corner facing the other column. The outer edge stays anchored while dragging.
 function bindSize(button){
  const card=button.closest('[data-graph-id]'),plot=card.querySelector('[data-graph-plot]');
  const grid=card.closest('.graph-board'),column=card.parentElement;
  const item=board.cards.find(c=>c.id===card.dataset.graphId);
  const main=card.classList.contains('graph-main');
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
  let start=null,draft=null;
  function begin(){
   if(!canView()||scope!==key())return false;
   const stacked=getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).length===1;
   const fromLeft=!stacked&&(main?board.side==='right':board.side==='left');
   const scale=grid.getBoundingClientRect().width/grid.offsetWidth||1;
   start={fromLeft,stacked,scale,available:grid.clientWidth-(stacked?0:parseFloat(getComputedStyle(grid).columnGap)),
    column:column.clientWidth,width:card.getBoundingClientRect().width/scale,height:plot.clientHeight,
    split:board.width,actor:scope};
   return true;
  }
  function preview(dx,dy){
   const wanted=start.width+(start.fromLeft?-dx:dx)/start.scale;
   let split=start.split,space=start.column;
   if(!start.stacked&&wanted>space){
    const share=wanted*100/start.available;
    split=clamp(main?share:100-share,40,75);
    space=start.available*(main?split:100-split)/100;
   }
   const width=clamp(wanted,Math.min(220,space),space);
   const height=clamp(Math.round(start.height+dy/start.scale),96,850);
   draft={widthPercent:Math.round(width*10000/space)/100,plotHeight:height,split};
   grid.style.setProperty('--graph-main',split+'fr');grid.style.setProperty('--graph-side',(100-split)+'fr');
   card.style.setProperty('--card-width',draft.widthPercent+'%');card.style.setProperty('--plot-height',height+'px');
  }
  function end(commit){
   if(!start)return;
   card.classList.remove('graph-resizing');
   if(draft&&start.actor===key()&&canView()){
    if(commit){item.widthPercent=draft.widthPercent;item.plotHeight=draft.plotHeight;board.width=draft.split;persist()}
    else{grid.style.setProperty('--graph-main',board.width+'fr');grid.style.setProperty('--graph-side',(100-board.width)+'fr');applySize(card,item)}
   }
   start=null;draft=null;
  }
  button.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0||!begin())return;
   e.preventDefault();start.x=e.clientX;start.y=e.clientY;start.pointer=e.pointerId;
   button.setPointerCapture(e.pointerId);card.classList.add('graph-resizing');
  };
  button.onpointermove=e=>{if(start?.pointer===e.pointerId)preview(e.clientX-start.x,e.clientY-start.y)};
  button.onpointerup=e=>{if(start?.pointer===e.pointerId){if(draft)preview(e.clientX-start.x,e.clientY-start.y);end(true)}};
  button.onlostpointercapture=button.onpointercancel=()=>end(false);
  button.onkeydown=e=>{
   if(start||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key)||!begin())return;
   e.preventDefault();e.stopPropagation();
   if(e.key==='Home'){delete item.widthPercent;delete item.plotHeight;applySize(card,item);start=null;persist();return}
   const step=16*start.scale;
   preview(e.key==='ArrowLeft'?-step:e.key==='ArrowRight'?step:0,e.key==='ArrowUp'?-step:e.key==='ArrowDown'?step:0);end(true);
  };
  applySize(card,item);
 }
 function applySize(card,item){
  if(Number.isFinite(item.widthPercent))card.style.setProperty('--card-width',Math.max(1,Math.min(100,item.widthPercent))+'%');
  else card.style.removeProperty('--card-width');
  if(Number.isFinite(item.plotHeight))card.style.setProperty('--plot-height',Math.max(96,Math.min(850,item.plotHeight))+'px');
  else card.style.removeProperty('--plot-height');
 }
 function mount(parent,active){
  resize?.disconnect();resize=null;host=parent;if(!active){if(popup?.open)popup.close();return}
  const root=parent.querySelector('.graph-workspace');if(!root)return;
  root.querySelectorAll('.graph-grip').forEach(bindGrip);
  root.querySelectorAll('.graph-size').forEach(bindSize);
  root.onclick=e=>{const action=e.target.closest('[data-graph-action]')?.dataset.graphAction;if(!action||!canView())return;
   if(action==='add')edit();else if(action==='edit')edit(e.target.closest('[data-graph-id]').dataset.graphId);else if(action==='layout')layout();
  };
  root.querySelector('[data-graph-period]').onchange=e=>{board.months=Number(e.target.value);changed();void prepareRange()};
  resize=new ResizeObserver(entries=>entries.forEach(({target})=>{if(target.isConnected)drawPlot(target)}));
  root.querySelectorAll('[data-graph-plot]').forEach(n=>resize.observe(n));
 }
 return {view,mount,reset,prepareRange};
};
;
/* Oon Jai Home: figures come only from posted journals and mapped Chart of Accounts. */
(function(){'use strict';
const host=document.getElementById('dashboard');if(!host)return;
const tabs=['Home','Overview','Graphs','Finance','People','Operation','Compliance','Documents'];
const classes={income:'Income',expense:'Expenses',assets:'Assets',liabilities:'Liabilities',equity:'Equity',system:'System & mapping',other:'Other accounts'};
const groups={revenue:'Restaurant sales',otherIncome:'Non-sales income',cogs:'Cost of sales',operating:'Other expenses',support:'Owner support movement',cash:'Cash on hand',bank:'Bank accounts',...classes};
const state={tab:'Home',month:'',currency:'LAK',zoom:1,present:false,mappings:{},owner:''};
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const byId=id=>document.getElementById(id);
const num=x=>Number(x)||0;
const monthNow=()=>appLocalDate().slice(0,7);
state.month=monthNow();
function owner(){return typeof liveProfile!=='undefined'&&liveProfile?.id||'guest'}
function allowed(target){return owner()!=='guest'&&canAccessAppTarget(target)}
function accounts(){return allowed('sec-chart-accounts')?(AccountingStore.accounts||[]).filter(a=>a.active!==false&&a.is_active!==false):[]}
function posted(){return allowed('dashboard')?(JournalModule.entries||[]).filter(l=>(!l.status||l.status==='posted')&&!l.voided_at&&!l.pendingSync&&!l.local14333&&(l.dbEntryId||l.source||!String(l.id||'').startsWith('OJM-000'))):[]}
function money(value,currency=state.currency){
 if(value==null)return '—';
 const symbol=({LAK:'₭',USD:'$',THB:'฿'})[currency]||currency+' ';
 const number=symbol+Math.abs(value).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
 return value<0?'('+number+')':number;
}
// Keep original currencies, account hierarchy and posting balances separate in every view.
function overview(){
 const list=accounts(),byCode=new Map(list.map(a=>[String(a.code),a])),byId=new Map(),byName=new Map();
 const entries=[],buckets=new Map();
 function add(id,row){if(!buckets.has(id))buckets.set(id,[]);buckets.get(id).push(row)}
 for(const a of list){
  const path=[a],seen=new Set([a]);let parent;
  while((parent=byCode.get(String(path[0].parentCode||'')))&&!seen.has(parent)){path.unshift(parent);seen.add(parent)}
  const type=String(a.baseType||a.type||'').toUpperCase(),root=path[0],branch=String(root.code);
  const technical=path.some(p=>p.isTechnical||p.type==='SYSTEM'||p.purpose&&p.purpose!=='regular');
  const kind=technical?'system':({ASSET:'assets',LIABILITY:'liabilities',EQUITY:'equity',DRAWING:'equity',REVENUE:'income',INCOME:'income',EXPENSE:'expense',COST:'expense'})[type]||'other';
  const row={a,root,path,kind,posting:a.isPosting!==false,sign:['LIABILITY','EQUITY','INCOME','REVENUE'].includes(type)?-1:1,opening:0,openingMonth:null,balanceChanges:new Map(),months:new Map(),balanceDays:new Map(),days:new Map(),lines:[]};
  entries.push(row);byId.set(String(a.id),row);byName.set(JSON.stringify([a.name,a.currency]),row);
  add(kind,row);add('branch:'+branch,row);
  if(kind==='income')add(branch==='4000'||/^(restaurant sales|sales)\b/i.test(root.name)?'revenue':'otherIncome',row);
  if(kind==='expense')add(branch==='5000'||/\bcost of (sales|goods sold)\b/i.test(root.name)?'cogs':'operating',row);
  if(kind==='equity'&&path.some(p=>String(p.code)==='3020'||/\bowner (financial )?support\b/i.test(p.name)))add('support',row);
  if(kind==='assets'&&(branch==='1000'||/\b(cash|bank|bcel)\b/i.test(root.name))){
   if(/\b(bcel|bank)\b/i.test(a.name))add('bank',row);
   else if(/\b(cash on hand|petty cash|cashier float|cash in hand)\b/i.test(a.name)||/^cash$/i.test(a.name))add('cash',row);
  }
 }
 const byAccountCode=new Map(entries.map(row=>[String(row.a.code),row]));
 const windowState=window.yearWindow14333?.state();
 const hasMonth=m=>!windowState?.available||m>=windowState.from.slice(0,7)&&m<=windowState.to.slice(0,7);
 const lines=posted();
 for(const l of lines){
  const row=byId.get(String(l.accountId))||byAccountCode.get(String(l.accountCode))||byName.get(JSON.stringify([l.account,l.currency]));
  if(!row?.posting||l.currency!==row.a.currency||!l.date)continue;
  const m=l.date.slice(0,7),net=(cents69(l.debit)-cents69(l.credit))*row.sign;
  row.balanceChanges.set(m,(row.balanceChanges.get(m)||0)+net);
  row.balanceDays.set(l.date,(row.balanceDays.get(l.date)||0)+net);
  if(l.annualOpening||/^Annual opening balances |^Opening Balances$|^Year-end closing /i.test(l.generalMemo||''))continue;
  row.months.set(m,(row.months.get(m)||0)+net);row.days.set(l.date,(row.days.get(l.date)||0)+net);row.lines.push(l);
 }
 for(const b of windowState?.opening||[]){const row=byId.get(String(b.accountId));if(row&&row.a.currency===b.currency){row.openingMonth=windowState.from.slice(0,7);row.opening+=row.sign*cents69(b.balance)}}
 return {entries,buckets,lines,hasMonth};
}
let model;
const getModel=()=>model||overview();
function rowsFor(group,m=getModel()){return m.buckets.get(group)||[]}
function flowAccount(row){return ['income','expense'].includes(row.kind)}
function valueFor(row,month,movement=flowAccount(row)){
 if(movement)return (row.months.get(month)||0)/100;
 const january=month.slice(0,4)+'-01';
 let cents=row.openingMonth>=january&&row.openingMonth<=month?row.opening:0;
 for(const [period,change] of row.balanceChanges)if(period>=january&&period<=month)cents+=change;
 return cents/100;
}
function amount(group,month=state.month,currency=state.currency){
 const m=getModel();if(!allowed('sec-chart-accounts')||!m.hasMonth(month))return null;
 return rowsFor(group,m).filter(row=>row.posting&&row.a.currency===currency).reduce((sum,row)=>sum+Math.round(valueFor(row,month,group==='support'||flowAccount(row))*100),0)/100;
}
function linesFor(group,month=state.month,currency=state.currency){return rowsFor(group).flatMap(row=>row.lines.filter(l=>l.currency===currency&&l.date.slice(0,7)===month))}
function date(x){return x?esc(formatAppDate(x)):'—'}
function labelMonth(month){const d=new Date(month+'-01T12:00:00');return Number.isNaN(d.valueOf())?month:new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Vientiane',month:'long',year:'numeric'}).format(d)}
function navigate(target){if(!allowed(target))return;if(target==='document-editor105'&&typeof openDocumentEditor105==='function')openDocumentEditor105();else if(target==='accounts-modular-container'&&typeof scrollToAccountModule==='function')scrollToAccountModule('sec-general-ledger');else if(typeof switchTab==='function')switchTab(target)}
function icon(name){const paths={home:'<path d="m3 11 9-7 9 7v9H3zM9 20v-6h6v6"/>',revenue:'<path d="M4 19V9m5 10V5m5 14v-8m5 8V3M2 21h20"/>',cogs:'<path d="M3 7h18l-2 11H5L3 7Zm3-4h12m-8 8h4"/>',operating:'<path d="M4 8h16v13H4zM4 11h16M7 4h10"/>',support:'<path d="M12 21s-9-5-9-11a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6-9 11-9 11Z"/>',cash:'<rect x="2" y="6" width="20" height="14" rx="2"/><circle cx="12" cy="13" r="3"/>',bank:'<path d="M2 9h20L12 3 2 9Zm2 2v8m5-8v8m6-8v8m5-8v8M2 21h20"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',people:'<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 6a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5"/>',doc:'<path d="M6 2h8l5 5v15H6zM14 2v6h5M9 13h7m-7 4h7"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="M10 2h4l1 3 3 1 3-1 2 4-2 2v3l2 2-2 4-3-1-3 1-1 2h-4l-1-2-3-1-3 1-2-4 2-2v-3L1 9l2-4 3 1 3-1z"/>',arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',zoom:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',expand:'<path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6"/>'};return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]||paths.home}</svg>`}
function metric(group){
 const rows=rowsFor(group),count=rows.filter(r=>r.posting&&r.a.currency===state.currency).length;
 return `<button type="button" class="overview-metric" data-map112="${esc(group)}"><span>${esc(groups[group])}</span><strong>${esc(money(count?amount(group):null))}</strong><small>${count} ${esc(state.currency)} account${count===1?'':'s'} <b aria-hidden="true">↗</b></small></button>`;
}
function shortcuts(items){return items.filter(([target])=>allowed(target)).map(([target,label])=>`<button type="button" data-go112="${target}">${esc(label)} ${icon('arrow')}</button>`).join('')}
function directory(title,keys){
 const active=keys.filter(k=>rowsFor(k).length);
 if(!active.length)return '';
 return `<section class="dash-card112 overview-directory"><header><div><h3>${esc(title)}</h3><small>${esc(state.currency)} · Monthly income and expenses · Month-end balances</small></div></header><div class="overview-grid">${active.map(k=>{
  const rows=rowsFor(k),name=groups[k]||rows[0].root.name;
  const total=k==='system'||k==='other'||rows.some(r=>r.kind==='system')?'':money(amount(k));
  return `<button type="button" data-map112="${esc(k)}"><span><strong>${esc(name)}</strong><small>${rows.length} chart entr${rows.length===1?'y':'ies'}</small></span><span class="overview-category-amount">${esc(total)} <b aria-hidden="true">›</b></span></button>`;
 }).join('')}</div></section>`;
}
function accountDetails(k){
 const m=getModel(),rows=rowsFor(k,m);if(!allowed('dashboard')||!allowed('sec-chart-accounts'))return;
 if(!rows.length){if(groups[k])ui108.modal(groups[k],'<p>No active accounts in this group.</p>',[{label:'Close',value:false}]);return;}
 const roots=new Map();for(const row of rows){if(!roots.has(row.root))roots.set(row.root,[]);roots.get(row.root).push(row)}
 const title=groups[k]||rows[0].root.name;
 const body=`<p>${esc(labelMonth(state.month))} · Original account currencies</p><div class="overview-details">${[...roots].map(([root,items])=>
  `<section><h4>${esc(root.code)} · ${esc(root.name)}</h4>${items.filter(r=>r.posting||r.a!==root).map(r=>{
   const v=r.posting&&m.hasMonth(state.month)?valueFor(r,state.month,k==='support'||flowAccount(r)):null;
   return `<div class="overview-detail-row"><span><small>${esc(r.a.code)}</small> ${esc(r.a.name)}</span><strong>${r.posting?esc(money(v,r.a.currency)):'Group'}</strong></div>`;
  }).join('')}</section>`).join('')}</div>`;
 ui108.modal(title,body,[{label:'Close',value:false}],true);
}
function balances(){return directory('Cash & bank accounts',['cash','bank'])}
function chart(){
 const months=Array.from({length:6},(_,i)=>{const d=new Date(state.month+'-01T12:00:00Z');d.setUTCMonth(d.getUTCMonth()-5+i);return d.toISOString().slice(0,7)});
 return `<section class="dash-card112"><header><div><h3>Income & expenses</h3><small>Monthly activity · ${esc(state.currency)}</small></div>${shortcuts([['report-pl','Profit & loss']])}</header><div class="dash-table-wrap112"><table><thead><tr><th>Month</th><th>Income</th><th>Expenses</th><th>Net result</th></tr></thead><tbody>${months.map(m=>{const i=amount('income',m),e=amount('expense',m);return `<tr><td>${esc(labelMonth(m))}</td><td>${esc(money(i))}</td><td>${esc(money(e))}</td><td>${esc(money(i===null||e===null?null:i-e))}</td></tr>`}).join('')}</tbody></table></div></section>`;
}
function upcoming(){const recurring=(window.PrivateReminders14229?.ready()?RecurringStore.items||[]:[]).filter(x=>!x.paused&&!x.is_sample&&!['rec-rent','rec-wifi'].includes(String(x.id))&&x.nextDate),scheduled=typeof getScheduledAlerts104==='function'?getScheduledAlerts104().map(x=>({memo:x.title,nextDate:x.date,currency:'',amount:null})):[];return [...recurring,...scheduled].sort((a,b)=>String(a.nextDate).localeCompare(String(b.nextDate))).slice(0,4)}
function obligations(){const list=upcoming();return `<section class="dash-card112 dash-obligations112"><header><div><h3>Upcoming Obligations</h3><small>Scheduled items and reminders</small></div><button type="button" data-go112="transactions-recurring">View all ${icon('arrow')}</button></header>${list.length?list.map(row=>`<button class="dash-upcoming-line112" type="button" data-go112="transactions-recurring"><time>${esc(date(row.nextDate))}</time><span><strong>${esc(row.memo||'Scheduled entry')}</strong><small>${esc(row.reference||'Upcoming')}</small></span><b>${row.amount==null?'Scheduled':money(num(row.amount),row.currency||state.currency)}</b></button>`).join(''):'<p class="dash-empty112">No upcoming items in the current records.</p>'}</section>`}
function submissions(){let rows=[];if(typeof reviewStaffJournals!=='undefined')rows=reviewStaffJournals.filter(x=>x.status==='submitted');const other=typeof DemoAccess!=='undefined'?DemoAccess.submissions.filter(x=>x.status==='pending'):[];return{rows,other,count:rows.length+other.length}}
function approval(){const s=submissions(),rows=[...s.rows.map(x=>({label:x.period_start?formatAppDate(x.period_start):'Journal submission',detail:'Staff journal',date:x.submitted_at,owner:(typeof liveProfiles!=='undefined'?liveProfiles.find(p=>p.id===x.owner_id)?.full_name:'')||'Sub-user'})),...s.other.map(x=>({label:x.memo||'Entry submission',detail:x.reference||'Submitted entry',date:x.submittedAt||x.date,owner:(typeof liveProfiles!=='undefined'?liveProfiles.find(p=>p.id===x.submittedBy)?.full_name:'')||'Sub-user'}))].slice(0,3);return `<section class="dash-card112 dash-approvals112"><header><div><h3>Pending Approvals <b class="dash-count112">${s.count}</b></h3><small>Sub-user entry submissions</small></div><button type="button" data-go112="user-entry-review">View all ${icon('arrow')}</button></header><div class="dash-table-wrap112"><table><thead><tr><th>Submitted by</th><th>Description</th><th>Date</th><th>Status</th></tr></thead><tbody>${rows.length?rows.map(x=>`<tr data-go112="user-entry-review" tabindex="0"><td>${esc(x.owner)}</td><td>${esc(x.label)}<small>${esc(x.detail)}</small></td><td>${date(String(x.date||'').slice(0,10))}</td><td><span class="dash-status112">Pending</span></td></tr>`).join(''):'<tr><td colspan="4">No submissions waiting for approval.</td></tr>'}</tbody></table></div></section>`}
function journal(){const seen=new Set(),rows=posted().filter(l=>l.date?.slice(0,7)===state.month).sort((a,b)=>String(b.date).localeCompare(String(a.date))||String(b.created_at||'').localeCompare(String(a.created_at||''))).filter(l=>{const k=String(l.id);if(seen.has(k))return false;seen.add(k);return true}).slice(0,4);return `<section class="dash-card112 dash-journal112"><header><div><h3>Newest Journal Entries</h3><small>Posted double entries · ${esc(labelMonth(state.month))}</small></div><button type="button" data-go112="transactions-all">View all ${icon('arrow')}</button></header><div class="dash-table-wrap112"><table><thead><tr><th>Date</th><th>Entry ID</th><th>Description</th><th>Currency</th></tr></thead><tbody>${rows.length?rows.map(x=>`<tr data-go112="transactions-all" tabindex="0"><td>${date(x.date)}</td><td>${esc(x.id)}</td><td>${esc(x.generalMemo||x.memo||'Posted entry')}</td><td>${esc(x.currency)}</td></tr>`).join(''):'<tr><td colspan="4">No posted journal entries this month.</td></tr>'}</tbody></table></div></section>`}
function workLinks(title,items){const links=shortcuts(items);return links?`<section class="dash-card112"><header><h3>${title}</h3></header><div class="dash-links112">${links}</div></section>`:''}
let documents=null,documentRequest=0;
async function readDocumentIndex(){
 if(!allowed('document-editor105')||!admin82())return;
 const actor=owner(),db=ojmDb,request=++documentRequest;
 try{
  const result=await localFirst14333.loadDocuments();if(result.error)throw result.error;
  if(owner()!==actor||ojmDb!==db||request!==documentRequest)return;
  documents={rows:(result.data||[]).filter(r=>r.data?.documentKind14297!=='template').sort((a,b)=>String(b.updated_at).localeCompare(String(a.updated_at))).slice(0,5)};
 }catch{if(owner()!==actor||ojmDb!==db||request!==documentRequest)return;documents={error:'Saved documents could not be loaded.'}}
 if(state.tab==='Documents'&&host.classList.contains('active'))render();
}
function recentDocuments(){
 if(!allowed('document-editor105')||!admin82())return '';
 const list=documents?.rows;
 return `<section class="dash-card112"><header><h3>Recently saved documents</h3><button type="button" data-doc-list>Open saved documents ${icon('arrow')}</button></header>
 ${list?.length?'<ul class="overview-documents">'+list.map(r=>`<li><strong>${esc(r.data.title||'Untitled')}</strong><span>${date((r.updated_at||r.created_at||'').slice(0,10))}</span></li>`).join('')+'</ul>':`<p>${esc(documents?.error||(list?'No saved documents.':'Loading saved documents…'))}</p>`}</section>`;
}
function secondary(){
 const branches=keys=>keys.map(k=>'branch:'+k);
 switch(state.tab){
 case 'Finance':return directory('Chart of accounts',Object.keys(classes))+chart()+balances();
 case 'People':return directory('Staff & payroll accounts',branches(['1200','2200','5300']))+(allowed('user-entry-review')?approval():'')+workLinks('People & payroll',[['sub-users-workspace','Sub-users'],['payroll-overview','Payroll overview'],['payroll-employees','Employees']]);
 case 'Operation':return directory('Operating accounts',branches(['1000','1100','1300','1400','1500','2000','2300','4000','5000','5100','5400']))+(allowed('transactions-recurring')?obligations():'');
 case 'Compliance':return directory('Tax, statutory & control accounts',[...branches(['2100','5200']),'system'])+workLinks('Closing & compliance',[['period-review','Period closing'],['tax-overview','Tax & SSO'],['transactions-voided','Audit log']]);
 case 'Documents':return recentDocuments()+workLinks('Documents & reports',[['document-editor105','Document editor'],['report-pl','Profit & loss'],['report-bs','Balance sheet']])+(allowed('transactions-all')?journal():'');
 }
 return '';
}
function detailedOverview(){
 const chartReady=allowed('sec-chart-accounts')&&getModel().entries.length;
 const income=amount('income'),expense=amount('expense');
 const overviewCards=chartReady?`<section class="overview-summary"><header><h2>Monthly activity</h2><small>${esc(labelMonth(state.month))} · ${esc(state.currency)}</small></header><div class="overview-metrics">${['revenue','otherIncome','cogs','operating','support'].map(metric).join('')}</div><footer class="overview-result"><span>Net income for ${esc(labelMonth(state.month))}</span><strong>${esc(money(income==null||expense==null?null:income-expense))}</strong></footer></section>`:'';
 return overviewCards+directory('Explore your accounts',Object.keys(classes))+`<div class="dash-bottom112">${allowed('transactions-all')?journal():''}${allowed('transactions-recurring')?obligations():''}</div>`;
}
function welcome(business,first,filters){
 const quick=[['journal','Open journal','doc'],['Overview','View overview','bank'],['Graphs','Compare graphs','revenue']];
 const links=quick.filter(([k])=>k==='Overview'||(k==='Graphs'?allowed('sec-chart-accounts'):allowed(k))).map(([target,label,mark])=>
  `<button type="button" ${target==='journal'?'data-go112':'data-dash-open'}="${target}">${icon(mark)} ${esc(label)}</button>`).join('');
 const financial=allowed('sec-chart-accounts')&&model.entries.length;
 const current=allowed('transactions-recurring')&&upcoming().find(row=>row.nextDate>=appLocalDate());
 const focus=current?`<button type="button" class="welcome-focus" data-go112="transactions-recurring">${icon('calendar')} <span>Next on the calendar</span> <strong>${esc(current.memo||'Scheduled entry')}</strong> <time>${date(current.nextDate)}</time></button>`:'';
 return `<section class="dash-hero112 welcome-cover">
  <img class="welcome-photo" src="assets/dashboard/vientiane-terrace.webp" width="1485" height="1059" alt="Lantern-lit garden terrace overlooking Patuxai at dusk">
  <div class="welcome-intro"><small>${esc(business)}</small><h1>${first?'Welcome back,':'Welcome to'} <span>${esc(first||business)}</span></h1>
  <p>${esc(formatAppDate(appLocalDate()))}</p><nav class="welcome-actions" aria-label="Workspace shortcuts">${links}</nav></div></section>
  ${financial?`<section class="welcome-glance"><div><h2>Month at a glance</h2>${filters}</div><dl>${[['income','Income'],['expense','Expenses']].map(([id,label])=>`<div><dt>${label}</dt><dd>${esc(money(amount(id)))}</dd></div>`).join('')}</dl></section>`:''}${focus}`;
}
const graphs=window.createLedgerGraphs({owner,allowed,state,money,esc,valueFor,flowAccount,groups,render,model:getModel});
function selectDashboardTab(tab){
 if(!tabs.includes(tab)||tab==='Graphs'&&!allowed('sec-chart-accounts'))return;
 state.tab=tab;render();window.saveLocation69?.();if(window.startup14257?.onDemand?.())void window.startup14257.activate();
 if(tab==='Documents')void readDocumentIndex();
 if(tab==='Graphs')void graphs.prepareRange();
}
let dirty477=false,frame477=null;
function requestRefresh477(){
 dirty477=true;if(frame477!==null||document.hidden||!host.classList.contains('active')||window.workspaceViews14364?.preparing)return;
 frame477=requestAnimationFrame(()=>{frame477=null;if(dirty477&&!document.hidden&&host.classList.contains('active')&&!host.hasAttribute('data-area-loading')&&!window.workspaceViews14364?.preparing)render();});
}
function render(){
 dirty477=false;const actor=owner();if(state.owner!==actor){documents=null;documentRequest++;state.tab='Home';state.month=monthNow();state.currency='LAK';state.owner=actor;graphs.reset()}
 model=overview();
 try{
  state.mappings=Object.fromEntries(Object.keys(groups).map(k=>[k,rowsFor(k).filter(r=>r.posting).map(r=>String(r.a.id||r.a.code))]));
  if(state.tab==='Graphs'&&!allowed('sec-chart-accounts'))state.tab='Home';
  const signed=allowed('dashboard'),current=state.tab;
  const first=signed?String(liveProfile.full_name||'').trim().split(/\s+/)[0]:'';
  const business=signed&&BusinessSettings.current.companyName||'Oon Jai Marketplace';
  const heading=current==='Home'?(first?'Welcome back, '+first:'Welcome to '+business):current==='Operation'?'Operations':current;
  const currencyList=[...new Set(['LAK','USD','THB',...model.entries.filter(r=>r.posting).map(r=>r.a.currency),...(typeof CurrencyStore==='undefined'?[]:CurrencyStore.currencies.map(c=>c.code))])].filter(c=>c&&c!=='NA'&&c!=='__PARENT__');
  const filters=`<div class="dash-hero-controls112"><label>${icon('calendar')} Month <input type="month" data-month112 value="${esc(state.month)}"></label><label>Currency <select data-currency112>${currencyList.map(c=>`<option value="${esc(c)}" ${state.currency===c?'selected':''}>${esc(c)}</option>`).join('')}</select></label></div>`;
  host.innerHTML=`<div class="dash-shell112" data-dash-view="${esc(current)}"><nav class="dash-tabs112" role="tablist" aria-label="Overview views">${tabs.filter(t=>t!=='Graphs'||allowed('sec-chart-accounts')).map(t=>`<button role="tab" data-tab112="${t}" aria-selected="${t===current}" type="button">${t==='Operation'?'Operations':t}</button>`).join('')}</nav>
  <div class="dash-content112">${current==='Home'&&signed?welcome(business,first,filters):`<section class="dash-hero112"><div class="dash-hero-copy112"><small>${esc(business)}</small><h1>${esc(heading)}</h1><p>${current==='Home'?esc(formatAppDate(appLocalDate())):current==='Graphs'?'Account comparisons':esc(labelMonth(state.month))+' accounting overview'}</p></div>
  ${filters}</section>
  ${signed?(current==='Overview'?detailedOverview():current==='Graphs'?graphs.view(model):secondary()):'<p class="dash-empty112">Sign in to see your overview.</p>'}`}</div></div>`;
  graphs.mount(host,current==='Graphs'&&signed);
  host.style.setProperty('--dash-zoom112',String(state.zoom));document.body.classList.toggle('dash-active112',host.classList.contains('active'));window.updateDashboardDock112?.();
 }finally{model=null}
}
let presentationRequest=0;
function applyPresentation(on){document.body.classList.toggle('dash-present112',on);document.body.classList.toggle('workspace-full1439',on);document.getElementById('document-editor105')?.classList.remove('expanded108');updateDock()}
async function presentation(on){
 state.present=on;const request=++presentationRequest;
 // Commit the desktop rail and workspace together, before the native viewport resize.
 const coordinated=matchMedia('(min-width:641px)').matches;
 if(coordinated){document.body.classList.add('workspace-switch14327');applyPresentation(on)}
 try{if(on&&!document.fullscreenElement)await document.documentElement.requestFullscreen?.();else if(!on&&document.fullscreenElement)await document.exitFullscreen?.()}catch{/* Workspace mode remains available when browser fullscreen is unavailable. */}
 if(request!==presentationRequest)return;
 if(!coordinated)applyPresentation(state.present);
 requestAnimationFrame(()=>requestAnimationFrame(()=>{if(request===presentationRequest)document.body.classList.remove('workspace-switch14327')}));
}

window.workspaceFullscreen1440={toggle:()=>presentation(!state.present),set:presentation};
function updateDock(){
 const dock=byId('workspaceTools108');if(!dock)return;
 const active=host.classList.contains('active');document.body.classList.toggle('dash-active112',active);
 const editor=byId('docExpandDock112');
 if(editor){editor.hidden=true;const expanded=!!byId('document-editor105')?.classList.contains('expanded108');editor.setAttribute('aria-pressed',String(expanded));editor.title=expanded?'Retract Document Editor':'Expand Document Editor';editor.setAttribute('aria-label',editor.title);}
 for(const id of ['dashZoomOut112','dashZoomIn112']){const b=byId(id);if(b)b.hidden=!active;}
 if(owner()!=='guest')dock.hidden=false;
}
window.updateDashboardDock112=updateDock;
function addDock(){const dock=byId('workspaceTools108');if(!dock||byId('docExpandDock112'))return;const editor=document.createElement('button');editor.type='button';editor.id='docExpandDock112';editor.innerHTML=icon('expand');editor.onclick=()=>{byId('document-editor105')?.classList.toggle('expanded108');window.syncDocumentExpand112?.(byId('document-editor105')?.classList.contains('expanded108'))};dock.append(editor);updateDock()}
function zoom(delta){state.zoom=Math.max(.75,Math.min(1.5,Math.round((state.zoom+delta)*10)/10));
  host.style.setProperty('--dash-zoom112',String(state.zoom));const out=byId('dashZoomLabel112');if(out)out.textContent=Math.round(state.zoom*100)+'%'}
function profileDock(){const dock=byId('workspaceTools108');if(!dock||byId('dashProfile112'))return;const button=document.createElement('button');button.id='dashProfile112';button.type='button';button.title='Account profile';button.setAttribute('aria-label','Account profile');button.innerHTML='<span>OJ</span>';button.onclick=()=>{const menu=byId('headerAccountDropdown');if(menu){menu.hidden=!menu.hidden;button.setAttribute('aria-expanded',String(!menu.hidden));if(!menu.hidden){const b=(window.desktopScale14320?.rect(button)||button.getBoundingClientRect());menu.style.position='fixed';menu.style.left='auto';menu.style.right=((window.desktopScale14320?.width||innerWidth)-b.right)+'px';menu.style.bottom=((window.desktopScale14320?.height||innerHeight)-b.top+8)+'px';menu.style.top='auto';menu.style.zIndex='3000'}}else byId('headerAccountTrigger')?.click()};dock.append(button);const existingMenu=byId('headerAccountDropdown');if(existingMenu)document.body.append(existingMenu);function identity(){const avatar=byId('headerAccountInitials');const html=avatar?.innerHTML||'<span>OJ</span>',hidden=owner()==='guest',title=(typeof liveProfile!=='undefined'&&liveProfile?.full_name)||'Account profile';if(button.innerHTML!==html)button.innerHTML=html;if(button.hidden!==hidden)button.hidden=hidden;if(button.title!==title)button.title=title}identity();const avatar=byId('headerAccountInitials');if(avatar)new MutationObserver(identity).observe(avatar,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['src']});window.addEventListener('account-access477',identity);window.addEventListener('page113',identity)}
window.syncDocumentExpand112=()=>updateDock();
function refresh(){if(!host.classList.contains('active'))return;render()}
function install(){profileDock();addDock();render();new MutationObserver(updateDock).observe(host,{attributes:true,attributeFilter:['class']});document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&state.present)presentation(false)});host.addEventListener('click',e=>{const shortcut=e.target.closest('[data-dash-open]');if(shortcut)return selectDashboardTab(shortcut.dataset.dashOpen);if(e.target.closest('[data-doc-list]')&&allowed('document-editor105')&&admin82())return openDocumentEditor105({list:true});const t=e.target.closest('[data-tab112],[data-go112],[data-map112]');if(!t)return;if(t.dataset.tab112){selectDashboardTab(t.dataset.tab112)}else if(t.dataset.map112)accountDetails(t.dataset.map112);else if(t.dataset.go112)navigate(t.dataset.go112)});host.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('tr[data-go112]')){e.preventDefault();navigate(e.target.dataset.go112)}});host.addEventListener('change',e=>{if(e.target.matches('[data-month112]')){state.month=e.target.value||monthNow();const selected=state.month,actor=owner();render();if(state.tab==='Graphs'){void graphs.prepareRange();return;}window.yearWindow14333?.ensure(selected,selected).then(()=>{if(owner()===actor&&state.month===selected)refresh()}).catch(error=>showCenterStatus(error.message,true))}if(e.target.matches('[data-currency112]')){state.currency=e.target.value;render()}});const previous=window.switchTab;if(typeof previous==='function')window.switchTab=function(id,...rest){const r=previous.call(this,id,...rest);if(id==='dashboard'&&(dirty477||state.owner!==owner()||!window.workspaceViews14364?.reuseView(id))){render();addDock()}else updateDock();return r};document.addEventListener('keydown',e=>{if(e.key==='Escape'&&state.present)presentation(false);if(e.key==='Escape'&&byId('document-editor105')?.classList.contains('expanded108')){byId('document-editor105').classList.remove('expanded108');updateDock()}});for(const name of ['workspace-data477','local-work14333','companysettings14320','account-access477'])window.addEventListener(name,requestRefresh477);window.addEventListener('workspace-opened421',()=>{if(dirty477)requestRefresh477();});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&dirty477)requestRefresh477();});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
window.dashboardWarm112={tabs,render,amount,linesFor,state,restoreTab:tab=>{if(tabs.includes(tab)&&(tab!=='Graphs'||allowed('sec-chart-accounts'))){if(state.owner!==owner())render();state.tab=tab;render();}},mapDialog:accountDetails};
})();

;
/* scripts/header-icons-v112.js */
/* Navigation owns icon identity. Banners reuse its icon; section icons are retired. */
(()=>{'use strict';
function decorate(){
 document.querySelectorAll('#appSidebar .nav-category').forEach(nav=>{const head=nav.querySelector('.nav-header');if(!head)return;let mark=head.querySelector('.nav-icon113');if(!mark){mark=document.createElement('span');mark.className='nav-icon113';head.prepend(mark)}const icon=window.shell113?.svg(nav.dataset.module||nav.id.replace('nav-module-',''))||'';if(mark.innerHTML!==icon)mark.innerHTML=icon;head.querySelectorAll('.nav-icon100').forEach(n=>n.remove())});
 const panel=document.querySelector('.tab-content.active');if(!panel)return;
 const module=window.shell113?.area(panel)||panel.dataset.module;
 const icon=window.shell113?.svg(module)||'';
 for(const heading of panel.querySelectorAll('.area-banner113 h1,.area-banner113 h2,.dash-hero112 h1,.dash-hero112 h2')){
  let mark=heading.querySelector('.banner-icon113');if(!mark){mark=document.createElement('span');mark.className='banner-icon113';mark.setAttribute('aria-hidden','true');heading.prepend(mark)}
  if(mark.innerHTML!==icon)mark.innerHTML=icon;
 }
}
window.headerIcons112={decorate};
window.addEventListener('presentation-ready113',decorate);window.addEventListener('page113',decorate);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',decorate,{once:true});else decorate();
})();
;

;
/* scripts/keyboard-picking-v112.js */
/* Keyboard submission and quick replacement of previously chosen datalist values. */
(function(){'use strict';
document.addEventListener('dblclick',event=>{const input=event.target.closest?.('input[list]');if(!input||input.disabled||input.readOnly)return;input.focus();input.select();try{input.showPicker?.()}catch{}},true);
document.addEventListener('keydown',event=>{if(event.isComposing)return;const target=event.target;if(event.key==='Enter'&&target.closest?.('#loginForm')&&target.matches('input:not([type=button]):not([type=submit]),select')){const form=target.closest('form');if(form&&!form.querySelector('[type=submit]')?.disabled){event.preventDefault();form.requestSubmit()}return}if(event.key==='Escape'){document.querySelectorAll('.row-menu99[open]').forEach(n=>n.open=false);const menu=document.getElementById('headerAccountDropdown');if(menu&&!menu.hidden)menu.hidden=true;const overlay=target.closest?.('.im-edit-overlay112');if(overlay){event.preventDefault();const cancel=overlay.querySelector('[data-im-action=cancel]');cancel?.click()}}},true);
})();

;
/* scripts/shell-v113.js */
/* v113: one page hierarchy, saved presentation settings, contextual header artwork. */
(function(){'use strict';
const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const areas={dashboard:['Dashboard','See the whole picture. Take the next good step.','A clear view of the work we share.'],transactions:['Transactions','Count with care. Record with purpose.','Journal, review and period closing.'],accounts:['Accounts','A balanced record supports a sound decision.','Your ledger, balances and account structure.'],'sub-users':['Sub-users','Shared responsibility begins with clear records.','Assigned funds and accountable teamwork.'],hr:['Human Resources','Care for the people behind the work.','People, attendance and shared commitments.'],payroll:['Payroll','Careful preparation. Fair recognition.','Salary calculations and payment history.'],reports:['Reports','Understand the story behind the numbers.','Review performance and make informed decisions.'],'tax-sso':['Tax & Social Security','Prepare carefully. Meet each commitment.','Tax records, contributions and payments.'],settings:['Settings','A thoughtful setup makes everyday work easier.','Company preferences, access and recovery.'],documents:['Document Editor','Give each idea a clear place on the page.','Create and maintain company documents.']};
const palettes={Ivory:'#fffaf1',Sand:'#eddfc5',White:'#ffffff',Sage:'#e4ecdf',Gold:'#ecce88'};
let loadGeneration=0,editRevision=0,stateClient=null;const state={owner:null,rows:Object.create(null),loaded:false,error:'',busy:false};
const active=()=>$('.tab-content.active');const admin=()=>typeof liveProfile!=='undefined'&&liveProfile?.role==='admin';
function area(node=active()){const id=node?.id||'';if(id==='hr-calendar')return'local-events';if(id==='document-editor105')return'documents';if(id.startsWith('hr-')||id==='payroll-employees')return'hr';if(node?.dataset.module==='accounts')return'accounts';if(id.startsWith('report-'))return'reports';if(id.startsWith('settings-'))return'settings';if(id.startsWith('menu-'))return'menu';if(id.startsWith('inv-'))return'inventory';if(id.includes('sub-user'))return'sub-users';if(id==='trial-balance'||id==='account-balances'||id==='accounts-modular-container')return'accounts';return node?.dataset.module||'transactions'}
async function load(force=false){const owner=typeof liveProfile!=='undefined'?liveProfile?.id:null,client=typeof ojmDb==='undefined'?null:ojmDb;if(!owner||!client)return;const same=state.owner===owner&&stateClient===client;if(same&&(state.busy||state.loaded&&!force))return;const generation=++loadGeneration,revision=editRevision;state.busy=true;if(!same){state.rows=Object.create(null);state.photo='';state.loaded=false;state.error=''}state.owner=owner;stateClient=client;const current=()=>liveProfile?.id===owner&&ojmDb===client&&generation===loadGeneration;try{const r=await client.from('presentation_settings113').select('*');if(!current())return;if(r.error)throw r.error;if(revision!==editRevision)return;state.rows=Object.fromEntries((r.data||[]).map(x=>[x.area,x.data]));state.loaded=true;state.error='';client.rpc('employee_photo113',{p_user:owner}).then(photo=>{if(current()&&!photo.error){state.photo=photo.data||'';window.updateHeaderProfile104?.()}}).catch(()=>{});window.dispatchEvent(new Event('presentation-ready113'));sync()}catch(e){if(current())state.error=e.message}finally{if(generation===loadGeneration)state.busy=false}}
async function save(key,data){return saveMany({[key]:data})}
async function saveMany(rows){if(!admin())throw Error('Administrator access required.');const owner=liveProfile.id,client=ojmDb,saved=structuredClone(rows);const r=await client.from('presentation_settings113').upsert(Object.entries(saved).map(([area,data])=>({area,data,updated_by:owner,updated_at:new Date().toISOString()})));if(liveProfile?.id!==owner||ojmDb!==client)throw Error('Account changed while saving appearance.');if(r.error)throw Error('Could not save appearance. '+r.error.message);if(saved.brand){const confirmed=await client.from('presentation_settings113').select('data').eq('area','brand').maybeSingle();if(liveProfile?.id!==owner||ojmDb!==client)throw Error('Account changed while saving appearance.');if(confirmed.error||!confirmed.data||JSON.stringify(confirmed.data.data?.image||'')!==JSON.stringify(saved.brand.image||''))throw Error('Company logo save could not be confirmed. Retry while connected.');}editRevision++;Object.assign(state.rows,saved);sync();window.dispatchEvent(new Event('presentation-ready113'));}

function iconPath(key){return ({'local-events':'M4 4h16v18H4z M8 2v5 M16 2v5 M4 9h16 M8 13h2 M14 13h2 M8 17h2',pos:'M2 3h3l3 13h11l3-9H6 M9 20h.01 M18 20h.01',transactions:'M5 3h14v18H5z M8 7h8 M8 11h8 M8 15h5',accounts:'M3 9h18 M5 9v10 M10 9v10 M15 9v10 M20 9v10 M2 21h20 M3 6l9-4 9 4',hr:'M8 9a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M1 21v-3a7 7 0 0 1 14 0v3 M17 4a4 4 0 0 1 0 8 M18 15a5 5 0 0 1 5 5',payroll:'M3 5h18v14H3z M3 9h18 M7 15h4',reports:'M3 2v20h19 M7 18v-7 M12 18V6 M17 18v-10',inventory:'M3 7l9-4 9 4v11l-9 4-9-4z M3 7l9 5 9-5 M12 12v10',menu:'M5 2v8h6V2 M8 2v20 M19 2c-4 3-4 7-4 11h4v9V2',settings:'M4 7h16 M4 17h16 M8 3v8 M16 13v8',documents:'M5 2h9l5 5v15H5z M14 2v5h5 M8 12h8 M8 16h8','sub-users':'M8 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M2 22v-3a6 6 0 0 1 12 0v3 M17 7h5 M17 12h5 M17 17h5','tax-sso':'M12 2L3 6v6c0 5 5 8 9 10 4-2 9-5 9-10V6z M7 12l3 3 7-7',dashboard:'M3 11l9-9 9 9 M5 10v12h14V10 M10 22v-7h4v7'})[key]||'M4 4h16v16H4z'}
function svg(key){return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${iconPath(key)}"/></svg>`}
function addSettings(id,label){const nav=$('#nav-module-settings .nav-links');if(!document.getElementById(id)){const b=document.createElement('button');b.type='button';b.className='tab-btn';b.textContent=label;b.setAttribute('onclick',`switchTab('${id}')`);nav?.append(b);const section=document.createElement('div');section.id=id;section.dataset.module='settings';section.className='tab-content';$('#settings-system')?.parentElement.append(section);const tree=typeof APP_PERMISSION_TREE!=='undefined'?APP_PERMISSION_TREE.find(x=>x.id==='settings'):null;tree?.children.push([id,label])}}
function currentTabId(node,key){if(key==='accounts'&&node?.id==='accounts-modular-container')return (document.querySelector('#nav-module-accounts .tab-btn.active')?.getAttribute('onclick')||'').match(/scrollToAccountModule\(['"]([^'"]+)['"]\)/)?.[1]||node.id;return node?.id||''}
function tabLabel14311(button){if(!button)return '';const copy=button.cloneNode(true);copy.querySelectorAll('.nav-count14311,.submission-count-badge').forEach(n=>n.remove());return copy.textContent.trim().replace(/\s+/g,' ')}
function tabName(node,key){const id=currentTabId(node,key),nav=document.querySelector('#nav-module-'+key);const button=[...(nav?.querySelectorAll('.tab-btn')||[])].find(b=>(b.getAttribute('onclick')||'').match(/(?:switchTab|scrollToAccountModule)\(['"]([^'"]+)['"]\)/)?.[1]===id);return tabLabel14311(button)||areas[key]?.[0]||id}
function tabChoices(key){if(key==='dashboard')return (window.dashboardWarm112?.tabs||[]).map(x=>['dashboard-'+x.toLowerCase(),x]);const nav=document.querySelector('#nav-module-'+key);const seen=new Set();return [...(nav?.querySelectorAll('.tab-btn')||[])].map(b=>{const id=(b.getAttribute('onclick')||'').match(/(?:switchTab|scrollToAccountModule)\(['"]([^'"]+)['"]\)/)?.[1];if(!id||seen.has(id))return null;seen.add(id);return [id,tabLabel14311(b)]}).filter(Boolean)}
// Share one optimized image across every area.
function defaultPhoto(){return 'assets/banners/transactions.webp'}
function form(){const host=$('#settings-appearance113');if(!host||host.dataset.ready113)return;host.dataset.ready113='1';host.innerHTML=`<section class="panel113"><header><h2>Banner</h2></header><p>The Transactions image is shared across the website. Drag the preview to adjust its position in this area.</p><form id="appearanceForm113"><div class="form113"><label>Main area<select name="area">${Object.entries(areas).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('')}</select></label><label>Tab<select name="tab"></select></label><label>Horizontal position<input name="position" type="range" min="0" max="100" value="70"></label><label>Vertical position<input name="positionY14229" type="range" min="0" max="100" value="50"></label></div><div class="banner-preview113" role="img" aria-label="Banner preview. Drag vertically to reposition the image." style="touch-action:none;cursor:grab"></div><footer><button type="button" data-center14229>Center image</button><button type="button" data-default113>Use default</button><button type="submit" class="primary113">Save banner</button></footer><p role="status"></p></form></section>`;const f=$('#appearanceForm113'),status=f.querySelector('[role=status]'),p=f.querySelector('.banner-preview113');let selectedImage='',imageSize=null,previewSource='',imageToken=0;const selectedKey=()=>f.elements.tab.value?f.elements.area.value+':'+f.elements.tab.value:f.elements.area.value;
 const fillTabs=()=>{f.elements.tab.innerHTML='<option value="">All tabs in this main area</option>'+tabChoices(f.elements.area.value).map(([id,label])=>`<option value="${esc(id)}">${esc(label)}</option>`).join('')};
 const preview=()=>{const src=defaultPhoto();p.style.backgroundImage=`url("${src}")`;p.style.backgroundSize='cover';p.style.backgroundPosition=`${f.elements.position.value}% ${f.elements.positionY14229.value}%`;if(src!==previewSource){previewSource=src;imageSize=null;const token=++imageToken;const im=new Image();im.onload=()=>{if(token===imageToken)imageSize={w:im.naturalWidth,h:im.naturalHeight}};im.src=src;}};
 const paint=()=>{const d=state.rows[selectedKey()]||{},fallback=state.rows[f.elements.area.value]||{};selectedImage=d.image??fallback.image??'';f.elements.position.value=d.position??fallback.position??70;f.elements.positionY14229.value=d.positionY14229??fallback.positionY14229??50;preview()};
 f.elements.area.onchange=()=>{fillTabs();paint()};f.elements.tab.onchange=paint;f.elements.position.oninput=preview;f.elements.positionY14229.oninput=preview;
 p.onpointerdown=e=>{if(!imageSize)return;e.preventDefault();const box=p.getBoundingClientRect(),scale=Math.max(box.width/imageSize.w,box.height/imageSize.h),overflow=scale*imageSize.h-box.height,start=e.clientY,startY=Number(f.elements.positionY14229.value);p.setPointerCapture(e.pointerId);p.style.cursor='grabbing';p.onpointermove=ev=>{if(overflow>1){f.elements.positionY14229.value=Math.max(0,Math.min(100,startY-(ev.clientY-start)/overflow*100));preview()}else status.textContent='The full image height is already visible. A taller image allows vertical movement.'};const stop=()=>{p.onpointermove=null;p.onpointerup=null;p.onpointercancel=null;p.style.cursor='grab'};p.onpointerup=stop;p.onpointercancel=stop;};
 f.querySelector('[data-center14229]').onclick=()=>{f.elements.position.value=50;f.elements.positionY14229.value=50;preview()};f.querySelector('[data-default113]').onclick=()=>{selectedImage='';f.elements.position.value=70;f.elements.positionY14229.value=50;preview()};
 f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('[type=submit]');b.disabled=true;try{window.status118?.pending('Saving banner…');const key=selectedKey(),data={...(state.rows[key]||{}),image:'',position:Number(f.elements.position.value),positionY14229:Number(f.elements.positionY14229.value)};await saveMany({[key]:data});status.textContent='Banner saved for the company.';showCenterStatus('Banner saved.')}catch(e){status.textContent=e.message;showCenterStatus(e.message,true)}finally{b.disabled=false}};fillTabs();paint();window.addEventListener('presentation-ready113',()=>{if(!f.contains(document.activeElement))paint()});if(!state.loaded)load().then(paint)}
async function resize(file){if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>10*1024*1024)throw Error('Choose a PNG, JPEG or WebP under 10 MB.');const img=await createImageBitmap(file),c=document.createElement('canvas'),scale=Math.min(1,1600/img.width,900/img.height);c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close();return c.toDataURL('image/webp',.82)}
function logo(){const brand=$('.sidebar-brand'),image=$('#companyLogo101');if(!brand)return;let tile=$('.logo-tile113');if(!tile){tile=document.createElement('button');tile.type='button';tile.className='logo-tile113';tile.title='Company profile';tile.setAttribute('aria-label','View company profile');brand.prepend(tile);tile.onclick=()=>window.openCompanyProfile();}if(image&&image.parentElement!==tile)tile.append(image);if(!image||image.hidden){if(!tile.querySelector('span')){const text=document.createElement('span');text.textContent='OJ';tile.append(text)}}else tile.querySelector('span')?.remove();if(image&&state.rows.brand&&'image' in state.rows.brand){const src=state.rows.brand.image||'';if(image.getAttribute('src')!==src){image.src=src;image.hidden=!src}try{localStorage.setItem('ojm_company_logo101',src)}catch{}const preview=$('#logoPreview101');if(preview){preview.hidden=!src;if(preview.getAttribute('src')!==src)preview.src=src}}const color=palettes[state.rows.brand?.background]||palettes.Ivory;if(tile.dataset.background113!==color){tile.dataset.background113=color;tile.style.backgroundColor=color;}const sidebar=brand.closest('#appSidebar');if(sidebar&&sidebar.style.getPropertyValue('--profile-background469')!==color)sidebar.style.setProperty('--profile-background469',color);tile.disabled=!(typeof liveProfile!=='undefined'&&liveProfile);brand.querySelector('.brand-monogram108')?.remove()}
function paintBanner(node,key,tabId){const d={...(state.rows[key]||{}),...(state.rows[key+':'+tabId]||{})};node.style.backgroundImage=`linear-gradient(90deg,#fcf5e9f5 0%,#fcf5e9d9 38%,#fcf5e94a 75%,transparent 100%),url("${defaultPhoto()}")`;node.style.backgroundPosition=`center,${d.position??70}% ${d.positionY14229??50}%`;}
function decorateBanner(node,key){let b=node.querySelector('.area-banner113');if(b&&b.parentElement!==node)node.prepend(b);node.querySelectorAll('.area-banner113').forEach(other=>{if(other!==b)other.remove()});if(!b){b=document.createElement('section');b.className='area-banner113';b.innerHTML='<div class="banner-copy113"><h1></h1><p></p></div><div class="banner-art113" aria-hidden="true"></div>';node.prepend(b)}const values=areas[key]||areas.transactions,tabId=currentTabId(node,key),override=state.rows[key+':'+tabId]||{},base=state.rows[key]||{},d={...base,...override},signature=JSON.stringify([key,tabId,d]);if(b.dataset.signature===signature)return;b.dataset.signature=signature;b.dataset.module=key;b.querySelector('h1').innerHTML=`<span class="banner-icon113">${svg(key)}</span><span>${esc(tabName(node,key))}</span>`;b.querySelector('p').textContent=values[2];b.querySelectorAll('blockquote').forEach(q=>q.remove());b.querySelector('.banner-art113').innerHTML=svg(key);paintBanner(b,key,tabId);b.querySelector('.banner-art113').hidden=!!d.image;}
function sync(){if(window.workspaceViews14364?.rendering)return;const root=active();if(!root)return;const key=area(root);root.style.setProperty('padding',key==='dashboard'||window.settingsStack143176?.enabled()&&root.hasAttribute('data-settings-stack-panel143176')?'0':document.documentElement.dataset.device132==='desktop'?'0 0 14px 16px':innerWidth>640?'0 16px 14px':'14px 16px','important');if(key==='documents'){const sh=$('#categoryTabShell'),tabs=$('#categoryTabs');if(sh)sh.hidden=false;if(tabs&&!tabs.querySelector('[data-doc-nav113]'))tabs.innerHTML='<button type="button" class="category-tab active" data-doc-nav113>Document Editor</button>'}const tabShell=$('#categoryTabShell'),tabList=$('#categoryTabs');if(tabShell?.hidden&&!['dashboard','sub-users','pos'].includes(key)){tabShell.hidden=false;const nav=$('#nav-module-'+key+' .nav-links');if(nav&&tabList){tabList.replaceChildren();[...nav.querySelectorAll('button')].filter(b=>!b.hidden).forEach(b=>{const copy=b.cloneNode(true);copy.className='category-tab';copy.hidden=false;tabList.append(copy)})}}document.body.dataset.area113=key;root.dataset.module113=key;form();logo();const oldHeader=$('#transactionsHeading98');const notices=$('#headerNotices104');if(notices&&notices.parentElement===oldHeader)document.body.append(notices);root.querySelectorAll('.im-title104').forEach(main=>{main.classList.add('redundant113');const error=main.querySelector('.im-error104');if(error)main.after(error)});if(key==='documents'||key==='pos')root.querySelector('.area-banner113')?.remove();else if(key!=='dashboard')decorateBanner(root,key);else{const b=$('.dash-hero112'),dashboardTab=$('#dashboard [data-tab112][aria-selected=true]')?.dataset.tab112?.toLowerCase()||'home',d={...(state.rows.dashboard||{}),...(state.rows['dashboard:dashboard-'+dashboardTab]||{})};if(b&&!b.classList.contains('welcome-cover')){const sig=JSON.stringify([dashboardTab,d]);if(b.dataset.saved113!==sig){b.dataset.saved113=sig;b.style.backgroundImage=`url("${defaultPhoto()}")`;b.style.backgroundPosition=`${d.position??70}% ${d.positionY14229??50}%`;b.querySelectorAll('blockquote,.dash-quote113').forEach(q=>q.remove());}}}const profile=$('#topHeaderProfile104');if(profile&&profile.parentElement!==$('#appSidebar'))$('#appSidebar').append(profile);$('.sidebar-quote108')?.remove();if(profile&&profile.nextElementSibling)profile.parentElement.append(profile);
root.querySelectorAll(':scope>.settings-page-heading').forEach(h=>{const next=h.nextElementSibling;if(next?.matches('form.settings-section-card')){next.prepend(h);next.classList.add('settings-unified113')}else h.classList.add('panel113')});
root.querySelectorAll('.im-menu-collection113 details').forEach(d=>{if(d.dataset.toggle113)return;d.dataset.toggle113='1';d.addEventListener('toggle',()=>{if(d.open)d.parentElement.querySelectorAll('details').forEach(other=>{if(other!==d)other.open=false})})});
const sub=$('.sub-user-tabs-shell'),shell=$('#categoryTabShell');if(sub&&shell&&sub.parentElement!==shell.parentElement)shell.after(sub);if(sub)sub.hidden=key!=='sub-users';
const heading=root.querySelector('.v49-desktop-user-heading');if(heading&&typeof Work82!=='undefined'){const text=heading.querySelector('h2')?.dataset.iconTitle113||heading.querySelector('h2')?.textContent||'';const name=text.replace(/[’']s? Account$/,'').trim().toLowerCase();const matches=Work82.employees.filter(r=>(r.data?.name||'').trim().toLowerCase()===name);if(matches.length===1){const data=matches[0].data;if(/^data:image\/(png|jpeg|webp);base64,/.test(data.photoData||'')){let img=heading.querySelector('.user-photo113');if(!img){img=document.createElement('img');img.className='user-photo113';heading.append(img)}if(img.getAttribute('src')!==data.photoData)img.src=data.photoData;img.alt=data.name}}}
}
function ready(){document.addEventListener('change',async e=>{if(e.target.id!=='companyLogoUpload101'||!admin())return;const file=e.target.files[0],owner=liveProfile.id,client=ojmDb;if(!file)return;try{const data=await resize(file);if(liveProfile?.id!==owner||ojmDb!==client)return;await save('brand',{...(state.rows.brand||{}),image:data});showCenterStatus('Company logo saved to the database.')}catch(error){showCenterStatus(error.message,true)}});document.addEventListener('click',async e=>{if(e.target.id==='removeLogo101'&&admin()){try{await save('brand',{...(state.rows.brand||{}),image:''})}catch(error){showCenterStatus(error.message,true)}}});addSettings('settings-appearance113','Banner');addSettings('settings-backup113','Accounting Archive');addSettings('settings-recovery113','Recovery Settings');document.body.classList.add('shell113');sync();load();let queued=false;new MutationObserver(rs=>{if(queued||!rs.some(r=>r.type==='childList'&&[...r.addedNodes].some(n=>n.nodeType===1)||r.type==='attributes'&&r.target.classList?.contains('tab-content')))return;queued=true;requestAnimationFrame(()=>{queued=false;sync()})}).observe($('.main-content-area')||document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});const sw=window.switchTab;window.switchTab=function(id,...args){const result=sw.call(this,id,...args);sync();load();window.dispatchEvent(new CustomEvent('page113',{detail:id}));const scroll=$('.workspace-scroll');if(scroll)scroll.scrollTop=0;return result};const beforeAccount=window.scrollToAccountModule;if(typeof beforeAccount==='function')window.scrollToAccountModule=function(...args){const result=beforeAccount.apply(this,args);sync();window.workspaceConsistency14343?.layout();return result};window.addEventListener('focus',()=>load());}
window.shell113={paintBanner,addSettings,areas,area,state,save,saveMany,load,svg,esc,resize,sync,admin};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();

;
/* scripts/access-v113.js */
/* Company access matrix. Server policies remain authoritative. */
(function(){'use strict';
const actions=['view','edit','export','approve','post','void'];
const labels={view:'View',edit:'Edit',export:'Export / Print',approve:'Approve',post:'Post',void:'Void'};
const adminOnly=new Set(['transactions-closing14325','settings-maintenance14324','transactions-budget14313','local-events','local-events-account','settings-users','settings-system','settings-backup113','settings-recovery113','settings-appearance113','settings-organization14229','settings-data14231']);
const esc=v=>window.shell113.esc(v);let editing={};
function permission(){return typeof livePermission==='undefined'?null:livePermission}
function can(target,action='view'){if(target==='report-open-gl'||target==='report-open-tb')target=target.replace('open-','');if(window.permissions1441?.verified===false)return false;if(typeof liveProfile==='undefined'||!liveProfile||liveProfile.status&&liveProfile.status!=='active')return false;if(liveProfile.role==='admin')return true;if(adminOnly.has(target))return false;const p=permission();if(p&&Object.hasOwn(p,'module_actions113')&&p.module_actions113!==null){const row=p.module_actions113?.[target];if(!Array.isArray(row))return false;return row.includes('view')&&(action==='view'||row.includes(action))}if(target==='sub-users-home14229')return false;if(action==='view')return legacy(target);return legacy(target)&&Boolean(({edit:p?.can_manage_data,export:p?.can_export,approve:p?.can_approve,post:p?.can_post_directly,void:p?.can_void})[action])}
const legacy=window.canAccessAppTarget;
function eligible(target){if(adminOnly.has(target))return[];if(['sub-users-summary113','sub-users-home14229'].includes(target))return['view'];const a=['view','edit','export'];if(/journal|review|payroll-entries|period-review/.test(target))a.push('approve','post','void');if(target==='sub-users-workspace')a.push('post','void');return a}
function categoryActions(parent){return actions.filter(a=>parent.children.some(([id])=>eligible(id).includes(a)))}
function grid(){const host=document.getElementById('userPermissionGrid');if(!host)return;host.className='permission-matrix113 permission-matrix1427';host.innerHTML='<p>Choose access within each module. All access selects every available permission in that category.</p>'+APP_PERMISSION_TREE.map(p=>{const available=categoryActions(p);return `<details open><summary><span>${esc(p.label)}</span><label class="permission-all1427"><input type="checkbox" data-all1427="${esc(p.id)}" aria-label="All access for ${esc(p.label)}">All access</label></summary><div class="permission-grid113" style="--permission-count:${available.length}"><strong>Module</strong>${available.map(a=>`<label><input type="checkbox" data-parent113="${esc(p.id)}" data-action113="${a}" aria-label="${esc(p.label)}: ${labels[a]}">${labels[a]}</label>`).join('')}${p.children.map(([id,label])=>`<span>${esc(label)}${adminOnly.has(id)?' · Admin only':''}</span>${available.map(a=>`<label><input type="checkbox" data-target113="${esc(id)}" data-action113="${a}" ${eligible(id).includes(a)?'':'disabled'} ${(editing[id]||[]).includes(a)?'checked':''} aria-label="${esc(label)}: ${labels[a]}"></label>`).join('')}`).join('')}</div></details>`}).join('');host.querySelectorAll('.permission-all1427').forEach(n=>n.onclick=e=>e.stopPropagation());host.onchange=e=>{const b=e.target;if(b.dataset.all1427){const parent=APP_PERMISSION_TREE.find(p=>p.id===b.dataset.all1427);for(const [id] of parent.children)editing[id]=b.checked?eligible(id):[]}else{const a=b.dataset.action113;if(!a)return;const targets=b.dataset.parent113?APP_PERMISSION_TREE.find(p=>p.id===b.dataset.parent113).children.map(x=>x[0]):[b.dataset.target113];for(const id of targets){if(!eligible(id).includes(a))continue;let row=new Set(editing[id]||[]);if(b.checked){row.add(a);row.add('view')}else if(a==='view')row.clear();else row.delete(a);editing[id]=[...row]}}syncChecks(host);updateUserAccessSummaries()};syncChecks(host)}
function syncChecks(host){host.querySelectorAll('[data-target113]').forEach(b=>b.checked=(editing[b.dataset.target113]||[]).includes(b.dataset.action113));for(const parent of APP_PERMISSION_TREE){const permissions=parent.children.flatMap(([id])=>eligible(id).map(a=>[id,a])),selected=permissions.filter(([id,a])=>(editing[id]||[]).includes(a)).length,all=host.querySelector(`[data-all1427="${parent.id}"]`);all.disabled=!permissions.length;all.checked=permissions.length>0&&selected===permissions.length;all.indeterminate=selected>0&&selected<permissions.length;for(const a of categoryActions(parent)){const ids=parent.children.map(x=>x[0]).filter(id=>eligible(id).includes(a)),count=ids.filter(id=>(editing[id]||[]).includes(a)).length,b=host.querySelector(`[data-parent113="${parent.id}"][data-action113="${a}"]`);b.disabled=!ids.length;b.checked=count>0&&count===ids.length;b.indeterminate=count>0&&count<ids.length}}}
function editorValue(){return Object.fromEntries(Object.entries(editing).map(([id,row])=>[id,row.filter(a=>eligible(id).includes(a))]))}
function restoreEditor(value){editing=structuredClone(value||{});grid();updateUserAccessSummaries()}
function editorModules(){return APP_PERMISSION_TREE.flatMap(p=>p.children.filter(([id])=>(editing[id]||[]).includes('view')).map(([id])=>p.id+':'+id))}
function currentTarget(){const root=document.querySelector('.tab-content.active');if(root?.id==='accounts-modular-container')return [...root.querySelectorAll('[id^=sec-]')].find(n=>!n.hidden&&getComputedStyle(n).display!=='none')?.id||root.id;return root?.id||''}
function actionFor(b){if(b.dataset.permissionAction1440)return b.dataset.permissionAction1440;if(b.closest('#jeLinesBody')&&b.matches('.je-btn-del,.tx74-remove,[onclick*=removeJournalLineRow]')||b.matches('[data-remove1430]'))return 'edit';if(b.dataset.personalTab||b.dataset.historyPage)return '';if(b.id==='btnPostJournal'&&window.personalJournal1437?.active)return 'edit';
const data=[b.getAttribute('onclick'),b.dataset.action,b.dataset.imAction,b.title,b.textContent].filter(Boolean).join(' ').toLowerCase();if(/export|download|print|csv|pdf/.test(data))return'export';if(/void|delete|remove/.test(data))return'void';if(/approve|review & forward/.test(data))return'approve';if(/post|finali[sz]e/.test(data)&&!/post single entry/.test(data))return'post';if(/save|edit|add |create|update|submit|adjust|upload|import|close period|reopen|change icon/.test(data)||b.type==='submit')return'edit';return''}
function enforce(){if(typeof liveProfile==='undefined'||!liveProfile)return;const root=document.querySelector('.tab-content.active');if(!root)return;const target=currentTarget();root.querySelectorAll('button,a,[onclick]').forEach(b=>{const a=actionFor(b);if(!a)return;const denied=!can(target,a);if(denied){if(!b.dataset.accessDisabled113){b.dataset.accessDisabled113=String(!!b.disabled);b.dataset.accessTitle113=b.title||''}b.disabled=true;b.setAttribute('aria-disabled','true');b.title=labels[a]+' permission required'}else if(b.dataset.accessDisabled113!==undefined){b.disabled=b.dataset.accessDisabled113==='true';b.title=b.dataset.accessTitle113;delete b.dataset.accessDisabled113;delete b.dataset.accessTitle113;b.removeAttribute('aria-disabled')}})}
function ready(){const sub=APP_PERMISSION_TREE.find(p=>p.id==='sub-users');if(sub&&!sub.children.some(x=>x[0]==='sub-users-summary113'))sub.children.push(['sub-users-summary113','Assigned funds by sub-user']);const oldOpen=window.openWorkspaceUser;window.openWorkspaceUser=function(id){if(window.Organization14229?!Organization14229.mayOpen(id):liveProfile?.role!=='admin'&&id!==liveProfile?.id&&!((liveProfiles.find(u=>u.id===id)?.user_permissions?.manager_id===liveProfile.id)&&can('user-entry-review'))){showCenterStatus('This account is not assigned to you.',true);return}return oldOpen(id)};const old=window.openUserAccessEditor;window.openUserAccessEditor=function(id=''){old(id);const p=liveProfiles.find(x=>x.id===id)?.user_permissions||{};editing=structuredClone(p.module_actions113||{});if(!p.module_actions113){const modules=p.modules||[];for(const parent of APP_PERMISSION_TREE)for(const [target] of parent.children)if(modules.includes(parent.id)||modules.includes('all:'+parent.id)||modules.includes(parent.id+':'+target))editing[target]=['view']}grid();const security=document.getElementById('userSecurityAccessPanel');if(security){security.hidden=true;security.closest('.user-access-section')?.classList.add('old-security113')}document.querySelectorAll('[onclick*="userSecurityAccessPanel"]').forEach(x=>x.hidden=true)};
window.canAccessAppTarget=function(target){if(typeof liveProfile==='undefined'||!liveProfile)return false;if(target==='accounts-modular-container')return APP_PERMISSION_TREE.find(p=>p.id==='accounts').children.some(([id])=>can(id));return can(target)};
const oldSave=window.saveUserAccess;window.saveUserAccess=async function(event){const map={permissionApprove:'approve',permissionDirectPost:'post',permissionVoid:'void',permissionExport:'export',permissionManageData:'edit'};Object.entries(map).forEach(([id,a])=>{const b=document.getElementById(id);if(b)b.checked=Object.values(editing).some(row=>row.includes(a))});return oldSave(event)};
const oldSummary=window.updateUserAccessSummaries;window.updateUserAccessSummaries=function(){oldSummary();const n=document.getElementById('userModuleAccessSummary');if(n)n.textContent=Object.values(editing).filter(a=>a.includes('view')).length+' modules · actions within each module'};
document.addEventListener('click',e=>{const b=e.target.closest('button,a,[onclick]');if(!b||!b.closest('.tab-content.active'))return;const a=actionFor(b);if(a&&!can(currentTarget(),a)){e.preventDefault();e.stopImmediatePropagation();showCenterStatus(labels[a]+' is not included in your access.',true)}},true);
document.addEventListener('submit',e=>{if(e.target.closest('.tab-content.active')&&!can(currentTarget(),'edit')){e.preventDefault();e.stopImmediatePropagation();showCenterStatus('This module is read-only.',true)}},true);
let queued=false;new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;enforce()})}).observe(document.querySelector('.workspace-scroll')||document.body,{childList:true,subtree:true});window.addEventListener('page113',enforce);enforce();}
window.access113={can,currentTarget,actionFor,editorValue,restoreEditor,editorModules,editorCan:(id,a)=>(editing[id]||[]).includes(a),enforce};document.addEventListener('DOMContentLoaded',ready,{once:true});
})()
;

;
