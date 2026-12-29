/* Shared company calendar, leave/contract projections, and advance reminders. */
(()=>{'use strict';
const M=HRCalendarModel14306,$=id=>document.getElementById(id),esc=v=>escapeHtml(String(v??''));
const state={owner:null,loading:null,ready:false,error:'',settings:null,rows:[],month:M.today().slice(0,7),center:true};
const admin=()=>typeof liveProfile!=='undefined'&&liveProfile?.role==='admin'&&liveProfile.status==='active';
const config=()=>state.settings?.data||M.scheduleDefaults(ApplicationSettings.payroll);
const caption=e=>e.effect==='off'?(e.type==='holiday'?(e.paidHoliday===false?'Unpaid holiday':'Paid holiday'):'Day off'):e.effect==='half'?'Half-day':e.effect==='work'?'Working day':'Schedule unchanged';
const dateLabel=s=>formatAppDate(s);
function refreshPayroll235(){if(['hr-attendance','hr-leave','payroll-entries','payroll-deductions','payroll-overview'].includes(document.querySelector('.tab-content.active')?.id))renderWork82();}
const monthBadge=s=>new Intl.DateTimeFormat('en-GB',{month:'short',timeZone:'UTC'}).format(new Date(s+'T00:00:00Z'));
function guard(requireConnection=true){if(!admin())throw Error('Active administrator access required.');if(requireConnection&&(navigator.onLine===false||window.offline14239?.offline?.()||window.sessionCache14333?.localMode))throw Error('Reconnect to save company calendar changes.');if(!state.ready)throw Error('The company calendar is not loaded. Retry before saving.');}
async function calendarSettings(){
 const read=async()=>{const result=await ojmDb.from('hr_calendar_settings14306').select('*').eq('id',true).maybeSingle();if(result.error)throw result.error;return {data:result.data}};
 try{return await offline14239.snapshot('hr-calendar-settings',read)}
 catch(error){if(!offline14239.offline?.())throw error;return read()} // Older installations cached this query directly.
}
async function load(force=false){if(!admin()){state.owner=null;state.ready=false;state.settings=null;state.rows=[];return false}const actor=liveProfile.id;if(state.loading)return state.loading;if(!force&&state.ready&&state.owner===actor)return true;if(state.owner!==actor){state.ready=false;state.settings=null;state.rows=[];}state.owner=actor;
 state.loading=(async()=>{try{const [settings,events]=await Promise.all([calendarSettings(),offline14239.snapshot('hr-calendar-events14333',async()=>{const rows=[];for(let offset=0;;offset+=500){const r=await ojmDb.from('hr_calendar_events14306').select('*').order('id').range(offset,offset+499);if(r.error)throw r.error;rows.push(...r.data);if(r.data.length<500)return {data:rows}}})]);if(settings.error)throw settings.error;if(!admin()||actor!==liveProfile.id)return false;state.settings=settings.data;state.rows=events.data;state.ready=true;state.error='';await window.hrCalendarNews14309?.migrateDismissals();return true}catch(e){if(actor===liveProfile?.id){state.error='Company calendar could not load. Check the connection and HR calendar setup.';state.ready=false;}return false}finally{state.loading=null;if(admin()&&actor===liveProfile.id){render();refreshPayroll235();window.refreshNotices1443?.();void window.hrCalendarNews14309?.refresh();}}})();return state.loading;
}
async function save(table,data,record,id){guard();const actor=liveProfile.id,payload={data,version:record?record.version+1:1,...(!record&&id!==undefined?{id}:{})};const q=record?ojmDb.from(table).update(payload).eq('id',record.id).eq('version',record.version):ojmDb.from(table).insert(payload);const r=await q.select('*');if(r.error)throw r.error;if(!r.data?.length)throw Error('This record changed elsewhere. Reopen it before saving.');if(!admin()||actor!==liveProfile.id)throw Error('Your account changed; reopen the calendar.');return r.data[0]}
async function saveConfig(data,record=state.settings){state.settings=await save('hr_calendar_settings14306',window.hrCalendarNews14309?.prepareConfig(data)||data,record,true);window.offline14239?.rememberSnapshot?.('hr-calendar-settings',{data:state.settings});changed()}
async function saveEvent(data,record){M.validateEvent(data);const saved=await save('hr_calendar_events14306',data,record);state.rows=[saved,...state.rows.filter(r=>r.id!==saved.id)];window.offline14239?.rememberSnapshot?.('hr-calendar-events14333',{data:state.rows});changed();return saved}
let currentDay477=M.today();
function dayChanged477(){
 window.activity477?.cancel('calendar-day');if(!admin())return;
 const today=M.today();
 if(today!==currentDay477){if(state.month===currentDay477.slice(0,7))state.month=today.slice(0,7);currentDay477=today;changed();}
 // Calendar dates are in Laos even when this device uses another timezone.
 window.activity477?.at('calendar-day',Date.parse(M.addDays(today,1)+'T00:00:00+07:00'),dayChanged477);
}
function changed(){window.activity477?.changed('calendar');window.workspaceViews14364?.invalidate('payroll',false);window.localEvents14310?.render();state.center=true;render();window.refreshNotices1443?.();refreshPayroll235();}
function linked(){const leaves=Work82.leaves.filter(r=>r.data.status!=='cancelled').map(r=>{const d=r.data,employee=Work82.employees.find(e=>e.id===d.employeeId);return {id:'leave:'+r.id,recordId:r.id,employeeId:d.employeeId,title:(employee?.data.name||'Employee')+' · '+d.type+' leave',start:d.from,end:d.to,type:'leave',status:d.status,reminderMonths:Number(d.reminderMonths14306||0),reminderDays:Number(d.reminderDays14306??7),effect:'none',notes:d.notes,linked:true}}).filter(e=>M.valid(e.start)&&M.valid(e.end));
 const contracts=Work82.employees.flatMap(e=>(e.data.contracts99||[]).flatMap(c=>{if(!M.valid(c.end))return[];return [{id:'contract:'+e.id+':'+c.id,employeeId:e.id,recordId:c.id,title:e.data.name+' · '+(c.status==='vacation'?'Renewal after vacation':'Contract ends'),start:c.status==='vacation'&&M.valid(c.renewal)?c.renewal:c.end,end:c.status==='vacation'&&M.valid(c.renewal)?c.renewal:c.end,type:'contract',status:c.status||'active',reminderMonths:Number(c.reminderMonths??1),reminderDays:Number(c.reminderDays||0),effect:'none',notes:c.title,linked:true}]}));return [...leaves,...contracts];}
function allEvents(year=Number(state.month.slice(0,4))){const own=M.events(year,state.rows,config().holidayOverrides,config().approvedCalendarNews14309,config());return [...own,...linked()].sort((a,b)=>a.start.localeCompare(b.start)||a.title.localeCompare(b.title))}
function reminders(){if(!admin()||!Work82.loaded||Work82.owner!==liveProfile.id||state.owner!==liveProfile.id)return[];const year=Number(M.today().slice(0,4));const list=[...new Map([year-1,year,year+1].flatMap(allEvents).map(e=>[e.id,e])).values()];const due=M.upcoming(list);const overdue=list.filter(e=>e.type==='contract'&&!['ended','terminated','renewed','cancelled'].includes(e.status)&&e.end<M.today());return [...overdue,...due].sort((a,b)=>a.start.localeCompare(b.start));}
let inbox={actor:null,rows:[],version:0,error:''};
function hubNotices(){return admin()&&inbox.actor===liveProfile.id?inbox.rows.map(r=>({type:'HR leave request',noticeId:'hub-leave-'+r.id,title:'Leave request · '+r.submitted_name,detail:dateLabel(r.starts)+' · '+r.kind,target:'hr-leave'})):[];}
let inboxJob459=null,inboxReady459=false,inboxClient459=null;
let inboxWatch=null;
function stopInboxWatch(){
 const previous=inboxWatch;inboxWatch=null;
 if(previous)void previous.db.removeChannel(previous.channel);
}
function watchInbox(){
 const db=typeof ojmDb==='undefined'?null:ojmDb,actor=admin()?liveProfile.id:null;
 if(inboxWatch&&(inboxWatch.db!==db||inboxWatch.actor!==actor||document.hidden||navigator.onLine===false))stopInboxWatch();
 if(!actor||!db?.channel||document.hidden||navigator.onLine===false||inboxWatch)return;
 const channel=db.channel('hr-leave-inbox:'+actor),watch={channel,actor,db,dirty:false,running:false};
 inboxWatch=watch;
 const current=()=>inboxWatch===watch&&admin()&&liveProfile.id===actor&&ojmDb===db;
 async function refresh(){
  if(!current())return;
  watch.dirty=true;
  if(watch.running)return;
  watch.running=true;
  try{
   if(inboxJob459)await inboxJob459;
   while(current()&&watch.dirty){watch.dirty=false;await loadInbox(true);}
  }finally{watch.running=false;}
 }
 channel.on('postgres_changes',{event:'UPDATE',schema:'public',table:'hub_leave_inbox_signal'},refresh)
  .subscribe(status=>{if(status==='SUBSCRIBED')void refresh();});
}
async function loadInbox(force=false){
 const actor=admin()?liveProfile.id:null,db=ojmDb;
 if(inbox.actor!==actor||inboxClient459!==db){inbox={actor,rows:[],version:inbox.version+1,error:''};inboxReady459=false;inboxJob459=null;inboxClient459=db;}
 if(!actor||!db)return;
 if(inboxJob459)return inboxJob459;
 if(!force&&inboxReady459)return;
 const version=++inbox.version;
 const job=(async()=>{try{
 const read=()=>db.from('hub_leave_intake').select('id,employee_id,submitted_name,kind,starts,ends,reason,workdays,received,form_details').eq('disposition','new').order('received',{ascending:false});
 const result=await (force&&window.offline14239?.freshReads?offline14239.freshReads(read):read());
 if(!admin()||actor!==liveProfile.id||db!==ojmDb||version!==inbox.version)return;
 inbox.error=result.error?'Hub requests could not be refreshed.':'';
 if(!result.error){inbox.rows=result.data||[];inboxReady459=true;inbox.version++;}
 }catch(error){if(actor===liveProfile?.id&&version===inbox.version)inbox.error='Hub requests could not be refreshed.';}
 finally{if(actor===liveProfile?.id&&version===inbox.version){window.refreshNotices1443?.();paintInbox();}}})();
 inboxJob459=job;try{await job;}finally{if(inboxJob459===job)inboxJob459=null;}
}
function paintInbox(){
 const host=document.querySelector('#hr-leave [data-hub-inbox]');if(!host||!admin())return;
 const key=String(inbox.version)+'|'+String(inbox.actor)+'|'+inbox.error+'|'+inbox.rows.length+'|'+String(inboxReady459);
 if(host.dataset.inbox466===key)return;host.dataset.inbox466=key;host.replaceChildren();
 const heading=document.createElement('header'),title=document.createElement('h4');title.textContent='Hub requests';heading.append(title);host.append(heading);
 const status=document.createElement('span');status.className='hr-inbox-status466';status.setAttribute('role','status');status.textContent=inbox.error||(inbox.actor!==liveProfile.id?'Not checked':!inbox.rows.length?'No pending requests':inbox.rows.length+' pending');heading.append(status);
 const actions=document.createElement('div');actions.className='actions82';heading.append(actions);
 const refresh=document.createElement('button');refresh.type='button';refresh.textContent='Refresh requests';refresh.onclick=()=>loadInbox(true);actions.append(refresh);
 if(inbox.actor!==liveProfile.id)return;
 const rejected=document.createElement('button');rejected.type='button';rejected.textContent='Rejected requests';actions.append(rejected);
 rejected.onclick=async()=>{
   const actor=liveProfile.id,db=ojmDb,box=dialog('Rejected Hub Requests','<div data-rejections466 role="status">Loading decisions…</div>');
   const current=()=>box.isConnected&&admin()&&actor===liveProfile.id&&db===ojmDb;
   try{
    const {data,error}=await db.from('hub_leave_intake').select('employee_id,kind,starts,ends,decided_at').eq('disposition','rejected').order('decided_at',{ascending:false}).limit(100);
    if(!current())return;
    const list=box.querySelector('[data-rejections466]');list.textContent=error?'Could not load decisions.':!data?.length?'No rejected requests.':'';
    for(const r of data||[]){const line=document.createElement('p');line.textContent=(Work82.employees.find(e=>e.id===r.employee_id)?.data.name||'Employee')+' · '+r.kind+' · '+dateLabel(r.starts)+' – '+dateLabel(r.ends)+' · Rejected '+dateLabel(String(r.decided_at||'').slice(0,10));list.append(line);}
   }catch{if(current())box.querySelector('[data-rejections466]').textContent='Could not load decisions. Check the connection and try again.';}
 };
 for(const r of inbox.rows){
   const panel=document.createElement('article'),title=document.createElement('h4');panel.className='hr-history-employee459';
   const employee=(Work82.employees||[]).find(e=>e.id===r.employee_id);
   title.textContent=r.submitted_name+' · '+r.kind+' · '+dateLabel(r.starts);panel.append(title);
   let working='';if(employee&&state.ready)try{working=' · '+M.leaveDays(r.starts,r.ends,r.employee_id,config(),state.rows,ApplicationSettings.payroll)+' working day(s)'}catch{working=' · Review working days in HR'}
   const info=document.createElement('p');info.textContent='Employee on file: '+(employee?.data.name||'Load employee records')+' · '+dateLabel(r.starts)+' – '+dateLabel(r.ends)+' · '+(1+(Date.parse(r.ends)-Date.parse(r.starts))/86400000)+' calendar day(s) in span'+working+(r.starts.slice(0,7)!==r.ends.slice(0,7)?' · Review and approve each month in Leave Records.':'');panel.append(info);
   if(employee&&r.kind==='vacation'){
     const bal=window.vacationLedger.balance(employee,r.starts);
     if(bal){const detail=document.createElement('p');detail.textContent='Available on first day: '+bal.available+' · Used this entitlement year: '+bal.used;panel.append(detail);}
   }
   const reason=document.createElement('p');reason.textContent=r.reason;panel.append(reason);if(r.form_details){const answers=document.createElement('p');answers.textContent='Supervisor / coverage: '+(r.form_details.coverage459||'Not recorded')+' · Enough leave time: '+(r.form_details.enoughTime459||'Not recorded')+(r.form_details.timeOff459?' · '+r.form_details.timeOff459:'');panel.append(answers);}
   const print=document.createElement('button');print.type='button';print.textContent='Print request';
   print.setAttribute('aria-label','Print request for '+r.submitted_name+' · '+dateLabel(r.starts));
   print.onclick=()=>{if(admin()&&inbox.actor===liveProfile.id&&inboxClient459===ojmDb&&inbox.rows.includes(r))window.printHubLeaveRequest(r);};panel.append(print);
   const paid=document.createElement('select');paid.setAttribute('aria-label','Payment treatment');for(const [v,t] of [['','Select payment treatment'],['yes','Paid'],['no','Unpaid']])paid.add(new Option(t,v));panel.append(paid);if(r.kind==='unpaid'){paid.value='no';paid.disabled=true;}
   for(const [action,label] of [['import','Review for approval'],['reject','Reject']]){
     const button=document.createElement('button');button.type='button';button.textContent=label;panel.append(button);
     button.onclick=async()=>{
       if(action==='import'&&!paid.value){paid.focus();return;}
       if(!confirm(action==='import'?'Move this request to Leave Records for your approval?':'Reject this request and discard the submitted name and reason?'))return;
       button.disabled=true;
       try{const result=await ojmDb.rpc('hub_review_leave',{p_key:r.id,p_action:action,p_paid:paid.value==='yes'});if(result.error)throw result.error;
       await loadInbox(true);if(action==='import'){await window.loadWork82?.(true);window.hrWorkspace14306?.openLeave(r.id);}}
       catch(error){status.textContent=error.message||'Request could not be reviewed.';}finally{button.disabled=false;}
     };
   }
   host.append(panel);
 }
}
function notices(){return [...hubNotices(),...(window.hrCalendarNews14309?.notices()||[]),...reminders().map(e=>({type:e.type==='contract'?'Contract review':e.type==='leave'?'Employee leave':'Upcoming event',title:e.title,detail:dateLabel(e.start)+(e.end<M.today()?' · Review overdue':''),target:'hr-calendar',hrEventId:e.id}))]}
function snapshot(){return {settings:M.clone(config()),events:M.clone(state.rows),capturedAt:new Date().toISOString()}}
function day(date,employeeId,run){if((run?.status==='finalized'||!!run?.correction277)&&!run.calendarSnapshot14306)return null;if((run?.status!=='finalized'&&!run?.correction277)&&!state.ready)return null;const data=(run?.status==='finalized'||!!run?.correction277)?run.calendarSnapshot14306:null;return M.dayInfo(date,employeeId,data?.settings||config(),data?.events||state.rows,run?.settingsSnapshot?.payroll||ApplicationSettings.payroll)}
function errorBox(){return state.error?'<p class="notice82 warn82">'+esc(state.error)+' <button type="button" data-cal-retry>Retry</button> <a href="setup/INSTALL-HR-CALENDAR-v143.06.sql" download>HR setup SQL</a></p>':''}
function dialog(title,body,submit){
 const actor=liveProfile?.id,client=ojmDb;const box=document.createElement('dialog');box.className='hr-dialog14306';box.innerHTML='<form><header><h3>'+esc(title)+'</h3><button type="button" data-close aria-label="Close">×</button></header><div class="hr-dialog-body14306">'+body+'<p role="alert"></p></div><footer><button type="button" class="je-btn je-btn-secondary" data-close>Cancel</button>'+(submit?'<button type="submit" class="je-btn primary82">Save</button>':'')+'</footer></form>';document.body.append(box);
 let saving=false;const close=()=>{if(saving)return;box.close();box.remove()};box.querySelectorAll('[data-close]').forEach(b=>b.onclick=close);box.addEventListener('cancel',e=>{if(saving)e.preventDefault()});box.addEventListener('close',()=>box.remove());
 if(submit)box.querySelector('form').onsubmit=async e=>{e.preventDefault();if(saving)return;saving=true;const controls=[...box.querySelectorAll('[data-close],button[type=submit],button[data-save-continue]')];controls.forEach(b=>b.disabled=true);box.setAttribute('aria-busy','true');box.querySelector('[role=alert]').textContent='';try{if(actor!==liveProfile?.id||client!==ojmDb)throw Error('Reopen this dialog for the current account.');const result=await submit(e.currentTarget,box);saving=false;if(result!==false)close()}catch(error){box.querySelector('[role=alert]').textContent=error.message}finally{saving=false;controls.forEach(b=>b.disabled=false);box.removeAttribute('aria-busy')}};
 box.showModal();if(railCalendar?.open){box.setAttribute('data-rail-dismiss','');window.RailTools379?.outside(box,()=>box.querySelector('[data-close]').click());}return box;
}
function employeePicker(title){
 return '<fieldset class="hr-wide14306 calendar-employees"><legend>'+esc(title)+'</legend><label class="check82"><input type="checkbox" data-all-employees> Everyone</label><div data-employee-list></div><small role="status"></small></fieldset>';
}
function bindEmployeePicker(box,event){
 const picker=box.querySelector('.calendar-employees'),list=picker.querySelector('[data-employee-list]'),all=picker.querySelector('[data-all-employees]'),status=picker.querySelector('[role=status]');
 const actor=liveProfile.id,client=ojmDb,selected=new Set(event.employeeIds||[]);
 const choices=()=>[...list.querySelectorAll('[data-employee-id]')];
 let everyone=!M.selectedEmployees(event);
 function update(){
  const checks=choices(),count=checks.filter(input=>input.checked).length;
  all.checked=everyone;all.indeterminate=!everyone&&count>0&&count<checks.length;
  picker.dataset.scope=everyone?'all':'selected';
  status.textContent=everyone?'Applies to everyone.':count?count+' of '+checks.length+' employees included.':'No employees included.';
 }
 async function show(){
  try{
   if(!Work82.loaded||Work82.owner!==actor){
    status.textContent='Loading employee names…';all.disabled=true;
    await loadWork82();
   }
   if(!box.isConnected||actor!==liveProfile?.id||client!==ojmDb)return;
   if(!Work82.loaded||Work82.owner!==actor)throw Error('Employee names could not be loaded.');
   const rows=orderedEmployees82().filter(r=>(r.data.active!==false&&!r.data.archived)||selected.has(r.id));
   const names=new Map(rows.map(r=>[r.id,(r.data.name||r.id)+(r.data.employmentStatus==='probationary'?' · Probationary':'')]));
   for(const id of selected)if(!names.has(id))names.set(id,'Previously assigned employee · '+id);
   list.innerHTML=[...names].map(([id,name])=>'<label class="check82"><input type="checkbox" data-employee-id="'+esc(id)+'"> '+esc(name)+'</label>').join('');
   for(const input of choices())input.checked=everyone||selected.has(input.dataset.employeeId);
   all.disabled=false;picker.dataset.ready='true';update();
  }catch{
   if(!box.isConnected||actor!==liveProfile?.id||client!==ojmDb)return;
   all.disabled=true;status.textContent='Employee names are unavailable. ';
   const retry=document.createElement('button');retry.type='button';retry.textContent='Reload employees';retry.onclick=show;status.append(retry);
  }
 }
 all.onchange=()=>{everyone=all.checked;for(const input of choices())input.checked=everyone;update()};
 list.onchange=()=>{everyone=false;update()};
 void show();
}
function employeeSelection(form){
 const picker=form.querySelector('.calendar-employees');
 if(picker.dataset.ready!=='true')throw Error('Load the employee list before saving.');
 const employeeScope=picker.dataset.scope;
 const employeeIds=employeeScope==='all'?[]:[...picker.querySelectorAll('[data-employee-id]')].filter(input=>input.checked).map(input=>input.dataset.employeeId);
 return {employeeScope,employeeIds};
}
function eventForm(event={}){const e={title:'',start:M.today(),end:M.today(),type:'occasion',effect:'none',status:'scheduled',reminderMonths:1,reminderDays:0,workStart:'08:00',workEnd:'12:00',...event};return '<div class="hr-fields14306">'+field82('Title','title',e.title,'text','required maxlength="160"')+select82('Type','type',e.type,[['holiday','Company holiday'],['occasion','Company occasion'],['project','Project timeline'],['workday','Work schedule exception']])+field82('From','start',e.start,'date','required')+field82('Through','end',e.end,'date','required')+select82('Attendance','effect',e.effect,[['none','No schedule change'],['off',e.type==='holiday'?'No work — paid holiday':'No work — day off'],['half','Half working day'],['work','Full working day']])+select82('Holiday pay','paidHoliday',e.paidHoliday===false?'unpaid':'paid',[['paid','Paid holiday'],['unpaid','Unpaid holiday / non-working day']])+select82('Status','status',e.status,[['scheduled','Scheduled'],['completed','Completed'],['cancelled','Cancelled']])+field82('Work begins','workStart',e.workStart,'time')+field82('Work ends','workEnd',e.workEnd,'time')+field82('Remind months before','reminderMonths',e.reminderMonths,'number','min="0" max="12" step="1" required')+field82('Additional days before','reminderDays',e.reminderDays,'number','min="0" max="365" step="1" required')+employeePicker(e.type==='holiday'?'Paid holiday recipients':'Employees included')+'<label class="hr-wide14306">Notes<textarea name="notes" rows="3" maxlength="2000">'+esc(e.notes||'')+'</textarea></label></div>'}
function editEvent(id='',selectedDate='',newType='occasion'){if(!admin())return;const existing=allEvents(Number((selectedDate||state.month).slice(0,4))).find(e=>e.id===id)||[Number(state.month.slice(0,4))-1,Number(state.month.slice(0,4))+1].flatMap(allEvents).find(e=>e.id===id);if(existing?.annualRuleId){const r=M.annualRules(existing.annualYear,config()).find(x=>x.id===existing.annualRuleId);if(r)return annualDateEditor(r,existing.annualYear);}if(existing?.linked)return open(id);const cancelledPublic=id&&M.holidays(Number((selectedDate||state.month).slice(0,4))).find(x=>x.id===id);const event=existing||(cancelledPublic?{...cancelledPublic,...config().holidayOverrides?.[id]}:null)||{start:selectedDate||M.today(),end:selectedDate||M.today(),type:newType,effect:newType==='holiday'?'off':'none'},record=state.rows.find(r=>r.id===id)?{...state.rows.find(r=>r.id===id)}:undefined,settingsRecord=state.settings?{...state.settings}:null,settingsData=M.clone(config());const box=dialog(existing?'Edit '+(existing.type==='holiday'?'holiday':'company event'):newType==='holiday'?'Add Holiday':'Add company event',eventForm(event)+(existing?.publicHoliday?'<p class="hr-source14306">Lao calendar observance. <a target="_blank" rel="noopener" href="'+esc(existing.source||M.source)+'">Published holiday list</a>. '+(existing.newsRevision14309?'Approved from News & Events.':existing.verifiedYear?'Published date; local observances do not automatically close the company.':'Confirm substitute dates for this year.')+'</p>':''),async f=>{const d=Object.fromEntries(new FormData(f));Object.assign(d,employeeSelection(f));if(d.type==='holiday')d.paidHoliday=d.paidHoliday!=='unpaid';else delete d.paidHoliday;d.reminderMonths=Number(d.reminderMonths);d.reminderDays=Number(d.reminderDays);d.updatedAt=new Date().toISOString();M.validateEvent(d);if(existing?.publicHoliday||cancelledPublic){settingsData.holidayOverrides||={};settingsData.holidayOverrides[id]=d;await saveConfig(settingsData,settingsRecord)}else await saveEvent(d,record);});bindEmployeePicker(box,event);const form=box.querySelector('form');const syncHoliday=()=>{const holiday=form.elements.type.value==='holiday';form.querySelector('.calendar-employees legend').textContent=holiday?'Paid holiday recipients':'Employees included';if(holiday&&form.elements.effect.value==='none')form.elements.effect.value='off';form.elements.effect.querySelector('[value=off]').textContent=holiday?'No work — holiday':'No work — day off';form.elements.paidHoliday.closest('label').hidden=!holiday;form.elements.paidHoliday.disabled=!holiday;};form.elements.type.addEventListener('change',syncHoliday);syncHoliday();return box}
function annualRuleEditor(rule=null,year=Number(state.month.slice(0,4))){
 guard(false);const currentYear=Number(M.today().slice(0,4)),effective=Math.max(currentYear,year),record=state.settings?{...state.settings}:null,data=M.clone(config());
 const initial=rule||{title:'',kind:'fixed',monthDay:'01-01',days:1,paidHoliday:true,employeeScope:'all'};
 const box=dialog(rule?'Edit annual holiday rule':'Add annual company holiday','<div class="hr-fields14306">'+field82('Holiday name','title',initial.title,'text','required maxlength="160"')+select82('Date type','kind',initial.kind,[['fixed','Fixed annual date'],['movable','Movable annual date']])+field82('Effective from year','fromYear',rule?.adoptingPublic?Math.max(effective,currentYear+1):effective,'number','min="'+currentYear+'" max="9998" step="1" required')+select82('Annual month','annualMonth',(initial.monthDay||'01-01').slice(0,2),Array.from({length:12},(_,i)=>[String(i+1).padStart(2,'0'),monthBadge('2000-'+String(i+1).padStart(2,'0')+'-01')]))+field82('Annual day','annualDay',Number((initial.monthDay||'01-01').slice(3)),'number','min="1" max="31" step="1" required')+field82('Number of days','days',initial.days||1,'number','min="1" max="31" step="1" required')+select82('Holiday pay','paid',initial.paidHoliday===false?'unpaid':'paid',[['paid','Paid holiday'],['unpaid','Unpaid holiday / non-working day']])+employeePicker('Employees included')+'<label class="hr-wide14306">Notes<textarea name="notes" rows="2" maxlength="2000">'+esc(initial.notes||'')+'</textarea></label></div><p>Fixed dates repeat each year. Movable dates remain unconfirmed until you approve the actual dates for that year. Changes to a rule apply from the effective year; confirmed dates remain saved.</p>',async f=>{
 const d=Object.fromEntries(new FormData(f)),fromYear=Number(d.fromYear),next=M.validateAnnualRule({id:rule?.id||crypto.randomUUID(),title:d.title.trim(),kind:d.kind,fromYear,monthDay:d.annualMonth?d.annualMonth+'-'+String(d.annualDay).padStart(2,'0'):'01-01',...(rule?.publicKey?{publicKey:rule.publicKey}:{}),days:Number(d.days||1),paidHoliday:d.paid==='paid',...employeeSelection(f),notes:d.notes.trim(),updatedAt:new Date().toISOString()});
 if(fromYear<currentYear)throw Error('Choose this year or a future year.');
 data.annualHolidayRules559=[...(data.annualHolidayRules559||[]).filter(r=>!(r.id===next.id&&r.fromYear===fromYear)),next];if(rule?.adoptingPublic){data.annualHolidayDates559||={};for(const [oldId,old] of Object.entries(data.holidayOverrides||{})){const m=oldId.match(/^la-(\d{4})-(.+)$/);if(m&&m[2]===rule.publicKey&&Number(m[1])>=fromYear){const newId=M.annualId(next,Number(m[1]));if(!data.annualHolidayDates559[newId])data.annualHolidayDates559[newId]=old.status==='cancelled'?{cancelled:true}:{start:old.start,end:old.end,legacyOverride:old};}}}await saveConfig(data,record);
 });bindEmployeePicker(box,initial);const f=box.querySelector('form'),sync=()=>{const fixed=f.elements.kind.value==='fixed';for(const name of ['annualMonth','annualDay','days']){f.elements[name].closest('label').hidden=!fixed;f.elements[name].disabled=!fixed;}};f.elements.kind.onchange=sync;sync();return box;
}
function annualDateEditor(rule,year){
 guard(false);const record=state.settings?{...state.settings}:null,data=M.clone(config()),id=M.annualId(rule,year),old=M.annualOccurrence(rule,year,data),saved=data.annualHolidayDates559?.[id];
 const box=dialog(rule.title+' · '+year,'<div class="hr-fields14306">'+field82('Confirmed from','start',old?.start||saved?.start||'','date','required')+field82('Confirmed through','end',old?.end||saved?.end||'','date','required')+select82('This year','status',saved?.cancelled?'cancelled':'confirmed',[['confirmed','Confirmed holiday'],['awaiting','Awaiting confirmation / reset dates'],['cancelled','Not observed this year']])+'</div><p>This changes only the selected year. Annual dates in other years and finalized payroll snapshots stay unchanged.</p>',async f=>{
 const d=Object.fromEntries(new FormData(f));data.annualHolidayDates559||={};
 if(d.status==='awaiting')delete data.annualHolidayDates559[id];
 else if(d.status==='cancelled')data.annualHolidayDates559[id]={cancelled:true,start:d.start||'',end:d.end||''};
 else{if(!M.valid(d.start)||!M.valid(d.end)||d.start>d.end||d.start.slice(0,4)!==String(year)||d.end>M.addDays(d.start,30))throw Error('Choose 1–31 confirmed holiday days beginning in '+year+'.');data.annualHolidayDates559[id]={...(saved?.legacyOverride?{legacyOverride:saved.legacyOverride}:{}),start:d.start,end:d.end};}
 await saveConfig(data,record);
 });const f=box.querySelector('form'),sync=()=>{for(const n of ['start','end'])f.elements[n].required=f.elements.status.value==='confirmed';};f.elements.status.onchange=sync;sync();return box;
}
function manageHolidays(year=Number(state.month.slice(0,4))){
 guard(false);const settings=config(),rules=M.annualRules(year,settings),built=M.publicHolidays(year,settings),oneTime=allEvents(year).filter(e=>e.type==='holiday'&&!e.annualRuleId&&!built.some(b=>b.id===e.id)&&e.start<=year+'-12-31'&&e.end>=year+'-01-01');
 const row=(name,type,dates,buttons)=>'<tr><td>'+esc(name)+'</td><td>'+esc(type)+'</td><td>'+esc(dates)+'</td><td>'+buttons+'</td></tr>';
 const button=(action,id,label)=>'<button type="button" class="je-btn je-btn-secondary" data-holiday559="'+action+'" data-id="'+esc(id)+'">'+label+'</button>';
 const body='<div class="actions82"><button type="button" class="je-btn je-btn-primary" data-holiday559="add">Add Annual Holiday</button><button type="button" class="je-btn je-btn-secondary" data-holiday559="once">Add One-time Holiday</button></div><label>Calendar year <input type="number" min="1900" max="9998" value="'+year+'" data-holiday-year559></label><h4>Annual company holidays</h4><div class="table-scroll"><table><thead><tr><th>Holiday</th><th>Date type</th><th>'+year+' dates</th><th>Actions</th></tr></thead><tbody>'+ (rules.map(r=>{const e=M.annualOccurrence(r,year,settings),status=settings.annualHolidayDates559?.[M.annualId(r,year)]?.cancelled?'Not observed this year':e?dateLabel(e.start)+(e.end!==e.start?' – '+dateLabel(e.end):''):'Awaiting confirmation';return row(r.title,r.kind==='fixed'?'Fixed annual':'Movable annual',status,button('dates',r.id,e?'Adjust '+year:'Confirm '+year)+' '+button('edit',r.id,'Edit rule')+' '+button('retire',r.id,'Retire'));}).join('')||'<tr><td colspan="4">No custom annual holidays.</td></tr>')+'</tbody></table></div><h4>Existing public holidays</h4><div class="table-scroll"><table><thead><tr><th>Holiday</th><th>Date type</th><th>'+year+' dates</th><th>Actions</th></tr></thead><tbody>'+built.map(b=>{const e={...b,...settings.holidayOverrides?.[b.id]};return row(e.title,b.id.endsWith('-women-observed')?'One-time substitute':'Annual published date',e.status==='cancelled'?'Not observed this year':dateLabel(e.start)+(e.end!==e.start?' – '+dateLabel(e.end):''),button('public',b.id,'Adjust '+year)+(b.id.endsWith('-women-observed')?'':' '+button('policy',b.id,'Set annual rule')))}).join('')+'</tbody></table></div><h4>One-time company holidays</h4><div class="table-scroll"><table><thead><tr><th>Holiday</th><th>Date type</th><th>Dates</th><th>Actions</th></tr></thead><tbody>'+(oneTime.map(e=>row(e.title,'One-time',dateLabel(e.start)+(e.end!==e.start?' – '+dateLabel(e.end):''),button('once-edit',e.id,'Edit'))).join('')||'<tr><td colspan="4">No additional one-time holidays.</td></tr>')+'</tbody></table></div>';
 const box=dialog('Manage company holidays',body);box.classList.add('holiday-manager559');box.querySelector('footer [data-close]').textContent='Close';
 const reopen=y=>{box.close();manageHolidays(y)};
 box.querySelector('[data-holiday-year559]').onchange=e=>{const y=Number(e.target.value);if(Number.isInteger(y)&&y>=1900&&y<=9998)reopen(y)};
 box.querySelectorAll('[data-holiday559]').forEach(b=>b.onclick=()=>{const action=b.dataset.holiday559,id=b.dataset.id,r=rules.find(v=>v.id===id);box.close();let next;
 if(action==='add')next=annualRuleEditor(null,year);else if(action==='once')next=editEvent('',year===Number(state.month.slice(0,4))?state.month+'-01':year+'-01-01','holiday');else if(action==='once-edit')next=editEvent(id,oneTime.find(e=>e.id===id)?.start||year+'-01-01');else if(action==='dates'&&r)next=annualDateEditor(r,year);else if(action==='edit'&&r)next=annualRuleEditor(r,year);else if(action==='retire'&&r){const current=Number(M.today().slice(0,4)),record=state.settings,data=M.clone(config());next=dialog('Retire '+r.title,field82('Stop repeating from year','from',Math.max(year,current+1),'number','min="'+current+'" max="9998" required')+'<p>Earlier occurrences and finalized payroll are retained.</p>',async f=>{const fromYear=Number(f.elements.from.value);if(!Number.isInteger(fromYear)||fromYear<current)throw Error('Choose this year or a later year.');data.annualHolidayRules559=[...(data.annualHolidayRules559||[]).filter(v=>!(v.id===r.id&&v.fromYear>=fromYear)),{...r,fromYear,retired:true}];await saveConfig(data,record);});}else if(action==='public')next=editEvent(id,built.find(v=>v.id===id)?.start||year+'-01-01');else if(action==='policy'){const e=built.find(v=>v.id===id);if(e){const publicKey=e.id.replace('la-'+year+'-','');next=annualRuleEditor({id:'public-'+publicKey,publicKey,adoptingPublic:true,title:e.title,kind:'fixed',monthDay:e.start.slice(5),days:1,paidHoliday:true,employeeScope:'all'},year);}}if(next)next.addEventListener('close',()=>{if(admin()&&state.ready)manageHolidays(year)},{once:true});});
 return box;
}
async function addHoliday(selectedDate=''){const actor=liveProfile?.id;if(!await load()||actor!==liveProfile?.id)return;guard(false);return editEvent('',selectedDate||(state.month===M.today().slice(0,7)?M.today():state.month+'-01'),'holiday');}
function open(id){if(id==='calendar-news')return window.hrCalendarNews14309?.open();const e=[Number(state.month.slice(0,4))-1,Number(state.month.slice(0,4)),Number(state.month.slice(0,4))+1].flatMap(allEvents).find(x=>x.id===id)||reminders().find(x=>x.id===id);if(!e)return;window.markUpcomingRead143119?.(id);if(e.type==='contract')return window.hrWorkspace14306?.openContract(e.employeeId,e.recordId);if(e.type==='leave')return window.hrWorkspace14306?.openLeave(e.recordId);return editEvent(id)}
function eventDetails(id){
 if(!admin())return;
 const year=Number(state.month.slice(0,4));
 const event=[year,year-1,year+1].flatMap(allEvents).find(item=>item.id===id);
 if(!event)return;
 if(event.linked)return open(id);
 const employees=(event.employeeIds||[]).map(id=>Work82.employees.find(row=>row.id===id)?.data.name||'Assigned employee');
 const fields=[['Type',{holiday:'Company holiday',occasion:'Company occasion',project:'Project timeline',workday:'Work schedule exception'}[event.type]||event.type],
  ['Dates',dateLabel(event.start)+(event.end!==event.start?' – '+dateLabel(event.end):'')],['Status',event.status],['Attendance',caption(event)],
  ['Working hours',['half','work'].includes(event.effect)&&[event.workStart,event.workEnd].filter(Boolean).join(' – ')],
  ['Employees',employees.length?employees.join(', '):M.selectedEmployees(event)?'No employees':'Everyone'],['Reminder',[Number(event.reminderMonths)&&event.reminderMonths+' month(s)',Number(event.reminderDays)&&event.reminderDays+' day(s)'].filter(Boolean).join(' + ')||'On the date'],
  ['Notes',event.notes]];
 const body='<dl class="hr-detail14306 calendar-record">'+fields.filter(([,v])=>v).map(([label,value])=>'<dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd>').join('')+'</dl>';
 const box=dialog(event.title,body);
 const close=box.querySelector('footer [data-close]');close.textContent='Close';
 const edit=document.createElement('button');edit.type='button';edit.className='je-btn je-btn-secondary';edit.textContent='Edit';
 edit.onclick=()=>{box.close();editEvent(id)};close.before(edit);
 window.markUpcomingRead143119?.(id);
}
async function workSchedule(){const actor=liveProfile?.id;if(!await load()||actor!==liveProfile?.id)return;guard(false);const record=state.settings?{...state.settings}:null,data=M.clone(config()),current=(data.schedules||[]).filter(s=>s.from<=M.today()).sort((a,b)=>b.from.localeCompare(a.from))[0]||M.scheduleDefaults(ApplicationSettings.payroll).schedules[0];const box=dialog('Company work schedule',field82('Effective from','from',M.today(),'date','required')+'<div class="hr-week14306"><b>Day</b><b>Work</b><b>Start</b><b>End</b><b>Day length</b>'+['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].map((label,i)=>{const d=current.days.find(x=>x.day===i);return '<span>'+label+'</span><input aria-label="'+label+' working" type="checkbox" name="work'+i+'" '+(d?.work?'checked':'')+'><input aria-label="'+label+' start" type="time" name="start'+i+'" value="'+esc(d?.start||'08:00')+'"><input aria-label="'+label+' end" type="time" name="end'+i+'" value="'+esc(d?.end||'17:00')+'"><select aria-label="'+label+' day length" name="fraction'+i+'"><option value="1">Full day</option><option value="0.5" '+(d?.fraction===.5?'selected':'')+'>Half day</option></select>'}).join('')+'</div><p>Applies from the selected date. Existing attendance entries and finalized payroll remain preserved.</p>',async f=>{const from=f.elements.from.value;if(!M.valid(from))throw Error('Choose an effective date.');const days=Array.from({length:7},(_,day)=>({day,work:f.elements['work'+day].checked,start:f.elements['start'+day].value,end:f.elements['end'+day].value,fraction:Number(f.elements['fraction'+day].value)}));if(days.some(d=>d.work&&(!d.start||!d.end||d.end<=d.start)))throw Error('Working days need an end time after their start.');data.schedules=[...(data.schedules||[]).filter(s=>s.from!==from),{from,days}].sort((a,b)=>a.from.localeCompare(b.from));await saveConfig(data,record);});
 const f=box.querySelector('form');f.elements.from.addEventListener('change',()=>{const from=f.elements.from.value;if(!M.valid(from))return;const selected=(data.schedules||[]).filter(s=>s.from<=from).sort((a,b)=>b.from.localeCompare(a.from))[0]||M.scheduleDefaults(ApplicationSettings.payroll).schedules[0];for(let day=0;day<7;day++){const d=selected.days.find(x=>x.day===day);f.elements['work'+day].checked=!!d?.work;f.elements['start'+day].value=d?.start||'08:00';f.elements['end'+day].value=d?.end||'17:00';f.elements['fraction'+day].value=String(d?.fraction??1)}});return box;
}
let railCalendar=null;
async function openRail(){
 if(!admin()||window.workspaceRequest138?.target||!canAccessAppTarget('hr-calendar'))return;
 if(railCalendar?.open){window.RailTools379?.raise(railCalendar);railCalendar.focus();return state.ready;}
 const actor=liveProfile.id,client=ojmDb,box=document.createElement('dialog');
 railCalendar=box;box.className='rail-calendar379';box.setAttribute('aria-label','Company calendar');
 box.innerHTML='<div data-calendar-content><p role="status">Loading calendar…</p><button class="je-btn je-btn-secondary" data-cal-close type="button" aria-label="Close" title="Close">×</button></div>';
 box.querySelector('button').onclick=()=>box.close();
 box.addEventListener('close',()=>{box.remove();if(railCalendar===box)railCalendar=null;if(admin())render();},{once:true});
 document.body.append(box);box.show();window.RailTools379?.float(box,box.querySelector('[data-calendar-content]'),'.hr-calendar14306>header');state.center=true;
 const current=()=>railCalendar===box&&box.open&&admin()&&actor===liveProfile.id&&client===ojmDb&&!window.workspaceRequest138?.target;
 try{
  if(!Work82.loaded||Work82.owner!==actor)await loadWork82();
  if(!current())return;
  if(Work82.owner!==actor)throw Error('Reopen the calendar when the workspace finishes loading.');
  if(!await load())throw Error(state.error||'Company calendar could not load.');
  if(current()){render();return true;}
 }catch(e){if(current()){const msg=box.querySelector('[data-calendar-content]');msg.textContent=e.message;const retry=document.createElement('button');retry.type='button';retry.className='je-btn je-btn-secondary';retry.textContent='Retry';retry.onclick=()=>{box.close();void openRail()};msg.append(' ',retry);const close=document.createElement('button');close.type='button';close.className=retry.className;close.textContent='Close';close.onclick=()=>box.close();msg.append(' ',close);}}
}
function calendarRoot(){return railCalendar?.open?railCalendar.querySelector('[data-calendar-content]'):null;}
function centerUpcoming(){const list=calendarRoot()?.querySelector('.hr-agenda14306'),item=list?.querySelector('[data-next14306]');if(list&&item)list.scrollTop=Math.max(0,list.scrollTop+(item.getBoundingClientRect().top-list.getBoundingClientRect().top)/(window.desktopScale14320?.scale||1)-(list.clientHeight-item.offsetHeight)/2);}
function render(){const root=calendarRoot();if(!root||(!railCalendar?.open&&!root.classList.contains('active'))||!admin()||(railCalendar?.open&&(!state.ready||state.owner!==liveProfile.id||Work82.owner!==liveProfile.id)))return;const year=Number(state.month.slice(0,4)),month=Number(state.month.slice(5,7)),now=M.today(),all=allEvents(year),yearEvents=all.filter(e=>e.start<=year+'-12-31'&&e.end>=year+'-01-01'),nearest=M.nearest(yearEvents),first=state.month+'-01',offset=new Date(first+'T00:00:00Z').getUTCDay(),days=new Date(Date.UTC(year,month,0)).getUTCDate(),count=Math.ceil((offset+days)/7)*7;
 const gridEvents=new Map(all.map(e=>[e.id,e]));
 for(const edge of [M.addDays(first,-offset),M.addDays(first,count-offset-1)]){
  const edgeYear=Number(edge.slice(0,4));if(edgeYear!==year)for(const e of allEvents(edgeYear))gridEvents.set(e.id,e);
 }
 const visibleEvents=[...gridEvents.values()];
 const content=document.createElement('template');content.innerHTML='<section class="hr-calendar14306"><header><div><h3>Calendar</h3><p>Company holidays, activities, leave and contract dates.</p></div><div class="actions82"><button type="button" class="je-btn je-btn-secondary" data-cal-work>Work Schedule</button><button type="button" class="je-btn je-btn-secondary" data-cal-holiday>Manage Holidays</button><button type="button" class="je-btn primary82" data-cal-add>Add Event</button></div></header>'+errorBox()+(window.hrCalendarNews14309?.banner()||'')+'<div class="hr-calendar-layout14306"><aside><div class="hr-agenda-head14306"><h4>Year Agenda · '+year+'</h4><button type="button" class="je-btn je-btn-secondary" data-cal-center>Jump to Upcoming</button></div><div class="hr-agenda14306" id="'+(railCalendar?.open?'railAgenda379':'hrAgenda14306')+'" >'+yearEvents.map(e=>'<article class="hr-event14306 '+(e.id===nearest?.id?'is-next':'')+' '+(M.unfinished(e)?'':'is-past')+'" '+(e.id===nearest?.id?'data-next14306':'')+'><div class="hr-event-date14306"><small>'+esc(monthBadge(e.start))+'</small><strong>'+Number(e.start.slice(-2))+'</strong></div><div><strong>'+esc(e.title)+'</strong><small>'+esc(dateLabel(e.start)+(e.end!==e.start?' – '+dateLabel(e.end):''))+'</small><span class="hr-kind14306">'+esc(e.type==='leave'?e.status+' leave':e.type==='contract'?e.status:caption(e))+'</span>'+(e.id===nearest?.id?'<span class="hr-next14306">Next upcoming</span>':'')+'</div><button type="button" class="je-btn je-btn-secondary" data-cal-open="'+esc(e.id)+'">Details</button></article>').join('')+'</div></aside><div class="hr-month14306"><div class="hr-month-head14306"><input type="month" id="'+(railCalendar?.open?'railMonth379':'hrCalendarMonth14306')+'" data-calendar-month  aria-label="Calendar month and year" value="'+state.month+'"><button type="button" class="je-btn je-btn-secondary" data-cal-today>Today</button></div><div class="hr-weekdays14306">'+['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(x=>'<strong>'+x+'</strong>').join('')+'</div><div class="hr-month-grid14306">'+Array.from({length:count},(_,i)=>{const d=M.addDays(first,i-offset),items=visibleEvents.filter(e=>e.start<=d&&e.end>=d),off=day(d,'')?.work===false;return '<div class="hr-date14306 '+(d.slice(0,7)!==state.month?'other-month ':'')+(off?'off-day':'')+'"><button type="button" '+(d===now?'aria-current="date"':'')+' data-cal-day="'+d+'" aria-label="'+esc(dateLabel(d)+(d===now?' · Today':''))+'">'+Number(d.slice(-2))+'</button>'+items.slice(0,2).map(e=>'<button type="button" class="hr-cal-chip14306 '+esc(e.type)+'" data-cal-open="'+esc(e.id)+'" title="'+esc(e.title)+'">'+esc(e.title)+'</button>').join('')+(items.length>2?'<small>+'+(items.length-2)+' more</small>':'')+'</div>'}).join('')+'</div><footer class="hr-calendar-key14306"><span>● Holiday</span><span>● Leave</span><span>● Company activity</span><span>Today is circled</span></footer></div></div></section>';
 if(railCalendar?.open){
  root.replaceChildren();
  const close=document.createElement('button');close.type='button';close.className='je-btn je-btn-secondary';close.textContent='×';close.setAttribute('aria-label','Close');close.title='Close';close.onclick=()=>railCalendar?.close();
  content.content.querySelector('[data-cal-add]').after(close);
 }
 const previous=root.querySelector(':scope>.hr-calendar14306');if(previous)previous.replaceWith(content.content);else root.append(content.content);
 bind(root);if(state.center){requestAnimationFrame(centerUpcoming);state.center=false;}}
function bind(root){root.querySelector("[data-cal-news]")?.addEventListener("click",()=>window.localEvents14310?localEvents14310.open():window.hrCalendarNews14309?.open());root.querySelector('[data-cal-retry]')?.addEventListener('click',()=>load(true));root.querySelector('[data-cal-add]')?.addEventListener('click',()=>editEvent());root.querySelector('[data-cal-holiday]')?.addEventListener('click',()=>manageHolidays());root.querySelector('[data-cal-work]')?.addEventListener('click',workSchedule);root.querySelector('[data-cal-center]')?.addEventListener('click',centerUpcoming);root.querySelector('[data-cal-today]')?.addEventListener('click',()=>{state.month=M.today().slice(0,7);state.center=true;render()});root.querySelector('[data-calendar-month]')?.addEventListener('change',e=>{if(/^\d{4}-(0[1-9]|1[0-2])$/.test(e.target.value)){state.center=e.target.value.slice(0,4)!==state.month.slice(0,4);state.month=e.target.value;render()}});root.querySelectorAll('[data-cal-shift]').forEach(b=>b.onclick=()=>{const next=M.addMonths(state.month+'-01',Number(b.dataset.calShift)).slice(0,7);state.center=next.slice(0,4)!==state.month.slice(0,4);state.month=next;render()});root.querySelectorAll('[data-cal-open]').forEach(b=>b.onclick=()=>eventDetails(b.dataset.calOpen));root.querySelectorAll('[data-cal-day]').forEach(b=>b.onclick=()=>{const date=b.dataset.calDay,items=allEvents(Number(date.slice(0,4))).filter(e=>e.start<=date&&e.end>=date),box=dialog(dateLabel(date),'<div class="hr-day-events14306">'+(items.length?items.map(e=>'<p><strong>'+esc(e.title)+'</strong> · '+esc(e.type==='leave'?e.status:caption(e))+' <button type="button" data-cal-open="'+esc(e.id)+'">Details</button></p>').join(''):'<p>No company events.</p>')+'<button type="button" class="je-btn je-btn-secondary" data-add-holiday-day>Add Holiday</button> <button type="button" class="je-btn je-btn-secondary" data-add-day>Add Event</button></div>');box.querySelectorAll('[data-cal-open]').forEach(x=>x.onclick=()=>{box.close();eventDetails(x.dataset.calOpen)});box.querySelector('[data-add-holiday-day]').onclick=()=>{box.close();void addHoliday(date)};box.querySelector('[data-add-day]').onclick=()=>{box.close();editEvent('',date)}})}
for(const name of ['account-access477','workspace-opened421','online','pageshow'])window.addEventListener(name,watchInbox);
document.addEventListener('visibilitychange',watchInbox);
for(const name of ['pagehide','offline'])window.addEventListener(name,stopInboxWatch);
window.addEventListener('page113',()=>{if(!admin())stopInboxWatch();});
window.hrCalendar14306={employeePicker,bindEmployeePicker,employeeSelection,paintInbox,loadInbox,openRail,manageHolidays,closeRail:()=>railCalendar?.close(),state,load,config,saveConfig,saveEvent,allEvents,reminders,notices,snapshot,day,open,editEvent,addHoliday,workSchedule,render,changed,dialog,guard};
window.addEventListener('DOMContentLoaded',()=>{const oldLoad=window.loadWork82;window.loadWork82=async function(...args){watchInbox();const r=await oldLoad.apply(this,args);if(admin())await Promise.all([load(!!args[0]),loadInbox(!!args[0])]);return r};const oldSwitch=window.switchTab;window.switchTab=function(id,...args){const r=oldSwitch.call(this,id,...args);if(id==='hr-leave')queueMicrotask(paintInbox);if(!window.workspaceViews14364?.reuseView(id)){if(id==='hr-calendar'){state.center=true;if(state.ready)render();else void load().then(render)}}return r};for(const name of ['account-access477','workspace-opened421','focus'])window.addEventListener(name,dayChanged477);document.addEventListener('visibilitychange',()=>{if(!document.hidden)dayChanged477();});dayChanged477();});
})();
