/* English editorial feed; public proposals never change the calendar without approval. */
(()=>{'use strict';
const M=HRCalendarModel14306,C=hrCalendar14306,esc=v=>escapeHtml(String(v??''));
const state={feed:null,error:'',loading:null,lastFetch:0,owner:'',sheet:'',historyError:''};
const accounting=p=>p.section==='accounting';
const safeUrl=s=>{try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}};
function validate(feed){
 if(feed?.schema!==1||feed.language!=='en'||!M.valid(feed.checkedAt)||!Array.isArray(feed.items)||feed.items.length>500)throw Error('The news feed could not be verified.');
 const ids=new Set();for(const p of feed.items){if(!/^[a-z0-9-]{3,120}$/.test(p.id)||ids.has(p.id)||!/^\d{4}-\d{2}-\d{2}T/.test(p.revision)||!['holiday','festival','food','vegetarian','vegan','community','tax','payroll','sso','reporting','compliance','accounting'].includes(p.category)||!['confirmed','tentative','conflicting','awaiting-date'].includes(p.confidence)||!['accounting','community',undefined].includes(p.section)||!p.title||!p.summary||!p.location||!Array.isArray(p.sources)||!p.sources.length||p.sources.some(s=>!safeUrl(s.url)||!s.name||!['en','lo','other'].includes(s.language)))throw Error('A news item is incomplete.');
 if(p.start&&(!M.valid(p.start)||!M.valid(p.end)||p.end<p.start))throw Error('A news item has invalid dates.');if(p.confidence==='confirmed'&&!p.start)throw Error('A confirmed item needs dates.');ids.add(p.id)}return feed;
}
function allowed(){return C.state.ready&&C.state.owner===liveProfile?.id&&liveProfile?.role==='admin'&&liveProfile.status==='active'}
// Device-only decisions: no sync queue, calendar snapshot or cloud write on Dismiss.
function localKey(){return 'ojm_news_dismissals14396:'+encodeURIComponent(window.OJM_SUPABASE_URL||location.origin)+':'+C.state.owner}
function localDismissals(){if(!allowed())return {};const raw=localStorage.getItem(localKey());if(!raw)return {};const data=JSON.parse(raw);if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Saved news dismissals on this device are invalid.');return data}
function storeDismissals(data){localStorage.setItem(localKey(),JSON.stringify(data))}
function prepareConfig(data){
 const clean=M.clone(data),saved=clean.calendarNewsDecisions14309||{},legacy=Object.entries(saved).filter(([,d])=>d?.action==='dismissed');
 if(legacy.length){const local=localDismissals();for(const [id,d]of legacy)if(!local[id]||String(local[id].at||'')<String(d.at||''))local[id]=d;storeDismissals(local);for(const [id]of legacy)delete saved[id]}
 return clean;
}
async function migrateDismissals(){
 if(!allowed()||!Object.values(C.config().calendarNewsDecisions14309||{}).some(d=>d?.action==='dismissed'))return;
 const record=C.state.settings;
 try{await C.saveConfig(prepareConfig(C.config()),record)}catch{state.error='Earlier news dismissals could not finish moving to this device. Reopen Calendar when connected to retry.'}
}
function decisions(){const saved=C.config().calendarNewsDecisions14309||{};let local={};try{local=localDismissals()}catch{state.error='Saved news dismissals are unavailable on this device.'}const merged={...saved};for(const [id,d]of Object.entries(local)){const approval=saved[id];if(!approval||String(d.at||'')>=String(approval.at||''))merged[id]=d}return merged}
function visibleItems(){if(!allowed()||state.owner&&state.owner!==liveProfile?.id)return [];const history=decisions();return (state.feed?.items||[]).filter(p=>history[p.id]?.action!=='dismissed'||accounting(p)&&history[p.id]?.revision!==p.revision)}
function pending(){const history=decisions();return visibleItems().filter(p=>history[p.id]?.revision!==p.revision&&(accounting(p)||!p.end||p.end>=M.today()))}
function notices(){return ['accounting','community'].flatMap(section=>{const items=pending().filter(p=>(accounting(p)?'accounting':'community')===section);return items.length?[{noticeId:'news:'+section+':'+items.map(p=>p.id+':'+p.revision).sort().join('|'),type:section==='accounting'?'Accounting Updates':'Community & Marketing',title:items.length+' updates to review',count:items.length,detail:section==='accounting'?'High priority · Tax, payroll and compliance':'Events and promotion opportunities',target:'local-events',newsSection:section,groupKey:'news:'+section,critical:section==='accounting',priority:section==='accounting'?100:0}]:[]})}
function banner(){const n=pending().length;return '<div class="hr-news-banner14309"><div><strong>News and Events</strong><small>'+esc(state.error||((state.feed?'Sources checked '+formatAppDate(state.feed.checkedAt):'Loading publications…')+' · English · '+n+' to review'))+'</small></div><button type="button" class="je-btn je-btn-secondary" data-cal-news>Review News'+(n?' ('+n+')':'')+'</button></div>'}
function redraw(){C.render();window.localEvents14310?.render();window.refreshNotices1443?.()}
async function bridge(action,endpoint='google-journal-bridge'){const actor=liveProfile?.id,db=ojmDb,auth=await db.auth.getSession(),token=auth.data?.session?.access_token;if(!token)throw Error('Sign in to load news from Google Sheets.');const response=await fetch(OJM_SUPABASE_URL+'/functions/v1/'+endpoint,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action}),signal:AbortSignal.timeout(35000)});const result=await response.json();if(actor!==liveProfile?.id||db!==ojmDb)throw Error('Account changed. Reopen News.');if(!response.ok||result.error)throw Error(String(result.error||'News could not sync.').replace('News and Events → Account & Handover','Settings → Accounting → Google Drive and Sheets'));return result;}
async function connectNews(){
 const result=await bridge('connect','google-oauth-start'),target=new URL(result.authorization_url);
 if(target.origin!=='https://accounts.google.com')throw Error('Unexpected Google authorization destination.');
 location.assign(target.href);
}
async function syncHistory(){try{const r=await bridge('news-history');state.historyError=r.history?.error||'';}catch(e){state.historyError=e.message}redraw();}
const WEEK=7*86400000;
const mondayEight=Date.UTC(1970,0,5,1); // 08:00 in Vientiane
const weekStart=()=>mondayEight+Math.floor((Date.now()-mondayEight)/WEEK)*WEEK;
let attempted=0,weeklyTimer;
function armWeekly(){
 clearTimeout(weeklyTimer);
 weeklyTimer=setTimeout(()=>{if(!document.hidden)void refresh();},Math.max(1,weekStart()+WEEK-Date.now()));
}
async function refresh(force=false){
 if(!allowed())return;
 const actor=liveProfile.id,db=ojmDb,key=localKey()+':weekly-feed',week=weekStart();
 if(state.owner!==actor){
  Object.assign(state,{owner:actor,feed:null,loading:null,lastFetch:0,error:'',historyError:'',sheet:''});attempted=0;
  try{const saved=JSON.parse(localStorage.getItem(key));if(saved){state.feed=validate(saved.feed);state.sheet=saved.sheet;state.lastFetch=saved.at;}}catch{}
 }
 armWeekly();
 if(state.loading)return state.loading;
 if(!force&&(attempted===week||state.lastFetch>=week)||navigator.onLine===false)return;
 attempted=week;
 const current=()=>allowed()&&liveProfile.id===actor&&ojmDb===db&&state.owner===actor;
 const task=(async()=>{try{
  const r=await bridge('news-read');if(!current())return;
  state.feed=validate(r.feed);state.sheet=r.sheet;state.lastFetch=Date.now();state.error='';state.historyError=r.history?.error||'';
  try{localStorage.setItem(key,JSON.stringify({feed:state.feed,sheet:state.sheet,at:state.lastFetch}));}catch{}
 }catch(e){if(current())state.error=(state.feed?'Showing last loaded news. ':'')+e.message;}
 finally{if(current())redraw();}})();
 state.loading=task;
 try{return await task;}finally{if(state.loading===task)state.loading=null;}
}
function sources(p){return p.sources.map(s=>'<a href="'+esc(safeUrl(s.url))+'" target="_blank" rel="noopener noreferrer">'+esc(s.name)+'</a> ('+(s.language==='lo'?'Lao · English summary':s.language==='en'?'English':'English summary')+')').join(' · ')}
function row(p,decided=false){const decision=decisions()[p.id],old=C.allEvents(Number((p.start||M.today()).slice(0,4))).find(e=>e.id===p.id);return '<article class="'+(accounting(p)?'accounting-news143189':'')+'"><span class="news-category143189">'+(accounting(p)?'High priority · Accounting Updates':'Community &amp; Marketing')+'</span><h4>'+esc(p.title)+'</h4><small>'+esc(p.category+' · '+p.location+' · '+p.confidence.replaceAll('-',' '))+'</small><p><strong>'+esc(p.start?formatAppDate(p.start)+(p.end!==p.start?' – '+formatAppDate(p.end):''):'Date awaiting a confirmed announcement')+'</strong>'+(old&&p.start&&(old.start!==p.start||old.end!==p.end)?'<br>Currently in calendar: '+esc(formatAppDate(old.start)+' – '+formatAppDate(old.end)):'')+'</p><p>'+esc(p.summary)+'</p>'+(p.uncertainty?'<p class="hr-review-note14307">'+esc(p.uncertainty)+'</p>':'')+(p.restaurantIdea?'<p><b>Suggested action:</b> '+esc(p.restaurantIdea)+' <small>Suggestion, not a statement from the source.</small></p>':'')+'<p>'+sources(p)+'</p>'+(decided&&decision?.action==='approved'?'<small>Added to Calendar</small>':'')+'<div class="actions82">'+(!decided?'<button type="button" class="je-btn je-btn-secondary" data-news-review="'+p.id+'">Add to Calendar</button>':old?.type==='holiday'&&decision?.action==='approved'?'<button type="button" class="je-btn je-btn-secondary" data-news-review="'+p.id+'">Edit holiday</button>':'')+'<button type="button" class="je-btn je-btn-secondary" data-news-dismiss="'+p.id+'">Dismiss</button></div>'+'</article>'}
async function dismiss(id){C.guard(false);if(!allowed())throw Error('Reopen the calendar for your account.');const p=state.feed?.items.find(p=>p.id===id);if(!p)return;const local=localDismissals();local[id]={revision:p.revision,action:'dismissed',at:new Date().toISOString()};try{storeDismissals(local)}catch{throw Error('This device could not save the dismissal. Free some browser storage and try again.')}redraw()}
function review(id){C.guard();if(!allowed())throw Error('Reopen the calendar for your account.');const p=state.feed?.items.find(p=>p.id===id);if(!p)return;const data=M.clone(C.config()),record=C.state.settings?{...C.state.settings}:null,owner=C.state.owner,proposal=M.clone(p),existing=C.allEvents(Number((p.start||M.today()).slice(0,4))).find(e=>e.id===id);
 const decision=decisions()[id];if(existing?.type==='holiday'&&decision?.action==='approved'&&decision.revision===proposal.revision)return C.editEvent(id,existing.start);
 const body='<p>'+esc(p.summary)+'</p><p>'+sources(p)+'</p>'+(p.uncertainty?'<p class="hr-review-note14307">'+esc(p.uncertainty)+'</p>':'')+'<div class="hr-fields14306">'+field82('English title','title',p.title,'text','required maxlength="160"')+field82('Location','location',p.location,'text','required')+field82('From','start',p.start||'','date','required')+field82('Through','end',p.end||'','date','required')+select82('Attendance effect','effect',existing?.effect==='off'&&existing.type==='holiday'?'paid':existing?.effect||'none',[['none','No schedule change'],...(p.category==='holiday'?[]:[['off','Company day off']]),['paid','Paid holiday']])+select82('Event status','status',p.eventStatus||'scheduled',[['scheduled','Scheduled'],['cancelled','Cancelled']])+field82('Prepare / remind days before','reminderDays',existing?.reminderDays??180,'number','min="0" max="365" step="1" required')+(accounting(p)?'':C.employeePicker('Employees included'))+'</div><label class="check82"><input type="checkbox" name="verified" required> I have verified the dates, location and English summary.</label>';
 const box=C.dialog('Review before adding to Calendar',body,async f=>{C.guard();if(owner!==C.state.owner||owner!==liveProfile.id)throw Error('Your account changed; reopen this review.');if(!f.elements.verified.checked)throw Error('Verify this item before approving.');const d=Object.fromEntries(new FormData(f));const event={...existing,id:proposal.id,title:d.title.trim(),location:d.location.trim(),start:d.start,end:d.end,type:d.effect==='paid'||proposal.category==='holiday'?'holiday':'occasion',effect:accounting(proposal)?'none':d.effect==='paid'?'off':d.effect,...(accounting(proposal)?{}:C.employeeSelection(f)),status:d.status,reminderMonths:0,reminderDays:Number(d.reminderDays),publicHoliday:true,newsSection143189:accounting(proposal)?'accounting':'community',newsSummary143189:proposal.summary,approvedAt:new Date().toISOString(),approvedBy:owner,source:proposal.sources[0].url,sources:proposal.sources,notes:proposal.summary+'\nLocation: '+d.location+(proposal.restaurantIdea?'\nPlanning suggestion: '+proposal.restaurantIdea:''),updatedAt:new Date().toISOString(),newsRevision14309:proposal.revision};M.validateEvent(event);data.newsCalendarHistory143189||=[];for(const previous of data.approvedCalendarNews14309||[]){if(!data.newsCalendarHistory143189.some(h=>h.id===previous.id&&h.newsRevision14309===previous.newsRevision14309))data.newsCalendarHistory143189.push({...previous,approvedAt:previous.approvedAt||data.calendarNewsDecisions14309?.[previous.id]?.at});}data.newsCalendarHistory143189=data.newsCalendarHistory143189.filter(h=>!(h.id===event.id&&h.newsRevision14309===event.newsRevision14309));data.newsCalendarHistory143189.push(event);data.approvedCalendarNews14309=[...(data.approvedCalendarNews14309||[]).filter(e=>e.id!==event.id),event];data.holidayOverrides||={};delete data.holidayOverrides[event.id];data.calendarNewsDecisions14309||={};data.calendarNewsDecisions14309[event.id]={revision:proposal.revision,action:'approved',at:new Date().toISOString()};await C.saveConfig(data,record);await syncHistory()});if(!accounting(proposal))C.bindEmployeePicker(box,existing||{});if(accounting(proposal)){box.querySelector('[name=effect]').value='none';box.querySelector('[name=effect]').disabled=true;}box.classList.add('hr-news-dialog14309');box.querySelector('[type=submit]').textContent='Approve & Add';return box;
}
function ordered(items=visibleItems(),today=M.today()){
 const past=p=>!!p.end&&p.end<today,rank=p=>past(p)?2:p.start?0:1;
 return items.slice().sort((a,b)=>Number(accounting(b))-Number(accounting(a))||rank(a)-rank(b)||(rank(a)===2?(b.end||'').localeCompare(a.end||''):(a.start||'9999').localeCompare(b.start||'9999'))||a.title.localeCompare(b.title));
}
let newsDialog=null;
function open(section='accounting'){if(!allowed())return null;section=section==='community'?'community':'accounting';if(newsDialog?.open)newsDialog.close();const all=ordered(),rows=all.filter(p=>(accounting(p)?'accounting':'community')===section),history=decisions();const box=C.dialog('News','<div class="actions82 news-sections143189"><button type="button" class="je-btn je-btn-secondary" data-news-section="accounting" aria-pressed="'+(section==='accounting')+'">Accounting Updates ('+all.filter(accounting).length+')</button><button type="button" class="je-btn je-btn-secondary" data-news-section="community" aria-pressed="'+(section==='community')+'">Community &amp; Marketing ('+all.filter(p=>!accounting(p)).length+')</button><button type="button" class="je-btn je-btn-secondary" data-news-refresh>Refresh News</button>'+(state.sheet?'<a class="je-btn je-btn-secondary" href="https://docs.google.com/spreadsheets/d/'+encodeURIComponent(state.sheet)+'/edit" target="_blank" rel="noopener noreferrer">Open News Sheet</a>':'')+'</div><p>'+esc(state.error||(state.feed?'Sources last checked '+formatAppDate(state.feed.checkedAt):'No news loaded yet.'))+'</p><div class="hr-news-list14309">'+(rows.length?rows.map(p=>row(p,history[p.id]?.revision===p.revision)).join(''):'<p>No news to review in this category.</p>')+'</div>');newsDialog=box;box.classList.add('hr-news-dialog14309');box.querySelector('footer [data-close]').textContent='Close';box.addEventListener('close',()=>{if(newsDialog===box)newsDialog=null},{once:true});box.querySelectorAll('[data-news-section]').forEach(b=>b.onclick=()=>open(b.dataset.newsSection));box.querySelector('[data-news-refresh]').onclick=async e=>{e.target.disabled=true;await refresh(true);if(box.open&&allowed())open(section)};box.querySelectorAll('[data-news-review]').forEach(b=>b.onclick=()=>{box.close();review(b.dataset.newsReview)});box.querySelectorAll('[data-news-dismiss]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await dismiss(b.dataset.newsDismiss);if(box.open&&allowed())open(section)}catch(e){box.querySelector('[role=alert]').textContent=e.message;b.disabled=false}});return box;}
async function openFromBell(section='accounting'){const actor=liveProfile?.id;if(liveProfile?.role!=='admin'||liveProfile.status!=='active'||!actor)return false;if(!await C.load()||actor!==liveProfile?.id)return false;await refresh();if(actor!==liveProfile?.id||!allowed())return false;return !!open(section);}
window.addEventListener('account-access477',()=>{if(newsDialog?.open&&!allowed())newsDialog.close()});

window.hrCalendarNews14309={state,validate,refresh,pending,visibleItems,notices,banner,open,openFromBell,review,dismiss,row,decisions,ordered,accounting,connectNews,syncHistory,prepareConfig,migrateDismissals};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&allowed()&&weekStart()>Math.max(attempted,state.lastFetch))void refresh()});
})();
