/* Payroll workflow refinements based on the v96 package. */
(function () {
  'use strict';

  const escape = value => window.escapeHtml(String(value ?? ''));
  const amount = value => window.formatAppNumber(Number(value || 0));
  const money = (value, currency = 'LAK') => `${window.currencySymbolV6?.(currency) || currency} ${amount(value)}`;
  const localDate = () => {
    const date = new Date();
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  };
  const currentMonth = () => (typeof appLocalDate === 'function' ? appLocalDate() : localDate()).slice(0, 7);
  let overviewMonth = currentMonth(), overviewContext269 = null;

  function syncDraftRoster() {
    if(window.syncPayrollRoster99)return window.syncPayrollRoster99();
    const run = typeof Work82 !== 'undefined' ? Work82.run : null;
    if (!run || run.status !== 'draft' || !Array.isArray(run.rows)) return false;
    const active = (Work82.employees || []).filter(record => record.data?.active !== false && !record.data?.archived);
    const previous = new Map(run.rows.map(row => [row.employeeId, row]));
    const next = active.map(record => {
      const row = previous.get(record.id);
      return row
        ? { ...row, employee: structuredClone(record.data) }
        : { employeeId: record.id, employee: structuredClone(record.data), input: { attendance: [], absentDays: 0, penalty: 0, otherDeduction: 0, allowance: 0, reimbursement: 0, advance: 0 } };
    });
    const changed = next.length !== run.rows.length || next.some((row, i) => row.employeeId !== run.rows[i]?.employeeId || JSON.stringify(row.employee) !== JSON.stringify(run.rows[i]?.employee));
    if (changed) run.rows = next;
    return changed;
  }

  function addEmployeeAccountField(form) {
    const rows = typeof AccountingStore !== 'undefined' ? AccountingStore.accounts || [] : [];
    const selected = form.querySelector('[name="payrollAccountId"]')?.value || Work82.employee?.data?.payrollAccountId || '';
    const currency = form.querySelector('[name="currency"]')?.value || '';
    const select = document.createElement('select');
    select.name = 'payrollAccountId';
    select.innerHTML = '<option value="">Select the employee payroll account</option>' + rows
      .filter(account => (account.id===selected||account.isPosting!==false&&account.isActive!==false)&&(!currency || account.currency === currency))
      .map(account => `<option value="${escape(account.id)}">${escape(`${account.code || ''} — ${account.name} (${account.currency})`)}</option>`).join('');
    select.value = selected;
    const label = document.createElement('label');
    label.dataset.employeeField97 = 'payrollAccountId';
    label.append('Employee payroll account', select);
    const hint = document.createElement('small');
    hint.className = 'employee-field-hint97';
    hint.textContent = 'Choose this employee’s personal clearing account in their salary currency for payroll, advances and recoveries.';
    label.append(hint);
    return label;
  }

  function category(form, title, labels, key) {
    const fieldset = document.createElement('fieldset');
    fieldset.className = 'employee-category97';
    fieldset.dataset.category97 = key;
    const legend = document.createElement('legend');
    legend.textContent = title;
    fieldset.append(legend);
    const grid = document.createElement('div');
    grid.className = 'fields82';
    labels.forEach(label => grid.append(label));
    fieldset.append(grid);
    form.append(fieldset);
  }

  function decorateEmployeeForm() {
    const form = document.getElementById('employeeForm82');
    if (!form || form.dataset.polished97) return;
    form.dataset.polished97 = 'true';
    const original = [...form.querySelectorAll('.fields82 > label')];
    const byName = name => original.find(label => label.querySelector(`[name="${name}"]`));
    original.filter(label => label.querySelector('[name="userId"]')).forEach(label => label.remove());

    const type = document.createElement('label');
    type.innerHTML = '<span>Employment type</span><select name="employmentType"><option value="full_time">Full-time</option><option value="contractual">Contractual</option></select>';
    const typeSelect = type.querySelector('select');
    const savedType = Work82.employee?.data?.employmentType || 'full_time';
    typeSelect.value = savedType;
    const salaryApplies = document.createElement('label');
    salaryApplies.className = 'check82';
    salaryApplies.innerHTML = '<input type="checkbox" name="salaryApplies"><span>Salary applies</span>';
    salaryApplies.querySelector('input').checked = Work82.employee?.data?.salaryApplies !== false;
    const account = addEmployeeAccountField(form);

    const employment = document.createElement('label');
    employment.textContent = 'Employment status';
    const state = document.createElement('select'); state.name = 'employmentStatus';
    for (const [value,label] of [['active','Active'],['probationary','Probationary'],['on_leave','On approved leave'],['suspended','Suspended'],['resigned','Resigned']]) state.add(new Option(label,value));
    state.value = Work82.employee?.data?.employmentStatus || 'active';
    employment.append(state);
    const separation = document.createElement('label'); separation.textContent = 'Effective separation date';
    const date = document.createElement('input'); date.type='date'; date.name='separationDate';
    date.value=Work82.employee?.data?.separationDate || ''; separation.append(date);
    const setDate = () => {separation.hidden=state.value!=='resigned';date.disabled=separation.hidden;date.required=!separation.hidden;};
    state.onchange=setDate;setDate();
    const fields = [
      ['code', 'name', 'profileEmail', 'photoFile', 'phone', 'address', 'emergencyContact', 'position', 'currency', 'salary', 'renewal'],
      ['payrollAccountId'],
      ['vacation','vacationGraceEnabled','vacationGraceMonths', 'sick', 'minorSick', 'personal', 'bereavement'],
      ['active', 'employmentStatus', 'separationDate', 'salaryApplies', 'pit', 'sso', 'pitShare', 'isSample']
    ];
    const labels = new Map();
    original.forEach(label => {
      const control = label.querySelector('input,select,textarea');
      if (control?.name) labels.set(control.name, label);
    });
    labels.set('payrollAccountId', account);
    labels.set('employmentStatus',employment); labels.set('separationDate',separation);
    labels.set('salaryApplies', salaryApplies);
    const photoPreview = form.querySelector('.employee-photo-preview104');
    const titleLabel = byName('code');
    if (titleLabel) {
      const wrapper = titleLabel.parentElement;
      [...wrapper.children].forEach(node => { if (node.matches('label')) node.remove(); });
      wrapper.remove();
    }
    type.dataset.employeeField97 = 'employmentType';
    labels.set('employmentType', type);
    category(form, 'Employee details', [type, ...fields[0].map(name => labels.get(name)).filter(Boolean)], 'details');
    if (photoPreview) form.querySelector('[data-category97="details"] .fields82')?.append(photoPreview);
    category(form, 'Payroll account', fields[1].map(name => labels.get(name)).filter(Boolean), 'accounts');
    category(form, 'Leave entitlements', fields[2].map(name => labels.get(name)).filter(Boolean), 'leave');
    category(form, 'Employee status and payroll rules', fields[3].map(name => labels.get(name)).filter(Boolean), 'status');
    const actions = form.querySelector('.form-actions82');
    if (actions) form.append(actions);
  }

  function resultRows(run) {
    try { return window.payroll95?.results?.(run) || run.results || []; }
    catch (_) { return run.results || []; }
  }


  function overviewLeaves269(month) {
    const start = month + '-01', end = month + '-31';
    const overlaps = d => d.from ? d.from <= end && (d.to || d.from) >= start : d.month === month;
    const key = d => [d.employeeId,d.from,d.to || d.from,String(d.type || '').toLowerCase().replace(/\s*leave$/, '').trim()].join('|');
    const records = (Work82.leaves || []).filter(r => overlaps(r.data || {}));
    const seen = new Set(records.map(r => key(r.data)));
    for (const employee of Work82.employees || []) {
      for (const historical of employee.data?.leaveHistory200?.records || []) {
        const data = {...historical,employeeId:employee.id,status:'Historical record',reference:historical.reference || historical.notes || ''};
        if (!overlaps(data) || seen.has(key(data))) continue;
        seen.add(key(data));records.push({data});
      }
    }
    return records.sort((a,b) => String(a.data.from || '').localeCompare(String(b.data.from || '')));
  }

  function renderOverview() {
    const host = document.querySelector('#payroll-overview .desktop82 .work82');
    if (!host) return;
    const context = [liveProfile?.id || '', Work82.run?.month || '', currentMonth()].join('|');
    if (context !== overviewContext269) {
      overviewContext269 = context;
      overviewMonth = Work82.run?.month || currentMonth();
    }
    const month = overviewMonth;
    const runs = (Work82.runs || []).filter(record => record.data?.month === month && !record.data?.isSample)
      .sort((a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || '')));
    const run = Work82.run?.month === month ? Work82.run : runs[0]?.data;
    const leaves = overviewLeaves269(month);
    const results = run ? resultRows(run) : [];
    const byEmployee = new Map(results.map(row => [row.employeeId, row]));
    const complete = !!run?.rows?.length && run.rows.every(row => byEmployee.has(row.employeeId));
    const sum = keys => results.reduce((total,row) => total + keys.reduce((n,key) => n + Number(row[key] || 0),0),0);
    const payments = new Map();
    for (const row of results) {
      const currency = row.currency || row.employee?.currency || 'LAK';
      payments.set(currency, (payments.get(currency) || 0) + Number(row.paidAmount || 0));
    }
    const paymentTotals = [...payments].map(([currency,value]) => `<span>${escape(money(value,currency))}</span>`).join('');
    const status = !run ? 'Not started' : run.status === 'finalized' ? 'Saved & archived' : 'In progress';
    const metric = (label,value,note,accent='') => `<article class="payroll-metric312 ${accent}"><span>${label}</span><strong>${value}</strong><small>${note}</small></article>`;
    const metrics = `<div class="payroll-metrics312">${metric('Employees',run?.rows?.length || 0,escape(status))}${metric('Gross payroll',complete?escape(money(sum(['gross']))):'—','LAK equivalent')}${metric('Employee PIT & SSO',complete?escape(money(sum(['employeePit','employeeSso']))):'—','Employee deductions · LAK')}${metric('Final payment',complete?paymentTotals:'—','Separate totals by payment currency','payroll-payment312')}</div>`;
    const rows = (run?.rows || []).map(row => {
      const x = byEmployee.get(row.employeeId),currency=row.employee?.currency||x?.currency||'LAK';
      const value = n => x ? escape(money(n)) : '—';
      return `<tr><td><strong>${escape(row.employee?.name || 'Employee')}</strong><small>${escape(row.employee?.code || '')}</small></td><td>${escape(money(row.employee?.salary,currency))}</td><td>${value(x?.gross)}</td><td>${value(Number(x?.employeePit||0)+Number(x?.employeeSso||0))}</td><td>${value(x?.net)}</td><td><strong>${x?escape(money(x.paidAmount,currency)):'—'}</strong></td></tr>`;
    }).join('');
    const payroll = run ? `<div class="overview-run-summary97"><div><strong>${escape(run.reference || 'Payroll')}</strong><span>${escape(status)}${complete?'':' · Calculation incomplete'}</span></div><span>Gross, deductions and net salary shown in LAK</span></div><div class="data-table82"><table class="payroll-summary312"><thead><tr><th>Employee</th><th>Contract salary</th><th>Gross · ₭</th><th>PIT & SSO · ₭</th><th>Net salary · ₭</th><th>Final payment</th></tr></thead><tbody>${rows || '<tr><td colspan="6">No employee rows are available.</td></tr>'}</tbody></table></div>` : '<p class="empty82">No payroll is open or saved for this month. Open Entries to prepare payroll.</p>';
    const leaveRows = leaves.map(record => {
      const d = record.data;
      const employee = Work82.employees.find(item => item.id === d.employeeId)?.data?.name || 'Former employee';
      return `<tr><td>${escape(employee)}</td><td>${escape(formatAppDate(d.from || ''))} – ${escape(formatAppDate(d.to || ''))}</td><td>${escape(d.type || '')}</td><td>${d.days == null ? '—' : amount(d.days)}</td><td>${escape(d.paid === 'yes' ? 'Paid' : d.paid === 'no' ? 'Unpaid' : 'Not recorded')}</td><td>${escape(d.status || '')}</td><td>${escape(d.reference || '')}</td></tr>`;
    }).join('');
    host.innerHTML = `<header class="payroll-overview-header312"><div><h3>Payroll Overview</h3><p>Monthly payroll totals, employee payments and processing status.</p></div><div class="actions82"><button type="button" onclick="switchTab('payroll-history')">Salary History</button><button class="je-btn je-btn-emerald" type="button" onclick="switchTab('payroll-entries')">Open Entries</button></div></header>${Work82.error ? `<p class="notice82 warn82">${escape(Work82.error)}</p>` : ''}<div class="payroll-period312"><div class="overview-month97"><label for="overviewPayrollMonth97">Payroll month</label><input type="month" id="overviewPayrollMonth97" value="${escape(month)}"></div><span class="payroll-status312">${escape(status)}</span></div>${metrics}<section class="block82"><header><h4>Employee payroll</h4></header>${payroll}</section><details class="block82 payroll-leave312"><summary>Leave this month <span>${leaves.length} records</span></summary><div class="data-table82"><table><thead><tr><th>Employee</th><th>Dates</th><th>Leave type</th><th>Days</th><th>Pay treatment</th><th>Status</th><th>Reference</th></tr></thead><tbody>${leaveRows || '<tr><td colspan="7" class="empty82">No leave records for this month.</td></tr>'}</tbody></table></div></details>`;
    host.querySelector('#overviewPayrollMonth97')?.addEventListener('change', async event => {
      overviewMonth = /^\d{4}-\d{2}$/.test(event.target.value) ? event.target.value : currentMonth();
      renderOverview();
      const selected = overviewMonth, actor = liveProfile?.id;
      try {
        await window.payrollWindow14334?.ensure(selected);
        if (actor === liveProfile?.id && selected === overviewMonth && document.querySelector('#payroll-overview.active')) renderOverview();
      } catch (error) { if (actor === liveProfile?.id && selected === overviewMonth) showCenterStatus(error.message,true); }
    });
  }

  window.payrollOverview269 = { enter() {
    const month = Work82.run?.month || currentMonth(), changed = overviewMonth !== month;
    overviewMonth = month;overviewContext269 = null;
    return changed;
  } };
  function separateTabs(id) {
    const host = document.querySelector(`#${id} .desktop82 .work82`);
    if (!host) return;
    const details = [...host.querySelectorAll('[data-group95]')];
    if (id === 'payroll-entries') {
      details.filter(item => item.dataset.group95.endsWith('-internal')).forEach(item => item.remove());
    } else if (id === 'payroll-deductions') {
      details.filter(item => item.dataset.group95 !== 'attendance' && !item.dataset.group95.endsWith('-attendance') && !item.dataset.group95.endsWith('-internal')).forEach(item => item.remove());
      const internal = details.find(item => item.dataset.group95.endsWith('-internal'));
      const title = internal?.querySelector('summary strong, .pay-heading14331 strong');
      if (title) title.textContent = 'Internal Deduction Summary';
      if (internal) {
        internal.open = true;
        const attendance = details.find(item => item.dataset.group95 === 'attendance' || item.dataset.group95.endsWith('-attendance'));
        if (attendance) attendance.before(internal);
      }
    }
  }

  function leaveRequestHtml459(data={},employee={}) {
    const text=value=>escape(String(value??'')).replace(/\r\n?|\n/g,'<br>');
    const date=value=>value?formatAppDate(value):'';
    const kind=data.type==='minorSick'?'sick':data.type;
    const reason=kind==='personal'?['Personal leave',data.notes].filter(Boolean).join(' — '):data.notes;
    const rule='border-bottom:1px solid #535c56;box-sizing:border-box;min-width:0;overflow-wrap:anywhere;white-space:pre-wrap';
    const label=value=>'<strong style="font-size:10pt;font-weight:700">'+value.toUpperCase()+'</strong>';
    const valueLine=value=>'<span style="flex:1;min-height:6mm;padding:0 1mm;'+rule+'">'+text(value)+'</span>';
    const row=(name,body)=>'<div style="display:flex;align-items:baseline;gap:3mm;margin:7mm 0">'+label(name)+body+'</div>';
    const tick=(checked,caption)=>'<span style="white-space:nowrap"><span style="display:inline-block;width:4.5mm;height:4.5mm;box-sizing:border-box;border:1px solid #344038;text-align:center;vertical-align:middle;line-height:4mm;font-family:Arial;font-size:9pt">'+(checked?'✓':'')+'</span> '+caption+'</span>';
    const yesNo=value=>'<span style="display:flex;gap:5mm;align-items:baseline;font-weight:700">'+tick(value==='yes','Yes')+tick(value==='no','No')+'</span>';
    const declaration=(message,value)=>'<div style="display:flex;align-items:baseline;gap:4mm;margin:4mm 0;font-weight:700"><span style="flex:1">'+message+'</span>'+yesNo(value)+'</div>';
    const writing=(name,value,extra=true)=>'<div style="margin:7mm 0">'+label(name)+'<div style="min-height:10mm;padding:1mm 0;'+rule+'">'+text(value)+'</div>'+(extra?'<div style="min-height:9mm;'+rule+'"></div>':'')+'</div>';
    const signature=(name,signedDate)=>'<div style="display:flex;align-items:baseline;gap:3mm;margin:2mm 0">'+label(name)+'<span style="flex:1;min-height:18mm;'+rule+'"></span>'+label('Date:')+'<span style="width:32mm;min-height:6mm;'+rule+'">'+text(date(signedDate))+'</span></div>';
    const types=[['Sick',kind==='sick'],['Vacation',kind==='vacation'],['Time without pay',['absent','unpaid'].includes(kind)],['Bereavement',kind==='bereavement'],['Other',['personal','other'].includes(kind)]];
    return '<div data-leave-form-page="1" style="font-family:Arial;font-size:10pt;line-height:1.3;color:#151715;overflow-wrap:anywhere">'+
      '<div style="text-align:left;font-family:Georgia;font-size:20pt;line-height:1.1;margin:0 0 9mm"><strong>Leave Request Form</strong></div>'+
      row('Employee’s name:',valueLine(employee.name))+
      row('Dates requested:',label('From:')+valueLine(date(data.from))+label('To:')+valueLine(date(data.to)))+
      label('Type of absence:')+'<div style="display:flex;justify-content:space-between;gap:2mm;margin:4mm 0;font-weight:700">'+types.map(([caption,checked])=>tick(checked,caption)).join('')+'</div>'+
      writing('Reason for leave:',reason)+writing('Time off accrued / used:',data.timeOff459||(data.days?data.days+' day(s) requested':''),false)+
      declaration('I have checked with my supervisor and there is sufficient coverage for my absence.',data.coverage459)+
      declaration('I have enough leave time for the dates requested.',data.enoughTime459)+
      signature('Employee’s Signature:',data.employeeDate459)+signature('Supervisor Signature:',data.supervisorDate459)+
      row('Approved:',yesNo(data.status==='approved'?'yes':data.rejected?'no':''))+writing('Comments:',data.supervisorComments459)+'</div>';
  }
  window.leaveRequestHtml459=leaveRequestHtml459;
  function printLeaveApplication(id) {
    const record=(Work82.leaves||[]).find(item=>item.id===id),data=record?.data||{};
    const employee=Work82.employees.find(item=>item.id===data.employeeId)?.data||{};
    return openLeavePrint(data,employee,record);
  }
  window.printHubLeaveRequest=function(r){
    const data={...r.form_details,employeeId:r.employee_id,type:r.kind,from:r.starts,to:r.ends,days:1+(Date.parse(r.ends)-Date.parse(r.starts))/86400000,notes:r.reason,status:'pending'};
    return openLeavePrint({...data,hrSubmittedAt:r.form_details?.hrSubmittedAt||r.received},{name:r.submitted_name});
  };
  function leaveStamp524(value){
    const d=new Date(value||'');return Number.isNaN(+d)?'Not recorded':new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Vientiane',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(d)+' (Laos time)';
  }
  function openLeavePrint(data,employee,record){
    const submitted=leaveStamp524(data.hrSubmittedAt||data.submittedAt||record?.created_at);
    const approved=data.status==='approved'?leaveStamp524(data.approvedAt):'Pending';
    const approver=data.status==='approved'?(data.approvedByName||'Not recorded'):'—';
    const leaveAudit524=record||data.hrSubmittedAt?'Request sent: '+submitted+'  ·  Approved: '+approved+'  ·  Approved by: '+approver:'';
    return window.openDocumentEditor105({title:'Leave Request Form',category:'Human Resources',employeeId:data.employeeId||'',printPreview:true,leaveRequest459:true,leaveAudit524,source:'hr-leave',reportSignatories275:{reportSignatories275:true,enabled:false,signers:[]},html:leaveRequestHtml459(data,employee),settings:{paper:'A4',orientation:'portrait',font:'Times New Roman',size:10,line:1.24,top:28,right:18,bottom:24,left:18,headerGap:2,footerGap:2,showBusinessName:false,pageNumbers:false,headerPlacement:'none',footerPlacement:'none',applyHeader:false,applyFooter:false,headerImage:'',footerImage:''}});
  }
  window.getActiveRecurringWarnings = function () {
    if(!window.PrivateReminders14229?.ready())return [];
    const today = localDate();
    return (typeof RecurringStore !== 'undefined' ? RecurringStore.items : [])
      .filter(item => !item.paused && (item.reminders||[]).length>0 && (!item.preparedUntil || item.preparedUntil <= today) && ['OVERDUE', 'DUE SOON'].includes(window.recurringStatus(item)))
      .sort((a, b) => {
        const aStatus = window.recurringStatus(a), bStatus = window.recurringStatus(b);
        if (aStatus !== bStatus) return aStatus === 'OVERDUE' ? -1 : 1;
        return String(a.nextDate).localeCompare(String(b.nextDate));
      });
  };

  function defaultFinalReminderDate(item) {
    const [year, month, day] = String(item.nextDate).split('-').map(Number);
    const due = new Date(year, month - 1, day);
    const result = new Date(due);
    result.setDate(result.getDate() - 7);
    const resultDate = () => `${result.getFullYear()}-${String(result.getMonth() + 1).padStart(2, '0')}-${String(result.getDate()).padStart(2, '0')}`;
    if (resultDate() <= localDate()) {
      const [todayYear, todayMonth, todayDay] = localDate().split('-').map(Number);
      result.setTime(new Date(todayYear, todayMonth - 1, todayDay).getTime());
      result.setDate(result.getDate() + 7);
    }
    return resultDate();
  }

  window.openPreparationDate97 = function (id) {
    const item = RecurringStore.items.find(record => record.id === id);
    const card = document.querySelector(`[data-preparation-card97="${CSS.escape(id)}"]`);
    const form = card?.querySelector('[data-preparation-form97]');
    if (!item || !form) return;
    form.hidden = false;
    const input = form.querySelector('input[type="date"]');
    if (input) input.value = item.preparedUntil || defaultFinalReminderDate(item);
    input?.focus();
  };

  window.savePreparationDone97 = async function (id, button) {
    const item = RecurringStore.items.find(record => record.id === id);
    const card = button?.closest('[data-preparation-card97]');
    const date = card?.querySelector('[data-preparation-form97] input[type="date"]')?.value;
    if (!item || !date) return;
    if (date <= localDate()) {
      window.showAppNotification?.('Choose a later date', 'Set the final warning for a future date.', true);
      return;
    }
    const actor=liveProfile?.id;
    const saved=await PrivateReminders14229.mutate(()=>{const item=RecurringStore.items.find(record=>record.id===id);if(!item)throw Error("Reminder changed. Reload first.");item.preparedUntil=date},'prepare:'+id+':'+date);
    if(!saved||liveProfile?.id!==actor)return;
    window.renderRecurringWarnings();
    window.showAppNotification?.('Preparation recorded', `The next warning is set for ${window.formatAppDate(date)}.`, false);
  };

  window.renderRecurringWarnings = function () {
    const host = document.getElementById('recurringWarningList');
    if (!host) return;
    const items = window.getActiveRecurringWarnings();
    host.innerHTML = items.length ? items.map(item => {
      const status = window.recurringStatus(item);
      return `<article class="recurring-warning-item ${status === 'OVERDUE' ? 'overdue' : ''}" data-preparation-card97="${escape(item.id)}">
        <div class="recurring-warning-item-heading97"><h5>${status === 'OVERDUE' ? 'OVERDUE' : item.preparedUntil ? 'FINAL WARNING' : 'DUE SOON'} — ${escape(item.memo)}</h5>
          <div class="recurring-warning-actions97"><button type="button" class="je-btn je-btn-secondary" onclick="openPreparationDate97(${escape(JSON.stringify(item.id))})">Preparation Done</button><button type="button" class="je-btn je-btn-emerald" onclick="markRecurringPaid(${escape(JSON.stringify(item.id))})">Mark reminder paid</button></div></div>
        <div>Due: <strong>${escape(window.formatAppDate(item.nextDate))}</strong> · ${escape(window.formatAppNumber(item.amount))} ${escape(item.currency)}</div>
        <div class="je-subtitle">Reminder schedule: ${escape(window.reminderText(item))}${item.preparedUntil ? ` · Prepared; final warning on ${escape(window.formatAppDate(item.preparedUntil))}` : ''}</div>
        <div class="preparation-date-form97" data-preparation-form97 hidden><label>Final warning date<input type="date" min="${escape(localDate())}" value="${escape(defaultFinalReminderDate(item))}"></label><button type="button" class="je-btn je-btn-emerald" onclick="savePreparationDone97(${escape(JSON.stringify(item.id))},this)">Save Preparation</button></div>
      </article>`;
    }).join('') : '<div class="empty-archive-state">No recurring warnings are currently due.</div>';
  };

  function lockUpcomingReminderModal() {
    const modal = document.getElementById('modalRecurringWarnings');
    if (!modal || modal.dataset.strictOutsideClose97) return;
    modal.dataset.strictOutsideClose97 = 'true';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    const dialog = modal.querySelector('.modal-dialog');
    if (dialog) {
      dialog.setAttribute('aria-labelledby', 'recurringWarningTitle97');
      const heading = dialog.querySelector('.modal-header h4');
      if (heading) { heading.id = 'recurringWarningTitle97'; heading.textContent = 'Upcoming and Overdue Payments'; }
      const header = dialog.querySelector('.modal-header');
      if (header && !header.querySelector('.modal-close-x')) {
        const close = document.createElement('button'); close.type = 'button'; close.className = 'modal-close-x'; close.setAttribute('aria-label', 'Close upcoming transaction reminders'); close.textContent = '×'; close.onclick = () => window.closeModal('modalRecurringWarnings'); header.append(close);
      }
      const subtitle = dialog.querySelector('.modal-header .je-subtitle');
      if (subtitle) subtitle.textContent = 'Mark a current payment as paid or record that you have prepared for it.';
      const oldClose = dialog.querySelector('.modal-footer button');
      if (oldClose) oldClose.textContent = 'Close';
    }
    modal.addEventListener('click', event => {
      if (event.target === modal) { event.preventDefault(); event.stopPropagation(); }
    }, true);
    modal.addEventListener('keydown', event => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); }
    }, true);
  }

  function installUniversalSearch() {
    const dashboard = document.getElementById('nav-module-dashboard');
    if (!dashboard || document.getElementById('universalSearch97')) return;
    const box = document.createElement('div');
    box.className = 'universal-search97';
    box.innerHTML = '<label for="universalSearch97">Search app areas</label><input id="universalSearch97" type="search" placeholder="Find a module or section" autocomplete="off"><div class="universal-search-results97" hidden></div>';
    dashboard.before(box);
    const input = box.querySelector('input'), results = box.querySelector('.universal-search-results97');
    function entries(query) {
      const found = new Map();
      document.querySelectorAll('#appSidebar .nav-header,#appSidebar .tab-btn').forEach(button => {
        const label = button.textContent.trim().replace(/\s+/g, ' ');
        const call = button.getAttribute('onclick') || '';
        const target = call.match(/(?:switchTab|activateCategory)\('([^']+)'/)?.[1];
        if (target && label.toLowerCase().includes(query)) found.set(`${target}:${label}`, { target, label });
      });
      document.querySelectorAll('.tab-content h2,.tab-content h3,.tab-content h4').forEach(heading => {
        if (heading.closest('table,.modal-backdrop,[hidden]')) return;
        const label = heading.textContent.trim().replace(/\s+/g, ' ');
        const target = heading.closest('.tab-content')?.id;
        if (target && label.toLowerCase().includes(query)) found.set(`${target}:${label}`, { target, label });
      });
      return [...found.values()].slice(0, 12);
    }
    function draw() {
      const query = input.value.trim().toLowerCase();
      if (!query) { results.hidden = true; results.replaceChildren(); return; }
      const matches = entries(query);
      results.innerHTML = matches.length ? matches.map((item, index) => `<button type="button" data-search-target97="${escape(item.target)}" data-search-index97="${index}">${escape(item.label)}</button>`).join('') : '<p>No app areas match that search.</p>';
      results.hidden = false;
      results.querySelectorAll('button').forEach(button => button.addEventListener('click', () => {
        const target = button.dataset.searchTarget97;
        results.hidden = true;
        input.value = '';
        if (target.startsWith('sec-')) window.scrollToAccountModule?.(target);
        else window.switchTab(target);
      }));
    }
    input.addEventListener('input', draw);
    input.addEventListener('keydown', event => {
      if (event.key === 'Escape') { input.value = ''; results.hidden = true; }
      if (event.key === 'Enter') results.querySelector('button')?.click();
    });
    document.addEventListener('click', event => { if (!box.contains(event.target)) results.hidden = true; });
  }

  function syncJournalColumnWidths() {
    if (window.innerWidth < 900) return;
    const header = document.getElementById('jeHeaderRow');
    const body = document.getElementById('jeLinesBody');
    if (!header || !body || header.closest('table')?.classList.contains('table-resized143117')) return;
    header.closest('table')?.classList.add('journal-fixed-widths97');
    const cells = [...header.cells];
    cells.forEach(cell => {
      const label = cell.textContent.trim().toUpperCase();
      let fixed = '';
      if (cell.classList.contains('action-col') || label === 'ACTION') fixed = '1.7cm';
      else if (label === 'DR' || label === 'DEBIT' || label.startsWith('DR ')) fixed = '180px';
      else if (/^CR[\s:-]*/.test(label)) {
        const currency = label.replace(/^CR[\s:-]*/, '').trim();
        fixed = '180px';
      }
      if (fixed) for (const property of ['width', 'min-width', 'max-width']) cell.style.setProperty(property, property==='width'?'var(--screen-column296, '+fixed+')':fixed, 'important');
      else if (/MEMO|DESCRIPTION/.test(label)) cell.style.width = 'auto';
      if (fixed) { cell.style.setProperty('text-align', 'left', 'important'); cell.style.setProperty('font-weight', '700', 'important'); }
    });
    body.querySelectorAll('.je-line-dr').forEach(input => { input.closest('td').style.setProperty('width', '180px', 'important'); input.style.setProperty('text-align', 'right', 'important'); });
    body.querySelectorAll('.je-line-cr').forEach(input => { input.closest('td').style.setProperty('width', '180px', 'important'); input.style.setProperty('text-align', 'right', 'important'); });
    body.querySelectorAll('.action-col').forEach(cell => { cell.style.setProperty('width', '1.7cm', 'important'); cell.style.setProperty('text-align', 'right', 'important'); });
  }

  window.auditDeletionPermissions143124=async function(rows,source,db){
    if(liveProfile?.role!=='admin')return rows;
    if(source==='workspace_actor_audit138'){rows.forEach(r=>{r.deletePolicy143124=String(r.category143324||'').startsWith('O')?'green':'protected';});return rows;}
    const args=source==='audit_log'?{p_audit_ids:rows.map(r=>String(r.id))}:{p_deletion_ids:rows.map(r=>String(r.id))};
    const result=await db.rpc('audit_delete_permissions143124',args);if(result.error)throw result.error;
    const policies=new Map((result.data||[]).map(r=>[String(r.id),r.policy]));
    rows.forEach(r=>{r.deletePolicy143124=policies.get(String(r.id))||'protected'});return rows;
  };
  // A page contains summaries only; saved before/after documents are fetched on demand.
  const auditPages143198={owner:'',db:null,target:'',month:'',offset:0,group:'all',total:0,counts:{},months:[],loaded:false,loading:null,generation:0,details:new Map(),offline:false};
  function auditScope143198(){
    const s=auditPages143198,target=window.workspaceRequest138?.target||'';
    if(s.owner!==liveProfile?.id||s.db!==ojmDb||s.target!==target){Object.assign(s,{owner:liveProfile?.id,db:ojmDb,target,month:'',offset:0,group:'all',total:0,counts:{},months:[],loaded:false,loading:null,generation:s.generation+1,details:new Map(),offline:false});}
    return s;
  }
  const canReadAudit143242=()=>typeof liveProfile!=='undefined'&&liveProfile?.role==='admin'&&!window.workspaceRequest138?.target;
  async function auditDetail143198(item){
    if(!canReadAudit143242())throw Error('Administrator access required.');
    if(!item?.summary143198)return item;
    const s=auditScope143198(),owner=s.owner,db=s.db,target=s.target,key=(item.auditSource1434||'audit_log')+':'+item.id;
    if(s.details.has(key))return s.details.get(key);
    if(window.offlineAudit143174?.offline())throw Error('These saved details are not downloaded on this device. Connect once to open this record.');
    const source=['record_deletions108','workspace_actor_audit138'].includes(item.auditSource1434)?item.auditSource1434:'audit_log';
    const result=await db.from(source).select('*').eq('id',item.id).single();
    if(!canReadAudit143242()||owner!==liveProfile?.id||db!==ojmDb||target!==(window.workspaceRequest138?.target||''))throw Error('Account changed while loading audit details.');
    if(result.error)throw result.error;if(!result.data)throw Error('This audit record is no longer available. Refresh Audit Logs.');
    const r=result.data,full={...item,...r,summary143198:false};
    if(source==='record_deletions108')Object.assign(full,{old_data:r.record_data,new_data:null,created_at:r.deleted_at,actor_id:r.deleted_by});
    if(source==='workspace_actor_audit138')Object.assign(full,{old_data:r.before_data,new_data:r.after_data,record_id:r.row_id,action:r.operation});
    s.details.set(key,full);if(s.details.size>100)s.details.delete(s.details.keys().next().value);
    if(source!=='workspace_actor_audit138')await window.offlineAudit143174?.rememberAudit((LiveTransactionAudit||[]).map(x=>(x.auditSource1434||'audit_log')+':'+x.id===key?full:x));
    return full;
  }
  window.auditPage143198={state:auditScope143198,detail:auditDetail143198,
    async move(offset,group){const s=auditScope143198();s.offset=Math.max(0,offset);if(group)s.group=group;return window.loadTransactionAudit(true);},
    async month(){const s=auditScope143198();s.offset=0;s.group='all';return window.loadTransactionAudit(true);}
  };
  window.loadTransactionAudit=async function(force=true){
    if(typeof ojmDb==='undefined'||!ojmDb||typeof liveProfile==='undefined'||!liveProfile)return;
    const s=auditScope143198();
    if(!canReadAudit143242()){
      LiveTransactionAudit=[];Object.assign(s,{month:'',offset:0,group:'all',total:0,counts:{},months:[],loaded:false,loading:null,generation:s.generation+1,details:new Map(),offline:false});
      return;
    }
    const owner=s.owner,db=s.db,target=s.target;
    const month=window.historyMonth14341?.choose('audit',s.months)||new Date().toISOString().slice(0,7);
    if(s.month&&s.month!==month){s.offset=0;s.group='all';}
    const key=month+':'+s.offset+':'+s.group;
    if(s.loading?.key===key)return s.loading.promise;
    if(!force&&s.loaded&&s.key===key){window.renderVoidedTransactionsTable();return;}
    const generation=++s.generation,current=()=>canReadAudit143242()&&generation===s.generation&&owner===liveProfile?.id&&db===ojmDb&&target===(window.workspaceRequest138?.target||'');
    const promise=(async()=>{
      await window.offlineAudit143174?.initialize();if(!current())return;
      if(window.offlineAudit143174?.offline()){
        s.offline=true;s.month=month;LiveTransactionAudit=offlineAudit143174.projectAudit();s.loaded=false;window.renderVoidedTransactionsTable();return;
      }
      const r=await db.rpc('audit_page143198',{p_month:month+'-01',p_offset:s.offset,p_limit:50,p_group:s.group});
      if(!current())return;if(r.error)throw r.error;
      if(!r.data||!Array.isArray(r.data.rows))throw Error('Audit page service is not installed.');
      const page=r.data,rows=page.rows;
      if(s.offset>0&&s.offset>=Number(page.total)){s.offset=Math.max(0,Math.ceil(Number(page.total)/50)-1)*50;return window.loadTransactionAudit(true);}
      await Promise.all(['audit_log','record_deletions108','workspace_actor_audit138'].map(source=>{const part=rows.filter(x=>x.auditSource1434===source);return part.length?auditDeletionPermissions143124(part,source,db):null;}));
      if(!current())return;
      Object.assign(s,{key,month,months:page.months||[],total:Number(page.total)||0,counts:page.counts||{},loaded:true,offline:false});
      await window.offlineAudit143174?.rememberAudit(rows.map(x=>s.details.get((x.auditSource1434||'audit_log')+':'+x.id)||x));
      if(!current())return;LiveTransactionAudit=window.offlineAudit143174?.projectAudit()||rows;
      window.renderVoidedTransactionsTable();
    })().catch(e=>{if(current()){s.loaded=false;window.showAppNotification?.('Audit Log Could Not Load',e.message,true);}throw e;}).finally(()=>{if(s.loading?.promise===promise)s.loading=null;});
    s.loading={key,promise};return promise;
  };
  function installLazyModuleLoading() {
    const previous = window.switchTab;
    if (typeof previous !== 'function' || previous.__lazyLoading97) return;
    const wrapped = function (id, ...args) {
      const result = previous.call(this, id, ...args);
      // The startup coordinator owns these datasets, including failed-stage retries.
      // Explicit period selection remains an intentional read.
      if (window.startup14257) {
        if (id === 'entry-submissions') window.openStaffJournalPeriod?.(window.staffJournalMonth?.());
        return result;
      }
      if (['payroll-overview','payroll-employees','payroll-entries','payroll-deductions','payroll-history','report-payroll'].includes(id) && typeof window.loadWork82 === 'function') window.loadWork82();
      if (id === 'transactions-recurring') window.loadSchedules91?.();
      if (id === 'transactions-voided') window.loadTransactionAudit?.();
      if (id === 'user-entry-review') { window.loadSubmissionsFromSupabase?.(); window.loadStaffJournalsForReview?.(); }
      if (id === 'entry-submissions') window.openStaffJournalPeriod?.(window.staffJournalMonth?.());
      if ((id === 'users-permissions' || id === 'settings-users') && !window.startup14257?.isPrepared('profiles')) window.loadProfilesFromSupabase?.();
      if (id === 'settings-legal') window.loadLegalDocumentsFromSupabase?.();
      // Journal data is already loaded at sign-in; changing tabs does not reload it.
      return result;
    };
    wrapped.__lazyLoading97 = true;
    window.switchTab = wrapped;
  }

  window.printLeaveApplication97 = printLeaveApplication;
  window.addEventListener('DOMContentLoaded', () => {
    lockUpcomingReminderModal();
    installLazyModuleLoading();
    syncJournalColumnWidths();
    const journalHeader = document.getElementById('jeHeaderRow');
    if (journalHeader) new MutationObserver(syncJournalColumnWidths).observe(journalHeader, { childList: true, subtree: true });
    document.addEventListener('input', event => { if (event.target?.matches('#jeLinesBody input')) syncJournalColumnWidths(); });
    window.renderRecurringWarnings?.();
    const priorRender = window.renderWork82;
    if (typeof priorRender === 'function') {
      window.renderWork82 = function (...args) {
        const active = document.querySelector('.tab-content.active')?.id;
        const result = priorRender.apply(this, args);
        if (typeof desktop80 !== 'undefined' && !desktop80.matches) return result;
        if (active === 'payroll-employees') decorateEmployeeForm();
        if (active === 'payroll-deductions') separateTabs(active);
        if (active === 'payroll-overview') renderOverview();
        if (active === 'payroll-employees') {
          document.querySelectorAll('#payroll-employees [data-group95="employees"], #payroll-employees [data-group95="balances"]').forEach(details => {
            const section = document.createElement('section');
            section.className = 'block82 employee-list-always-open97';
            const heading = document.createElement('header');
            heading.innerHTML = `<h4>${escape(details.querySelector('summary strong')?.textContent || 'Employees')}</h4><span>${escape(details.querySelector('summary')?.lastElementChild?.textContent || '')}</span>`;
            section.append(heading, ...[...details.children].filter(node => node.tagName !== 'SUMMARY'));
            details.replaceWith(section);
          });
          document.querySelectorAll('#payroll-employees [data-group95="leaves"] .data-table82 tbody tr').forEach((row, index) => {
            const record = (Work82.leaves || [])[index];
            if (!record || row.cells.length < 8) return;
            const cell = row.cells[row.cells.length - 1];
            const button = document.createElement('button');
            button.type = 'button'; button.className = 'je-btn je-btn-secondary'; button.textContent = 'Print Leave Form';
            button.onclick = () => printLeaveApplication(record.id);
            cell.append(document.createTextNode(' '), button);
          });
        }
        return result;
      };
    }
    const originalSave = window.saveWork82;
    if (typeof originalSave === 'function') {
      window.saveWork82 = async function (kind, data, record) {
        const owner=liveProfile?.id;const saved = await originalSave.call(this, kind, data, record);
        if(liveProfile?.id!==owner)return saved;
        if (kind === 'employees') syncDraftRoster();
        return saved;
      };
    }
    const loadOwner=liveProfile?.id;
    if (typeof window.loadWork82 === 'function') window.loadWork82().then(() => {
      if(liveProfile?.id!==loadOwner)return;
      syncDraftRoster();
      window.renderWork82();
    });
  }, { once: true });
})();
