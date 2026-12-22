function setSettingsFormValues(group) {
  const form = document.querySelector(`.app-settings-form[data-settings-group="${group}"]`);
  if (!form) return;
  const values = ApplicationSettings[group] || APP_SETTINGS_DEFAULTS[group];
  Object.entries(values).forEach(([name,value]) => {
    const field = form.elements.namedItem(name);
    if (!field) return;
    if (field.type === 'checkbox') field.checked = Boolean(value);
    else field.value = value;
  });
  let saved = false;
  try { saved = Boolean(JSON.parse(localStorage.getItem(APP_SETTINGS_KEY) || '{}')[group]); } catch (_) {}
  const badge = document.querySelector(`[data-settings-badge="${group}"]`);
  if (badge) { badge.textContent = saved ? 'Saved' : 'Using defaults'; badge.classList.toggle('is-saved', saved); }
}

function collectSettingsForm(form) {
  const result = {};
  [...form.elements].forEach(field => {
    if (!field.name || field.type === 'radio' && !field.checked) return;
    result[field.name] = field.type === 'checkbox' ? field.checked : field.value;
  });
  return result;
}

async function requireOnlineSettings143533(){
 const owner=liveProfile?.id,db=ojmDb;
 if(!owner||!db||navigator.onLine===false)throw Error('Settings require a live database connection. Reconnect before saving.');
 await window.offline14239?.confirmConnection(true);
 if(owner!==liveProfile?.id||db!==ojmDb)throw Error('Account changed before saving settings.');
}

async function saveSettingsGroup(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const group = form.dataset.settingsGroup;
  try{await requireOnlineSettings143533()}catch(e){showAppNotification('Settings Not Saved',e.message,true);return false}
  if (['payroll','tax'].includes(group)) {
    try { await payrollTaxSettings.save(group, collectSettingsForm(form));window.activity477?.changed('settings'); showAppNotification('Settings Saved', 'Payroll and tax settings are saved to the shared database.', false); return true; }
    catch (error) { showAppNotification('Settings Not Saved', error.message, true); return false; }
  }
  const next={...ApplicationSettings,[group]:{...ApplicationSettings[group],...collectSettingsForm(form)}};
  try{localStorage.setItem(APP_SETTINGS_KEY,JSON.stringify(next))}catch(error){showAppNotification('Settings Not Saved',error.message,true);return false}
  ApplicationSettings=next;window.activity477?.changed('settings');
  const badge = document.querySelector(`[data-settings-badge="${group}"]`);
  if (badge) { badge.textContent = 'Saved'; badge.classList.add('is-saved'); }
  showAppNotification('Settings Saved', `${group[0].toUpperCase()}${group.slice(1)} settings were saved.`, false);
  if(group==='system'){window.fontSize14380?.apply();refreshAllTables();startSessionTimeoutManager();}
  if(group==='accounting'){syncEntrySequence();updateNextEntryIdDisplay();updateAccountingIdPreviews();saveAccountingIdSettingsToDatabase();}
  return true;
}

async function resetSettingsGroup(group) {
  if(!Object.hasOwn(APP_SETTINGS_DEFAULTS,group))return;
  try{await requireOnlineSettings143533()}catch(e){showAppNotification('Settings Not Reset',e.message,true);return false}
  if (['payroll','tax'].includes(group)) {
    try { await payrollTaxSettings.save(group, JSON.parse(JSON.stringify(APP_SETTINGS_DEFAULTS[group])));window.activity477?.changed('settings'); showAppNotification('Settings Reset', 'Shared settings restored to defaults.', false); }
    catch(error) { showAppNotification('Settings Not Reset',error.message,true); }
    return;
  }
  if(group==='accounting'){
    const form=document.querySelector('.app-settings-form[data-settings-group=accounting]');
    if(!form)return false;
    for(const [name,value] of Object.entries(APP_SETTINGS_DEFAULTS.accounting)){const field=form.elements.namedItem(name);if(field){if(field.type==='checkbox')field.checked=Boolean(value);else field.value=value;}}
    showAppNotification('Review Accounting Defaults','Defaults are in the editor only. Select Save to confirm the shared settings online.',false);return true;
  }
  const next={...ApplicationSettings,[group]:JSON.parse(JSON.stringify(APP_SETTINGS_DEFAULTS[group]))};
  try{localStorage.setItem(APP_SETTINGS_KEY,JSON.stringify(next))}catch(error){showAppNotification('Settings Not Reset',error.message,true);return}
  ApplicationSettings=next;window.activity477?.changed('settings');
  setSettingsFormValues(group);
  const badge = document.querySelector(`[data-settings-badge="${group}"]`);
  if (badge) { badge.textContent = 'Default'; badge.classList.add('is-saved'); }
  if(group==='system'){window.fontSize14380?.apply();refreshAllTables();startSessionTimeoutManager();}
  showAppNotification('Settings Reset', `${group[0].toUpperCase()}${group.slice(1)} settings were restored to defaults.`, false);
}

function refreshSettingsCurrencyOptions() {
  // Searchable dropdowns also have a text proxy; only update native selects.
  document.querySelectorAll('select.settings-currency-select').forEach(select => {
    const selected = select.value || 'LAK';
    const currencies = (CurrencyStore.currencies || []).filter(item => item.active !== false);
    if (currencies.length) select.innerHTML = currencies.map(item => `<option value="${escapeHtml(item.code)}">${escapeHtml(item.code)}</option>`).join('');
    select.value = [...select.options].some(option => option.value === selected) ? selected : (select.options[0]?.value || 'LAK');
  });
}

function initializeApplicationSettings() {
  ApplicationSettings = loadApplicationSettings();
  document.querySelectorAll('.app-settings-form').forEach(form => {
    form.onsubmit = saveSettingsGroup;
    setSettingsFormValues(form.dataset.settingsGroup);
  });
  refreshSettingsCurrencyOptions();
}

