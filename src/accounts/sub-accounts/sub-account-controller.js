// ==============================================================================


// ==============================================================================
// JS 5: MODULE 2 — SUB-ACCOUNTS CONTROLLER
// ==============================================================================
function syncSubAccountParentDropdown() {
  const select = document.getElementById('subParentCode');
  if (!select) return;
  select.innerHTML = '';
  select.add(new Option('Choose parent account…',''));
  const level=Number(document.getElementById('subAccountLevel').value||2);
  const existing=AccountingStore.subAccounts.find(a=>a.code===document.getElementById('subAccountOrigCode').value);
  AccountHierarchy.parents(level,existing).sort((a,b)=>a.code.localeCompare(b.code,undefined,{numeric:true})).forEach(acc => {
    const opt = document.createElement('option');
    opt.value = acc.code;
    opt.textContent = AccountHierarchy.path(acc).map(a=>`${a.code} — ${a.name}`).join(' / ');
    select.appendChild(opt);
  });
}

function renderSubAccountsTable() {
  const tbody = document.getElementById('subAccountTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  const fragment=document.createDocumentFragment(),parents=new Map(AccountingStore.accounts.map(a=>[a.code,a]));
  AccountingStore.subAccounts.forEach(sub => {
    const parent = parents.get(sub.parentCode);
    const parentLabel = parent ? AccountHierarchy.path(parent).map(a=>`${a.code} — ${a.name}`).join(' / ') : sub.parentCode;
    const currency = sub.currency || parent?.currency || '';

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><span class="parent-account-label">${escapeHtml(parentLabel)}</span></td>
      <td style="font-family: monospace; font-weight: 700; color: #064e3b;">${escapeHtml(sub.code)}</td>
      <td><span class="currency-symbol-badge" data-currency-code="${escapeHtml(currency)}" title="${escapeHtml(currency)}">${escapeHtml(currencySymbolV6(currency))}</span> <strong>${escapeHtml(sub.name)}</strong></td>
      <td style="color: var(--text-muted);">${escapeHtml(sub.desc || '—')}</td>
      <td style="text-align: right;">
        <div style="display: inline-flex; gap: 6px;">
          <button type="button" class="btn-action-edit" title="Edit Sub-Account" onclick="openEditSubAccountModal(${escapeHtml(JSON.stringify(sub.code))})">✏️</button>
          <button type="button" class="btn-action-delete" title="Delete Sub-Account" onclick="promptDeleteSubAccount(${escapeHtml(JSON.stringify(sub.code))})">
            <svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
      </td>
    `;
    fragment.appendChild(tr);
  });
  tbody.appendChild(fragment);
}

function syncSubAccountCurrencyDropdown(selected = '') {
  const select = document.getElementById('subCurrency');
  if (!select) return;
  select.replaceChildren(new Option('Choose currency…', ''));
  for (const currency of CurrencyStore.currencies.filter(c => c.active !== false)) {
    select.add(new Option(`${currency.code}${currency.name ? ' — ' + currency.name : ''}`, currency.code));
  }
  if (selected && !Array.from(select.options).some(o => o.value === selected)) {
    const unavailable = new Option(`${selected} — inactive; choose a currency`, selected);
    unavailable.disabled = true;
    select.add(unavailable);
  }
  select.value = selected;
  window.dropdown1434?.enhance(document.getElementById('formSubAccount'));
}

function syncSubAccountReportingDropdown(selected = '') {
  const field = document.getElementById('subReportLakField');
  const select = document.getElementById('subReportLak');
  const parent = AccountingStore.accounts.find(a => a.code === document.getElementById('subParentCode').value);
  const currency = document.getElementById('subCurrency').value;
  const eligible = parent && !parent.isTechnical && (!parent.purpose || parent.purpose === 'regular')
    && currency && !['LAK', 'NA'].includes(currency);
  field.hidden = !eligible;
  select.disabled = !eligible;
  select.replaceChildren(new Option('No reporting link', ''));
  if (eligible) {
    const type = parent.baseType || parent.type;
    const accounts = AccountingStore.accounts.filter(a => a.id && a.currency === 'LAK'
      && a.isPosting !== false && !a.isTechnical && (!a.purpose || a.purpose === 'regular')
      && (a.baseType || a.type) === type);
    for (const account of accounts) select.add(new Option(`${account.code} — ${account.name}`, account.id));
    if (selected && !accounts.some(a => a.id === selected)) {
      select.add(new Option('Previously linked account (inactive or unavailable)', selected));
    }
    select.value = selected;
  }
  window.dropdown1434?.enhance(document.getElementById('formSubAccount'));
}

function openAddSubAccountModal(level=2) {
  document.getElementById('modalSubAccountTitle').innerText = 'Add Sub-Account';
  document.getElementById('subAccountOrigCode').value = '';
  document.getElementById('formSubAccount').reset();
  document.getElementById('subAccountLevel').value=String(level);
  document.getElementById('subAccountLevel').disabled=false;
  document.getElementById('subParentCode').disabled=false;
  syncSubAccountParentDropdown();
  document.getElementById('modalSubAccountTitle').innerText=level===3?'Add Sub-sub-account':'Add Sub-account';
  syncSubAccountCurrencyDropdown();
  syncSubAccountReportingDropdown();
  showSubAccountType14380();
  openModal('modalSubAccount');
  document.getElementById('subCode').focus();
}

function openEditSubAccountModal(code) {
  const sub = AccountingStore.subAccounts.find(s => s.code === code);
  if (!sub) return;
  const account=AccountingStore.accounts.find(a=>a.id===sub.postingAccountId14285);
  document.getElementById('subAccountLevel').value=String(AccountHierarchy.path(account).length);
  document.getElementById('subAccountLevel').disabled=true;
  document.getElementById('subAccountOrigCode').value=sub.code;
  syncSubAccountParentDropdown();
  document.getElementById('subParentCode').disabled=true;
  document.getElementById('modalSubAccountTitle').innerText = 'Edit Sub-Account';
  document.getElementById('subAccountOrigCode').value = sub.code;
  document.getElementById('subParentCode').value = sub.parentCode;
  document.getElementById('subCode').value = sub.code;
  document.getElementById('subName').value = sub.name;
  document.getElementById('subDesc').value = sub.desc || '';
  syncSubAccountCurrencyDropdown(sub.currency || AccountingStore.accounts.find(a => a.code === sub.parentCode)?.currency || '');
  syncSubAccountReportingDropdown(sub.reportLakId || '');
  showSubAccountType14380();
  openModal('modalSubAccount');
}

function handleSubAccountFormSubmit(event) {
  event.preventDefault();
  const origCode = document.getElementById('subAccountOrigCode').value;
  const parentCode = document.getElementById('subParentCode').value;
  const code = document.getElementById('subCode').value.trim();
  const name = document.getElementById('subName').value.trim();
  const desc = document.getElementById('subDesc').value.trim();
  const currency = document.getElementById('subCurrency').value;

  const reportLakId = document.getElementById('subReportLak').value || null;

  if (origCode) {
    const sub = AccountingStore.subAccounts.find(s => s.code === origCode);
    if (sub) {
      if (origCode !== code && AccountingStore.subAccounts.some(s => s.code === code)) {
        showAppNotification('Notice','Sub-Account code already exists.');
        return;
      }
      sub.parentCode = parentCode;
      sub.code = code;
      sub.name = name;
      sub.desc = desc;
      sub.currency = currency;
      sub.reportLakId = reportLakId;
    }
  } else {
    if (AccountingStore.subAccounts.some(s => s.code === code)) {
      showAppNotification('Notice','Sub-Account code already exists.');
      return;
    }
    AccountingStore.subAccounts.push({ parentCode, code, name, desc, currency, reportLakId });
  }

  closeModal('modalSubAccount');
  renderSubAccountsTable();
}

function promptDeleteSubAccount(code) {
  const sub = AccountingStore.subAccounts.find(s => s.code === code);
  if (!sub) return;
  document.getElementById('confirmDeletePrompt').innerText = `Delete sub-account "${sub.code} — ${sub.name}"?`;
  openModal('modalConfirmDelete');

  document.getElementById('btnDeleteConfirmAction').onclick = function() {
    AccountingStore.subAccounts = AccountingStore.subAccounts.filter(s => s.code !== code);
    closeModal('modalConfirmDelete');
    renderSubAccountsTable();
  };
}

function showSubAccountType14380(){
 const select=document.getElementById('subParentCode');if(!select)return;
 let box=document.getElementById('subInheritedType14380');if(!box){box=document.createElement('div');box.className='settings-field';box.innerHTML='<label for="subInheritedType14380">Account type — inherited from parent</label><input id="subInheritedType14380" class="je-input" readonly>';select.closest('.settings-field,.form-group,.je-field-group').after(box);box=box.querySelector('input');}
 const parent=AccountingStore.accounts.find(a=>a.code===select.value);box.value=parent?(window.AccountGroups14253?.type(parent)||parent.type):'Choose a parent account';
}
document.addEventListener('change',e=>{if(e.target.id==='subParentCode')showSubAccountType14380()});

document.addEventListener('change', event => {
  if (!['subParentCode', 'subCurrency'].includes(event.target.id)) return;
  if(event.target.id==='subParentCode'){const parent=AccountingStore.accounts.find(a=>a.code===event.target.value);if(parent&&parent.isPosting!==false)syncSubAccountCurrencyDropdown(parent.currency);}
  const select = document.getElementById('subReportLak');
  const previous = select.value;
  syncSubAccountReportingDropdown();
  if (Array.from(select.options).some(option => option.value === previous)) select.value = previous;
});

function chooseAccountLevel(value,fromMain){
 const level=Number(value),source=fromMain?['accCode','accName','accDesc']:['subCode','subName','subDesc'];
 const values=source.map(id=>document.getElementById(id).value);
 closeModal('modalAccount');closeModal('modalSubAccount');
 if(level===1)openAddAccountModal();else openAddSubAccountModal(level);
 const target=level===1?['accCode','accName','accDesc']:['subCode','subName','subDesc'];
 target.forEach((id,i)=>document.getElementById(id).value=values[i]);
}
