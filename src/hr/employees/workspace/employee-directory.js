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
