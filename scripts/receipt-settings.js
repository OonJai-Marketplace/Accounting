/* Folder checks publish a small summary only when the problems change. */
(()=>{
 'use strict';
 let session=null,dialog=null;
 const pageSize=12;
 const tabletId='tabletReceiptNotice';
 const allowed=()=>typeof liveProfile!=='undefined' && liveProfile?.role==='admin' &&
   window.access113?.can('settings-accounting','view')===true;
 const current=s=>session===s && allowed() && liveProfile.id===s.actor && ojmDb===s.db;
 function close(){if(dialog){dialog.close();dialog.remove();dialog=null;}}
 function tabletNotice(count){
   let button=document.getElementById(tabletId);
   if(!count||document.documentElement.dataset.device132!=='tablet'){button?.remove();return;}
   if(!button){
     const rail=document.getElementById('appSidebar'),icon=document.querySelector('#upcomingBell101 svg');
     if(!rail||!icon)return;
     button=document.createElement('button');button.type='button';button.id=tabletId;
     button.className='je-btn';button.style.cssText='flex:none;align-self:center;width:38px;height:38px;padding:7px;color:#981b28;background:#fff1f2;border:1px solid #b72e40;border-radius:6px';
     const copy=icon.cloneNode(true);copy.setAttribute('width','21');copy.setAttribute('height','21');copy.setAttribute('aria-hidden','true');button.append(copy);
     button.onclick=open;const brand=rail.querySelector('.sidebar-brand');if(brand)brand.after(button);else rail.prepend(button);
   }
   button.title='Review '+count+(count===1?' receipt problem':' receipt problems');button.setAttribute('aria-label',button.title);
 }
 function stop(){
   const old=session;session=null;close();tabletNotice(0);
   if(old?.channel)void old.db.removeChannel(old.channel);
   if(old?.summary)window.refreshNotices1443?.();
 }
 function accept(s,row){
   if(!current(s)||!row||Number(row.revision)<=Number(s.summary?.revision||0))return;
   s.summary=row;tabletNotice(row.issue_count);window.refreshNotices1443?.();
   if(dialog)void showPage(s,dialog,0);
 }
 function fresh(fn){return window.offline14239?.freshReads?offline14239.freshReads(fn):fn();}
 async function load(s){
   if(!current(s)||s.pending)return;
   s.pending=true;const previous=s.summary;
   try{
     const r=await fresh(()=>s.db.from('receipt_drive_notice').select('revision,issue_count,first_issue').eq('id',true).maybeSingle());
     if(!current(s))return;
     if(r.error){if(['42501','PGRST301','PGRST302'].includes(r.error.code))stop();return;}
     if(!r.data && s.summary && s.summary===previous){s.summary=null;close();tabletNotice(0);window.refreshNotices1443?.();}
     else accept(s,r.data);
   }catch{/* An interrupted read leaves the last confirmed result available. */}
   finally{s.pending=false;}
 }
 function pause(){
   if(session?.channel){const channel=session.channel;session.channel=null;void session.db.removeChannel(channel);}
 }
 function start(refresh=false){
   if(!allowed()){stop();return;}
   if(session&&(session.actor!==liveProfile.id||session.db!==ojmDb))stop();
   const s=session||(session={actor:liveProfile.id,db:ojmDb,summary:null,pending:false,channel:null});
   if(document.hidden||!navigator.onLine){pause();return;}
   if(!s.channel && s.db.channel){
     const channel=s.db.channel('drive-receipt-notice:'+s.actor);s.channel=channel;
     channel.on('postgres_changes',{event:'*',schema:'public',table:'receipt_drive_notice'},event=>{
       if(s.channel===channel)accept(s,event.new);
     }).subscribe(status=>{
       if(!current(s)||s.channel!==channel)return;
       if(status==='SUBSCRIBED')void load(s);
       else if(status==='CLOSED'){pause();void load(s);}
       else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'){void load(s);}
     });
   }
   if(refresh||!s.summary)void load(s);
 }
 function notices(){
   const s=session,row=s?.summary,i=row?.first_issue;
   if(!s||!current(s)||!row?.issue_count||!i)return [];
   return [{type:'Drive receipts',noticeId:'receipt-check-'+row.revision,groupKey:'drive-receipt-problems',
     title:i.title,detail:i.detail+' '+i.fix,target:'receipt-drive-problems',critical:true,persistent:true,
     priority:6,actionLabel:row.issue_count===1?'Review receipt problem':'Review '+row.issue_count+' receipt problems'}];
 }
 function item(row){
   const li=document.createElement('li'),title=document.createElement('strong'),detail=document.createElement('p'),fix=document.createElement('p');
   title.textContent=row.title;detail.textContent=row.detail;fix.textContent=row.fix;
   li.append(title,detail,fix);return li;
 }
 async function showPage(s,box,offset){
   if(!current(s)||dialog!==box)return false;
   const generation=box._generation=(box._generation||0)+1;
   const stillOpen=()=>current(s)&&dialog===box&&box._generation===generation;
   const status=box.querySelector('[role=status]'),list=box.querySelector('ol'),
     prev=box.querySelector('[data-prev]'),next=box.querySelector('[data-next]'),retry=box.querySelector('[data-retry]');
   prev.disabled=next.disabled=true;retry.hidden=true;list.replaceChildren();
   status.textContent='Loading receipt problems…';
   try{
     const r=await fresh(()=>s.db.from('receipt_drive_issues').select('title,detail,fix').order('issue_key').range(offset,offset+pageSize));
     if(!stillOpen())return false;
     if(r.error)throw r.error;
     if(!r.data.length&&offset)return showPage(s,box,0);
     list.start=offset+1;list.replaceChildren(...r.data.slice(0,pageSize).map(item));
     status.textContent=!r.data.length?'The latest folder check found no receipt problems.':r.data.length>pageSize||offset?'Showing receipt problems '+(offset+1)+'–'+(offset+Math.min(pageSize,r.data.length))+'.':'';
     prev.hidden=!offset;next.hidden=r.data.length<=pageSize;prev.disabled=next.disabled=false;
     prev.onclick=()=>showPage(s,box,Math.max(0,offset-pageSize));next.onclick=()=>showPage(s,box,offset+pageSize);
     return true;
   }catch{
     if(stillOpen()){
       status.textContent='Accounting could not load the list. Check your internet connection and try again.';
       prev.hidden=next.hidden=true;retry.hidden=false;retry.onclick=()=>showPage(s,box,offset);
     }
     return false;
   }
 }
 async function open(){
   const s=session;if(!s||!current(s))return false;
   close();const box=document.createElement('dialog');dialog=box;
   box.className='hr-dialog14306';box.setAttribute('aria-labelledby','receiptProblemsTitle');
   box.innerHTML='<header><h3 id="receiptProblemsTitle">Drive receipt problems</h3><button type="button" aria-label="Close">×</button></header><div class="hr-dialog-body14306"><p role="status"></p><ol style="padding-inline-start:1.6rem;overflow-wrap:anywhere"></ol></div><footer><button type="button" class="je-btn" data-prev hidden>Previous</button><button type="button" class="je-btn" data-next hidden>Next</button><button type="button" class="je-btn" data-retry hidden>Try again</button><button type="button" class="je-btn" data-settings>Open receipt settings</button></footer>';
   box.querySelector('[aria-label=Close]').onclick=close;
   box.addEventListener('close',()=>{if(dialog===box)dialog=null;box.remove();},{once:true});
   box.querySelector('[data-settings]').onclick=()=>{
     if(!current(s))return;close();switchTab('settings-accounting');window.settingsGroups14332?.chooseAccounting('google');
   };
   document.body.append(box);box.showModal();return showPage(s,box,0);
 }
 window.driveReceiptAlerts={start,stop,notices,open};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else if(session)start(true);});
 window.addEventListener('offline',pause);window.addEventListener('online',()=>{if(session)start(true);});
 window.addEventListener('pagehide',stop);window.addEventListener('pageshow',e=>{if(e.persisted)start(true);});
 window.addEventListener('page113',()=>{if(session&&!current(session))stop();});
})();
;
/* Receipt Drive settings */
/* Desktop administration of the saved company Drive destination. */
(()=>{'use strict';
function details(folder,email){
 email=String(email||'').trim().toLowerCase();folder=String(folder||'').trim();
 if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('Enter a valid Google account email.');
 if(!folder)return {folderURL:'',email};
 let id=folder;if(folder.includes('://')){let u;try{u=new URL(folder);}catch{throw Error('Enter a Google Drive folder link.');}const match=/^\/drive\/(?:u\/\d+\/)?folders\/([\w-]+)\/?$/.exec(u.pathname);if(u.protocol!=='https:'||u.hostname!=='drive.google.com'||u.username||u.password||u.port||!match)throw Error('Use a Google Drive folder link, not a file or spreadsheet link.');id=match[1];}
 if(!/^[\w-]{10,160}$/.test(id))throw Error('Enter a Google Drive folder link or folder ID.');
 return {folderURL:'https://drive.google.com/drive/folders/'+id,email};
}
function merge(latest,value,mode){
 const next={...latest,receiptDrive228:{...latest.receiptDrive228}};
 if(mode==='details'){
  next.accountEmail228=value.accountEmail228;
  next.receiptDrive228.folderURL=value.receiptDrive228.folderURL;
  if(latest.accountEmail228!==value.accountEmail228||latest.receiptDrive228?.folderURL!==value.receiptDrive228.folderURL)delete next.receiptDrive228.verified230;
 }else if(mode==='activate'){
  if(latest.receiptDrive228?.active?.annual231)throw Error('Automatic yearly storage is active. Use its company storage controls.');
  const destination=value.receiptDrive228?.active;
  if(!destination||latest.accountEmail228!==destination.email||latest.receiptDrive228?.folderURL!==destination.folderURL)throw Error('The saved account or folder changed. Save your details and connect that account before activating.');
  const previous=latest.receiptDrive228?.active?.folderURL;
  next.links=(latest.links||[]).map(link=>link[0]==='Journal receipts'||previous&&link[1]===previous?[link[0],destination.folderURL,link[2]||'Company receipt PDFs.']:link);
  next.receiptDrive228.active=destination;
 }else throw Error('Unknown receipt settings operation.');
 return next;
}
function addReceiptPreview(section,request,current){
 const panel=document.createElement('section');
 panel.hidden=true;
 panel.setAttribute('aria-label','Drive receipt preview');
 panel.innerHTML='<h4 class="je-title">Drive receipt preview</h4><p>Accounting checks this folder when you sign in. After uploading more PDFs, choose Check Drive receipts to link them now.</p><p>For example, use 260001.pdf anywhere, or 1-24.pdf in a folder named November 2026.</p><p data-preview-time></p><ul data-preview-list></ul><div class="je-actions-bar"><button type="button" class="je-btn" data-preview-back>Previous files</button><button type="button" class="je-btn" data-preview-next>Next files</button></div>';
 section.append(panel);
 const button=section.querySelector('[data-receipt-preview]'),list=panel.querySelector('[data-preview-list]');
 let offset=0;
 const back=panel.querySelector('[data-preview-back]'),next=panel.querySelector('[data-preview-next]');
 function fileRow(f){
  const li=document.createElement('li'),title=document.createElement('strong'),info=document.createElement('p');
  title.textContent=f.name;
  li.append(title,document.createTextNode(' · '+f.folder),info);
  const target=f.target;
  if(f.issue || target.issue){info.textContent=[f.issue,target.issue].filter(Boolean).join(' ');return li;}
  const pages=f.pages+(f.pages===1?' page':' pages');
  if(!target.last){
   const part=target.total?' · Part '+target.part+' of '+target.total:target.part>1?' · Part '+target.part:'';
   info.textContent=pages+' for '+target.first+part+'.';return li;
  }
  info.textContent=pages+'. Page 1 goes to '+target.first+'. Page '+f.pages+' goes to '+target.last+'.';
  if(f.pages>2){
   const lookup=document.createElement('div'), label=document.createElement('label');
   const input=document.createElement('input'), output=document.createElement('output');
   input.type='text';input.inputMode='numeric';input.pattern='[0-9]*';input.size=4;input.value='1';input.style.width='6em';
   label.append('PDF page ',input);output.setAttribute('aria-live','polite');
   const identify=()=>{
    const value=input.value.trim(), page=Number(value);
    if(!/^\d+$/.test(value) || page<1 || page>f.pages){
     output.textContent=' Enter a page from 1 to '+f.pages+'.';
     return;
    }
    const entry=Number(target.first.slice(-4))+page-1;
    output.textContent=' → '+target.first.slice(0,-4)+String(entry).padStart(4,'0');
   };
   input.oninput=identify;identify();lookup.append(label,output);li.append(lookup);
  }
  return li;
 }
 return {button,panel,back,next,async show(change,check=false){
  const start=check?0:Math.max(0,offset+change),data=await request(check?'check':'preview',{offset:start});
  if(!current())return;
  offset=start;panel.hidden=false;list.replaceChildren(...data.files.map(fileRow));
  const checked=data.state?.last_complete;
  const stamp=checked?formatAppDate(checked,true):'';
  panel.querySelector('[data-preview-time]').textContent=[data.state?.last_error,checked?'Last complete check: '+stamp+'.':'No folder check has finished yet.',!data.files.length&&checked?'No PDFs found on this page.':''].filter(Boolean).join(' ');
  back.hidden=!offset;next.hidden=!data.more;return data;
 }};
}
function mount(host,options){
 const {canEdit,request,editing,finish,load}=options;let cfg=options.cfg;
 const section=document.createElement('section');section.className='receipt-drive228 je-card';
 section.innerHTML='<h3 class="je-title">Receipts and documentation</h3><p data-active228></p><div class="je-actions-bar"><button class="je-btn" data-check-receipt>Check connection</button><button type="button" class="je-btn" data-receipt-preview>Check Drive receipts</button><button class="je-btn" data-change-receipt>Change account or folder</button></div><div class="settings-grid"><label>Google account for folder setup<input class="je-input" type="email" data-receipt-email228 autocomplete="off"></label><label>Receipt folder link or ID<input class="je-input" data-receipt-folder228></label></div><div class="je-actions-bar"><button class="je-btn" data-save228>Save details</button><button class="je-btn" data-connect228>Connect Google account</button><button class="je-btn" data-activate228>Verify and activate folder</button><button class="je-btn" data-cancel228>Cancel edits</button></div><p data-result228 role="status"></p>';
 host.prepend(section);
 const $=selector=>section.querySelector(selector),email=$('[data-receipt-email228]'),folder=$('[data-receipt-folder228]'),result=$('[data-result228]'),active=$('[data-active228]');
 email.value=cfg.accountEmail228||'';folder.value=cfg.receiptDrive228?.folderURL||'';
 result.setAttribute('aria-live','polite');result.tabIndex=-1;
 const authorize=document.createElement('a');authorize.className='je-btn je-btn-secondary';authorize.textContent='Open Google authorization';authorize.target='_blank';authorize.rel='noopener noreferrer';authorize.hidden=true;result.after(authorize);
 let dirty=false,busy=false,popup=null,generation=0,lastError='',changing=false,needsReconnect=false;
 const expected=()=>({email:cfg.accountEmail228||'',folder:cfg.receiptDrive228?.folderURL||'',key:cfg.receiptDrive228?.active?.connectionKey||''});
 function controls(){
  const protectedFolder=!!cfg.receiptDrive228?.active,editable=!protectedFolder||changing;
  email.readOnly=folder.readOnly=!editable;
  $('[data-receipt-preview]').hidden=!protectedFolder;
  $('[data-change-receipt]').hidden=!protectedFolder||changing;
  $('[data-check-receipt]').hidden=!protectedFolder||changing;
  $('[data-save228]').hidden=$('[data-activate228]').hidden=$('[data-cancel228]').hidden=!editable;
  $('[data-connect228]').hidden=!editable&&!needsReconnect;
 }
 const current=()=>section.isConnected&&canEdit();
 const preview=addReceiptPreview(section,request,current);
 const openPreview=change=>run('Reading the latest Drive receipt preview…',async()=>{await preview.show(change);if(current())status('');});
 preview.button.onclick=()=>run('Checking the receipt folder…',async()=>{
  let data=await preview.show(0,true),delay=1000;
  const deadline=Date.now()+90000;
  while(current() && data && !data.state?.last_error && (data.checking||data.linking) && Date.now()<deadline){
   status(data.checking?'Checking the remaining files…':'Saving receipt pages and linking them to the journal…');
   await new Promise(resolve=>setTimeout(resolve,delay));delay=Math.min(delay*2,8000);
   if(!current() || document.hidden || !section.getClientRects().length)break;
   data=await preview.show(0);
  }
  window.ScanViewer208?.refreshEntries();
  window.JournalReceipts224?.refresh();
  if(current() && data)status(data.state?.last_error || (data.retry?'A file could not be prepared. Check the connection and choose Check Drive receipts to retry.':data.checking||data.linking?'Your check is still finishing. Saved links will stay available.':'Receipt check complete. Open a linked entry in the journal. Check the bell for any file that needs attention.'),!!data.state?.last_error||data.retry);
 });preview.back.onclick=()=>openPreview(-25);preview.next.onclick=()=>openPreview(25);
 function status(text,error=false){result.textContent=text;result.style.color=error?'#9b2727':'';result.style.fontWeight='600';lastError=error?text:'';}
 function showActive(){
  const dest=cfg.receiptDrive228?.active;
  controls();active.textContent=dest?'Protected receipt destination: '+dest.email+' · '+dest.name:'Choose a company folder for receipt uploads.';
  if(dest&&/^https:\/\/drive\.google\.com\/drive\/folders\/[\w-]+$/.test(dest.folderURL)){
   const link=document.createElement('a');link.href=dest.folderURL;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Open folder';active.append(' · ',link);
  }
 }
 function showNext(){status('');}
 $('[data-change-receipt]').onclick=()=>{changing=true;editing(true);generation++;controls();email.focus();};
 $('[data-check-receipt]').onclick=()=>run('Checking access to the protected receipt folder…',async()=>{
  try{const r=await request('check-receipt-access');if(current()){needsReconnect=false;controls();status(r.email+' can save scans to '+r.name+'.');}}
  catch(e){if(current()){needsReconnect=/reconnect|administrator attention|connect google/i.test(e.message);controls();}throw e;}
 });
 showActive();showNext();
 const lock=()=>{for(const n of section.querySelectorAll('input,button'))n.disabled=busy||!canEdit();};lock();
 for(const input of [email,folder])input.oninput=()=>{dirty=true;editing(true);authorize.hidden=true;status('Unsaved details. Click Save details.');};
 async function run(label,task){if(busy||!current())return;generation++;busy=true;lock();section.setAttribute('aria-busy','true');status(label);try{await task();}catch(e){if(current()){status(e.message||'The action could not finish.',true);result.focus({preventScroll:true});}}finally{busy=false;section.removeAttribute('aria-busy');if(section.isConnected)lock();}}
 function saved(){if(dirty)throw Error(lastError||'Your changes are not saved yet. Click Save details before continuing.');}
 $('[data-save228]').onclick=()=>run('Saving receipt folder…',async()=>{
  const value=details(folder.value,email.value);
  cfg=(await request('save-receipt-details',{expected:expected(),email:value.email,folderURL:value.folderURL})).settings;
  if(!current())return;
  email.value=value.email;folder.value=value.folderURL;dirty=false;editing(changing);showActive();status('Details saved. Verify and activate the folder to change where phones upload.');
 });
 $('[data-cancel228]').onclick=()=>{dirty=false;editing(false);finish();};
 $('[data-activate228]').onclick=()=>{try{saved();}catch(e){status(e.message,true);return;}void run('Checking Google access and activating the receipt folder…',async()=>{const previous=cfg.receiptDrive228?.active;
 if(previous&&(previous.email!==cfg.accountEmail228||previous.folderURL!==cfg.receiptDrive228.folderURL)&&!window.confirm('Change the receipt destination for every phone?\n\nCurrent: '+previous.email+' · '+previous.folderURL+'\nNew: '+cfg.accountEmail228+' · '+cfg.receiptDrive228.folderURL)){status('The protected destination is still active.');return;}
 const verified=await request('verify-destination228',{activate:true,expected:expected()});if(!current())return;cfg=verified.settings;changing=false;needsReconnect=false;editing(false);if(current()){showActive();status('Folder access verified. '+verified.destination.email+' is now active for every phone scanner. Save one receipt and open it from its journal entry to test the complete upload.');}});};
 $('[data-connect228]').onclick=()=>{if(busy||!current())return;try{saved();}catch(e){status(e.message,true);return;}popup=window.open('about:blank','oonjai-drive-authorization228','width=540,height=720');void run('Opening Google authorization…',async()=>{try{const r=await request('connect',{desktop228:true,returnToApp:true}),url=new URL(r.authorization_url);if(url.origin!=='https://accounts.google.com')throw Error('Unexpected Google authorization destination.');if(!current()){popup?.close();return;}authorize.href=url.href;authorize.hidden=false;if(popup&&!popup.closed){popup.location.replace(url.href);status('Complete Google authorization in the opened window. If it did not appear, click Open Google authorization below.');}else status('The Google window did not open. Click Open Google authorization below to continue.',true);}catch(e){popup?.close();throw e;}});};
 const receive=event=>{if(!section.isConnected){window.removeEventListener('message',receive);return;}if(event.origin!==location.origin||!popup||event.source!==popup||event.data?.type!=='receipt-drive228')return;if(current()){authorize.hidden=true;const code=event.data.result;if(code==='active'){needsReconnect=false;controls();}const message=code==='active'?'The protected company folder is connected for every phone.':code==='authorized'?'Google access is saved. Verify and activate the receipt folder.':code==='wrong-account'?'Choose the Google account saved in Accounting Settings.':code==='folder-check'?'Google access is saved. Check permission to add files to the receipt folder.':code==='cancelled'?'Google authorization cancelled.':'Google authorization could not finish. Try again.';status(message,!event.data.ok);if(event.data.ok)popup.close();}};
 window.addEventListener('message',receive);
 // Another device may have changed the receipt settings. Always display a fresh destination.
 if(load){const started=generation;active.textContent='Checking the saved upload destination…';void load().then(latest=>{if(!current()||generation!==started)return;cfg=latest;if(!dirty&&!changing){email.value=cfg.accountEmail228||'';folder.value=cfg.receiptDrive228?.folderURL||'';showNext();}showActive();}).catch(e=>{if(current()&&generation===started){active.textContent='The active upload destination could not be checked.';status(e.message||'Could not load saved company Drive settings. Reopen Settings to retry.',true);}});}
}
window.ReceiptDriveSettings228={details,merge,mount};
})();
;
/* Company receipt folder and Google account settings. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const identity=()=>typeof liveProfile==='undefined'?'':liveProfile?.id||'';
const defaults=()=>({});
let settingsPanel,sharedSettings=null,sharedOwner='',sharedLoaded=false,linkEditorOwner='',loading=null;
function online(){if(!navigator.onLine||window.offline14239?.offline()||window.sessionCache14333?.localMode)throw Error('Connect online to manage Google Drive.');}
function message(text){const node=settingsPanel?.querySelector('[data-drive-status]');if(node)node.textContent=text;}
async function readQuery(query){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);try{return await query.abortSignal(controller.signal);}finally{clearTimeout(timer);}}
function renderSettings(){
 if(!settingsPanel||linkEditorOwner&&linkEditorOwner===identity())return;
 const owner=identity(),cfg=sharedOwner===owner&&sharedSettings||{};
 const canEdit=()=>!!owner&&owner===identity()&&sharedLoaded&&sharedOwner===owner&&liveProfile.role==='admin'&&access113.can('settings-accounting','edit');
 settingsPanel.innerHTML='<p data-drive-status role="status"></p>';
 window.ReceiptDriveSettings228.mount(settingsPanel,{cfg,canEdit,
  editing:value=>{linkEditorOwner=value?owner:'';},finish:text=>{linkEditorOwner='';renderSettings();if(text)message(text);},
  load:async()=>{if(!canEdit())throw Error('Administrator settings access is required.');online();const db=ojmDb,r=await readQuery(db.from('budget_settings14313').select('data').eq('id',true).maybeSingle(),'Receipt destination check');if(!canEdit()||db!==ojmDb)throw Error('Account changed. Reopen settings.');if(r.error)throw r.error;return r.data?.data?.googleSheets143129||defaults();},
  request:async(action,args={})=>{if(!canEdit())throw Error('Administrator settings access is required.');online();const db=ojmDb,session=await db.auth.getSession();if(session.error||session.data.session?.user?.id!==owner)throw Error('Sign in again to manage Google Drive.');const response=await fetch(OJM_SUPABASE_URL+'/functions/v1/'+(['preview','check'].includes(action)?'receipt-drive-preview':'accounting-documents'),{method:'POST',headers:{Authorization:'Bearer '+session.data.session.access_token,apikey:OJM_SUPABASE_ANON_KEY,'Content-Type':'application/json'},body:JSON.stringify({action,...args}),signal:AbortSignal.timeout(action==='check'?95000:35000)}),value=await response.json();if(!canEdit()||db!==ojmDb)throw Error('Account changed. Reopen settings.');if(!response.ok||value.error)throw Error(value.error||'Google Drive connection failed.');return value;}
 });
 window.localEvents14310?.renderSettings();
}
function enter(){
 const owner=identity(),db=typeof ojmDb==='undefined'?null:ojmDb;
 if(sharedOwner!==owner){sharedOwner=owner;sharedLoaded=false;sharedSettings=null;linkEditorOwner='';renderSettings();}
 if(!$('settings-accounting')?.classList.contains('active')||!owner||!db||liveProfile.role!=='admin'||sharedLoaded||loading?.owner===owner)return;
 const job={owner};loading=job;
 void (async()=>{try{
  const result=await readQuery(db.from('budget_settings14313').select('data').eq('id',true).maybeSingle());
  if(owner!==identity()||db!==ojmDb||loading!==job)return;
  if(result.error)throw result.error;
  sharedSettings=result.data?.data?.googleSheets143129||{};sharedLoaded=true;renderSettings();
 }catch(error){if(owner===identity())message(error.message);}finally{if(loading===job)loading=null;}})();
}
function ready(){
 settingsPanel=document.createElement('section');settingsPanel.id='googleSheets143129';settingsPanel.className='settings-module94';settingsPanel.hidden=true;
 $('settings-accounting')?.append(settingsPanel);renderSettings();window.addEventListener('page113',enter);enter();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
})();
