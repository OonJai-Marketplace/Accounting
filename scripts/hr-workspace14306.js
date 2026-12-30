/* Employee, leave and contract workflows; existing version-protected records are retained. */
(()=>{'use strict';
const $=id=>document.getElementById(id),esc=v=>escapeHtml(String(v??'')),M=HRCalendarModel14306;
const admin=()=>liveProfile?.role==='admin'&&liveProfile.status==='active';let selected='',leaveOpen=false;
const bucket='hr-documents14306';
const fileTypes14311={pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',doc:'application/msword',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',odt:'application/vnd.oasis.opendocument.text',rtf:'application/rtf',txt:'text/plain',text:'text/plain',md:'text/markdown',markdown:'text/markdown',csv:'text/csv',tsv:'text/tab-separated-values',xls:'application/vnd.ms-excel',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',xlsm:'application/vnd.ms-excel.sheet.macroEnabled.12',xlsb:'application/vnd.ms-excel.sheet.binary.macroEnabled.12',ods:'application/vnd.oasis.opendocument.spreadsheet',html:'text/html',htm:'text/html',xml:'application/xml',fodt:'application/xml',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',odp:'application/vnd.oasis.opendocument.presentation',epub:'application/epub+zip',json:'application/json',pages:'application/octet-stream',numbers:'application/octet-stream'};
function fileInfo14311(file){if(!file||!file.size||file.size>10*1024*1024)throw Error('Choose a document up to 10 MB.');const extension=file.name.split('.').pop().toLowerCase();return {extension:/^[a-z0-9]{1,12}$/.test(extension)?extension:'bin',mime:fileTypes14311[extension]||file.type||'application/octet-stream'}}
async function storeAttachment14311(e,file,contractId,title,category){if(navigator.onLine===false)throw Error('Reconnect to upload the document.');const info=fileInfo14311(file),actor=liveProfile.id,db=ojmDb,id=crypto.randomUUID(),path=e.id+'/'+id+'.'+info.extension;const result=await db.storage.from(bucket).upload(path,file,{contentType:info.mime,upsert:false});if(result.error)throw Error(result.error.message+' Check the HR document storage setup.');if(!admin()||liveProfile.id!==actor||ojmDb!==db)throw Error('Your account changed.');return {id,path,title:title||file.name,category,contractId,filename:file.name,mime:info.mime,size:file.size,createdAt:new Date().toISOString(),actor}}
async function openAttachment14311(e,file){const actor=liveProfile.id,db=ojmDb;const result=await db.storage.from(bucket).download(file.path);if(result.error)throw result.error;if(!admin()||liveProfile.id!==actor||ojmDb!==db)throw Error('Your account changed.');const imported=await importDocument1422(new File([result.data],file.filename,{type:file.mime||result.data.type}));if(!admin()||liveProfile.id!==actor||ojmDb!==db)throw Error('Your account changed.');await openDocumentEditor105({...imported,category:'Human Resources',employeeId:e.id,contractId14306:file.contractId||'',hrDocumentStatus14306:'unsigned',sourceAttachment14311:file.id});if(imported.importNote)showCenterStatus(imported.importNote)}

const documentLabels={signed:'Signed contract',unsigned:'Unsigned contract',termination:'Termination / end-of-contract report',other:'Other employee document'};
const outcomeLabels={active:'Active',ended:'Ended normally',terminated:'Terminated',vacation:'On vacation awaiting renewal',renewed:'Renewed',restored:'Restored',other:'Other'};
const employee=id=>id?Work82.employees.find(e=>e.id===id):Work82.employees.find(e=>e.id===selected)||Work82.employees.find(e=>e.data.active!==false)||Work82.employees[0];
const dialog=(...args)=>hrCalendar14306.dialog(...args);
const buttons=(rows)=>rows.map(([label,action])=>'<button type="button" data-hr-action="'+action+'">'+esc(label)+'</button>').join('');
function history(data,action,reason){return [...(data.employmentHistory14306||[]),{id:crypto.randomUUID(),action,reason,at:new Date().toISOString(),actor:liveProfile.id,actorName:liveProfile.full_name||liveProfile.email}]}
function bindActions(root,handlers){root.querySelectorAll('[data-hr-action]').forEach(b=>b.onclick=()=>handlers[b.dataset.hrAction]?.(b));}
function employeePopup(){const current=$('hrEmployeeDialog14306');if(!Work82.employee){current?.close();current?.remove();return}if(current)return;const editing=Work82.employee,actor=liveProfile?.id;const box=document.createElement('dialog');box.id='hrEmployeeDialog14306';box.className='hr-dialog14306 hr-employee-dialog14306';box.innerHTML='<header><h3>'+esc(Work82.employee.id?'Edit Employee · '+editing.data.name:'Add Employee')+'</h3><button type="button" aria-label="Close">×</button></header><div class="hr-employee-body14306">'+employeeForm82(Work82.employee)+'</div>';document.body.append(box);const close=()=>{box.close();box.remove();if(liveProfile?.id!==actor||Work82.employee!==editing)return;Work82.employee=null;renderWork82()};box.querySelector('header button').onclick=close;box.addEventListener('cancel',e=>{e.preventDefault();close()});box.querySelector('input[name=isSample]')?.closest('label')?.remove();const active=box.querySelector('input[name=active]');if(active){active.disabled=true;active.closest('label').insertAdjacentHTML('beforeend','<small>Use Archive / Restore in the employee action menu to change status.</small>')}box.showModal();if(editing.id&&admin()){const body=box.querySelector('.hr-employee-body14306');const profile=document.createElement('section');profile.className='hr-submitted-profile143568';profile.innerHTML='<div class="hr-profile-heading143568"><h4>Employee-submitted profile</h4><button type="button" data-profile-refresh>Refresh</button></div><div data-personal-profile></div>';body.prepend(profile);const company=document.createElement('h4');company.textContent='Company-managed employment & payroll';body.insertBefore(company,body.querySelector('#employeeForm82'));mountPersonalProfile(box,profile,editing.id);}}
function renderEmployees(){if(!admin())return;const active=orderedEmployees82().filter(e=>e.data.active!==false&&!e.data.archived),archived=orderedEmployees82().filter(e=>e.data.active===false||e.data.archived),table=(rows,current=false)=>table82([...(current?['Order']:[]),'Payroll Code','Employee','Position','Salary','Currency','Action'],rows.map((r,index)=>[...(current?['<button type="button" class="employee-order143154" data-employee-order="'+esc(r.id)+'" aria-label="Move '+esc(r.data.name)+'; drag or use arrow keys">↕ '+(index+1)+'</button>']:[]),esc(r.data.code),'<a href="#" class="hr-profile-name143568" data-profile-employee="'+esc(r.id)+'">'+esc(r.data.name)+'</a>',esc(r.data.position),money82(r.data.salary),esc(r.data.currency),'<div class="hr-row-actions14306"><button type="button" data-edit-employee="'+esc(r.id)+'">Edit</button><button type="button" data-profile-employee="'+esc(r.id)+'">Profile</button><button type="button" data-doc-employee="'+esc(r.id)+'">Documents</button><button type="button" data-history-employee="'+esc(r.id)+'">History</button><button type="button" data-archive-employee="'+esc(r.id)+'">'+(r.data.active===false||r.data.archived?'Restore':'Archive')+'</button></div>']));
 mount82('payroll-employees','Employees','Employee details and retained employment history.',storageNotice82()+section82('Active Employees · '+active.length,'<p class="notice82">Drag the order handle to arrange employees. This sequence is shared with attendance, leave and payroll.</p>'+table(active,true))+section82('Inactive Employees · '+archived.length,table(archived)),action82('Print / Preview',"reportFormats14282.printSource('payroll-employees')")+action82('Add Employee','openEmployee82()',true));const root=$('payroll-employees');root.querySelectorAll('[data-edit-employee]').forEach(b=>b.onclick=()=>openEmployee82(b.dataset.editEmployee));root.querySelectorAll('[data-profile-employee]').forEach(b=>b.onclick=e=>{e.preventDefault();personalProfile(b.dataset.profileEmployee)});root.querySelectorAll('[data-doc-employee]').forEach(b=>b.onclick=()=>documents(b.dataset.docEmployee));root.querySelectorAll('[data-history-employee]').forEach(b=>b.onclick=()=>employeeHistory(b.dataset.historyEmployee));root.querySelectorAll('[data-archive-employee]').forEach(b=>b.onclick=()=>archiveEmployee95(b.dataset.archiveEmployee,((e)=>e.data.active===false||e.data.archived)(Work82.employees.find(r=>r.id===b.dataset.archiveEmployee))));bindEmployeeOrder(root);employeePopup();}

function employeeHistory(id){
 if(!admin())return;const e=employee(id);if(!e)return;
 const entries=[...(e.data.employmentHistory14306||[])].reverse(),reason=e.data.archiveReason14306;
 const box=dialog('Employee History','<p><strong>'+esc(e.data.name)+'</strong> · '+(e.data.active===false?'Archived':'Active')+'</p>'+(reason?'<p><strong>Archive reason:</strong> '+esc(outcomeLabels[reason.code]||reason.code)+'<br>'+esc(reason.reason)+'</p>':'')+historicalLeaveHistory200(e.id)+'<div class="hr-row-actions14306">'+buttons([['Contracts & Documents','contracts'],['Employee Documents','documents']])+'</div>'+entries.map(h=>'<article class="hr-history14306"><strong>'+esc(outcomeLabels[h.action]||h.action)+'</strong><small>'+esc(h.at?formatAppDate(h.at):'')+' · '+esc(h.actorName||'Administrator')+'</small><p>'+esc(h.reason)+'</p></article>').join('')+(entries.length?'':'<p>No employment changes have been recorded.</p>'));
 bindActions(box,{contracts:()=>{box.close();selected=e.id;contractFilter459=e.id;switchTab('hr-contracts');renderContracts()},documents:()=>{box.close();documents(e.id)}});
}
async function saveEmployeeChange(row,data){if(!admin())throw Error('Administrator access required.');const actor=liveProfile.id;const saved=await saveWork82('employees',data,row);if(!admin()||liveProfile.id!==actor)throw Error('Your account changed.');hrCalendar14306.changed();return saved}
function archive(id,restore=false){if(!admin())return;const actor=liveProfile.id;const row=employee(id);if(!row||row.id!==id)return;dialog(restore?'Restore Employee':'Archive Employee','<p>'+esc(row.data.name)+'</p>'+(!restore?select82('Reason','reasonCode','ended',[['ended','Contract ended'],['terminated','Terminated'],['other','Other']]):'')+'<label>Explanation / report<textarea name="reason" rows="3" required minlength="5" maxlength="2000"></textarea></label>',async f=>{if(!admin()||liveProfile.id!==actor||employee(id)!==row)throw Error('The account or employee record changed. Reopen the employee.');const reason=f.elements.reason.value.trim();if(reason.length<5)throw Error('Provide a short explanation.');const code=restore?'restored':f.elements.reasonCode.value,data={...row.data,active:restore,archived:!restore,...(restore?{employmentStatus:'active',separationDate:null}:{}),archivedAt:restore?null:new Date().toISOString(),archiveReason14306:restore?null:{code,reason,date:M.today(),actor:liveProfile.id},employmentHistory14306:history(row.data,restore?'Restored':code,reason)};if(!restore&&['ended','terminated'].includes(code))data.contracts99=(row.data.contracts99||[]).map(c=>!['ended','terminated','renewed'].includes(c.status)?{...c,status:code,outcomeDate:M.today(),outcomeReason:reason,revisions:[...(c.revisions||[]),{...c,revisions:undefined}]}:c);await saveEmployeeChange(row,data);renderWork82();})}
function employeeSelect(e){return '<label class="hr-employee-select14306">Employee<select id="hrContractEmployee14307">'+orderedEmployees82().map(r=>'<option value="'+esc(r.id)+'" '+(r.id===e?.id?'selected':'')+'>'+esc(r.data.name)+(r.data.active===false?' (archived)':'')+'</option>').join('')+'</select></label>'}

async function saveEmployeeOrder(ids){
 if(!admin())throw Error('Administrator access required.');
 if(!hrCalendar14306.state.ready)await hrCalendar14306.load();hrCalendar14306.guard();
 const active=orderedEmployees82().filter(e=>e.data.active!==false&&!e.data.archived).map(e=>e.id);
 if(ids.length!==active.length||new Set(ids).size!==active.length||ids.some(id=>!active.includes(id)))throw Error('The employee list changed. Reload before reordering.');
 const record=hrCalendar14306.state.settings,data=structuredClone(hrCalendar14306.config());data.employeeOrder143154=[...ids,...(data.employeeOrder143154||[]).filter(id=>!ids.includes(id))];
 await hrCalendar14306.saveConfig(data,record);window.workspaceViews14364?.invalidate('payroll');renderEmployees();showCenterStatus('Employee order saved.');
}
function bindEmployeeOrder(root){
 const handles=[...root.querySelectorAll('[data-employee-order]')];let drag=null;
 const clear=()=>root.querySelectorAll('.employee-drop143154').forEach(r=>r.classList.remove('employee-drop143154'));
 const move=(id,target,after)=>{const ids=handles.map(h=>h.dataset.employeeOrder),from=ids.indexOf(id);if(from<0||id===target)return;ids.splice(from,1);const to=ids.indexOf(target);if(to<0)return;ids.splice(to+(after?1:0),0,id);runAction82(()=>saveEmployeeOrder(ids));};
 for(const h of handles){const row=h.closest('tr');row.dataset.employeeOrderRow=h.dataset.employeeOrder;
 h.onpointerdown=e=>{if(Work82.busy||e.button!==0)return;drag={id:h.dataset.employeeOrder,target:null,after:false};h.setPointerCapture(e.pointerId);e.preventDefault()};
 h.onpointermove=e=>{if(!drag)return;const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-employee-order-row]');clear();if(!target||!root.contains(target)){drag.target=null;return}drag.target=target.dataset.employeeOrderRow;drag.after=e.clientY>target.getBoundingClientRect().top+target.getBoundingClientRect().height/2;target.classList.add('employee-drop143154');};
 h.onpointerup=()=>{const current=drag;drag=null;clear();if(current?.target)move(current.id,current.target,current.after)};h.onpointercancel=()=>{drag=null;clear()};
 h.onkeydown=e=>{if(!['ArrowUp','ArrowDown'].includes(e.key)||Work82.busy)return;e.preventDefault();const index=handles.indexOf(h),next=handles[index+(e.key==='ArrowUp'?-1:1)];if(next)move(h.dataset.employeeOrder,next.dataset.employeeOrder,e.key==='ArrowDown')};
 }
}

// Employee-maintained information stays private and is read fresh on each opening.
function personalProfile(id){
 if(!admin())return;const row=employee(id);if(!row||row.id!==id)return;
 const box=dialog('Employee Profile · '+row.data.name,'<section class="hr-submitted-profile143568"><div class="hr-profile-heading143568"><h4>Employee-submitted profile</h4><button type="button" data-profile-refresh>Refresh</button></div><div data-personal-profile></div></section>');
 box.classList.add('hr-employee-dialog14306');
 mountPersonalProfile(box,box.querySelector('.hr-submitted-profile143568'),id);
}
function mountPersonalProfile(box,host,id){
 const actor=liveProfile.id,db=ojmDb,area=host.querySelector('[data-personal-profile]'),refresh=host.querySelector('[data-profile-refresh]'),gate=$('loginGate');
 let disposed=false,request=null,guard;
 const current=()=>!disposed&&box.isConnected&&box.open&&admin()&&liveProfile.id===actor&&ojmDb===db&&(!gate||gate.classList.contains('is-authenticated'));
 const observer=new MutationObserver(()=>{if(!current())dispose(true)});
 function dispose(close=false){if(disposed)return;disposed=true;request?.abort();observer.disconnect();guard?.unsubscribe();area.replaceChildren();if(close&&box.isConnected){box.close();box.remove();}}
 box.addEventListener('close',()=>dispose(),{once:true});
 observer.observe(document.body,{childList:true});if(gate)observer.observe(gate,{attributes:true,attributeFilter:['class']});
 guard=db.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'||(session&&session.user.id!==actor))dispose(true)}).data.subscription;
 if(disposed){guard.unsubscribe();return;}
 async function load(){
   if(!current())return;request?.abort();const abort=request=new AbortController();refresh.disabled=true;area.textContent='Loading submitted profile…';area.setAttribute('aria-busy','true');
   try{
     const {data,error}=await db.auth.getSession();if(!current()||abort.signal.aborted)return;if(error||data.session?.user?.id!==actor)throw Error('Sign in again to view this profile.');
     const response=await fetch(OJM_SUPABASE_URL+'/functions/v1/employee-hr',{method:'POST',credentials:'omit',cache:'no-store',headers:{Authorization:'Bearer '+data.session.access_token,'Content-Type':'application/json'},body:JSON.stringify({action:'adminProfile',id}),signal:abort.signal});
     const result=await response.json();if(!current()||abort.signal.aborted)return;if(!response.ok)throw Error(result.error||'Unable to load profile.');
     if(!result?.data||typeof result.data!=='object')throw Error('Profile response unavailable.');
     area.innerHTML=renderSubmittedProfile(result);
   }catch(e){if(current()&&!abort.signal.aborted)area.textContent=(e.message||'Unable to load profile.')+' Use Refresh to try again.';}
   finally{if(current()&&!abort.signal.aborted){refresh.disabled=false;area.removeAttribute('aria-busy');}}
 }
 refresh.onclick=load;load();
}
function renderSubmittedProfile(result){
 const d=result.data,fields=[['Full name (English)',d.nameEnglish],['Full name (Lao)',d.nameLao],['Date of birth',d.birthday?formatAppDate(d.birthday):''],['Nationality',d.nationality],['Home address',d.address],['Personal email',d.email],['Phone',d.phone]];
 const emergency=[['Name',d.emergencyName],['Relationship',d.emergencyRelationship],['Phone',d.emergencyPhone]];
 const accounts=(Array.isArray(d.bankAccounts)?d.bankAccounts:[d]).filter(a=>a&&['bankName','bankAccountName','bankAccountNumber','bankCurrency','salaryQr'].some(k=>a[k]));
 const validImage=v=>typeof v==='string'&&/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(v);
 if(d.birthday){const now=M.today();let age=Number(now.slice(0,4))-Number(d.birthday.slice(0,4));if(now.slice(5)<d.birthday.slice(5))age--;if(Number.isFinite(age))fields.splice(3,0,['Age',age]);}
 const detail=rows=>'<dl class="hr-detail14306">'+rows.map(([label,value])=>'<dt>'+esc(label)+'</dt><dd>'+esc(value===0?0:value||'—')+'</dd>').join('')+'</dl>';
 return '<div class="hr-profile-status143568">'+(result.revision>0||result.updatedAt?'Submitted / updated: '+esc(formatAppDate(result.updatedAt,true)):'Not yet submitted · existing company information')+'</div>'+
 (validImage(d.photo)?'<img class="hr-profile-photo143568" alt="Employee profile photo" src="'+esc(d.photo)+'">':'')+
 '<div class="hr-profile-grid143568"><section><h4>Personal information</h4>'+detail(fields)+'</section><section><h4>Emergency contact</h4>'+detail(emergency)+'</section></div>'+
 '<section><h4>Salary payment details</h4>'+(accounts.length?'<div class="hr-profile-grid143568">'+accounts.map((account,i)=>'<section class="hr-profile-bank143568"><h4>Account '+(i+1)+(account.bankCurrency?' · '+esc(account.bankCurrency):'')+'</h4>'+detail([['Bank',account.bankName],['Account holder',account.bankAccountName],['Account number',account.bankAccountNumber],['Currency',account.bankCurrency]])+(validImage(account.salaryQr)?'<img class="hr-profile-qr143568" alt="Salary payment QR for account '+(i+1)+'" src="'+esc(account.salaryQr)+'">':'')+'</section>').join('')+'</div>':'<p>No bank accounts provided.</p>')+'</section>';
}
let contractFilter459='';
function renderContracts(){
 if(!admin())return;
 const employees=orderedEmployees82(),visible=employees.filter(e=>!contractFilter459||e.id===contractFilter459);
 const records=visible.flatMap(e=>(e.data.contracts99||[]).map(c=>({e,c}))).sort((a,b)=>String(b.c.start).localeCompare(String(a.c.start))||a.e.data.name.localeCompare(b.e.data.name));
 const filter='<label class="hr-employee-select14306" for="hrContractEmployee14307">Employee<select id="hrContractEmployee14307"><option value="">All employees</option>'+employees.map(e=>'<option value="'+esc(e.id)+'" '+(e.id===contractFilter459?'selected':'')+'>'+esc(e.data.name)+'</option>').join('')+'</select></label>';
 const rowActions=(e,c)=>'<div class="hr-row-actions14306"><button type="button" data-employee="'+esc(e.id)+'" data-contract="'+esc(c.id)+'">Details</button><button type="button" data-employee="'+esc(e.id)+'" data-contract-edit="'+esc(c.id)+'">Edit</button></div>';
 const missing=visible.filter(e=>!e.data.contracts99?.length);
 mount82('hr-contracts','Contracts & Documents','All employee contracts, signed files and editable drafts.',storageNotice82()+filter+table82(['Employee','Contract','Term','Status','Review date','Action'],records.map(({e,c})=>[esc(e.data.name),esc(c.title),esc([c.start,c.end].filter(Boolean).map(v=>formatAppDate(v)).join(' – ')),esc(outcomeLabels[c.status||'active']||c.status),esc(c.renewal||c.end?formatAppDate(c.renewal||c.end):'—'),rowActions(e,c)]))+(missing.length?section82('Employees without a contract record',table82(['Employee','Action'],missing.map(e=>[esc(e.data.name),'<button type="button" data-new-contract="'+esc(e.id)+'">Add Contract Record</button> <button type="button" data-draft-employee="'+esc(e.id)+'">Create Contract Draft</button>']))):''),'<button type="button" data-documents105 data-hr-action="documents">Employee Documents</button>'+buttons([['Create Contract Draft','draft'],['Add Contract Record','add']]));
 const root=$('hr-contracts');$('hrContractEmployee14307').onchange=event=>{contractFilter459=event.target.value;renderContracts()};
 const choose=action=>{if(contractFilter459)return action(contractFilter459);const box=dialog('Choose Employee',select82('Employee','employeeId','', [['','Choose an employee'],...employees.map(e=>[e.id,e.data.name])]).replace('<select','<select required'),async f=>{const id=f.elements.employeeId.value;if(!employees.some(e=>e.id===id))throw Error('Choose an employee.');box.close();action(id);});};
 bindActions(root,{documents:()=>choose(documents),draft:()=>choose(createDraft),add:()=>choose(editContract)});
 root.querySelectorAll('[data-contract]').forEach(b=>b.onclick=()=>openContract(b.dataset.employee,b.dataset.contract));root.querySelectorAll('[data-contract-edit]').forEach(b=>b.onclick=()=>editContract(b.dataset.employee,b.dataset.contractEdit));root.querySelectorAll('[data-new-contract]').forEach(b=>b.onclick=()=>editContract(b.dataset.newContract));root.querySelectorAll('[data-draft-employee]').forEach(b=>b.onclick=()=>createDraft(b.dataset.draftEmployee));
}
function revision(c){return {...c,revisions:undefined}}
function editContract(employeeId,id=''){if(!admin())return;const e=employee(employeeId),prior=(e.data.contracts99||[]).find(c=>c.id===id),c=prior||{start:M.today(),reminderMonths:1,reminderDays:0};dialog(prior?'Edit Contract Record':'Add Contract Record','<p>'+esc(e.data.name)+'</p><div class="hr-fields14306">'+field82('Title / reference','title',c.title||'','text','required maxlength="160"')+field82('Start date','start',c.start,'date','required')+field82('End date','end',c.end||'','date','required')+field82('Renewal review date','renewal',c.renewal||'','date')+field82('Remind months before','reminderMonths',c.reminderMonths??1,'number','min="0" max="12" step="1" required')+field82('Additional days before','reminderDays',c.reminderDays||0,'number','min="0" max="365" step="1" required')+field82('External document link (optional)','document',c.document||'','url')+'<label class="hr-wide14306">Upload document<input name="contractFile14311" type="file"><small>Word, PDF, text or other document · up to 10 MB. Original files are retained.</small></label>'+'<label class="hr-wide14306">Notes<textarea name="notes" rows="3" maxlength="2000">'+esc(c.notes||'')+'</textarea></label></div>',async f=>{const d=Object.fromEntries(new FormData(f));const file=f.elements.contractFile14311.files[0];delete d.contractFile14311;if(!M.valid(d.start)||!M.valid(d.end)||d.end<d.start)throw Error('End date must follow the start date.');if(d.document&&!/^https:\/\//i.test(d.document))throw Error('Use an HTTPS link.');const record={...prior,...d,id:prior?.id||crypto.randomUUID(),status:prior?.status||'active',reminderMonths:Number(d.reminderMonths),reminderDays:Number(d.reminderDays),updatedAt:new Date().toISOString(),updatedBy:liveProfile.id,revisions:[...(prior?.revisions||[]),...(prior?[revision(prior)]:[])]};let attachment;try{if(file)attachment=await storeAttachment14311(e,file,record.id,record.title,'unsigned');await saveEmployeeChange(e,{...e.data,contracts99:[record,...(e.data.contracts99||[]).filter(x=>x.id!==record.id)],...(attachment?{documents14306:[...(e.data.documents14306||[]),attachment]}:{})});}catch(error){/* A failed response may follow a committed record save; retain the uploaded original. */throw error}renderContracts()})}
function openContract(employeeId,id){if(!admin())return;selected=employeeId;const e=employee(employeeId),c=e?.data.contracts99?.find(x=>x.id===id);if(!c)return;const box=dialog(c.title,'<p><strong>'+esc(e.data.name)+'</strong> · '+esc(outcomeLabels[c.status||'active']||c.status)+'</p><dl class="hr-detail14306"><dt>Term</dt><dd>'+esc(formatAppDate(c.start)+' – '+formatAppDate(c.end))+'</dd><dt>Review</dt><dd>'+esc(formatAppDate(c.renewal))+'</dd><dt>Notes</dt><dd>'+esc(c.notes||'—')+'</dd><dt>Outcome</dt><dd>'+esc(c.outcomeReason||'—')+'</dd></dl><div class="hr-row-actions14306">'+buttons([['Documents','documents'],['Create Contract Draft','draft'],['Upload Supporting Document','support'],['Edit Record','edit'],...(!e.data.contracts99.some(x=>x.renewedFrom===c.id)?[['Contract Outcome','outcome']]:[]),['History','history']])+'</div>'+(c.document&&/^https:\/\//.test(c.document)?'<p><a href="'+esc(c.document)+'" target="_blank" rel="noopener">External document</a></p>':''));bindActions(box,{documents:()=>{box.close();documents(e.id,c.id)},draft:()=>{box.close();createDraft(e.id,c.id)},support:()=>{box.close();upload(e.id,c.id,'termination')},edit:()=>{box.close();editContract(e.id,c.id)},outcome:()=>{box.close();outcome(e.id,c.id)},history:()=>{box.close();dialog('Contract History',[c,...(c.revisions||[]).slice().reverse()].map((r,i)=>'<article class="hr-history14306"><strong>'+esc(i?'Earlier revision':'Current')+' · '+esc(r.updatedAt||r.outcomeDate?formatAppDate(r.updatedAt||r.outcomeDate,!!r.updatedAt):'')+'</strong><p>'+esc(r.title)+' · '+esc(outcomeLabels[r.status||'active']||r.status)+'</p><p>'+esc(r.outcomeReason||r.notes||'')+'</p></article>').join(''))}})}
function outcome(employeeId,id){const e=employee(employeeId),c=e?.data.contracts99?.find(x=>x.id===id);if(!c)return;if(c.status==='renewed'||e.data.contracts99.some(x=>x.renewedFrom===id))return showCenterStatus('This contract has already been renewed. Open its renewal record.',true);const box=dialog('Contract Outcome','<p>'+esc(e.data.name)+' · '+esc(c.title)+'</p><div class="hr-fields14306">'+select82('Outcome','status','ended',[['ended','Ended normally'],['terminated','Terminated'],['vacation','On vacation awaiting renewal'],['renewed','Renewed']])+field82('Effective date','date',M.today(),'date','required max="'+M.today()+'"')+field82('Renewal start / return date','renewalStart',M.today(),'date')+field82('New contract end (renewal)','renewalEnd','','date')+'<label class="hr-wide14306">Reason / explanation<textarea name="reason" rows="3" required minlength="5" maxlength="2000"></textarea></label>'+check82('Archive employee when contract ends', 'archive',true)+'</div>',async f=>{const d=Object.fromEntries(new FormData(f)),reason=d.reason.trim();if(reason.length<5)throw Error('Provide a short explanation.');if(!M.valid(d.date)||d.date>M.today())throw Error('Choose today or an earlier effective date. Use Calendar for planned future changes.');if(d.status==='renewed'&&(!M.valid(d.renewalStart)||!M.valid(d.renewalEnd)||d.renewalEnd<d.renewalStart))throw Error('Enter the new contract term.');if(d.status==='vacation'&&!M.valid(d.renewalStart))throw Error('Set the planned return or renewal date.');const next={...c,status:d.status,outcomeDate:d.date,outcomeReason:reason,updatedAt:new Date().toISOString(),updatedBy:liveProfile.id,revisions:[...(c.revisions||[]),revision(c)]};if(d.status==='vacation')next.renewal=d.renewalStart;let contracts=(e.data.contracts99||[]).map(x=>x.id===id?next:x);if(d.status==='renewed')contracts.unshift({...c,id:crypto.randomUUID(),title:c.title+' · Renewal',start:d.renewalStart,end:d.renewalEnd,renewal:'',status:'active',document:'',renewedFrom:id,outcomeReason:'',outcomeDate:'',revisions:[],updatedAt:new Date().toISOString()});const archive=d.status==='terminated'||d.status==='ended'&&f.elements.archive.checked;const data={...e.data,contracts99:contracts,employmentHistory14306:history(e.data,d.status,reason)};if(archive)Object.assign(data,{active:false,archived:true,archivedAt:new Date().toISOString(),archiveReason14306:{code:d.status,reason,date:d.date,actor:liveProfile.id}});if(['renewed','ended','terminated'].includes(d.status))data.leaveHistory200=closeLeavePeriod200(e,c,d);if(d.status==='renewed')Object.assign(data,{renewal:d.renewalStart,active:true,archived:false,archivedAt:null,archiveReason14306:null});await saveEmployeeChange(e,data);renderContracts();});const f=box.querySelector('form'),sync=()=>{const status=f.elements.status.value;for(const name of ['renewalStart','renewalEnd','archive']){const input=f.elements[name],show=name==='renewalStart'?['vacation','renewed'].includes(status):name==='renewalEnd'?status==='renewed':status==='ended';input.closest('label').hidden=!show;input.disabled=!show;}f.elements.renewalStart.required=['vacation','renewed'].includes(status);f.elements.renewalEnd.required=status==='renewed';};f.elements.status.addEventListener('change',sync);sync();}
function contractTemplate(e={},c={}){const company=typeof BusinessSettings!=='undefined'&&(BusinessSettings.current?.legalName||BusinessSettings.current?.companyName)||'[Employer legal name]';return '<h1 style="text-align:left">'+esc(company)+'</h1><h2>Employment Agreement</h2><p>Date: [Agreement date]<br>Reference: '+esc(c.title||'[Contract reference]')+'</p><h3>Parties and term</h3><p>Employer: '+esc(company)+'<br>Employee: '+esc(e.name||'[Full legal name]')+'<br>Position: '+esc(e.position||'[Position]')+'<br>Contract term: '+esc(c.start?formatAppDate(c.start):'[Start date]')+' to '+esc(c.end?formatAppDate(c.end):'[End date]')+'</p><h3>Duties and workplace</h3><p>[Describe agreed responsibilities, reporting line and workplace.]</p><h3>Working schedule</h3><p>[Working days, daily hours, breaks and agreed arrangements for holidays or overtime.]</p><h3>Compensation</h3><p>Contract salary: '+esc(e.salary!=null?formatAppNumber(e.salary)+' '+e.currency:'[Amount and currency]')+'<br>[Payment schedule, benefits and applicable lawful deductions.]</p><h3>Leave and company policies</h3><p>[Agreed leave entitlements and applicable company policies, consistent with Lao law.]</p><h3>Review, renewal and ending the agreement</h3><p>[Probation if applicable, review dates, notice requirements and agreed renewal or termination procedures, consistent with Lao law.]</p><h3>Additional terms</h3><p>[Add terms agreed by both parties. Review all placeholders before signing.]</p><div style="display:flex;gap:18mm;margin-top:22mm"><p style="flex:1;border-top:1px solid #444">For the Employer<br>[Authorized signatory]</p><p style="flex:1;border-top:1px solid #444">Employee<br>'+esc(e.name||'[Full legal name]')+'</p></div>'}
async function createDraft(employeeId,contractId=''){const e=employee(employeeId),c=e?.data.contracts99?.find(x=>x.id===contractId)||{};if(!e||!admin())return;return openDocumentEditor105({title:'Employment Contract · '+e.data.name,category:'Human Resources',employeeId:e.id,contractId14306:c.id||'',hrDocumentStatus14306:'unsigned',html:contractTemplate(e.data,c),settings:{paper:'A4',orientation:'portrait',size:10,line:1.15,top:12,right:12,bottom:12,left:12}})}
async function documents(employeeId,contractId=''){
 if(!admin())return;const e=employee(employeeId);if(!e)return;const actor=liveProfile.id,db=ojmDb;
 const box=dialog('Employee Documents','<p><strong>'+esc(e.data.name)+'</strong></p><div class="hr-row-actions14306">'+buttons([['Create Contract Draft','draft'],['Upload Document','upload']])+'</div><div data-hr-doc-list><h4>Unsigned / Editable Documents</h4><div data-hr-editable><p>Loading saved documents…</p></div><h4>Uploaded Documents</h4><div data-hr-uploads></div></div>');
 bindActions(box,{draft:()=>{box.close();createDraft(e.id,contractId)},upload:()=>{box.close();upload(e.id,contractId)}});
 const host=box.querySelector('[data-hr-editable]'),uploads=box.querySelector('[data-hr-uploads]'),files=(e.data.documents14306||[]).filter(f=>!contractId||f.contractId===contractId);
 uploads.innerHTML=files.map(f=>'<article class="hr-document14306"><span><strong>'+esc(f.title)+'</strong><small>'+esc(documentLabels[f.category]||f.category)+' · '+esc(f.createdAt?formatAppDate(f.createdAt):'')+'</small></span><button type="button" data-open-file14311="'+esc(f.id)+'">Open Editor</button><button type="button" data-file-doc="'+esc(f.id)+'">Download</button></article>').join('')||'<p>No uploaded files.</p>';
 uploads.querySelectorAll('[data-open-file14311]').forEach(b=>b.onclick=async()=>{b.disabled=true;box.close();try{await openAttachment14311(e,files.find(f=>f.id===b.dataset.openFile14311))}catch(error){showCenterStatus('Could not open this document: '+error.message+' The original remains available through Download.')}finally{b.disabled=false}});
 uploads.querySelectorAll('[data-file-doc]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{const file=files.find(f=>f.id===b.dataset.fileDoc),r=await db.storage.from(bucket).download(file.path);if(r.error)throw r.error;if(!admin()||liveProfile.id!==actor||db!==ojmDb||!box.isConnected)return;const url=URL.createObjectURL(r.data),a=document.createElement('a');a.href=url;a.download=file.filename;await (window.exportCenter14337?exportCenter14337.fromLink(a):a.click());setTimeout(()=>URL.revokeObjectURL(url),10000)}catch(error){box.querySelector('[role=alert]').textContent=error.message}finally{b.disabled=false}});
 try{const result=await db.from('company_documents105').select('*').eq('data->>employeeId',e.id).order('updated_at',{ascending:false});if(result.error)throw result.error;if(!admin()||actor!==liveProfile.id||db!==ojmDb||!box.isConnected)return;
 const saved=(result.data||[]).filter(r=>r.data?.employeeId===e.id&&r.data.documentKind14297!=='template'&&(!contractId||r.data.contractId14306===contractId));
 host.innerHTML=saved.map(r=>'<article class="hr-document14306"><span>'+esc(r.data.title||'Untitled')+'<small>Editable company copy · '+esc(r.updated_at?formatAppDate(r.updated_at):'')+'</small></span><button type="button" data-editor-doc="'+esc(r.id)+'">Open Editor</button></article>').join('')||'<p>No saved editable documents for this employee.</p>';
 host.querySelectorAll('[data-editor-doc]').forEach(b=>b.onclick=()=>{box.close();openDocumentEditor105({savedRecord:saved.find(r=>r.id===b.dataset.editorDoc)})});
 }catch(error){if(box.isConnected&&admin()&&actor===liveProfile.id)host.textContent='Could not load editable documents: '+error.message}
}
function upload(employeeId,contractId='',category='signed'){if(!admin())return;const e=employee(employeeId);return dialog('Upload Employee Document','<p>'+esc(e.data.name)+'</p><div class="hr-fields14306">'+field82('Document title','title','','text','required maxlength="160"')+select82('Classification','category',category,[['signed','Signed contract'],['unsigned','Unsigned contract'],['termination','Termination / end-of-contract report'],['other','Other employee document']])+select82('Linked contract','contractId',contractId,[['','General employee document'],...(e.data.contracts99||[]).map(c=>[c.id,c.title])])+'<label class="hr-wide14306">File (document, PDF or image, up to 10 MB)<input name="file" type="file" required></label></div>',async f=>{let document;try{document=await storeAttachment14311(e,f.elements.file.files[0],f.elements.contractId.value,f.elements.title.value.trim(),f.elements.category.value);await saveEmployeeChange(e,{...e.data,documents14306:[...(e.data.documents14306||[]),document]});}catch(error){/* Preserve the original if the save outcome is uncertain. */throw error}showCenterStatus('Employee document uploaded. Open it from Employee Documents.');})}

function leaveDayFractions459(data){
 const days=[];for(let day=data.from;day<=data.to;day=M.addDays(day,1))days.push(M.dayInfo(day,data.employeeId,hrCalendar14306.config(),hrCalendar14306.state.rows,ApplicationSettings.payroll).fraction);return days;
}
function displayedLeaveDays524(data){
 if(data.status!=='pending'||!data.hub)return Number(data.days);
 if(!hrCalendar14306.state.ready)return null;
 try{return M.leaveDays(data.from,data.to,data.employeeId,hrCalendar14306.config(),hrCalendar14306.state.rows,ApplicationSettings.payroll)}catch{return null;}
}
function leaveApprovalData(record){
 const d=record.data,e=employee(d.employeeId);
 if(d.hub&&!admin())throw Error('Active administrator access required.');
 hrCalendar14306.guard(false);
 if(d.status!=='pending')throw Error('Only pending leave can be approved.');
 if(!e||e.data.active===false||e.data.archived)throw Error('Restore the employee before approving new leave.');
 if(d.from.slice(0,7)!==d.to.slice(0,7))throw Error('Review the leave dates for this payroll month.');
 const days=M.leaveDays(d.from,d.to,d.employeeId,hrCalendar14306.config(),hrCalendar14306.state.rows,ApplicationSettings.payroll);
 const dayFractions=leaveDayFractions459(d);
 if(days<=0)throw Error('This request no longer contains working time. Cancel it or record new dates.');
 if(d.paid==='yes'&&Object.hasOwn(vacationLedger.types||{vacation:true},d.type)){
   const lines=vacationLedger.leaveLines({...d,days,dayFractions}).map(x=>({...x,type:d.type}));
   vacationLedger.check(e,lines,'',d.type);
   if(d.type==='minorSick')vacationLedger.check(e,lines,'','sick');
 }
 const {calendarBasis14306,requestedDateBasis,...details}=d;
 return {...details,days,dayFractions,requestedCalendarDays:d.requestedCalendarDays??M.leaveSpan(d.from,d.to),approvedAt:new Date().toISOString(),approvedBy:liveProfile.id,approvedByName:liveProfile.full_name||liveProfile.email||'',requestedDays14307:d.requestedDays14307??(d.hub?M.leaveSpan(d.from,d.to):Number(d.days))};
}
function prepareLeaveRequest(data,recalculate=false){
 hrCalendar14306.guard(false);const e=employee(data.employeeId);
 if(!e||e.data.active===false||e.data.archived)throw Error('Select an active employee.');
 if(window.payrollWindow14334?.finalized(data.month,data.employeeId)||Work82.runs.some(r=>r.data.status==='finalized'&&r.data.month===data.month&&r.data.rows?.some(x=>x.employeeId===data.employeeId)))throw Error('Payroll is finalized for '+e.data.name+' in that month.');
 const days=M.leaveDays(data.from,data.to,data.employeeId,hrCalendar14306.config(),hrCalendar14306.state.rows,ApplicationSettings.payroll);
 if(days<=0)throw Error('No working time in the selected dates for '+e.data.name+'.');
 if(!recalculate&&Number(data.days)!==days)throw Error('The calendar changed. Review working days for '+e.data.name+'.');
 const {calendarBasis14306,...details}=data;return {...details,...(data.type==='absent'?{paid:'no'}:{}),days,dayFractions:leaveDayFractions459(data)};
}
function finishLeaveBatch(){document.getElementById('hrLeaveRequest459')?.remove();leaveOpen=false;hrCalendar14306.changed();}
function leaveForm(){const wrapper=document.createElement('div');wrapper.innerHTML=leaveForm82();const form=wrapper.firstElementChild;form.dataset.collapsed108='1';const picker=form.elements.employeeId;[...picker.options].forEach(o=>{const e=employee(o.value);if(!e||e.data.active===false||e.data.archived)o.remove()});const originalLabel=picker.closest('label'),employeeField=document.createElement('div');employeeField.className='leave-employee-field143154';while(originalLabel.firstChild)employeeField.append(originalLabel.firstChild);originalLabel.replaceWith(employeeField);picker.required=false;picker.hidden=true;picker.multiple=true;[...picker.options].forEach(o=>o.selected=false);employeeField.insertAdjacentHTML('beforeend','<details class="leave-employees143154"><summary data-leave-selection>Choose employees</summary><div>'+[...picker.options].map(o=>'<label><input type="checkbox" data-leave-employee="'+esc(o.value)+'" onchange="toggleLeaveEmployee82(this)"><span>'+esc(o.textContent)+'</span></label>').join('')+'</div></details><div data-leave-days role="status"></div>');form.querySelector('.notice82').textContent='Working days are calculated from the company calendar, excluding holidays and non-working days. Select one or more employees. Working days are calculated separately for each employee; half-days count as 0.5. Split requests that cross payroll months into separate records. Pending leave appears in Calendar; approved leave also appears in Attendance.';const days=form.elements.days;days.readOnly=true;days.step='0.5';days.required=false;days.closest('label').hidden=true;days.closest('label').querySelector('input').setAttribute('aria-label','Calculated working days');form.querySelector('.fields82').insertAdjacentHTML('beforeend',field82('Remind months before','reminderMonths14306',0,'number','min="0" max="12" required')+field82('Additional days before','reminderDays14306',7,'number','min="0" max="365" required'));return wrapper.innerHTML}
function bindLeaveForm459(f){
 const sync=()=>{try{const ids=leaveSelection82(f),counts=ids.map(id=>({name:employee(id)?.data.name||'Employee',days:M.leaveDays(f.elements.from.value,f.elements.to.value,id,hrCalendar14306.config(),hrCalendar14306.state.rows,ApplicationSettings.payroll)}));f.elements.days.value=counts[0]?.days||'';f.querySelector('[data-leave-days]').textContent=counts.map(x=>x.name+': '+x.days+' working day(s)').join(' · ');f.elements.month.value=f.elements.from.value.slice(0,7);syncLeaveEmployees82(f)}catch{f.elements.days.value='';f.querySelector('[data-leave-days]').textContent='Choose valid dates to calculate working days.'}};
 f.elements.from.onchange=sync;f.elements.to.onchange=sync;f.elements.employeeId.onchange=sync;
 f.elements.type.onchange=()=>{if(f.elements.type.value==='absent')f.elements.paid.value='no';};sync();
}
function newLeave459(){
 if(!admin())return;const existing=$('hrLeaveRequest459');if(existing?.dataset.owner===liveProfile.id){existing.showModal();return;}existing?.remove();
 const box=document.createElement('dialog');box.id='hrLeaveRequest459';box.dataset.owner=liveProfile.id;box.className='hr-dialog14306 hr-leave-request459';
 box.innerHTML='<header><h3>Leave Request Form</h3><button type="button" aria-label="Close">×</button></header><div class="hr-dialog-body14306">'+leaveForm()+'</div>';
 document.body.append(box);box.querySelector('header button').onclick=()=>box.close();bindLeaveForm459(box.querySelector('form'));box.showModal();
}
let leaveView466=null,historyFilter466={actor:null,client:null,employee:'',month:'',view:'records',page:0};
function leaveViewSignature466(){
 return [liveProfile?.id,ojmDb,Work82.owner,Work82.loaded,Work82.loading,Work82.error,today82(),Work82.employees,Work82.leaves,Work82.runs,Work82.leaveCarry14334,Work82.payrollIndex14334,
  ...[...Work82.employees,...Work82.leaves,...Work82.runs].flatMap(r=>[r.id,r.version,r.data]),
  hrCalendar14306.state.settings,hrCalendar14306.state.rows,hrCalendar14306.state.ready,JSON.stringify(ApplicationSettings.payroll),ApplicationSettings.system?.dateFormat,ApplicationSettings.system?.numberFormat];
}
function bindLeaveHistory466(root){
 const box=root.querySelector('.hr-history466');if(!box)return;
 if(historyFilter466.actor!==liveProfile.id||historyFilter466.client!==ojmDb)historyFilter466={actor:liveProfile.id,client:ojmDb,employee:'',month:'',view:'records',page:0};
 const controls={employee:box.querySelector('#leaveHistoryEmployee466'),month:box.querySelector('#leaveHistoryMonth466'),view:box.querySelector('#leaveHistoryView466')};
 const paint=()=>{
  const rows=leaveHistoryRows466(orderedEmployees82(),historyFilter466.view,historyFilter466.employee,historyFilter466.month),size=25,pages=Math.max(1,Math.ceil(rows.length/size));
  historyFilter466.page=Math.min(historyFilter466.page,pages-1);const start=historyFilter466.page*size;
  box.querySelector('[data-leave-history-table466]').innerHTML=leaveHistoryTable466(rows.slice(start,start+size),historyFilter466.view);
  box.querySelector('[data-history-count466]').textContent=rows.length?(start+1)+'–'+Math.min(start+size,rows.length)+' of '+rows.length:'0 records';
  box.querySelector('[data-history-prev466]').disabled=historyFilter466.page===0;box.querySelector('[data-history-next466]').disabled=historyFilter466.page===pages-1;
  window.workspaceViews14364?.remember('hr-leave');
 };
 for(const [key,control] of Object.entries(controls)){control.value=historyFilter466[key];if(control.selectedIndex<0){historyFilter466[key]=key==='view'?'records':'';control.value=historyFilter466[key];}control.onchange=()=>{historyFilter466[key]=control.value;historyFilter466.page=0;paint();};}
 box.querySelector('[data-history-prev466]').onclick=()=>{historyFilter466.page=Math.max(0,historyFilter466.page-1);paint();};box.querySelector('[data-history-next466]').onclick=()=>{historyFilter466.page++;paint();};paint();
}
function manageLeaveBalance(){
 const staff=orderedEmployees82().filter(e=>e.data.active!==false&&!e.data.archived);
 if(!admin()||!staff.length)return;
 const ledger=window.vacationLedger,today=M.today(),labels=ledger.types;
 let row=staff[0],mode='grant',years=[],continueSaving=false;
 const body=select82('Employee','employeeId',row.id,staff.map(e=>[e.id,e.data.name]))+
  '<div class="leave-mode489" role="group" aria-label="Balance action"><button type="button" data-mode="grant">Add leave days</button><button type="button" data-mode="extension">Extend earned vacation</button></div>'+
  '<div class="leave-entry489" data-entry></div><div class="leave-preview489" role="status" data-preview></div><p class="leave-saved489" role="status" data-saved></p>'+
  field82('Approval reference or note (optional)','note','','text','maxlength="250"')+
  '<details class="leave-history489"><summary>Balance approvals</summary><div data-history></div></details>';
 const box=dialog('Manage leave balance',body,async form=>{
   if(!admin()||employee(row.id)!==row)throw Error('The employee record changed. Reopen the balance before saving.');
   const f=form.elements,ref=f.note.value.trim(),approvedOn=M.today();
   const input=mode==='grant'?{kind:mode,type:f.type.value,days:f.days.valueAsNumber,from:f.from.value,until:f.until.value}:
    {kind:mode,anniversary:f.year.value,effective:f.effective.value,months:f.months.valueAsNumber,...(f.priorUnused&&!f.priorUnused.disabled?{priorUnused:f.priorUnused.valueAsNumber}:{})};
   const earlier=mode==='extension'?[...(row.data.leaveBalanceApprovals||[])].reverse().find(x=>x.kind==='extension'&&x.anniversary===input.anniversary):null;
   const approval={...ledger.approval(row,input,approvedOn),id:crypto.randomUUID(),by:liveProfile.id,note:ref,...(earlier?{replaces:earlier.id}: {})};
   const saved=await saveEmployeeChange(row,{...row.data,leaveBalanceApprovals:[...(row.data.leaveBalanceApprovals||[]),approval]});
   const name=row.data.name;row=employee(row.id);renderLeave();
   if(continueSaving){box.querySelector('[data-saved]').textContent=saved._pending14333?name+': saved on this device; database confirmation is pending.':name+': saved. Choose another employee or continue editing.';paint();return false;}
   showCenterStatus(saved._pending14333?'Leave balance saved on this device. Database confirmation is pending.':'Leave balance saved for '+name+'.');
 });
 box.classList.add('leave-balance489');
 const form=box.querySelector('form'),panel=box.querySelector('[data-entry]'),preview=box.querySelector('[data-preview]'),save=box.querySelector('[type=submit]');
 const continueButton=document.createElement('button');continueButton.type='button';continueButton.className='je-btn je-btn-secondary';continueButton.dataset.saveContinue='';continueButton.textContent='Save employee & continue';save.before(continueButton);
 continueButton.onclick=()=>{continueSaving=true;form.requestSubmit()};
 save.onclick=()=>{continueSaving=false};
 const fmt=n=>leaveDaysText466(n),date=value=>formatAppDate(value),option=(value,title)=>'<option value="'+esc(value)+'">'+esc(title)+'</option>';
 function updatePreview(){
   const f=form.elements;let message='';
   if(mode==='grant'){
     const balance=ledger.balance(row,today,[],'',f.type.value);
     message=labels[f.type.value]+' available today · '+fmt(balance?.available||0)+' days';
     if(f.from.value&&f.until.value&&f.days.valueAsNumber>0&&f.until.value>=f.from.value)
       message+=' · '+fmt(f.days.valueAsNumber)+' extra days usable '+date(f.from.value)+' – '+date(f.until.value);
   }else{
     const year=years.find(x=>x.end===f.year.value),months=f.months.valueAsNumber;
     if(year){
       f.priorUnused.closest('label').hidden=!year.needsConfirmation;
       f.priorUnused.disabled=!year.needsConfirmation;
       f.priorUnused.max=year.needsConfirmation?String(year.annual):'';
       const prior=[...(row.data.leaveBalanceApprovals||[])].reverse().find(x=>x.kind==='extension'&&x.anniversary===year.end);
       message=year.needsConfirmation?'Confirm unused days for '+date(year.end)+'. '+(year.remaining!=null?'Remaining against allowance: '+fmt(year.remaining)+'. ':'')+(year.cached!=null?'Historical availability: '+fmt(year.cached)+'.':''):fmt(year.amount)+' unused earned days at the '+date(year.end)+' anniversary';
       if(prior)message+=' · Recorded validity: '+prior.months+' months, through '+date(M.addDays(ledger.addMonths(year.end,prior.months),-1))+(ledger.addMonths(year.end,prior.months)<=today?' (expired)':'')+'. A new approval replaces this validity.';
       if(Number.isSafeInteger(months)&&months>0&&months<=1200)message+=' · Last day to use them: '+date(M.addDays(ledger.addMonths(year.end,months),-1));}
   }
   preview.textContent=message;
 }
 function paint(){
   years=ledger.completed(row,today);
   const extend=box.querySelector('[data-mode="extension"]');extend.disabled=!years.length;
   if(extend.disabled)mode='grant';
   box.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
   if(mode==='grant'){
     panel.innerHTML=select82('Leave type','type','vacation',Object.entries(labels))+field82('Additional days','days','','number','min="0.001" step="0.001" required')+
      field82('Available from','from',today,'date','required')+field82('Use through','until','','date','required');
     form.elements.from.min=ledger.serviceStart(row.data,today)||'';
     form.elements.until.min=today;
   }else{
     panel.innerHTML='<label>Completed service year<select name="year">'+years.map(y=>option(y.end,'Year ending '+date(M.addDays(y.end,-1)))).join('')+'</select></label>'+
       field82('Months after anniversary','months','','number','min="1" step="1" required')+
       field82('Extension effective from','effective',years[0].end,'date','required min="'+years[0].end+'" max="'+today+'"')+
       field82('Verified unused days at year-end','priorUnused','','number','min="0.001" step="0.001" required');
     syncExtensionYear();
   }
   const oldHint=box.querySelector('.leave-eligibility489');if(oldHint)oldHint.remove();
   if(!years.length){
     const hint=document.createElement('p');hint.className='leave-eligibility489';
     const start=ledger.serviceStart(row.data,today),first=M.valid(start)?ledger.addMonths(start,12):'';
     hint.textContent=first&&today<first?'First service year completes on '+date(first)+'. Earned vacation can be extended from that anniversary.':'Extensions require unused earned vacation from a completed service year.';
     box.querySelector('.leave-mode489').after(hint);
   }
   save.textContent=mode==='grant'?'Add leave days':'Save extension';
   const entries=[...(row.data.leaveBalanceApprovals||[])].reverse();
   const history=box.querySelector('[data-history]');
   history.replaceChildren();
   if(!entries.length)history.textContent='No balance approvals recorded.';
   for(const x of entries){
     const line=document.createElement('div'),label=document.createElement('strong'),detail=document.createElement('span');
     label.textContent=x.kind==='grant'?labels[x.type]+' · +'+fmt(x.days)+' days':'Vacation extension · '+x.months+' months'+(x.replaces?' (updated)':'');
     detail.textContent=x.kind==='grant'?date(x.from)+' – '+date(x.until):'Effective '+date(x.effective||x.approvedOn)+' · Use through '+date(M.addDays(ledger.addMonths(x.anniversary,x.months),-1));
     line.append(label,detail);if(x.note){const note=document.createElement('small');note.textContent=x.note;line.append(note);}history.append(line);
   }
   updatePreview();
 }
 for(const b of box.querySelectorAll('[data-mode]'))b.onclick=()=>{if(mode!==b.dataset.mode){mode=b.dataset.mode;paint();}};
 form.elements.employeeId.onchange=()=>{row=employee(form.elements.employeeId.value);mode='grant';form.elements.note.value='';box.querySelector('[data-saved]').textContent='';paint();};
 function syncExtensionYear(){const end=form.elements.year.value,prior=[...(row.data.leaveBalanceApprovals||[])].reverse().find(x=>x.kind==='extension'&&x.anniversary===end);form.elements.months.value=prior?.months||'';form.elements.priorUnused.value=prior?.priorUnused||'';form.elements.effective.min=end;form.elements.effective.value=end;}
 panel.addEventListener('input',event=>{if(event.target.name==='year')syncExtensionYear();if(mode==='grant')form.elements.until.min=form.elements.from.value;updatePreview();});
 paint();
}

function renderLeave(){
 if(!admin()){leaveView466=null;return;}
 const root=$('hr-leave');if(!root)return;
 const signature=leaveViewSignature466();
 if(leaveView466?.node===root.querySelector('.hr-leave-work466')&&signature.length===leaveView466.signature.length&&signature.every((v,i)=>v===leaveView466.signature[i])){hrCalendar14306.paintInbox();return;}
 if(Work82.owner&&Work82.owner!==liveProfile.id){leaveView466=null;mount82('hr-leave','Leave','','<p>Loading employee records…</p>');return;}
 const rows=[...Work82.leaves].sort((a,b)=>String(b.data.from).localeCompare(String(a.data.from))||employeeOrder82(a,b)),active=orderedEmployees82().filter(e=>e.data.active!==false&&!e.data.archived);
 const balances=section82('Leave Balances · days',leaveTable466(['Employee','Vacation available','Vacation used','Sick used','Personal used','Bereavement used','Current period begins'],active.map(leaveSummary82),[22,14,12,12,12,14,14],'hr-leave-balances466'),active.length?'<button type="button" data-hr-action="balance">Manage leave balance</button>':'');
 const records=section82('Leave Records',leaveTable466(['Employee','Leave span','Calendar days','Type','Working days','Status','Action'],rows.map(r=>[esc(employee(r.data.employeeId)?.data.name||'Employee'),esc(formatAppDate(r.data.from)+' – '+formatAppDate(r.data.to)),leaveDayNumber466(M.leaveSpan(r.data.from,r.data.to)),esc(r.data.type==='absent'?'Time without pay':r.data.type),leaveDayNumber466(displayedLeaveDays524(r.data)),esc(r.data.rejected?'rejected':r.data.status),'<button type="button" data-leave-id="'+esc(r.id)+'">Details</button>']),[19,23,12,14,12,12,8],'hr-leave-records466')+'<p class="notice82">Calendar days include every date in the span. Working days use the company schedule and holidays; pending Hub requests are recalculated when the calendar loads.</p>');
 mount82('hr-leave','Leave','Requests, approvals and employee leave balances (days).',storageNotice82()+'<section class="block82 hr-hub-inbox466" data-hub-inbox></section>'+balances+records+historicalLeaveHistory200('',true),'<button type="button" data-hr-action="print">Print Leave Report</button><button type="button" data-hr-action="blank">Print Blank Leave Form</button><button type="button" class="primary82" data-hr-action="add">Add Leave Request</button>');
 root.querySelector('.work82').classList.add('hr-leave-work466');hrCalendar14306.paintInbox();bindActions(root,{balance:manageLeaveBalance,add:newLeave459,print:()=>printLeave82(),blank:()=>printLeaveApplication97('')});root.querySelectorAll('[data-leave-id]').forEach(b=>b.onclick=()=>openLeave(b.dataset.leaveId));bindLeaveHistory466(root);
 leaveView466={node:root.querySelector('.hr-leave-work466'),signature};
}
function openLeave(id){const row=Work82.leaves.find(r=>r.id===id);if(!row||!admin())return;const d=row.data;let review='';if(d.status==='pending'&&(d.hub||hrCalendar14306.state.ready)){try{const updated=leaveApprovalData(row);if(Number(d.days)!==updated.days)review='<p class="hr-review-note14307">'+'The company calendar counts'+' <strong>'+updated.days+' working day(s)</strong>. Approval will use this updated total; the '+esc(M.leaveSpan(d.from,d.to))+' calendar-day span stays recorded.</p>'}catch(error){review='<p class="hr-review-note14307">'+esc(error.message)+'</p>'}}const box=dialog('Leave Request','<p><strong>'+esc(employee(d.employeeId)?.data.name||'Employee')+'</strong></p><dl class="hr-detail14306"><dt>Dates</dt><dd>'+esc(formatAppDate(d.from)+' – '+formatAppDate(d.to))+'</dd><dt>Type / status</dt><dd>'+esc(d.type+' · '+(d.rejected?'rejected':d.status))+'</dd><dt>Calendar days in span</dt><dd>'+esc(M.leaveSpan(d.from,d.to))+'</dd><dt>Working days</dt><dd>'+esc(leaveDaysText466(displayedLeaveDays524(d)))+'</dd><dt>Treatment</dt><dd>'+esc(d.paid==='yes'?'Paid':'Unpaid')+'</dd><dt>Reason</dt><dd>'+esc(d.notes)+'</dd><dt>Supervisor consulted / coverage</dt><dd>'+esc(d.coverage459||'Not recorded')+'</dd><dt>Enough leave time</dt><dd>'+esc(d.enoughTime459||'Not recorded')+'</dd><dt>Time off accrued / used</dt><dd>'+esc(d.timeOff459||'Not recorded')+'</dd><dt>Supervisor comments</dt><dd>'+esc(d.supervisorComments459||'—')+'</dd></dl>'+review+'<div class="hr-row-actions14306">'+buttons([['Print Form','print'],...(d.status==='pending'?[['Review notes','notes'],['Approve','approve']]:[]),...(d.status!=='cancelled'?[[d.hub&&d.status==='pending'?'Reject':'Cancel Leave','cancel']]:[]),['Open Leave Tab','tab']])+'</div>');bindActions(box,{notes:()=>{box.close();editLeaveNotes459(id)},print:()=>{box.close();printLeaveApplication97(id)},approve:()=>{box.close();leaveStatus82(id,'approved')},cancel:()=>{box.close();leaveStatus82(id,'cancelled')},tab:()=>{box.close();switchTab('hr-leave')}})}

function editLeaveNotes459(id){
 const row=Work82.leaves.find(r=>r.id===id);if(!row||row.data.status!=='pending'||!admin())return;
 dialog('Supervisor Review Notes','<label>Comments<textarea name="comments" rows="4" maxlength="1000">'+esc(row.data.supervisorComments459||'')+'</textarea></label>'+field82('Supervisor signature date (optional)','date',row.data.supervisorDate459||'','date'),async f=>{
  if(Work82.leaves.find(r=>r.id===id)!==row)throw Error('This request changed. Open it again.');
  await saveWork82('leaves',{...row.data,supervisorComments459:f.elements.comments.value.trim(),supervisorDate459:f.elements.date.value},row);renderLeave();
 });
}
async function saveAttendance(){if(!admin()||!Work82.run||Work82.run.status==='finalized')return;hrCalendar14306.guard(false);const actor=liveProfile?.id,client=ojmDb,original=Work82.run,before=JSON.stringify(original),run=structuredClone(original);if(!run.rows.length)throw Error('Add an employee first.');run.nonWorkDays99=structuredClone(ApplicationSettings.payroll.nonWorkDays99||[]);run.reviewed=false;const saved=await saveWork82('runs',run,Work82.runRecord);if(liveProfile?.id!==actor||ojmDb!==client||Work82.run!==original)return;if(JSON.stringify(original)!==before){Work82.runRecord=saved;showCenterStatus((saved._pending14333?'Attendance is waiting for database confirmation. Open Synchronization; do not enter it again.':'Attendance saved to company records.')+' Newer edits remain in the draft.');return;}Work82.runRecord=saved;Work82.run=structuredClone(saved.data);const cache=payroll95.draftState1427();cache.drafts[run.month]={run:Work82.run,record:saved};payroll95.restoreDraftState1427(cache,liveProfile.id);renderWork82();showCenterStatus(saved._pending14333?'Attendance for '+run.month+': Saved on this device; waiting for database confirmation. Open Synchronization and retry the saved request. Do not enter it again.':'Attendance saved for '+run.month+'. Payroll remains a draft.');}
window.addEventListener('DOMContentLoaded',()=>{
 const panel=document.getElementById('employee-accounts'),gate=document.getElementById('loginGate');
 if(!panel)return;
 let owner=null,release,sequence=0;
 async function sync(){
   const id=panel.classList.contains('active')&&(!gate||gate.classList.contains('is-authenticated'))&&admin()?liveProfile.id:null;
   if(id===owner)return;
   owner=id;const turn=++sequence;release?.();release=null;panel.replaceChildren();
   if(!id)return;
   try{const module=await import('./employee-accounts.js?v=143.508');
     if(turn===sequence&&admin()&&liveProfile.id===id)release=module.openAccounts(panel);
   }catch{if(turn===sequence){owner=null;const retry=document.createElement('button');retry.textContent='Retry loading Employee Accounts';retry.onclick=sync;panel.replaceChildren(retry);}}
 }
 const observer=new MutationObserver(sync);
 observer.observe(panel,{attributes:true,attributeFilter:['class']});
 if(gate)observer.observe(gate,{attributes:true,attributeFilter:['class']});
 void sync();
});
window.hrWorkspace14306={saveAttendance,leaveApprovalData,prepareLeaveRequest,finishLeaveBatch,employeeHistory,renderEmployees,renderContracts,renderLeave,openContract,openLeave,documents,createDraft,contractTemplate};
window.addEventListener('DOMContentLoaded',()=>{window.archiveEmployee95=archive;const oldDay=window.payDay95;window.payDay95=function(...args){oldDay(...args);const f=document.querySelector('#payDay95 form');if(!f)return;const sync=()=>['amount','currency','reason'].forEach(name=>{f.elements[name].closest('label').hidden=!f.elements.override.checked});f.elements.override.addEventListener('change',sync);sync();};window.openCalendar99=()=>hrCalendar14306.workSchedule();const oldSave=window.saveWork82;window.saveWork82=async function(kind,data,record){if(kind==='leaves'&&!record)data=prepareLeaveRequest(data);if(kind==='runs'&&data.status==='finalized'){hrCalendar14306.guard(false);if(!data.calendarSnapshot14306)data={...data,calendarSnapshot14306:hrCalendar14306.snapshot()};}const saved=await oldSave(kind,data,record);if(kind==='leaves'&&!window.leaveBatchSaving82){leaveOpen=false;hrCalendar14306.changed()}return saved;};});
})();
