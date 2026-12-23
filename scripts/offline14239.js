/* One status check per login, plus explicit Check connection. No traffic observer or polling. */
(() => {
  'use strict';
  let owner='', state={kind:'unknown',at:null}, openPanel=()=>false;
  const messages={
    unknown:['Database not checked','Check the connection to view the current database status.',''],
    healthy:['Database is connected','Use Sync Now to send pending changes when ready.',''],
    paused:['Database is paused','Open your Supabase project and select Resume project. After it finishes, return here and press Check connection.','red'],
    pending:['Database is restarting','Open your Supabase project to view progress. When it is ready, return here and press Check connection.','red'],
    unavailable:['Cannot connect to database','Check your internet connection or open your Supabase project to view its status. Then press Check connection.','red'],
    offline:['No internet connection','Reconnect to the internet, then press Check connection.','red'],
    access:['Database access denied','Sign in online again, then press Check connection.','red'],
    limited:['Database requests limited','Wait a moment, then press Check connection.','red']
  };
  function emit(){window.dispatchEvent(new Event('supabase-health461'));}
  function beginLogin(id){
    if(!id || owner===id)return false;
    owner=id;state={kind:'unknown',at:null};emit();return true;
  }
  function endLogin(){if(!owner)return;owner='';state={kind:'unknown',at:null};emit();}
  function classify(result){
    if(result.offline)return 'offline';
    const error=result.error;
    if(!error && result.status>=200 && result.status<300)return 'healthy';
    const body=JSON.stringify(error||{}).slice(0,16384);
    // A generic network error must never be falsely described as a paused project.
    if(/\b(?:project|database)\s+(?:is\s+|has been\s+)?(?:currently\s+)?(?:paused|inactive)\b|"status"\s*:\s*"(?:INACTIVE|PAUSED)"/i.test(body))return 'paused';
    if(/"status"\s*:\s*"(?:RESTORING|COMING_UP|GOING_DOWN|PAUSING)"/i.test(body))return 'pending';
    if(result.status===401 || result.status===403)return 'access';
    if(result.status===429)return 'limited';
    return 'unavailable';
  }
  function record(id,result){
    if(!owner || id!==owner)return;
    state={kind:classify(result),at:new Date().toISOString()};emit();
  }
  function presentation(){let [title,detail,tone]=messages[state.kind];if(tone==='red')detail+=' Locally saved work stays on this device until you reconnect and sync.';return {title,detail,tone};}
  function notices(id){
    const p=presentation();
    return id===owner && p.tone==='red'?[{noticeId:'supabase-status461',type:'Database',title:p.title,detail:p.detail,target:'supabase-status461',critical:true,priority:100,persistent:true}]:[];
  }
  function dashboardURL(){
    try {
      const host=new URL(window.OJM_SUPABASE_URL).hostname;
      const ref=host.match(/^([a-z0-9]{20})\.supabase\.co$/)?.[1];
      return ref?'https://supabase.com/dashboard/project/'+ref:'https://supabase.com/dashboard';
    }catch{return 'https://supabase.com/dashboard';}
  }
  // Browser offline events are local signals, not another Supabase request.
  window.addEventListener('offline',()=>{if(owner)record(owner,{offline:true});});
  window.supabaseHealth461=Object.freeze({beginLogin,endLogin,record,presentation,notices,dashboardURL,current:()=>({...state}),setOpen:fn=>{openPanel=fn;},open:()=>openPanel()});
})();

/* Account-scoped response snapshots and saved-entry synchronization. */
(()=>{'use strict';
const nativeFetch=window.fetch.bind(window),readRPC=new Set(['workspace_standing379','workflow_capabilities14253','current_access14228','accounting_workspace_allowed123','is_admin','branch_home14229','review_directory14229','review_inbox14229','fund_balances136','team_funds113','staff_report1434','report_history14229','approved_report1443','book_sessions_list136','reminder_load14229','opening_status14234','workspace_context138','workspace_live_activity_v49','audit_month1434','employee_photo113','journal_window14333','payroll_window14334','journal_receipt14228','journal_change_receipt14385','password_change_status14257','preview_journal_number14257','installation_status14320','list_journal_plans280']);
const actor=()=>typeof liveProfile!=='undefined'?liveProfile?.id||'':'',scope=()=>String(window.OJM_SUPABASE_URL||location.origin),prefix=id=>'ojm-offline14239:'+scope()+(window.accountingReset143108?.suffix()||'')+':'+id+':';
let reachable=navigator.onLine,syncing=false,lastRead=null,storageError='',cacheDB,dialog,shellReady=false,visibleActor='',connectionError='',notificationPending=false,queueRevision=0,cacheRevision14333=0,lastNotification='',freshReadDepth14338=0,cacheReadDepth14359=0;
const canonical=v=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort(([a],[b])=>a.localeCompare(b))):x);
const memory=new Map();
const storageFailures14335=new Map();let checkingStorage14335=false,storageCheck14335='';
// Read only the endpoint from the URL. The suffix contains a serialized request body.
function storageArea14335(key){
 const snapshot=key.split(':snapshot:')[1]?.split(':')[0];
 const endpoint=key.match(/:read:(?:GET|POST|HEAD):https?:\/\/[^/]+\/rest\/v1\/(?:rpc\/)?([a-z0-9_]+)/i)?.[1];
 const label=({'complete-journal':'Active Journal',journal_window14333:'Journal',payroll_window14334:'Payroll',current_access14228:'Sign-in permissions',password_change_status14257:'Password verification',payroll_employees:'Employees',accounts:'Chart of accounts',business_settings:'Company settings','report-journal-complete143267':'Financial reports'})[snapshot||endpoint]
   || (snapshot||endpoint||'Workspace').replace(/\d+$/,'').replace(/[-_]+/g,' ').replace(/^./,c=>c.toUpperCase());
 const dates=Array.from(new Set(key.match(/\d{4}-\d{2}-\d{2}/g)||[]));
 const period=dates.length===2&&dates[0].endsWith('-01-01')&&dates[1]===dates[0].slice(0,4)+'-12-31'?dates[0].slice(0,4):dates.join(' to ');
 return [label+' offline copy',period].filter(Boolean).join(' · ');
}
function db(){return cacheDB??=new Promise((resolve,reject)=>{let done=false;const r=indexedDB.open('ojm-offline14239',1),fail=e=>{if(done)return;done=true;clearTimeout(timer);reject(e)},timer=setTimeout(()=>fail(Error('Opening browser storage took longer than 8 seconds.')),8000);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('snapshots'))r.result.createObjectStore('snapshots')};r.onsuccess=()=>{if(done){r.result.close();return}done=true;clearTimeout(timer);r.result.onversionchange=()=>{r.result.close();cacheDB=null};resolve(r.result)};r.onerror=r.onblocked=()=>fail(r.error||Error('Browser storage is blocked by another tab.'))}).catch(e=>{cacheDB=null;throw e})}
async function stored(mode,key,value){const failureKey=mode+':'+key;try{const d=await db();const result=await new Promise((resolve,reject)=>{const tx=d.transaction('snapshots',mode),s=tx.objectStore('snapshots'),r=mode==='readonly'?s.get(key):s.put(window.deviceVault14334?deviceVault14334.pack(value,'ojm-offline14239:'+key):value,key),timer=setTimeout(()=>{reject(Error('Browser storage did not finish within 10 seconds.'));try{tx.abort()}catch{}},10000);tx.oncomplete=()=>{clearTimeout(timer);try{resolve(mode==='readonly'&&window.deviceVault14334?deviceVault14334.unpack(r.result,'ojm-offline14239:'+key):r.result)}catch(e){reject(e)}};tx.onerror=tx.onabort=()=>{clearTimeout(timer);reject(tx.error||Error('Browser storage was interrupted.'))}});if(storageFailures14335.delete(failureKey))changed();
 if(mode==='readwrite'&&storageFailures14335.has('readonly:'+key)){try{await stored('readonly',key)}catch{/* Keep the read failure until a copy can be reopened. */}}
 return result}catch(e){storageFailures14335.set(failureKey,{id:storageFailures14335.get(failureKey)?.id||crypto.randomUUID(),key,mode,value,message:e.message});changed();throw e}}
function storageGroups(){
 const groups=new Map();
 for(const f of storageFailures14335.values()){
  if(!actor()||!f.key.startsWith(prefix(actor())))continue;
  const title=storageArea14335(f.key),workspace=f.key.split(':workspace:').pop(),groupKey=JSON.stringify([title,workspace]);
  if(!groups.has(groupKey))groups.set(groupKey,{id:'device-storage:'+f.id,title,failures:[]});
  groups.get(groupKey).failures.push(f);
 }
 return [...groups.values()];
}
function storageIssues14335(){
 const list=storageGroups().map(({id,title,failures})=>{
  const copies=new Set(failures.map(f=>f.key)).size;
  const error=failures[0].message,reason=/quota|disk.*full|out of space/i.test(error)?'Device storage is full. Free space on the device and retry. Keep the browser data for Accounting.':error;
  return {id,title,repair:'storage-copy',detail:copies+' downloaded '+(copies===1?'copy needs':'copies need')+' a device storage retry. '+reason};
 });
 if(storageError)list.push({id:'device-storage',title:'Device storage needs attention',detail:storageError});
 return list;
}
async function retryStorageCopy(id){
 const owner=actor(),client=ojmDb,group=storageGroups().find(g=>g.id===id);
 if(!group)return;
 const current=()=>{if(owner!==actor()||client!==ojmDb)throw Error('Account changed. Reopen Data Check.');};
 for(const f of group.failures.sort((a,b)=>Number(b.mode==='readwrite')-Number(a.mode==='readwrite'))){
  current();
  if(storageFailures14335.get(f.mode+':'+f.key)!==f)continue;
  if(f.mode==='readwrite'){
   const cached=memory.get(f.key),value=cached?.at>f.value?.at?cached:f.value;
   await stored('readwrite',f.key,value);
   current();await stored('readonly',f.key);
  }else{
   try{await stored('readonly',f.key)}catch(e){
    current();let copy=memory.get(f.key);
    if(!copy){
     const match=f.key.match(/\/rpc\/(journal_window14333|payroll_window14334):(\{[^{}]*\}):/);
     if(!match||!canRefresh14338()||f.key.split(':workspace:').pop()!==(window.workspaceRequest138?.target||''))throw e;
     const response=await client.rpc(match[1],JSON.parse(match[2])).setHeader('x-ojm-database-only','1');current();
     if(response.error)throw response.error;
     if(!Array.isArray(response.data?.rows))throw Error('The database returned an incomplete download. Retry this copy.');
     copy={body:JSON.stringify(response.data),status:200,headers:{'content-type':'application/json'},at:new Date().toISOString()};
    }
    await stored('readwrite',f.key,copy);current();await stored('readonly',f.key);
   }
  }
 }
}
async function checkStorage14335(){if(checkingStorage14335||!actor())return;checkingStorage14335=true;storageCheck14335='Checking browser storage…';renderDialog();const id=actor();try{
 for(const [ref,f] of [...storageFailures14335]){if(actor()!==id)return;if(!f.key.startsWith(prefix(id))||storageFailures14335.get(ref)!==f)continue;try{await stored(f.mode,f.key,f.mode==='readwrite'?(memory.get(f.key)||f.value):undefined)}catch{}}
 const probe=prefix(id)+'storage-check14335',value={check:crypto.randomUUID()};await stored('readwrite',probe,value);const result=await stored('readonly',probe);if(result?.check!==value.check)throw Error('Browser storage verification did not match.');const d=await db();await new Promise((resolve,reject)=>{const tx=d.transaction('snapshots','readwrite');tx.objectStore('snapshots').delete(probe);tx.oncomplete=resolve;tx.onerror=tx.onabort=()=>reject(tx.error||Error('Storage check could not finish.'))});
 await window.localFirst14333?.checkStorage?.();if(actor()!==id)return;storageCheck14335=storageIssues14335().length?'Storage responds, but the listed records still need attention.':'Browser storage is working. No current storage failures were found.';
 }catch(e){storageCheck14335='Storage check failed: '+e.message}finally{checkingStorage14335=false;changed();renderDialog()}}
async function invalidateSnapshots(id){const d=await db();await new Promise((resolve,reject)=>{const tx=d.transaction('snapshots','readwrite'),r=tx.objectStore('snapshots').openCursor();r.onsuccess=()=>{const c=r.result;if(!c)return;if(String(c.key).startsWith(prefix(id)))c.delete();c.continue()};tx.oncomplete=resolve;tx.onerror=tx.onabort=()=>reject(tx.error||Error('The cleared database is confirmed, but this device cache needs a reload.'))});for(const k of memory.keys())if(k.startsWith(prefix(id)))memory.delete(k);}

async function pruneYears14341(from,to){const id=actor();if(!id)return;const current=new Date().getFullYear();const keep=(a,b)=>a===from&&b===to||a===current+'-01-01'&&b===current+'-12-31';const remove=k=>{if(!String(k).startsWith(prefix(id)))return false;const match=String(k).match(/:snapshot:complete-journal:(\d{4}-\d{2}-\d{2}):(\d{4}-\d{2}-\d{2})/);if(match)return !keep(match[1],match[2]);if(!/\/rpc\/(journal_window14333|payroll_window14334):/.test(k))return false;const payload=String(k).match(/:(\{[^{}]*"p_from"[^{}]*\}):/);if(!payload)return false;try{const p=JSON.parse(payload[1]);return !keep(p.p_from,p.p_to)}catch{return false}};const d=await db();await new Promise((resolve,reject)=>{const tx=d.transaction('snapshots','readwrite'),r=tx.objectStore('snapshots').openCursor();r.onsuccess=()=>{const c=r.result;if(!c)return;if(remove(c.key))c.delete();c.continue()};tx.oncomplete=resolve;tx.onerror=tx.onabort=()=>reject(tx.error||Error('Temporary year cache could not be released.'))});for(const k of memory.keys())if(remove(k))memory.delete(k);}
function remember(key,row){memory.delete(key);memory.set(key,row);if(memory.size>100)memory.delete(memory.keys().next().value);void stored('readwrite',key,row).catch(()=>{})}
function changed(){if(notificationPending)return;notificationPending=true;requestAnimationFrame(()=>{notificationPending=false;const signature=JSON.stringify([actor(),navigator.onLine,reachable,!!wakeCheck,syncing,lastRead,storageError,[...storageFailures14335].map(([k,f])=>[k,f.message]),connectionError,queueRevision,shellReady,availableShell,checkingUpdate,updateMessage,releaseNotes,window.startup14257?.preparing,window.bookkeepingDelivery516?.retryStatus?.(),window.localFirst14333?.signature?.(),window.saveNotices14234?.entries?.().map(j=>[j.id,j.message])]);if(signature===lastNotification)return;lastNotification=signature;window.dispatchEvent(new Event('connection14239'));})}
// A restored tab can miss the browser's online event while the laptop is asleep.
let wakeCheck=null,lastWake=null,networkEpoch=0;
function recoverConnection(force=false){
 const id=actor(),client=typeof ojmDb!=='undefined'&&ojmDb,epoch=networkEpoch;
 if(!id||!client||document.hidden||navigator.onLine===false)return;
 const local=window.sessionCache14333?.localMode||window.deviceVault14334?.offline;
 const health=window.supabaseHealth461?.current()?.kind;
 if(!local&&reachable&&!['offline','unavailable'].includes(health))return;
 if(wakeCheck?.id===id&&wakeCheck.client===client&&wakeCheck.epoch===epoch)return wakeCheck.promise;
 if(!force&&lastWake?.id===id&&lastWake.client===client&&lastWake.epoch===epoch&&Date.now()-lastWake.at<15000)return;
 lastWake={id,client,epoch,at:Date.now()};
 const current=()=>id===actor()&&client===ojmDb&&epoch===networkEpoch&&navigator.onLine!==false;
 const task={id,client,epoch};wakeCheck=task;
 task.promise=(async()=>{
   try{
     if(local){
       if(window.deviceVault14334?.recoverOnline)await window.deviceVault14334.recoverOnline();
       else if(client.auth.refreshSession)await client.auth.refreshSession();
     }
     if(!current()||!canRefresh14338())return;
     const result=await client.rpc('current_access14228').setHeader('x-ojm-database-only','1');
     if(!current())return;
     window.supabaseHealth461?.record(id,result);
     if(result.error){connectionIssue(result.error.message||'Database connection unconfirmed',connectionFailure({...result.error,status:result.status}));}
     else{reachable=true;connectionError='';window.bookkeepingDelivery516?.confirmedConnection?.(true);}
   }catch{/* The request path retains the connection error and locally saved work. */}
   finally{if(wakeCheck===task){wakeCheck=null;changed();}}
 })();
 changed();return task.promise;
}
function connectionIssue(message,observed=true){reachable=false;connectionError=message||'Connection interrupted';if(observed)window.bookkeepingDelivery516?.markDisconnected?.();changed()}
async function readCopy(key){if(!key)return null;try{if(memory.has(key))return memory.get(key);const row=await stored('readonly',key);if(row){memory.set(key,row);if(memory.size>100)memory.delete(memory.keys().next().value)}return row}catch{return null}}
function fromCopy(row){cacheRevision14333++;lastRead=row.at;changed();return new Response(row.body,{status:row.status,headers:{...row.headers,'X-OJM-Cached':row.at}})}
// Desktop/tablet prefer the database. An explicitly offline session is different
// from a slow connection: the latter still gets a bounded online attempt.
const onlineFirst=()=>document.documentElement?.dataset?.device132!=='phone';
function interruptedRead(error){return error?.name==='AbortError'||error?.name==='TimeoutError'||/\b(?:aborterror|aborted|operation was interrupted)\b/i.test(String(error?.message||error||''));}
function describeLoadError(error){const message=String(error?.message||error||'Unknown loading problem');if(error?.code==='57014'||/statement timeout|timed? out|timeout/i.test(message)||error?.name==='TimeoutError')return 'The database did not respond in time. Retry when the connection is stronger.';if(interruptedRead(error))return 'The loading request was interrupted before the server responded. Retry loading.';if(navigator.onLine===false)return 'This device is offline and the requested download is not available.';if(/failed to fetch|networkerror|network request failed|load failed/i.test(message))return 'The database connection could not be completed. Internet access may still be available.';return message;}
function connectionFailure(error){
 const code=String(error?.code||''),status=Number(error?.status||error?.statusCode);
 if(status===401||status===403)return false;
 if(/^PGRST00[012]$/.test(code))return true;
 if(/^(22|23|28|40|42|P0|PGRST)/.test(code))return false;
 return status===429||status>=500||/^(NETWORK|TIMEOUT|OFFLINE|DATABASE_REQUIRED)/.test(code)||/^5\d\d$/.test(code)||error?.name==='TypeError'||interruptedRead(error)||/fetch|network|timeout|timed out|connection|offline|temporarily unavailable/i.test(error?.message||'');
}
function markFallback(at){cacheRevision14333++;lastRead=at||lastRead;changed();}
function offline(){return navigator.onLine===false||!reachable||(window.sessionCache14333?.localMode===true||window.deviceVault14334?.offline===true)}
async function freshReads(loader){freshReadDepth14338++;try{return await loader()}finally{freshReadDepth14338--}}
async function cachedReads(loader){cacheReadDepth14359++;try{return await loader()}finally{cacheReadDepth14359--}}
function canRefresh14338(){return navigator.onLine!==false&&!window.sessionCache14333?.localMode&&!window.deviceVault14334?.offline}
async function confirmConnection(force=false){if(!canRefresh14338())throw Error('Reconnect and sign in online to confirm this save.');if(reachable&&!force)return;const owner=actor(),client=ojmDb;const result=await client.rpc('current_access14228').setHeader('x-ojm-database-only','1');if(actor()!==owner||ojmDb!==client)throw Error('Account changed while checking the connection.');if(result.error)throw result.error;reachable=true;connectionError='';window.bookkeepingDelivery516?.confirmedConnection?.();changed();}
function request(promise){let timer;return Promise.race([promise,new Promise((_,reject)=>timer=setTimeout(()=>{const error=Object.assign(Error('The database response was not confirmed. Retained device requests will retry with the same reference.'),{code:'NETWORK_TIMEOUT14241'});connectionIssue(error.message);reject(error)},20000))]).finally(()=>clearTimeout(timer))}
function identity(headers){try{const t=(headers.get('authorization')||'').replace(/^Bearer /i,'').split('.')[1];const p=JSON.parse(atob(t.replace(/-/g,'+').replace(/_/g,'/')));return p.sub&&(p.exp*1000>Date.now()||window.sessionCache14333?.allowed(p.sub))?p.sub:''}catch{return ''}}
function errorResponse(message,code='OFFLINE14239'){return new Response(JSON.stringify({message,code}),{status:503,headers:{'Content-Type':'application/json'}})}
// Keep both caller cancellation and the response-body deadline on older iPad browsers.
function fetchWithDeadline(request,ms,options={}){
 const controller=new AbortController(),upstream=request.signal;
 let timedOut=false;const cancel=()=>controller.abort(upstream?.reason);
 const cleanup=()=>{clearTimeout(timer);upstream?.removeEventListener('abort',cancel);};
 const timer=setTimeout(()=>{timedOut=true;controller.abort();},ms);
 controller.signal.addEventListener('abort',cleanup,{once:true});
 if(upstream?.aborted)cancel();else upstream?.addEventListener('abort',cancel,{once:true});
 return nativeFetch(new Request(request,{...options,signal:controller.signal})).catch(error=>{cleanup();if(timedOut)throw Object.assign(Error('Database response timed out.'),{code:'NETWORK_TIMEOUT541'});if(interruptedRead(error))throw Object.assign(Error(describeLoadError(error)),{code:'NETWORK_INTERRUPTED541'});throw error;});
}
window.fetch=async function(input,options={}){
 const req=new Request(input,options),url=new URL(req.url);
 if(window.OJM_SUPABASE_URL&&url.origin===new URL(window.OJM_SUPABASE_URL).origin&&url.pathname.startsWith('/auth/v1/'))return fetchWithDeadline(req,12000);
 if(!window.OJM_SUPABASE_URL||url.origin!==new URL(window.OJM_SUPABASE_URL).origin||!url.pathname.startsWith('/rest/v1/'))return nativeFetch(input,options);
 if(url.pathname==='/rest/v1/document_download_passwords14312')return nativeFetch(input,options);
 const rpc=url.pathname.split('/rpc/')[1],id=identity(req.headers),recoveryActor=actor(),recoveryEpoch=networkEpoch,recoveryClient=typeof ojmDb==='undefined'?null:ojmDb,automaticDelivery=!!window.bookkeepingDelivery516?.running;
 const verified=()=>{if(!automaticDelivery&&id&&id===recoveryActor&&actor()===recoveryActor&&recoveryEpoch===networkEpoch&&ojmDb===recoveryClient&&navigator.onLine!==false)window.bookkeepingDelivery516?.confirmedConnection?.();};let read=req.method==='GET'||req.method==='HEAD'||readRPC.has(rpc);if(rpc==='audit_month1434'&&req.method==='POST'){try{if((await req.clone().json()).p_confirm)read=false}catch{read=false}}
 // Journal number reuse dependencies are checked per request by the journal sender.
 // Database-authoritative exception: never consult or populate response snapshots.
 const directTables=['audit_log','record_deletions108'];
 const directRPC=['accounting_archive_read','accounting_archive_job','accounting_archive_destinations','account_ledger379','reconciliation_differences379','account_watch_lines378','desktop_dock_status','set_desktop_dock_step','audit_cleanup313','journal_number_records335','offline_journal_state143174','delete_audit_offline143174','permanent_voided_journal143174','audit_delete_receipt143174','preview_journal_number14257','preview_journal_number143114','available_journal_ids143121','select_available_journal_id143121','audit_month1434','audit_delete_permissions143124','delete_one_audit1437','void_journal_entry'];
 let direct=directTables.includes(url.pathname.split('/').pop())||directRPC.includes(rpc)||req.headers.get('x-ojm-database-only')==='1';
 if(rpc==='change_journal14385'){try{direct=direct||(await req.clone().json()).p_kind==='void'}catch{}}
 if(direct){
  // One login/manual read may inspect the server even after local sign-in fallback.
  // It never re-enables writes, refreshes saved data, or uses an offline response.
  let statusRead=false;
  if(rpc==='desktop_dock_status'&&req.method==='POST'){try{statusRead=(await req.clone().json()).p_action==='read'}catch{}}
  const referenceKey=id&&req.method==='GET'&&['accounts','sub_accounts','currencies'].includes(url.pathname.split('/').pop())&&!req.headers.has('range')&&!url.searchParams.has('limit')&&!url.searchParams.has('offset')?prefix(id)+'read:'+req.method+':'+url.href+'::'+(req.headers.get('accept')||'')+':workspace:'+(req.headers.get('x-ojm-workspace')||''):'';
  if(navigator.onLine===false||!statusRead&&(window.sessionCache14333?.localMode||window.deviceVault14334?.offline))return errorResponse('Connect to the database to confirm this operation. No cached result is used.');
  const requestEpoch=networkEpoch,requestActor=actor();
  try{const headers=new Headers(req.headers);headers.delete('x-ojm-database-only');const response=await fetchWithDeadline(req,15000,{headers,cache:'no-store'});if(response.status>=500||response.status===429){if(networkEpoch===requestEpoch&&actor()===requestActor)connectionIssue('The database service is temporarily unavailable');}if(response.ok){if(networkEpoch===requestEpoch&&actor()===requestActor&&navigator.onLine!==false){reachable=true;connectionError='';changed();verified();}
   // Confirmed reference reads also replace their browsing copy for offline reopening.
   if(referenceKey){const body=await response.clone().text();JSON.parse(body);remember(referenceKey,{body,status:response.status,headers:Object.fromEntries(response.headers),at:new Date().toISOString()});}
  }return response}
  catch(error){if(networkEpoch===requestEpoch&&actor()===requestActor&&!req.signal.aborted)connectionIssue(error.message);return errorResponse(describeLoadError(error)+' No cached result was used.','DATABASE_REQUIRED143122')}
 }
 const destructive=['scoped_reset14232','operational_data_reset142','accounting_archive_clear126'].includes(rpc)&&req.method==='POST'&&(await req.clone().json()).p_apply===true;if(destructive&&(state().pending||window.syncAssessment14332?.findings().some(f=>['journal','record','staff','storage'].includes(f.kind))))return errorResponse('Resolve all device saves in Data Check before deleting or resetting records. Your pending work is retained.','PENDING_DEVICE_WORK');
 const ranged=req.headers.has('range')||url.searchParams.has('offset')||url.searchParams.has('limit');
 const body=read&&req.method==='POST'?await req.clone().text():'';
 const key=id&&!ranged&&req.method!=='HEAD'&&!['journal_receipt14228','journal_change_receipt14385'].includes(rpc)&&!window.localFirst14333?.syncing?prefix(id)+'read:'+req.method+':'+url.href+':'+body+':'+(req.headers.get('accept')||'')+':workspace:'+(req.headers.get('x-ojm-workspace')||''):'';
 if(!read&&!canRefresh14338())return errorResponse('Connection required. Your draft is retained; reconnect before approval, final posting or changing saved records.');
 // Detailed journal and payroll pages belong to a validated complete snapshot.
 // Never splice a cached page into a new online download.
 const completePage=onlineFirst()&&['journal_window14333','payroll_window14334'].includes(rpc);
 const previous=read&&key&&!completePage?readCopy(key):Promise.resolve(null);
 if(read&&!onlineFirst()&&cacheReadDepth14359&&!freshReadDepth14338&&!['current_access14228','is_admin','password_change_status14257','accounting_workspace_allowed123'].includes(rpc)&&!url.pathname.endsWith('/user_permissions')&&!url.pathname.endsWith('/profiles')){const row=await previous;if(row)return fromCopy(row);}
 if(read&&(navigator.onLine===false||window.sessionCache14333?.localMode||window.deviceVault14334?.offline)){const row=await previous;return row?fromCopy(row):errorResponse('This record has not been downloaded to this device. Reconnect to load it.')}
 const controller=new AbortController(),abort=()=>controller.abort(req.signal.reason);if(req.signal.aborted)abort();else req.signal.addEventListener('abort',abort,{once:true});
 let timedOut=false;const timer=setTimeout(()=>{timedOut=true;controller.abort(Error('Connection timed out before the complete response arrived'));},read?8000:15000);
 // A loaded copy keeps browsing responsive when the next read is too slow.
 // Background revalidation must allow the full bounded read. Otherwise a slow
 // successful server is cancelled forever in favor of the same old snapshot.
 let showingCopy=false;const slow=read&&!onlineFirst()&&!freshReadDepth14338?setTimeout(async()=>{if(await previous){showingCopy=true;controller.abort(Error('Showing downloaded data while the connection is slow'))}},1800):null;
 let status=0;
 try{
  const measured=window.idleSync14341?.running,upload=measured&&!['GET','HEAD'].includes(req.method)?new TextEncoder().encode(await req.clone().text()).length:0;
  if(measured)window.idleSync14341.measure(upload,0);
  const response=await nativeFetch(new Request(req,{signal:controller.signal}));status=response.status;
  const text=req.method==='HEAD'||[204,205,304].includes(response.status)?null:await response.text();
  if(measured)window.idleSync14341.measure(0,new TextEncoder().encode(text||'').length);
  if(read&&response.ok&&text!==null)JSON.parse(text);
  if(response.status>=500||response.status===429){connectionIssue('The database service is temporarily unavailable');const row=read?await previous:null;if(row)return fromCopy(row)}
  else{reachable=true;connectionError='';if(response.ok)verified();}
  if(response.ok&&destructive){await invalidateSnapshots(id);await window.localFirst14333?.invalidateConfirmed();}
  if(response.ok&&read&&key&&!completePage&&text!==null)remember(key,{body:text,status:response.status,headers:Object.fromEntries(response.headers),at:new Date().toISOString()});
  changed();return new Response(text,{status:response.status,statusText:response.statusText,headers:response.headers});
 }catch(e){if(req.signal.aborted)throw e;if(status===401||status===403){reachable=true;connectionError='';changed();return new Response(JSON.stringify({message:'The server denied access. Please sign in again.',code:status===403?'42501':'PGRST301'}),{status,headers:{'Content-Type':'application/json'}})}const failure=timedOut?Object.assign(Error('The database response timed out before the download completed.'),{code:'NETWORK_TIMEOUT541'}):interruptedRead(e)?Object.assign(Error(describeLoadError(e)),{code:'NETWORK_INTERRUPTED541'}):e;if(!showingCopy)connectionIssue(failure.message);if(read){const row=await previous;if(row)return fromCopy(row)}throw failure}
 finally{clearTimeout(timer);clearTimeout(slow);req.signal.removeEventListener('abort',abort)}
};
let queueCache=null;
function queue(id=actor()){if(!id)return [];if(queueCache?.actor===id&&queueCache.scope===scope()&&queueCache.revision===queueRevision)return queueCache.rows;const list=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k||!k.startsWith(prefix(id)+'entry:'))continue;try{const j=JSON.parse(localStorage.getItem(k));if(j.actor===id){if(j.status==='syncing'&&!syncing){j.status='attention';j.retryable421=true;j.message='Previous sync was interrupted. Retry keeps the same reference.'}list.push(j)}}catch{storageError='A saved device entry could not be read. Keep this browser data and recover the entry before continuing.'}}list.sort((a,b)=>String(a.created).localeCompare(String(b.created)));queueCache={actor:id,scope:scope(),revision:queueRevision,rows:list};return list;}
function persist(job){if(actor()!==job.actor)throw Error('Account changed before the device entry could be updated. Its original copy is retained.');queueRevision++;localStorage.setItem(prefix(job.actor)+'entry:'+job.payload.p_key,JSON.stringify(job));changed()}
function enqueue(payload){const id=actor();if(!id)throw Error('Sign in before saving an offline entry.');if(payload.p_edit_ids?.length)throw Error('This is an edit to a saved record. Your draft is kept; reconnect and review the current record before saving to prevent overwriting another change.');
 if(!payload.p_key||!payload.p_owner||!Array.isArray(payload.p_items)||!payload.p_items.length||canonical(payload.p_items)!==canonical(payload.p_snapshot?.components1437))throw Error('The complete entry and its snapshot must match before it can be saved on this device.');
 const existing=queue(id).find(j=>j.payload.p_key===payload.p_key);if(existing){if(canonical(existing.payload)!==canonical(payload))throw Error('This reference already belongs to a different entry. Review the pending entry.');return existing}
 const job={actor:id,payload:structuredClone(payload),status:'pending',created:new Date().toISOString()};persist(job);return job;
}
function retryEntries(){const entries=new Map((window.saveNotices14234?.entries?.()||[]).map(j=>[j.id,j]));for(const j of window.pendingPosts99?.values()||[])if(j.payload&&j.status!=='saving'&&!entries.has(j.id))entries.set(j.id,{id:j.id,retry:()=>window.mainRetry14234(j.id)});const b=window.journalBatch1440?.getJob();if(b&&!b.completed&&!entries.has(b.id))entries.set(b.id,{id:b.id,retry:()=>window.journalBatch1440.retry()});return [...entries.values()];}
async function sync({automatic=false,targetId=null,staffOnly=false}={}){if(syncing){if(targetId)throw Error('Another sync is running. Retry this item when it finishes.');return;}const id=actor(),client=ojmDb,originalScope=scope();if(!id)throw Error('Sign in to sync your entries.');if(navigator.onLine===false)throw Error('You are offline. Open Data Check after reconnecting to sync saved entries.');syncing=true;changed();
 try{
  // Authorization is freshly checked by every atomic server save; never replace its payload/reference.
  await confirmConnection();
  if(!targetId&&!staffOnly)await window.journalDurable14385?.sync();
  let delivered=false;
  for(const job of queue(id).filter(j=>j.status!=='synced'&&(!targetId||j.payload.p_key===targetId)&&(!staffOnly||j.payload.p_owner===id&&!j.payload.p_edit_ids?.length&&(j.status==='pending'||j.retryable421)))){
   if(actor()!==id||ojmDb!==client||scope()!==originalScope||automatic&&window.idleSync14341&&!idleSync14341.allowed())break;if(!window.access113?.can('sub-users-workspace','edit'))throw Error('Entry editing access is required to sync.');if(job.payload.p_edit_ids?.length){job.status='attention';job.message='This saved-record edit requires review; it will not be uploaded automatically.';persist(job);continue}
   job.status='syncing';persist(job);
   try{const r=await request(client.rpc('save_staff_editor1437',job.payload));if(r.error)throw r.error;
    if(!Array.isArray(r.data?.line_ids)||r.data.line_ids.length!==job.payload.p_items.length||r.data.line_ids.some(x=>!x)||new Set(r.data.line_ids).size!==r.data.line_ids.length)throw Error('The complete database receipt was not confirmed. Retry keeps the same reference.');
    if(actor()!==id||ojmDb!==client||scope()!==originalScope)break;job.status='synced';job.receipt=r.data;job.syncedAt=new Date().toISOString();delete job.message;persist(job);delivered=true;localStorage.setItem(prefix(id)+'lastSync',job.syncedAt);
   }catch(e){if(actor()!==id||ojmDb!==client||scope()!==originalScope)break;job.status='attention';job.retryable421=!e.code||/NETWORK|TIMEOUT|OFFLINE|DATABASE_REQUIRED/.test(e.code)||/fetch|network|connection/i.test(e.message||'');job.message=e.message||'Connection interrupted; database result unconfirmed.';persist(job);if(staffOnly&&job.retryable421)window.startup14257?.retryDelivery?.();if(offline())break}
  }
  if(!staffOnly&&actor()===id&&ojmDb===client&&scope()===originalScope&&!offline()&&(!automatic||!window.idleSync14341||idleSync14341.allowed()))for(const j of retryEntries()){if(actor()!==id||ojmDb!==client||scope()!==originalScope||automatic&&window.idleSync14341&&!idleSync14341.allowed())break;try{if((!targetId||j.id===targetId)&&!queue(id).some(q=>q.payload.p_key===j.id&&q.status!=='synced'))await j.retry()}catch(e){if(targetId)throw e;if(actor()===id&&ojmDb===client&&scope()===originalScope)storageError='A previous save still needs attention: '+e.message}}
  if(!targetId&&(!staffOnly||delivered)&&(!staffOnly||!onlineFirst()||['sub-users-workspace','user-entry-review','sub-users-home14229','entry-submissions','submissions'].includes(typeof Location69==='undefined'?'':Location69.view))&&actor()===id&&ojmDb===client&&scope()===originalScope&&!offline()&&(!automatic||!window.idleSync14341||idleSync14341.allowed())){try{await request(loadStaffJournalsForReview());if(actor()!==id||ojmDb!==client||scope()!==originalScope)return;window.funds113?.refresh();await request(window.PhoneApp132?.refresh?.());if(actor()!==id||ojmDb!==client||scope()!==originalScope)return;if(storageError.startsWith('Entries may be synced; refreshing the view failed.'))storageError='';if(storageError.startsWith('A previous save still needs attention:')&&!retryEntries().length)storageError='';}catch(e){if(actor()===id&&ojmDb===client&&scope()===originalScope)storageError='Entries may be synced; refreshing the view failed. '+e.message}}
 }finally{syncing=false;changed()}
}
let staffDelivery=Promise.resolve();
function resumeStaff(){
 const id=actor(),db=ojmDb;
 const eligible=()=>actor()===id&&ojmDb===db&&canRefresh14338()&&!window.workspaceRequest138?.target&&queue(id).some(j=>j.payload.p_owner===id&&!j.payload.p_edit_ids?.length&&(j.status==='pending'||j.status==='attention'&&j.retryable421));
 if(!eligible())return Promise.resolve();
 const task=staffDelivery.catch(()=>{}).then(async()=>{
  if(!eligible())return;
  if(syncing){window.startup14257?.retryDelivery?.();return;}
  await confirmConnection();if(eligible())await sync({staffOnly:true});
 });
 staffDelivery=task;return task;
}
async function localJournalHistory(){
 const owner=actor(),client=ojmDb,accountPrefix=prefix(owner),period=window.yearWindow14333?.state();
 const current=()=>owner&&owner===actor()&&client===ojmDb&&accountPrefix===prefix(owner)&&!window.workspaceRequest138?.target&&window.access113?.can('journal','view');
 if(!current())return [];
 const copy=await readCopy(accountPrefix+'snapshot:complete-journal:'+(period?.from||'all')+':'+(period?.to||'all')+':workspace:');
 return current()?(Array.isArray(copy?.value)?copy.value:copy?.value?.entries||[]):[];
}
function rememberSnapshot(name,value){
 const id=actor();if(!id)return;
 const workspace=window.workspaceRequest138?.target||'';
 remember(prefix(id)+'snapshot:'+name+':workspace:'+workspace,{value:structuredClone(value),at:new Date().toISOString()});
}
async function snapshot(name,loader,options={}){
 const id=actor(),client=ojmDb,originalScope=scope(),workspace=window.workspaceRequest138?.target||'',k=prefix(id)+'snapshot:'+name+':workspace:'+workspace;
 const valid=()=>{if(actor()!==id||ojmDb!==client||scope()!==originalScope||(window.workspaceRequest138?.target||'')!==workspace)throw Error('Account or workspace changed while loading');};
 if(!id)return loader();
 const preferCopy=!onlineFirst()&&(options.cacheFirst||cacheReadDepth14359&&!freshReadDepth14338)||onlineFirst()&&options.cacheFirst===true&&!freshReadDepth14338&&offline();
 let cached;
 const backup=async()=>{if(cached===undefined)cached=await readCopy(k);valid();return cached;};
 const useCopy=async()=>{const row=await backup();if(!row)throw Error('No complete saved copy of this dataset is available on this device. Reconnect to download it.');markFallback(row.at);return structuredClone(row.value);};
 if(options.prepareCached||preferCopy){const row=await backup();if(row){options.prepareCached?.(structuredClone(row.value));if(preferCopy)return useCopy();}}
 if(!canRefresh14338())return useCopy();
 const before=cacheRevision14333;
 let value;
 try{
  value=await freshReads(loader);valid();
  if(onlineFirst()&&before!==cacheRevision14333)throw Object.assign(Error('Connection interrupted during the complete download.'),{code:'OFFLINE14239'});
 }catch(e){valid();if(!connectionFailure(e)&&!( !onlineFirst()&&offline()))throw e;return useCopy();}
 const row={value,at:new Date().toISOString()};
 valid();memory.set(k,row);if(memory.size>100)memory.delete(memory.keys().next().value);
 try{await stored('readwrite',k,row);valid();lastRead=row.at;changed()}catch{valid()}
 return value;
}
function state(){const jobs=queue(),legacy=window.saveNotices14234?.entries?.()||[],local=[...(window.localFirst14333?.findings?.()||[]),...(window.journalDurable14385?.findings()||[]),...(window.offlineAudit143174?.findings()||[])],storageIssues=storageIssues14335();
 const waiting=new Set([...jobs.filter(j=>j.status!=='synced').map(j=>j.payload.p_key),...legacy.map(j=>j.id),...local.filter(f=>f.kind==='record').map(f=>f.id),...(window.journalDurable14385?.pending()||[]).filter(j=>j.status!=='saved'||j.changes?.some(o=>o.status!=='saved')||j.voucher&&!j.voucherLinked).map(j=>j.id),...(window.offlineAudit143174?.pending()||[]).map(j=>j.id)]);
 return {online:!offline(),checkingConnection:!!wakeCheck,deviceOnline:navigator.onLine!==false,syncing,attention:!!storageIssues.length||legacy.length>0||local.some(f=>f.critical)||jobs.some(j=>j.status==='attention'),pending:waiting.size,lastSync:actor()?localStorage.getItem(prefix(actor())+'lastSync'):null,lastRead,storageError:storageIssues.map(f=>f.detail).join(' '),storageIssues,connectionError,jobs,legacy,shellReady,appVersion:SHELL_VERSION,availableShell,checkingUpdate,updateMessage,releaseNotes,preparing:!!window.startup14257?.preparing}}
// Count only this account's saved records, not browser quota or other users' data.
async function measureStore(database,store,accept){return new Promise((resolve,reject)=>{let total=0;const tx=database.transaction(store,'readonly'),r=tx.objectStore(store).openCursor(),timer=setTimeout(()=>{reject(Error('Storage measurement timed out'));try{tx.abort()}catch{}},10000);r.onsuccess=()=>{const cursor=r.result;if(!cursor)return;try{if(accept(String(cursor.key)))total+=new TextEncoder().encode(JSON.stringify(cursor.value)).length;cursor.continue()}catch(e){reject(e);tx.abort()}};tx.oncomplete=()=>{clearTimeout(timer);resolve(total)};tx.onerror=tx.onabort=()=>{clearTimeout(timer);reject(tx.error||Error('Storage measurement unavailable'))}})}
let dataSize143162={actor:'',value:null,pending:false},dataMeasure143162;
async function measureDeviceData(){const id=actor();if(!id)return;if(dataMeasure143162?.actor===id)return dataMeasure143162.promise;dataSize143162={actor:id,value:null,pending:true};
 const promise=(async()=>{try{let total=await measureStore(await db(),'snapshots',key=>key.startsWith(prefix(id)));total+=await window.localFirst14333.storageBytes();const main='ojm-main14333:'+scope()+(window.accountingReset143108?.suffix()||'')+':'+id+':';for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(key.startsWith(main)||key.startsWith(prefix(id)))total+=new TextEncoder().encode(localStorage.getItem(key)||'').length;}if(actor()===id)dataSize143162={actor:id,value:total,pending:false}}catch{if(actor()===id)dataSize143162={actor:id,value:null,pending:false,failed:true}}finally{if(dataMeasure143162?.actor===id)dataMeasure143162=null;renderDialog()}})();dataMeasure143162={actor:id,promise};return promise;
}
function open(findingId=''){if(!actor())return null;if(dialog?.open){renderDialog();return dialog;}const box=document.createElement('dialog');box.id='syncSummary143162';box.className='connection-dialog14239';dialog=box;box.dataset.finding14335=typeof findingId==='string'?findingId:'';document.body.append(box);renderDialog();box.showModal();void recoverConnection();window.RailTools379?.outside(box,()=>box.close());box.addEventListener('close',()=>{window.idleSync14341?.acknowledge();box.remove();if(dialog===box)dialog=null});return box;}
function renderDialog(){
 if(!dialog)return;const s=state(),overview=window.idleSync14341?.overview({measureBytes:dialog.dataset.view==='details'})||{groups:[],pending:s.pending,synced:0,pendingBytes:0},session=overview.session,items=(window.syncAssessment14332?.findings()||[]).filter(f=>f.kind!=='cleanup'&&!f.manualCleanup),busy=!!(session?.running||s.syncing||s.preparing||window.localFirst14333?.syncing),size=dataSize143162.actor===actor()?dataSize143162:{value:null,pending:false};
 const automatic=onlineFirst()?window.bookkeepingDelivery516?.retryStatus?.():null;
 const signature=JSON.stringify([automatic,s.online,s.deviceOnline,s.checkingConnection,s.syncing,s.preparing,s.pending,s.availableShell,s.checkingUpdate,s.updateMessage,s.connectionError,overview,items.map(f=>[f.id,f.title,f.detail,f.status,f.repair,f.critical]),size,checkingStorage14335,storageCheck14335]);if(dialog.__render14335===signature)return;dialog.__render14335=signature;const scroll=dialog.querySelector('.sync-body')?.scrollTop||0;
 const opened=new Set(Array.from(dialog.querySelectorAll('[data-section][aria-expanded="true"]'),n=>n.dataset.section));
 const focused=dialog.contains(document.activeElement)?document.activeElement.dataset.action:null;
 dialog.replaceChildren();
 dialog.setAttribute('aria-labelledby','connectionTitle14246');
 const add=(tag,text,parent=dialog,className='')=>{const n=document.createElement(tag);n.textContent=text;if(className)n.className=className;parent.append(n);return n};
 const row=(name,value,parent)=>{const line=add('div','',parent,'sync-row143162');add('span',name,line);add('strong',value,line);return line};
 const button=(label,action,parent,onclick)=>{const b=add('button',label,parent);b.type='button';b.dataset.action=action;b.onclick=onclick;return b};
 const header=add('header',''),title=add('h2','Synchronization',header);title.id='connectionTitle14246';
 const connection=add('span',s.checkingConnection&&s.deviceOnline?'Checking database…':s.online?'Online':s.deviceOnline?'Device online · database unconfirmed':'Offline',header,'sync-connection143162');
 connection.dataset.online=String(s.online);
 const nav=add('div','',dialog,'sync-views'),body=add('div','',dialog,'sync-body');
 nav.setAttribute('role','group');nav.setAttribute('aria-label','Synchronization views');
 const panels={};
 function selectView(key){
  dialog.dataset.view=key;
  for(const [id,panel] of Object.entries(panels)){
   panel.hidden=id!==key;
   nav.querySelector('[data-action="view-'+id+'"]').setAttribute('aria-pressed',String(id===key));
  }
 }
 for(const [id,label] of [['overview','Overview'],['details','Details'],['tools','Device tools']]){
  const panel=add('section','',body,'sync-pane');panels[id]=panel;
  panel.id='sync-view-'+id;panel.setAttribute('aria-label',label);
  const control=button(label,'view-'+id,nav,()=>{selectView(id);body.scrollTop=0;if(id==='details')renderDialog()});
  control.setAttribute('aria-controls',panel.id);
 }
 const main=panels.overview,details=panels.details,device=panels.tools;
 selectView(dialog.dataset.view||'overview');
 const refreshWaiting=overview.groups.some(g=>['waiting','refreshing'].includes(g.refresh)),issues=items.filter(f=>f.critical||f.kind==='setup'),needsReview=issues.length||!!overview.problem||/needs attention|needs review/i.test(session?.result||''),status=busy?'Syncing…':!s.online?(s.deviceOnline?'Waiting for database connection':'Waiting for connection'):needsReview?'Needs review':overview.pending?'Waiting for database confirmation':overview.checking?'Checking saved copies':refreshWaiting?'Refresh pending':session?.finished?'Up to date':'Ready to sync';
 const stateRow=add('div','',main,'sync-state143162');stateRow.dataset.tone=!s.online||needsReview||automatic?.paused?'attention':busy?'working':'ready';add('strong',status,stateRow).setAttribute('role','status');
 if(busy||session?.finished)add('span',busy?session?.stage||'Refreshing records':'Last sync '+formatAppDate(session.finished,true),stateRow);
 if(automatic){const label=add('label','',main),toggle=document.createElement('input');toggle.type='checkbox';toggle.checked=automatic.enabled;toggle.onchange=()=>window.bookkeepingDelivery516.setEnabled(toggle.checked);label.append(toggle,document.createTextNode(' Automatically sync pending saves when connected'));}
 if(automatic&&(overview.pending||automatic.running||automatic.scheduled||automatic.paused))add('p',!automatic.enabled?'Manual sync only. Saved work is retained until you choose Sync now.':automatic.paused?'Retry limit reached for '+automatic.pausedGroups.join(', ')+'. Other groups can still synchronize. Paused items resume after a verified reconnection, or use Sync now.':automatic.running?'Automatic synchronization · up to '+automatic.attempts+' of 7 per group':automatic.scheduled?'Automatic retry scheduled · up to '+automatic.attempts+' of 7 per group. You can also sync manually.':'Pending saves will retry when the database connection returns.',main);
 if(busy)add('progress','',stateRow).setAttribute('aria-label','Synchronization in progress');
 const stats=add('div','',main,'sync-stats143162');for(const [label,value] of [['Uploaded',String(overview.synced)],['Waiting',String(overview.pending)],['Data transferred',window.idleSync14341?.bytes((session?.uploaded||0)+(session?.downloaded||0))||'0 bytes']]){const card=add('div','',stats);add('strong',value,card);add('span',label,card);}
 const openReview=id=>{dialog.close();window.switchTab?.('transactions-closing14325');const f=items.find(row=>row.id===id);if(f)window.syncAssessment14332?.focus(id,f.periods?.[0])};
 if(overview.pending||overview.requests?.length)window.syncRecords284?.render(main,{busy,online:canRefresh14338(),opened,onReview:openReview,rows:overview.requests});
 if(items.length||needsReview||s.connectionError){
 const review=add('section','',main,'sync-review');add('h3','Needs checking',review);
 if(overview.problem)add('p',overview.problem,review);else if(session&&!session.running&&needsReview)add('p',session.stage,review);if(s.connectionError)add('p',s.connectionError,review);for(const f of [...new Map(items.map(f=>[f.id,f])).values()]){const item=add('article','',review);item.dataset.finding14335=f.id;add('strong',f.title,item);add('p',f.detail||f.status||'Review needed',item);const task=window.syncAssessment14332?.action?.(f);
 if(task&&f.repair!=='recheck'){const who=actor(),b=button(task[0],'repair-'+f.id,item,async()=>{
  b.disabled=true;try{await window.syncAssessment14332.repair(f.id);if(who===actor())window.showCenterStatus?.(f.title+' · Completed.')}
  catch(e){if(who===actor())window.showCenterStatus?.(f.title+' · '+e.message,true)}finally{b.disabled=false}
 });b.disabled=busy;}
 else button('Review in Data Check','review-'+f.id,item,()=>openReview(f.id)); }
 }
 button('Open Data Check','data-check',main,()=>openReview());
 const format=window.idleSync14341?.bytes||String;
 add('h3','Data transfer',details);
 row('Uploaded',format(session?.uploaded||0),details);
 row('Downloaded',format(session?.downloaded||0),details);
 row('Waiting to upload (estimate)',overview.unmeasured?(overview.pendingBytes?'At least '+format(overview.pendingBytes):'Not measured'):format(overview.pendingBytes),details);
 add('h3','Downloaded copies',details);
 const refreshed=overview.groups.filter(g=>g.refresh||g.updated);
 if(!refreshed.length)add('p','No refresh results yet.',details);
 for(const g of refreshed)row(g.name,g.refresh==='failed'?'Refresh failed':g.refresh==='refreshing'?'Refreshing…':g.refresh==='waiting'?'Waiting':g.updated?'Downloaded':'Checked',details);
 if(session?.cleanup)add('p',session.cleanup,details);
 row('Website version',s.appVersion,device);
 row('Stored on this device',size.pending?'Measuring…':size.value==null?(size.failed?'Measurement unavailable':'Not measured'):format(size.value),device);
 const tools=add('div','',device,'sync-tools143162');
 const update=button(s.checkingUpdate?'Checking…':'Check updates','check-updates',tools,checkForUpdates);update.disabled=s.checkingUpdate;
 const updateLink=add('a',s.availableShell?'Install '+s.availableShell:'Update website',tools);
 updateLink.href=s.availableShell?'update.html?version='+encodeURIComponent(s.availableShell):'update.html?check='+Date.now();updateLink.dataset.action='update-website';
 const measure=button(size.pending?'Measuring…':'Measure storage','measure-storage',tools,()=>{void measureDeviceData();renderDialog()});measure.disabled=size.pending;
 const check=button(checkingStorage14335?'Checking…':'Check storage','check-storage',tools,checkStorage14335);check.disabled=checkingStorage14335;
 for(const message of [s.updateMessage,storageCheck14335])if(message)add('p',message,device).setAttribute('role','status');
 const footer=add('footer','');button('Close','close',footer,()=>dialog.close());const feedback=window.idleSync14341?.feedback();const sync=button(feedback?.label||(busy?'Syncing…':'Sync now'),'sync',footer,()=>window.idleSync14341?.syncNow());sync.dataset.syncNow14343='';sync.disabled=feedback?.disabled??(busy||!canRefresh14338());body.scrollTop=scroll;if(focused)dialog.querySelector('[data-action="'+CSS.escape(focused)+'"]')?.focus({preventScroll:true});
}

function paint(doc=document,phone=false){if(visibleActor!==actor()){visibleActor=actor();dialog?.close();lastRead=null}const online=!offline(),label=online?'Online':navigator.onLine===false?'Offline':'Limited connection';const hosts=phone?[doc.querySelector('.top')]:[...doc.querySelectorAll('.area-banner113,.dash-hero112')];for(const host of hosts.filter(Boolean)){let b=host.querySelector('.connection14239');if(!b){b=doc.createElement('button');b.type='button';b.className='connection14239';b.onclick=open;if(phone)host.insertBefore(b,host.querySelector('.profile'));else host.append(b)}const text=label;if(b.textContent!==text)b.textContent=text;const state=online?'online':navigator.onLine===false?'offline':'limited',aria=text+(window.autoSync14256?'. Connection and manual sync':'. Connection and saved-entry status');if(b.dataset.state!==state)b.dataset.state=state;if(b.getAttribute('aria-label')!==aria)b.setAttribute('aria-label',aria);}}
const SHELL_VERSION='143.542';let releaseNotes=null;try{const saved=JSON.parse(localStorage.getItem('ojm_release_notes143105')||'null');if(saved&&/^\d+\.\d+$/.test(saved.version)&&Array.isArray(saved.changes))releaseNotes=saved}catch{}let checkingUpdate=false,updateMessage='';let shellRegistration=null,waitingForLoad=false,shellFailures=0,shellRetry=null,availableShell='';
function shellStatus(data){shellReady=data.ready===true&&data.version===SHELL_VERSION;if(data.ready&&String(data.version).localeCompare(SHELL_VERSION,undefined,{numeric:true})>0&&availableShell!==data.version){availableShell=data.version;window.showCenterStatus?.('Website update '+data.version+' is ready. Open System to review and apply it.');}if(shellReady&&/^(Offline files|Offline reopening)/.test(storageError))storageError='';changed()}
async function checkForUpdates(){
 if(checkingUpdate)return;
 checkingUpdate=true;updateMessage='Checking the published website…';changed();
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
 try{
  if(navigator.onLine===false)throw Error('offline');
  // This endpoint is deliberately absent from every offline shell cache.
  const url=new URL('release-version.json',location.href);url.searchParams.set('check',Date.now());
  const response=await nativeFetch(url.href,{cache:'no-store',signal:controller.signal});
  if(!response.ok)throw Error('unavailable');
  const release=await response.json();if(!/^\d+\.\d+$/.test(release.version))throw Error('invalid release');
  releaseNotes={version:release.version,changes:Array.isArray(release.changes)?release.changes.filter(x=>typeof x==='string').slice(0,30):[]};try{localStorage.setItem('ojm_release_notes143105',JSON.stringify(releaseNotes))}catch{}
  if(release.version.localeCompare(SHELL_VERSION,undefined,{numeric:true})>0){availableShell=release.version;updateMessage='Version '+release.version+' is available. Download the update when you are ready.';}
  else{if(availableShell&&availableShell.localeCompare(SHELL_VERSION,undefined,{numeric:true})<=0)availableShell='';updateMessage=availableShell?'Version '+availableShell+' is ready to open.':'You are using the latest published version ('+SHELL_VERSION+').';}
 }catch{updateMessage=navigator.onLine===false?'You are offline. Reconnect to check for updates.':'The update server could not be reached. Try again; your internet connection may still be working.';}
 finally{clearTimeout(timeout);checkingUpdate=false;changed();}
}
async function checkShell(worker){if(!worker)return;const channel=new MessageChannel();let timer;try{const data=await new Promise((resolve,reject)=>{timer=setTimeout(()=>reject(Error('Offline files are still preparing')),1500);channel.port1.onmessage=e=>resolve(e.data);worker.postMessage({type:'ojm-shell-status'},[channel.port2])});shellStatus(data)}catch{shellReady=false}finally{clearTimeout(timer);channel.port1.close()}}
function registerShell(){
 if(window.startup14257&&!window.startup14257.interactive&&!window.startup14257.preparing&&typeof liveProfile!=='undefined'&&liveProfile){clearTimeout(shellRetry);shellRetry=setTimeout(registerShell,3000);return}
 if(!('serviceWorker'in navigator))return;
 if(navigator.onLine===false){navigator.serviceWorker.getRegistration().then(reg=>checkShell(reg?.active)).catch(()=>{});return}
 if(document.readyState!=='complete'){if(!waitingForLoad){waitingForLoad=true;window.addEventListener('load',registerShell,{once:true})}return}
 if(shellRegistration)return;
 shellRegistration=navigator.serviceWorker.register('desktop-sw14242.js?v='+SHELL_VERSION,{updateViaCache:'none'}).then(reg=>{
  const watch=()=>{const worker=reg.installing;if(worker)worker.addEventListener('statechange',()=>{if(worker.state==='activated')checkShell(reg.active);if(worker.state==='redundant'){shellReady=false;storageError='Offline files could not finish downloading. Continue working online and retry the update.';shellRegistration=null;if(navigator.onLine&&++shellFailures<=3){clearTimeout(shellRetry);shellRetry=setTimeout(registerShell,1500)}changed()}})};
  reg.addEventListener('updatefound',watch);watch();checkShell(reg.active);return reg;
 }).catch(e=>{shellRegistration=null;storageError='Offline reopening is unavailable: '+e.message;changed()});
}
if('serviceWorker'in navigator)navigator.serviceWorker.addEventListener('message',e=>{if(e.data?.type==='ojm-shell-ready'){shellStatus({...e.data,ready:true});shellFailures=0;if(availableShell)void checkForUpdates();}});
if('serviceWorker'in navigator)navigator.serviceWorker.addEventListener('controllerchange',()=>checkShell(navigator.serviceWorker.controller));
function ready(){
 // Keep the original journal implementation unchanged; snapshot only complete loads.
 const loadJournal=window.loadJournalFromSupabase;let journalTail=Promise.resolve();
 if(typeof loadJournal==='function')window.loadJournalFromSupabase=function(...args){
  const owner=actor(),workspace=window.workspaceRequest138?.target||'',self=this;
  const run=async()=>{
   if(actor()!==owner||(window.workspaceRequest138?.target||'')!==workspace)throw Error('Workspace changed while loading the journal.');
  let loadedValue;const rows=await snapshot('complete-journal:'+(window.yearWindow14333?.state().from||'all')+':'+(window.yearWindow14333?.state().to||'all'),async()=>{await loadJournal.apply(self,args);if(actor()!==owner||(window.workspaceRequest138?.target||'')!==workspace)throw Error('Workspace changed while loading the journal.');await window.localFirst14333?.confirmJournalReceipts();refreshAllTables();return loadedValue={entries:structuredClone(JournalModule.confirmedSnapshot14385||JournalModule.entries.filter(r=>!r.local14333)),...window.yearWindow14333?.state()}},{...(args[0]||{}),cacheFirst:onlineFirst()?args[0]?.cacheFirst===true&&offline():!!args[0]?.cacheFirst||offline(),prepareCached:rows=>window.yearWindow14333?.restore(rows)});
  if(actor()!==owner||(window.workspaceRequest138?.target||'')!==workspace)throw Error('Workspace changed while loading the journal.');
  if(rows!==loadedValue){window.yearWindow14333?.restore(rows);JournalModule.entries=Array.isArray(rows)?rows:rows.entries;JournalModule.confirmedSnapshot14385=structuredClone(JournalModule.entries);await loadAccountingPeriodStatuses();syncEntrySequence();updateNextEntryIdDisplay();refreshAllTables();}
  };
  const next=journalTail.then(run,run);journalTail=next.catch(()=>{});return next;
 };
 paint();let pending=false;const schedule=()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;paint()})};window.addEventListener('connection14239',()=>{paint();renderDialog();try{const f=document.getElementById('connectedPhone132');if(f?.contentDocument)paint(f.contentDocument,true)}catch{}});window.addEventListener('page113',schedule);registerShell();}
function pendingOwner(id){return queue().some(j=>j.payload.p_owner===id&&j.status!=='synced')||!!window.saveNotices14234?.staffPending?.(id).length}
window.offline14239={resumeStaff,localJournalHistory,retryStorageCopy,retryEntry:id=>sync({targetId:id}),refreshDialog:renderDialog,measureStore,checkForUpdates,pruneYears:pruneYears14341,get cacheRevision(){return cacheRevision14333},cachedReads,freshReads,onlineFirst,connectionFailure,describeLoadError,markFallback,canRefresh:canRefresh14338,confirmConnection,offline,state,checkStorage:checkStorage14335,pendingOwner,enqueue,queue,persist,sync:(options={})=>!options.coordinated&&window.idleSync14341?.run?idleSync14341.run(!!options.automatic):sync(options),open,paint,snapshot,rememberSnapshot,canonical,changed,connectionIssue,request};
window.addEventListener('sync-assessment14332',renderDialog);
window.addEventListener('session-online14333',()=>{reachable=true;connectionError='';changed()});
window.addEventListener('online',()=>{networkEpoch++;reachable=false;shellFailures=0;clearTimeout(shellRetry);registerShell();changed();void recoverConnection(true)});
window.addEventListener('offline',()=>{networkEpoch++;reachable=false;changed()});
const resumeConnection=()=>{if(!document.hidden)void recoverConnection()};
document.addEventListener('visibilitychange',resumeConnection);
window.addEventListener('pageshow',resumeConnection);
window.addEventListener('focus',resumeConnection);
window.addEventListener('storage',event=>{if(event.key===null||actor()&&(event.key.startsWith(prefix(actor())+'entry:')||event.key===prefix(actor())+'lastSync')){queueRevision++;changed()}});window.addEventListener('save-state14234',changed);window.addEventListener('local-work14333',()=>{changed();renderDialog()});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
})();

