/* Local-event reviews and an honest, portable administrator handover. */
(()=>{'use strict';
const N=hrCalendarNews14309,C=hrCalendar14306,M=HRCalendarModel14306,esc=v=>escapeHtml(String(v??''));
const settingsArea='settings-accounting';
const admin=()=>typeof liveProfile!=='undefined'&&liveProfile?.role==='admin'&&liveProfile.status==='active';
const settingsAllowed=()=>admin()&&!!window.access113?.can(settingsArea,'edit');
const external=(href,label)=>'<a class="je-btn je-btn-secondary" href="'+href+'" target="_blank" rel="noopener noreferrer">'+label+'</a>';
function status(){return N.state.error||N.state.historyError&&('Calendar saved; Sheet history needs retry: '+N.state.historyError)||(N.state.feed?'Sources checked '+formatAppDate(N.state.feed.checkedAt):'News has not loaded yet.')}
async function archiveStatus(host,owner){
 const target=host.querySelector('[data-archive-status]');if(!target||!settingsAllowed()||liveProfile?.id!==owner)return;
 target.textContent='Checking Google connection…';
 try{
  const r=await ojmDb.rpc('accounting_auto_archive_status');
  if(!target.isConnected||!settingsAllowed()||liveProfile?.id!==owner)return;
  if(r.error)throw Error(r.error.message);
  const d=r.data||{},connection=d.authorized?(d.google_token_current?'Google connected: ':'Google authorization saved: ')+(d.google_email||'company account'):'Google not connected';
  const sync=!d.enabled?'Automatic archive disabled':d.last_error?'Sync needs attention: '+d.last_error:d.pending?'Automatic archive: synchronization pending':'Automatic archive: up to date';
  target.textContent=connection+' · '+sync+(d.last_saved?' · Last verified: '+new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Vientiane',dateStyle:'medium',timeStyle:'short'}).format(new Date(d.last_saved)):' · No verified automatic sync yet');
 }catch(e){if(target.isConnected)target.textContent='Connection status unavailable. Retry when connected.'}
}
async function account(host){
 if(!settingsAllowed())return;const owner=liveProfile.id;if(host.dataset.accountOwner14319===owner&&(host.dataset.accountLoading==='true'||host.querySelector('form[data-chatgpt-account14319]')))return;host.dataset.accountLoading='true';const request=String(Number(host.dataset.accountLoad14319||0)+1);host.dataset.accountLoad14319=request;host.dataset.accountOwner14319=owner;host.innerHTML='<header><h3>News — Google Sheets</h3></header><p>Loading company account settings…</p>';
 try{
  let record=await companyAccounts14319.load(settingsArea);if(!host.isConnected||!settingsAllowed()||liveProfile?.id!==owner||host.dataset.accountLoad14319!==request)return;const value=record?.data?.chatgptAccountEmail||'';
  host.innerHTML='<header><div><h3>News — Google Sheets</h3><p>Manage the Google Sheets news workflow and administrator handover.</p></div></header><div class="local-events-account14310"><section><h4>Default ChatGPT administrator</h4><form data-chatgpt-account14319><label>ChatGPT account email<input name="chatgptAccountEmail" type="email" value="'+esc(value)+'" autocomplete="off"></label><div class="actions82"><button type="submit" class="je-btn je-btn-primary">Save Default Account</button>'+external('https://chatgpt.com/scheduled','Open ChatGPT Tasks')+'</div><p role="status"></p><p role="alert"></p></form><p>This default is saved for the company and stays the same when the website administrator changes.</p><p>Open ChatGPT and sign in with the saved account. Editing this address does not sign in, connect an account or transfer the news task.</p></section><section><h4>Change administrator</h4><ol><li>Save the incoming administrator’s ChatGPT email as the default here.</li><li>Open ChatGPT and sign in with that administrator’s own account.</li><li>Connect Google Drive with access to the shared news workbook.</li><li>Copy the setup instructions into a new ChatGPT conversation. Check the account’s capabilities, run one news check, and create the weekly Monday 08:00 task (Laos time).</li><li>Verify the new task and its News Drafts rows in Google Sheets. Then pause the old task in the previous account to prevent duplicate runs.</li></ol><div class="actions82"><button type="button" class="je-btn je-btn-secondary" data-events-setup>Setup Instructions</button><button type="button" class="je-btn je-btn-secondary" data-connect-news>Connect news spreadsheet</button><button type="button" class="je-btn je-btn-secondary" data-check-archive>Check connection</button></div><p role="status" data-archive-status>Checking Google connection…</p><p class="local-events-note14310">Confirm a successful run in ChatGPT before considering the handover complete.</p></section><section><h4>News delivery</h4><p>Schedule: <strong>Monday mornings at 08:00, Laos time</strong>.</p><p>Keep one pending item per topic. New information updates that item; records already added to Calendar stay unchanged until you approve a revision.</p><p>Planning horizon: <strong>six months</strong>, with earlier announcements included.</p><p>Delivery: <strong>ChatGPT → News Drafts → website review → Calendar → News Calendar History</strong>.</p><p>Accounting Updates have red priority notices. Community &amp; Marketing contains festivals, local events and promotion opportunities.</p><p>'+esc(status())+'</p><p>The publication date confirms when sources were checked; it does not verify which account ran the task.</p></section></div>';
  const form=host.querySelector('form');form.onsubmit=async e=>{e.preventDefault();const button=form.querySelector('[type=submit]');if(button.disabled)return;button.disabled=true;form.querySelector('[role=alert]').textContent='';try{record=await companyAccounts14319.saveChatGPT(form.elements.chatgptAccountEmail.value,record,owner);if(host.isConnected&&liveProfile?.id===owner){form.elements.chatgptAccountEmail.value=record.data.chatgptAccountEmail;form.querySelector('[role=status]').textContent='Default ChatGPT account saved for the company.'}}catch(e){if(host.isConnected)form.querySelector('[role=alert]').textContent=e.message}finally{if(host.isConnected)button.disabled=false}};
  host.querySelector('[data-events-setup]').onclick=setup;
  host.querySelector('[data-check-archive]').onclick=()=>void archiveStatus(host,owner);
  void archiveStatus(host,owner);
  host.querySelector('[data-connect-news]').onclick=async()=>{try{if(!settingsAllowed())throw Error('Administrator settings access is required.');await N.connectNews()}catch(error){host.querySelector('[role=alert]').textContent=error.message;}};
 }catch(e){if(host.isConnected&&settingsAllowed()&&liveProfile?.id===owner&&host.dataset.accountLoad14319===request)host.innerHTML='<header><h3>News — Google Sheets</h3></header><p role="alert">'+esc(e.message)+'</p><button type="button" class="je-btn" data-account-retry14319>Retry</button>';host.querySelector('[data-account-retry14319]')?.addEventListener('click',()=>account(host))}finally{if(host.dataset.accountLoad14319===request)delete host.dataset.accountLoading}
}
async function setup(){if(!settingsAllowed())return;const box=C.dialog('Set up the next administrator', '<p>Use these instructions in the incoming administrator’s ChatGPT account. They preserve the English news feed and calendar approval rules.</p><textarea aria-label="ChatGPT setup instructions" rows="13" readonly>Loading…</textarea><div class="actions82"><button type="button" class="je-btn je-btn-secondary" data-copy-setup disabled>Copy Instructions</button>'+external('https://chatgpt.com/','Open ChatGPT')+'</div>');box.classList.add('hr-news-dialog14309');const area=box.querySelector('textarea'),button=box.querySelector('[data-copy-setup]');try{const response=await fetch('docs/LOCAL-EVENTS-SETUP.txt',{cache:'no-store'});if(!response.ok)throw Error('Setup instructions could not load. Reconnect and try again.');const record=await companyAccounts14319.load(settingsArea);const address=record?.data?.chatgptAccountEmail;area.value=(address?'Default ChatGPT administrator: '+address+'\nSign in with this account before setting up the task.\n\n':'')+(await response.text()).replaceAll('OonJai-Marketplace/Accounting',deployment14320.repository()||'[set repository in Installation & Handover]').replaceAll(' main branch', ' '+deployment14320.branch()+' branch').replaceAll("repository's main branch", "repository's "+deployment14320.branch()+" branch");button.disabled=false;button.onclick=async()=>{try{await navigator.clipboard.writeText(area.value);button.textContent='Copied'}catch{area.focus();area.select();box.querySelector('[role=alert]').textContent='Select and copy the instructions from this box.'}}}catch(e){area.value='';box.querySelector('[role=alert]').textContent=e.message}}
// Mount within the existing Google section, independently of receipt settings redraws.
let settingsHost;
function renderSettings(){
 const google=document.getElementById('googleSheets143129');
 if(!google)return;
 if(!settingsAllowed()){settingsHost?.remove();settingsHost=null;return;}
 if(!settingsHost){settingsHost=document.createElement('section');settingsHost.id='newsSheetsSettings143558';settingsHost.className='local-events-panel14310';}
 if(settingsHost.dataset.accountOwner14319&&settingsHost.dataset.accountOwner14319!==liveProfile.id){settingsHost.replaceChildren();delete settingsHost.dataset.accountLoading;delete settingsHost.dataset.accountOwner14319;settingsHost.dataset.accountLoad14319=String(Number(settingsHost.dataset.accountLoad14319||0)+1);}
 if(!google.contains(settingsHost))google.append(settingsHost);
 if(!document.getElementById(settingsArea)?.classList.contains('active')||google.closest('[hidden]'))return;
 if(!settingsHost.querySelector('[data-account-retry14319]'))void account(settingsHost);
}
function ready(){
 // Legacy sidebar routes are translated into the new popup surfaces without changing the current panel.
 const before=window.switchTab;window.switchTab=function(id,...args){
  if(id==='local-events'){void N.openFromBell();return;}
  if(id==='hr-calendar'){void C.openRail();return;}
  if(id==='local-events-account'){if(settingsAllowed()){const result=before.call(this,settingsArea,...args);window.settingsGroups14332?.chooseAccounting('google');return result;}return;}
  return before.call(this,id,...args);
 };
}
window.localEvents14310={render:()=>{},renderSettings,setup,selectSection:section=>N.openFromBell(section),open:()=>N.openFromBell()};window.addEventListener('DOMContentLoaded',ready,{once:true});window.addEventListener('account-access477',renderSettings);
})();
