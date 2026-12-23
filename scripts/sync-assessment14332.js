/* Portable encrypted pending-work copies. No recovery action writes accounting data. */
(()=>{'use strict';
const actor=()=>typeof liveProfile==='undefined'?'':liveProfile?.id||'',scope=()=>String(window.OJM_SUPABASE_URL||location.origin);
const canonical=v=>window.localFirst14333.canonical(v),clone=v=>structuredClone(v),tables={employees:'payroll_employees',leaves:'payroll_leave_records',runs:'payroll_runs',reports:'operational_reports',documents:'company_documents105'};
let ledger=[],owner='',ownerClient=null,loading,loadingOwner='',loadingClient=null;
function guard(id,client){if(actor()!==id||ojmDb!==client)throw Error('Account changed; the recovery copy is retained.');}
async function edit(id,client,fn){guard(id,client);const rows=await localFirst14333.edit(id,'recovery14351',fn);guard(id,client);return rows;}
async function load(force=false){const id=actor(),client=ojmDb;if(!force&&owner===id&&ownerClient===client)return;if(loading&&loadingOwner===id&&loadingClient===client)return loading;if(owner!==id||ownerClient!==client){ledger=[];owner='';ownerClient=null;}const request=(async()=>{const rows=await edit(id,client);ledger=rows||[];owner=id;ownerClient=client;})();loading=request;loadingOwner=id;loadingClient=client;try{return await request}finally{if(loading===request)loading=null}}

function changed(){window.idleSync14341?.updateRecovery?.();window.dispatchEvent(new Event('sync-assessment14332'));window.offline14239?.changed();}
function collect(){const rows=new Map();
 for(const j of window.offlineAudit143174?.pending()||[])rows.set('audit143174:'+j.id,{kind:'audit143174',id:j.id,created:j.created,job:clone(j)});
 for(const j of window.journalDurable14385?.pending()||[])rows.set('journal14385:'+j.id,{kind:'journal14385',id:j.id,created:j.created,job:clone(j)});
 for(const j of localFirst14333.state().jobs)if(!['resolved'].includes(j.status)&&!j.retired14333)rows.set('record:'+j.id,{kind:'record',id:j.id,created:j.created,job:clone(j)});
 for(const j of window.offline14239?.queue()||[])if(j.status!=='synced')rows.set('staff:'+j.payload.p_key,{kind:'staff',id:j.payload.p_key,created:j.created,job:clone(j)});
 for(const j of window.saveNotices14234?.staffPending()||[])if(!rows.has('staff:'+j.payload.p_key))rows.set('staff:'+j.payload.p_key,{kind:'staff',id:j.payload.p_key,created:null,job:{actor:actor(),payload:clone(j.payload),status:'attention',message:j.message}});
 for(const j of window.pendingPosts99?.values()||[])if(j.payload)rows.set('journal:'+j.id,{kind:'journal',id:j.id,created:j.created||null,job:clone(j)});
 const batch=window.journalBatch1440?.getJob();if(batch&&!batch.completed&&!rows.has('journal:'+batch.id))rows.set('journal:'+batch.id,{kind:'journal',id:batch.id,created:batch.created||null,job:{id:batch.id,payload:{p_request_key:batch.id,p_entries:clone(batch.payloads)},status:'uncertain',snapshot:{date:batch.payloads[0]?.p_transaction_date,memo:batch.payloads[0]?.p_memo,rows:[]}}});
 return [...rows.values()];
}
function validate(file){if(file?.format!=='oonjai-pending-work'||file.version!==1||typeof file.id!=='string'||!file.id||file.id.length>160||file.scope!==scope()||file.actor!==actor()||!Array.isArray(file.operations)||file.operations.length>10000)throw Error('Recovery file version, database or signed-in account does not match.');const ids=new Set();
 for(const o of file.operations){if(!o||typeof o.id!=='string'||!o.id||o.id.length>160||!['record','staff','journal','journal14385','audit143174'].includes(o.kind)||ids.has(o.kind+':'+o.id))throw Error('Invalid or duplicate recovery reference.');ids.add(o.kind+':'+o.id);const j=o.job;if(!j||j.actor&&j.actor!==actor())throw Error('Recovery operation belongs to another account.');
  if(o.kind==='audit143174'){if(j.id!==o.id)throw Error('Audit reference mismatch.');window.offlineAudit143174.validateRecovery(j);}
  else if(o.kind==='journal14385'){if(j.id!==o.id)throw Error('Journal reference mismatch.');window.journalDurable14385.validateRecovery(j);}
  else if(o.kind==='record'){if(j.id!==o.id||j.table!==tables[j.kind]||typeof j.row?.id!=='string'||!j.row.data||!Number.isInteger(j.row.version)||j.row.version<1||j.baseVersion!==null&&(!Number.isInteger(j.baseVersion)||j.baseVersion<1))throw Error('Invalid saved record.');}
  else if(o.kind==='staff'){const p=j.payload;if(p?.p_key!==o.id||typeof p.p_owner!=='string'||!Array.isArray(p.p_items)||!p.p_items.length||p.p_items.length>500||canonical(p.p_items)!==canonical(p.p_snapshot?.components1437)||p.p_edit_ids&&!Array.isArray(p.p_edit_ids))throw Error('Incomplete sub-user entry.');}
  else {const p=j.payload,entries=p?.p_entries||[p];if(j.id!==o.id||p?.p_request_key!==o.id||!Array.isArray(entries)||!entries.length||entries.length>500||entries.some(e=>!/^\d{4}-\d{2}-\d{2}$/.test(e?.p_transaction_date)||!Array.isArray(e.p_lines)||e.p_lines.length<2||e.p_lines.length>500||e.p_lines.some(l=>!l.account_id||!l.currency_code||!Number.isFinite(Number(l.debit))||!Number.isFinite(Number(l.credit))||Number(l.debit)<0||Number(l.credit)<0)))throw Error('Incomplete journal request.');}
 }return file;}
async function verify(o){if(navigator.onLine===false||window.offline14239?.offline())throw Error('Connect to verify server confirmation.');const id=actor(),client=ojmDb,revision=window.offline14239?.cacheRevision;let confirmed=false;
 if(o.kind==='audit143174'){confirmed=await window.offlineAudit143174.verifyRecovery(o.job);}
 else if(o.kind==='journal14385'){confirmed=await window.journalDurable14385.verifyRecovery(o.job);}
 else if(o.kind==='journal'){const p=o.job.payload,{p_request_key,...one}=p,expected=p.p_entries||[one],r=await client.rpc('journal_receipt14228',{p_request_key:o.id});if(r.error)throw r.error;confirmed=!!r.data&&canonical(r.data.payload)===canonical(expected)&&Array.isArray(r.data.result)&&r.data.result.length===expected.length&&r.data.result.every(x=>x.entry_id);}
 else if(o.kind==='record'){const j=o.job,r=await client.from(j.table).select('*').eq('id',j.row.id).maybeSingle();if(r.error)throw r.error;confirmed=!!r.data&&Number(r.data.version)===j.row.version&&canonical(r.data.data)===canonical(j.row.data);if(j.kind==='runs')confirmed=confirmed&&['period_start','period_end','status'].every(k=>r.data[k]===j.row[k]);}
 else {const p=o.job.payload,pattern=p.p_key.replace(/[\\%_]/g,'\\$&')+':%',r=await client.from('staff_journal_lines').select('id,editor_group1437,editor_snapshot1437,staff_journals!inner(owner_id)').like('editor_group1437',pattern).eq('staff_journals.owner_id',p.p_owner);if(r.error)throw r.error;confirmed=r.data?.length===p.p_items.length&&new Set(r.data.map(x=>x.id)).size===p.p_items.length&&r.data.every(x=>x.editor_group1437.startsWith(p.p_key+':')&&canonical(x.editor_snapshot1437)===canonical(p.p_snapshot));}
 guard(id,client);if(window.offline14239?.offline()||revision!==window.offline14239?.cacheRevision)throw Error('Fresh server confirmation was unavailable; recovery copy retained.');return confirmed;
}
const enc=new TextEncoder(),dec=new TextDecoder(),b64=b=>{let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s)},un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function key(password,salt){if(typeof password!=='string'||password.length<12)throw Error('Use a recovery passphrase of at least 12 characters.');const material=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);}
async function seal(file,password){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));return {format:'oonjai-encrypted-recovery',version:1,kdf:'PBKDF2-SHA256',iterations:600000,salt:b64(salt),iv:b64(iv),data:b64(new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode('oonjai-recovery-v1')},await key(password,salt),enc.encode(JSON.stringify(file)))))};}
async function unseal(text,password){if(text.length>50000000)throw Error('Recovery file exceeds 50 MB.');const f=JSON.parse(text);if(f.format!=='oonjai-encrypted-recovery'||f.version!==1||f.iterations!==600000||f.kdf!=='PBKDF2-SHA256')throw Error('Unsupported recovery file. Entry-details exports are diagnostic copies, not recovery files.');try{return validate(JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(f.iv),additionalData:enc.encode('oonjai-recovery-v1')},await key(password,un64(f.salt)),un64(f.data)))))}catch(e){throw Error('Passphrase, file integrity or account validation failed. '+e.message);}}
async function create(password){const id=actor(),client=ojmDb;await localFirst14333.initialize();await window.journalDurable14385?.initialize();await window.offlineAudit143174?.initialize();guard(id,client);await load(true);guard(id,client);if(!id)throw Error('Sign in first.');const file={format:'oonjai-pending-work',version:1,id:crypto.randomUUID(),actor:id,scope:scope(),created:new Date().toISOString(),operations:collect()};if(!file.operations.length)throw Error('No pending operations to back up.');validate(file);const encrypted=await seal(file,password);guard(id,client);ledger=await edit(id,client,rows=>[...(rows||[]),{id:file.id,created:file.created,status:'pending',operations:file.operations,download:'Download requested; receipt cannot be verified by this browser'}]);changed();return {file,encrypted};}
function journalSnapshot(payload){const entries=payload.p_entries||[payload];return {date:entries[0].p_transaction_date,memo:entries[0].p_memo,multi:entries.length>1,rows:entries.flatMap(p=>p.p_lines.map(l=>{const a=AccountingStore.accounts.find(a=>a.id===l.account_id);return {account:a?a.code+' — '+a.name:l.account_id,memo:l.description||'',dr:String(l.debit||''),cr:String(l.credit||''),currency:l.currency_code,date:p.p_transaction_date};}))};}
async function restore(text,password){const id=actor(),client=ojmDb,file=await unseal(text,password);guard(id,client);if(window.idleSync14341?.running)throw Error('Wait for the active synchronization to finish.');if(window.workspaceRequest138?.target)throw Error('Return to your own workspace before restoring.');await window.permissions1441?.verify();if(actor()!==id||ojmDb!==client||navigator.onLine===false||window.permissions1441?.verify&&!window.permissions1441.verified)throw Error('Connect and verify current permissions before restoring.');await load(true);guard(id,client);const existing=new Map(collect().map(o=>[o.kind+':'+o.id,o]));const checks=[];
 for(const o of file.operations){guard(id,client);if(['record','audit143174'].includes(o.kind)&&liveProfile.role!=='admin'||['journal','journal14385'].includes(o.kind)&&!window.access113?.can('journal','post')||o.kind==='staff'&&!window.access113?.can(o.job.payload.p_owner===id?'sub-users-workspace':'user-entry-review','edit'))throw Error('Current permissions do not allow this recovered operation.');const previous=existing.get(o.kind+':'+o.id);if(previous&&canonical(['journal14385','audit143174'].includes(o.kind)?previous.job:previous.job.payload||previous.job.row)!==canonical(['journal14385','audit143174'].includes(o.kind)?o.job:o.job.payload||o.job.row))throw Error('A local operation already uses reference '+o.id+' for different data.');const confirmed=await verify(o);const dates=o.kind==='journal14385'?o.job.entries.map(e=>e.date):o.kind==='journal'?(o.job.payload.p_entries||[o.job.payload]).map(p=>p.p_transaction_date):o.kind==='staff'?o.job.payload.p_items.map(p=>p.date):o.kind==='record'&&o.job.kind==='runs'?[o.job.row.period_start,o.job.row.period_end].filter(Boolean):[];if(!confirmed&&dates.some(d=>typeof PeriodReview!=='undefined'&&['closed','locked'].includes(PeriodReview.status(d.slice(0,7)))))throw Error('Closed-period operation '+o.id+' requires review. The recovery file is retained without uploading.');checks.push({o,confirmed,duplicate:!!previous});}
 // Persist the complete import before changing any queue; retrying is idempotent.
 ledger=await edit(id,client,rows=>{rows||=[];return rows.some(r=>r.id===file.id)?rows:[...rows,{id:file.id,created:file.created,status:'pending',operations:file.operations,download:'Imported external recovery file'}]});
 let restored=0,confirmed=0,duplicates=0;
 for(const {o,confirmed:done,duplicate} of checks){guard(id,client);if(done){confirmed++;continue;}if(duplicate){duplicates++;continue;}
  if(o.kind==='audit143174'){await offlineAudit143174.restoreRecovery(o.job);}
  else if(o.kind==='journal14385'){await journalDurable14385.restoreRecovery(o.job);}
  else if(o.kind==='record'){const job={...clone(o.job),actor:id,status:'pending'};delete job.receipt;delete job.retired14333;delete job.syncedAt;await localFirst14333.edit(id,'outbox',rows=>{rows||=[];return rows.some(j=>j.id===o.id)?rows:[...rows,job]});}
  else if(o.kind==='staff'){const p=o.job.payload;if(p.p_edit_ids?.length){const k='ojm_staff_save14228:'+scope()+(window.accountingReset143108?.suffix()||'')+':'+id+':'+p.p_owner,previous=JSON.parse(localStorage.getItem(k)||'null');if(previous&&canonical(previous)!==canonical(p))throw Error('A different edit is pending for this workspace. Original backup retained.');localStorage.setItem(k,JSON.stringify(p));}else{const restored=window.offline14239.enqueue(p);if(o.created){restored.created=o.created;window.offline14239.persist(restored);}}}
  else {const j={...clone(o.job),status:'uncertain',message:'Recovered request. Server permission and accounting-period checks apply when synchronized.',snapshot:o.job.snapshot?.rows?.length?clone(o.job.snapshot):journalSnapshot(o.job.payload)};delete j.receipt;localFirst14333.mainSave(j,id);window.pendingPosts99?.set(j.id,j);}
  restored++;
 }
 guard(id,client);await localFirst14333.checkStorage();guard(id,client);window.dispatchEvent(new Event('save-state14234'));localFirst14333.projectJournal();window.refreshAllTables?.();changed();return {restored,confirmed,duplicates};
}
async function cleanup({automatic=false,targetId=null}={}){const id=actor(),client=ojmDb;await load(true);guard(id,client);let cleaned=0,retained=0;for(const backup of ledger.filter(b=>b.status==='pending'&&(!targetId||b.id===targetId))){if(actor()!==id||ojmDb!==client||automatic&&!window.idleSync14341?.allowed()&&window.idleSync14341?.automatic)break;let all=true;for(const op of backup.operations){if(automatic&&!window.idleSync14341?.allowed()&&window.idleSync14341?.automatic){all=false;break;}try{if(!await verify(op)){all=false;break}}catch{all=false;break;}}if(!all){retained++;continue;}
  ledger=await edit(id,client,rows=>(rows||[]).map(b=>b.id===backup.id?{id:b.id,created:b.created,status:'manual-cleanup',confirmedAt:new Date().toISOString(),references:b.operations.map(o=>({id:o.id,kind:o.kind})),download:b.download}:b));const saved=await edit(id,client);if(saved.find(b=>b.id===backup.id)?.operations)throw Error('Managed recovery cleanup was not verified.');cleaned++;
 }changed();const manual=ledger.filter(b=>b.status==='manual-cleanup').length;return {cleaned,retained,message:`${cleaned} managed backup(s) cleaned and verified; ${retained} retained. `+(manual?manual+' downloaded backup(s): Manual Backup Cleanup Required.':'No known downloaded backups awaiting cleanup.')};}
async function acknowledge(backupId){const id=actor(),client=ojmDb;await load(true);guard(id,client);const b=ledger.find(x=>x.id===backupId);if(b?.status!=='manual-cleanup')throw Error('Server confirmation and managed cleanup must finish first.');ledger=await edit(id,client,rows=>rows.map(x=>x.id===backupId?{...x,status:'completed',acknowledgedAt:new Date().toISOString()}:x));changed();}
function findings(){if(owner!==actor()||ownerClient!==ojmDb)return[];return ledger.filter(b=>b.status!=='completed').map(b=>({id:'recovery:'+b.id,kind:'recovery',periods:[],critical:b.status==='pending',status:b.status==='pending'?'Backup verification pending':'Synced — Cleanup Pending',title:'Recovery backup · '+b.created,detail:(b.status==='pending'?'Managed recoverable copy retained until all covered operations are server-confirmed.':'Managed cleanup verified. Manual Backup Cleanup Required for downloaded files; the application cannot delete Downloads or Drive files.')+' Covered references: '+(b.operations||b.references||[]).map(o=>o.kind+' '+o.id).join(', '),backupId:b.id,manualCleanup:b.status==='manual-cleanup',created:b.created}));}
function open(mode){const id=actor(),client=ojmDb;const d=document.createElement('dialog');d.className='connection-dialog14239';const title=document.createElement('h2');title.textContent=mode==='export'?'Download Recovery Backup':'Restore Recovery Backup';d.append(title);const info=document.createElement('p');info.textContent='Encrypted copy of complete pending requests with original references. Keep the passphrase separately. Restoring never posts transactions; existing validation applies during Sync All.';d.append(info);const password=document.createElement('input');password.type='password';password.autocomplete='off';password.dataset.lpignore='true';password.dataset['1pIgnore']='true';password.placeholder='Recovery passphrase (12+ characters)';password.setAttribute('aria-label','Recovery passphrase');d.append(password);let input;if(mode==='import'){input=document.createElement('input');input.type='file';input.accept='.json';d.append(input)}const status=document.createElement('p');status.setAttribute('role','status');const go=document.createElement('button');go.type='button';go.textContent=mode==='export'?'Download encrypted backup':'Validate and restore';go.onclick=async()=>{if(go.disabled)return;go.disabled=true;try{guard(id,client);if(mode==='export'){const {encrypted}=await create(password.value);guard(id,client);const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(encrypted)],{type:'application/json'}));a.href=url;a.download='oonjai-pending-recovery-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);status.textContent='Download requested. Verify the file is saved before clearing browser data. It contains complete pending operations.';}else{if(!input.files[0])throw Error('Choose a recovery file.');const text=await input.files[0].text();guard(id,client);const r=await restore(text,password.value);guard(id,client);status.textContent=`${r.restored} restored · ${r.confirmed} already server-confirmed · ${r.duplicates} already on this device. Use Sync All Pending to process eligible requests.`;}password.value='';}catch(e){status.textContent=e.message}finally{go.disabled=false}};const close=document.createElement('button');close.type='button';close.textContent='Close';close.onclick=()=>d.close();d.addEventListener('close',()=>d.remove(),{once:true});d.append(status,go,close);document.body.append(d);d.showModal();}
window.syncRecovery14351={collect,validate,verify,create,restore,cleanup,acknowledge,findings,open,load};
window.addEventListener('page113',()=>{if(actor()&&owner!==actor())void load().then(changed).catch(()=>{})});
})();
;
/* Device sync findings in the shared bell and Bookkeeping data check. */
(()=>{'use strict';
const $=id=>document.getElementById(id),esc=v=>escapeHtml(String(v??''));
const month=v=>String(v||'').slice(0,7);
const closed=m=>{try{return ['closed','locked'].includes(PeriodReview.status(m))}catch{return false}};
const state=()=>window.offline14239?.state?.();
function findings(selected=''){
 const s=state();if(!s)return [];
 const jobs=s.jobs.filter(j=>j.status!=='synced').map(j=>{
  const dates=(j.payload?.p_items||[]).map(x=>x.date).filter(Boolean),months=[...new Set(dates.map(month))];
  const late=months.some(closed),amounts=(j.payload?.p_items||[]).map(x=>Number(x.amount||x.debit||x.credit||0));
  return {id:j.payload.p_key,kind:'staff',periods:months,late,critical:late||j.status==='attention',title:late?'Entry from a closed month needs review':j.status==='attention'?'Entry needs sync review':'Entry awaiting sync',detail:j.message||'Saved on this device; database confirmation is pending.',date:dates.map(d=>formatAppDate(d)).join(', '),amount:amounts.map(n=>formatAppNumber(n)).join(', '),owner:j.payload.p_owner,status:j.status,job:j};
 });
 const main=[...(window.pendingPosts99?.values()||[])].filter(j=>j.payload).map(j=>{const rows=j.payload.p_entries||[j.payload],periods=[...new Set(rows.map(r=>month(r.p_transaction_date)))];return {id:j.id,kind:'journal',periods,late:periods.some(closed),critical:periods.some(closed)||['failed','uncertain'].includes(j.status),title:j.snapshot?.memo||'Journal entry',detail:j.receipt?'Server confirmed. Waiting for the verified journal refresh and applicable recovery cleanup.':j.message||'Saved on this device; database confirmation is pending.',status:j.receipt?'Synced — Cleanup Pending':j.status,job:j}});
 const batch=window.journalBatch1440?.getJob();if(batch&&!batch.completed&&!main.some(j=>j.id===batch.id)){const confirmed=batch.dates.every(d=>d.status==='saved');main.push({id:batch.id,kind:'journal',periods:[...new Set(batch.dates.map(d=>month(d.date)))],critical:!confirmed,title:'Journal batch',detail:confirmed?'Server confirmed. Waiting for the verified journal refresh.':batch.dates.map(d=>d.date+': '+d.status).join(' · '),status:confirmed?'Synced — Cleanup Pending':batch.dates.some(d=>d.status==='sending')?'uploading':'pending',job:batch});}
 const legacy=s.legacy.filter(j=>!main.some(m=>m.id===j.id)&&!jobs.some(q=>q.id===j.id)).map(j=>({id:j.id,kind:'other',periods:[month(j.title?.match(/\d{4}-\d{2}/)?.[0])].filter(Boolean),late:closed(month(j.title?.match(/\d{4}-\d{2}/)?.[0])),critical:true,title:j.title,detail:j.message,status:'attention',legacy:j}));
 const errors=(s.storageIssues|| (s.storageError?[{id:'device-storage',title:'Device storage needs attention',detail:s.storageError}]:[])).map(f=>({...f,kind:'storage',periods:[],critical:true,status:'attention'}));
 const requests=new Map((window.syncRecords284?.pending()||[]).map(r=>[r.id,r]));
 const refresh=window.idleSync14341?.refreshFindings?.()||[];
 const raw=[...refresh,...jobs,...main,...legacy,...errors,...(window.journalDurable14385?.findings()||[]),...(window.UpcomingPlans280?.findings?.()||[]),...(window.offlineAudit143174?.findings()||[]),...(window.localFirst14333?.findings?.()||[]),...(window.syncRecovery14351?.findings()||[])].filter(f=>!(refresh.length&&f.id==='year-loading14333'&&f.detail?.startsWith('Refreshing saved records is waiting: ')));
 for(const request of requests.values()){
  if(request.status!=='server-confirmed'&&!raw.some(item=>item.id===request.id))
   raw.push({id:request.id,periods:[],kind:request.kind,status:request.status,critical:!request.retry});
 }
 return [...new Map(raw.map(f=>[f.id,f])).values()].map(f=>{
  const request=requests.get(f.id);
  if(!request)return f;
  const confirmed=request.status==='server-confirmed';
  const summary=window.syncRecords284.summarize(request.items);
  const confirmation=confirmed&&['journal','legacy','batch'].includes(request.kind)&&f.kind==='journal';
  return {...f,confirmation,kind:confirmed?'cleanup':f.kind,critical:confirmed?false:f.critical,status:request.state,title:summary.startsWith(request.source+' ')?summary:request.source+' · '+summary,detail:request.message||request.action,repair:request.retry?'request':request.recheck?'recheck':null};
 }).map(f=>({...f,created:f.created||f.job?.created||f.job?.syncedAt||null,source:f.job?.kind||f.kind})).filter(f=>!selected||f.periods.includes(selected)||!f.periods.length||f.kind==='storage');
}
// Dismissing a confirmation changes only the current account's display in this tab.
const dismissedByAccount=new Map();
function dismissed(){
 const key='sync-confirmations:'+String(window.OJM_SUPABASE_URL||location.origin)+':'+(liveProfile?.id||'');
 if(!dismissedByAccount.has(key)){
  let ids=[];try{ids=JSON.parse(sessionStorage.getItem(key)||'[]')}catch{}
  dismissedByAccount.set(key,new Set(Array.isArray(ids)?ids:[]));
 }
 return {key,ids:dismissedByAccount.get(key)};
}
function confirmationKey(f){
 return JSON.stringify([f.id,f.job?.changes?.map(change=>change.id)||[]]);
}
function visibleFindings(items){
 const {ids}=dismissed();
 return items.filter(f=>!f.confirmation||!ids.has(confirmationKey(f)));
}
function notices(){const all=visibleFindings(findings()).filter(f=>!f.confirmation),budget=all.filter(f=>f.job?.kind==='reports'&&f.job.row?.data?.kind==='finance'&&f.job.row.data.mode==='utilization'),items=all.filter(f=>!budget.includes(f));if(!items.length)return [];const overview=window.idleSync14341?.overview(),count=overview?Math.max(0,overview.pending-budget.length):items.length,issues=new Set(items.filter(f=>f.critical).map(f=>f.id)).size;const fingerprint=JSON.stringify(items.map(f=>[f.id,f.status]).sort()).split('').reduce((hash,c)=>Math.imul(hash^c.charCodeAt(0),16777619)>>>0,2166136261).toString(36);return [{noticeId:'sync-'+fingerprint,type:'Synchronization',title:count?count+' records waiting to sync':issues?'Sync needs attention':'Saved copies need checking',detail:[issues?issues+' need review':'',overview?.pendingBytes?idleSync14341.bytes(overview.pendingBytes)+' queued':'','Open Data Check to sync by group'].filter(Boolean).join(' · '),target:window.access113?.can('transactions-closing14325')?'transactions-closing14325':'sync-status',syncId:'overview',critical:issues>0,persistent:count>0||issues>0}];}
function pendingFor(monthKey){return findings().filter(f=>!['storage','setup','cleanup','recovery','refresh'].includes(f.kind)&&(!f.periods.length||f.periods.some(m=>m<=monthKey)));}
function duplicateCandidates(selected){const rows=typeof JournalModule==='undefined'?[]:JournalModule.entries||[],entries=new Map(),same=new Map();for(const row of rows){if(!String(row.date||'').startsWith(selected)||!row.id)continue;let group=entries.get(row.id);if(!group){group=[];entries.set(row.id,group)}group.push(row)}for(const [id,group] of entries){const signature=JSON.stringify([group[0].date,String(group[0].generalMemo||'').trim().toLowerCase(),group.map(r=>[r.accountId||r.account,r.currency,Number(r.debit||0),Number(r.credit||0)]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)))]);let list=same.get(signature);if(!list){list=[];same.set(signature,list)}list.push(id)}return [...same.values()].filter(ids=>ids.length>1)}
// Downloaded snapshots and application files are replaceable; they are not unsent
// accounting work. The closing RPC still reads and validates the live database.
function nonBlockingStorage(f){
 return f.repair==='storage-copy'||(f.id==='device-storage'&&/^(Offline files could not finish downloading\.|Offline reopening is unavailable:|Entries may be synced; refreshing the view failed\.)/.test(f.detail||''));
}
function beforeClose(monthKey){
 const pending=pendingFor(monthKey);
 if(pending.length)throw Error(pending.length+' device entry or save(s) dated through '+monthKey+' still need database confirmation. Open Bookkeeping → Data Check and resolve them before closing.');
 const blocking=findings().find(f=>f.kind==='storage'&&f.critical&&!nonBlockingStorage(f));
 if(blocking)throw Error('Saved device work cannot be verified: '+blocking.title+'. '+blocking.detail+' Open Bookkeeping → Data Check before closing.');
}
function download(item){
 if(!liveProfile?.id||!access113.can('document-editor105','export')){
  showCenterStatus('Export permission is required to download entry details.',true);return;
 }
 const entry=item.job?(item.job.entries?item.job:item.job.payload||item.job):{id:item.id,title:item.title,detail:item.detail};
 const details={id:item.id,status:item.status,periods:item.periods,entry};
 const url=URL.createObjectURL(new Blob([JSON.stringify(details,null,2)],{type:'application/json'}));
 const link=document.createElement('a');
 link.href=url;link.download='sync-review-'+String(item.id).replace(/[^a-z0-9-]/gi,'_').slice(0,50)+'.json';
 document.body.append(link);
 try{link.click();}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
}
function action(f){
 if(f.kind==='journal'&&window.journalDurable14385?.canCancel(f.id))return ['Retry reviewed journal edit',()=>window.journalDurable14385.retryReviewed(f.id)];
 if(f.kind==='plan')return ['Review / retry saved posting',()=>window.UpcomingPlans280.retryPost(f.id)];
 if(f.kind==='cleanup'&&f.job?.status==='synced'&&f.job.row)return ['Verify device copy',()=>window.localFirst14333.verifyCleanup(f.id)];
 if(f.repair==='recheck')return ['Recheck this save',()=>window.syncRecords284.retry(f.id,{reviewed:true})];
 if(f.repair==='request')return ['Sync this save',()=>window.syncRecords284.retry(f.id)];
 if(f.repair==='storage-copy')return ['Retry this offline copy',()=>window.offline14239.retryStorageCopy(f.id)];
 if(f.kind==='refresh')return ['Refresh this area',()=>window.idleSync14341.retryArea(f.area)];
 if(f.id==='local-storage14333')return ['Check saved work',()=>window.localFirst14333.checkStorage()];
 if(f.id==='journal-storage14385')return ['Check journal storage',()=>window.journalDurable14385.initialize()];
 if(f.kind==='recovery'&&!f.manualCleanup)return ['Check this backup',()=>window.syncRecovery14351.cleanup({targetId:f.backupId})];
 return null;
}
const activeRepairs=new Map();
async function repair(id){
 const user=liveProfile.id,client=ojmDb,key=user+':'+id;
 if(activeRepairs.has(key))return activeRepairs.get(key);
 const f=findings().find(f=>f.id===id),task=f&&action(f);
 if(!task)return;
 const promise=Promise.resolve().then(async()=>{
  if(liveProfile?.id!==user||client!==ojmDb)throw Error('Account changed. Reopen Data Check.');
  await task[1]();
  if(liveProfile?.id!==user||client!==ojmDb)return;
  const remaining=findings().find(row=>row.id===id&&action(row));
  if(remaining)throw Error(remaining.detail||'This item still needs review.');
  window.idleSync14341?.afterRepair?.();
 }).finally(()=>{activeRepairs.delete(key);render();window.offline14239?.refreshDialog();});
 activeRepairs.set(key,promise);return promise;
}
let syncingGroup=false;
function groupButtons(controls){
 const sources=new Map();
 for(const row of window.syncRecords284?.pending()||[]){
  if(!row.retry)continue;
  if(!sources.has(row.source))sources.set(row.source,[]);
  sources.get(row.source).push(row.id);
 }
 const host=controls.querySelector('[data-sync-groups]'),who=liveProfile?.id;
 const key=JSON.stringify([who,[...sources],syncingGroup,navigator.onLine]);
 if(host.dataset.groups===key)return;
 host.dataset.groups=key;host.replaceChildren();
 for(const [source,ids] of sources){
  const button=document.createElement('button');button.type='button';button.textContent='Sync '+source+' ('+ids.length+')';
  button.disabled=syncingGroup||navigator.onLine===false;
  button.onclick=async()=>{
   if(syncingGroup||liveProfile?.id!==who)return;
   syncingGroup=true;const status=controls.querySelector('p');status.textContent='Syncing '+source+'…';render();
   try{await window.syncRecords284.retryGroup(ids,source);if(liveProfile?.id===who)status.textContent=source+' confirmed.';}
   catch(e){if(liveProfile?.id===who)status.textContent=e.message;}
   finally{syncingGroup=false;render();window.refreshNotices1443?.();}
  };
  button.title='Sync waiting '+source+' requests across all months';
  host.append(button);
 }
}
function confirmationNotice(rows){
 if(!rows.length)return '';
 const names=rows.map(f=>'<li data-sync-finding14351="'+esc(f.id)+'">'+esc(f.title)+'</li>').join('');
 const entries=rows.length===1?'<ul>'+names+'</ul>':'<details><summary>View confirmed journal saves ('+rows.length+')</summary><ul>'+names+'</ul></details>';
 return '<article class="sync-finding14332 sync-confirmed"><strong>Saved to database</strong>'+entries+'<p>No action needed.</p><div><button type="button" data-dismiss-confirmed>Dismiss</button></div></article>';
}
function findingCard(f,i){
 const task=action(f),verify=f.kind==='cleanup'&&f.job?.row&&f.job.status==='synced';
 const detail=verify?'Check the saved version against this device. One check can clear several matching copies.':f.detail;
 const actions=[];
 if(f.kind==='journal'&&window.journalDurable14385?.canCancel(f.id))actions.push('<button type="button" data-cancel-edit515="'+i+'">Cancel edit &amp; restore saved version</button>');
 if(task)actions.push('<button type="button" data-open14332="'+i+'">'+esc(task[0])+'</button>');
 if(f.manualCleanup)actions.push('<button type="button" data-manual-cleanup14351="'+i+'">I removed the downloaded backup</button>');
 if(!actions.length&&f.kind==='staff')actions.push('<button type="button" data-summary>Review sync status</button>');
 const extra=[f.date?'Dates: '+esc(f.date):'',f.amount?'Amounts: '+esc(f.amount):''].filter(Boolean).join(' · ');
 const downloadDetails=!verify&&f.job&&window.access113?.can('document-editor105','export')
  ?'<details><summary>Technical details</summary><button type="button" data-copy14332="'+i+'">Download entry details</button></details>':'';
 return '<article data-sync-finding14351="'+esc(f.id)+'" class="sync-finding14332 '+(f.late?'late14332':f.critical?'error14332':'pending14332')+'"><strong>'+esc(f.title)+'</strong><span>'+esc(verify?'Saved to database':f.status||'')+'</span><p>'+esc(detail)+'</p>'+(extra?'<small>'+extra+'</small>':'')+downloadDetails+(actions.length?'<div>'+actions.join('')+'</div>':'')+'</article>';
}
function render(){const host=$('maintenanceSync14332');if(!host||!host.closest('.tab-content.active'))return;const selected=$('maintenanceMonth14324')?.value||'',all=visibleFindings(findings()),selectedItems=all.filter(f=>!selected||f.periods.includes(selected)||!f.periods.length||f.kind==='storage'),duplicates=duplicateCandidates(selected);
 const confirmed=selectedItems.filter(f=>f.confirmation),items=selectedItems.filter(f=>!f.confirmation);
 const who=liveProfile?.id||'';
 let controls=host.querySelector('[data-sync-tools14351]');if(!controls){controls=document.createElement('div');controls.dataset.syncTools14351='';controls.className='maintenance-actions14324';controls.innerHTML='<span data-sync-groups></span><button type="button" data-backup>Download Recovery Backup</button><button type="button" data-restore>Restore Recovery Backup</button><button type="button" data-cleanup>Clean Up Synchronized Backups</button><button type="button" data-result>Latest Sync Result</button><p role="status"></p>';const heading=document.createElement('h3');heading.textContent='Sync Station';host.prepend(heading,controls);controls.querySelector('[data-backup]').onclick=()=>syncRecovery14351.open('export');controls.querySelector('[data-restore]').onclick=()=>syncRecovery14351.open('import');controls.querySelector('[data-cleanup]').onclick=async()=>{try{const r=await syncRecovery14351.cleanup();controls.querySelector('p').textContent=r.message;render()}catch(e){controls.querySelector('p').textContent=e.message}};controls.querySelector('[data-result]').onclick=()=>idleSync14341.show(true);}if(controls.dataset.actor!==who){controls.dataset.actor=who;controls.querySelector('p').textContent='';}groupButtons(controls);controls.querySelector('[data-result]').hidden=false;const resultButton=controls.querySelector('[data-result]');if(resultButton.textContent!=='Sync summary')resultButton.textContent='Sync summary';
 let content=host.querySelector('[data-sync-content14335]');if(!content){content=document.createElement('div');content.dataset.syncContent14335='';host.append(content);}
 const automatic=window.offline14239?.onlineFirst?.()?window.bookkeepingDelivery516?.retryStatus?.():null;
 const syncMode=automatic?'<div class="maintenance-actions14324"><label><input type="checkbox" data-auto-mode530 '+(automatic.enabled?'checked':'')+'> Automatic sync when connected</label><button type="button" data-manual-sync530 '+(automatic.running||window.idleSync14341?.running?'disabled':'')+'>Sync now</button><span role="status">'+esc(!automatic.enabled?'Manual sync only':automatic.paused?'Retry limit reached: '+automatic.pausedGroups.join(', ')+'. Other groups can still sync. Paused groups resume on verified reconnection or Sync now.':automatic.running?'Automatic sync · up to '+automatic.attempts+' / 7 per group':automatic.scheduled?'Retry scheduled · up to '+automatic.attempts+' / 7 per group':'Automatic sync enabled')+'</span></div>':'';
 const markup=syncMode+(selectedItems.length?'':'<p>No sync items to review on this device for the selected month.</p>')+
 items.map(findingCard).join('')+confirmationNotice(confirmed)+
 ((window.idleSync14341?.history()||[]).length?'<details open><summary>Unresolved sync problems</summary>'+window.idleSync14341.history().map(s=>'<p>'+esc(formatAppDate(s.started,true))+' · '+esc(s.result||s.stage)+' · '+esc(s.remaining||0)+' remaining</p>').join('')+'</details>':'')+
 (duplicates.length?'<h4>Possible duplicate journal entries</h4><p>Same date, description, accounts and amounts. Review each pair in Transaction History; equal entries can be legitimate.</p>'+duplicates.map(ids=>'<p class="sync-duplicate14332">Entry IDs: '+ids.map(esc).join(' · ')+'</p>').join(''):'');
 if(content.dataset.render14335===markup&&content.dataset.actor===who)return;content.dataset.actor=who;content.dataset.render14335=markup;content.innerHTML=markup;
 const mode=content.querySelector('[data-auto-mode530]');if(mode)mode.onchange=()=>{window.bookkeepingDelivery516.setEnabled(mode.checked);render()};const sync=content.querySelector('[data-manual-sync530]');if(sync)sync.onclick=()=>window.idleSync14341.syncNow();
 const dismiss=content.querySelector('[data-dismiss-confirmed]');
 if(dismiss)dismiss.onclick=()=>{
  if(liveProfile?.id!==who)return;
  const {key,ids}=dismissed();
  confirmed.forEach(f=>ids.add(confirmationKey(f)));
  try{sessionStorage.setItem(key,JSON.stringify([...ids]))}catch{}
  render();window.refreshNotices1443?.();
 };
 content.querySelectorAll('[data-cancel-edit515]').forEach(b=>b.onclick=async()=>{
  const f=items[Number(b.dataset.cancelEdit515)],client=ojmDb,out=controls.querySelector('p');
  if(liveProfile?.id!==who||!confirm('Cancel all unconfirmed changes for this journal request and restore the version currently saved in Supabase?'))return;
  b.disabled=true;out.textContent='Reading the saved version…';
  try{await window.journalDurable14385.cancelRejected(f.id);if(liveProfile?.id===who&&ojmDb===client)out.textContent='Edit cancelled. Saved database version restored.';}
  catch(e){if(liveProfile?.id===who&&ojmDb===client)out.textContent=e.message;}
  finally{b.disabled=false;if(liveProfile?.id===who&&ojmDb===client){render();window.offline14239?.refreshDialog();}}
 });
 content.querySelectorAll('[data-summary]').forEach(b=>b.onclick=()=>window.idleSync14341.show(true));
 host.querySelectorAll('[data-manual-cleanup14351]').forEach(b=>b.onclick=async()=>{await syncRecovery14351.acknowledge(items[Number(b.dataset.manualCleanup14351)].backupId);render()});
 host.querySelectorAll('[data-copy14332]').forEach(b=>b.onclick=()=>download(items[Number(b.dataset.copy14332)]));
 host.querySelectorAll('[data-open14332]').forEach(b=>b.onclick=async()=>{
  const f=items[Number(b.dataset.open14332)],who=liveProfile.id,out=controls.querySelector('p');b.disabled=true;out.textContent=f.title+(f.kind==='cleanup'?' · Verifying…':' · Retrying…');
  const verify=f.kind==='cleanup'&&f.job?.row&&f.job.status==='synced';
  const before=verify?findings().filter(row=>row.kind==='cleanup'&&row.job?.row&&row.job.status==='synced').map(row=>row.id):[];
  try{
   await repair(f.id);if(liveProfile?.id!==who)return;
   if(verify){
    const remaining=new Set(findings().map(row=>row.id)),count=before.filter(id=>!remaining.has(id)).length;
    out.textContent=count+' verified device '+(count===1?'copy cleared.':'copies cleared.');
   }else out.textContent=f.title+' · Completed.';
  }
  catch(e){if(liveProfile?.id===who)out.textContent=f.title+' · '+e.message}finally{b.disabled=false}
 });
}
function install(){const results=$('maintenanceChecks14324');if(results&&!$('maintenanceSync14332')){const box=document.createElement('section');box.id='maintenanceSync14332';box.className='maintenance-result14324 sync-assessment14332';results.before(box);$('maintenanceMonth14324')?.addEventListener('change',render);render()}
 window.addEventListener('sync-assessment14332',render);window.addEventListener('local-work14333',render);window.addEventListener('connection14239',render);window.addEventListener('save-state14234',render);window.addEventListener('page113',render);
}
function focus(id,period){const input=$('maintenanceMonth14324');if(input&&period&&input.value!==period){input.value=period;input.dispatchEvent(new Event('change',{bubbles:true}));}render();const target=[...document.querySelectorAll('[data-sync-finding14351]')].find(n=>n.dataset.syncFinding14351===id);const details=target?.closest('details');if(details)details.open=true;target?.scrollIntoView({block:'center'});}
window.syncAssessment14332={action,repair,focus,findings,notices,beforeClose,duplicateCandidates,render};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
