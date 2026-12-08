let referenceLoadSerial14370=0,referenceSignature143190='',referenceOwner143190='',referenceClient143190=null;
async function loadReferenceDataFromSupabase({databaseOnly=false,onlyIfChanged=false,canPresent}={}) {
  const actor=liveProfile?.id,db=ojmDb,serial=++referenceLoadSerial14370;
  const read=table=>{const query=db.from(table).select(table==='sub_accounts'?'*,sub_account_reporting_links(lak_account_id)':'*').eq('is_active',true).order('code');return databaseOnly?query.setHeader('x-ojm-database-only','1'):query};
  const [{data:currencies,error:currencyError},{data:accounts,error:accountError},{data:subs,error:subError}] = await Promise.all([
    read('currencies'),read('accounts'),read('sub_accounts')
  ]);
  if(liveProfile?.id!==actor||ojmDb!==db||serial!==referenceLoadSerial14370)throw Error('Reference data request was superseded.');
  if(currencyError||accountError||subError) throw new Error((currencyError||accountError||subError).message);
  const signature=JSON.stringify([currencies,accounts,subs]);
  const changed=referenceOwner143190!==actor||referenceClient143190!==db||referenceSignature143190!==signature;
  if(onlyIfChanged&&!changed||canPresent&&!canPresent())return false;
  referenceOwner143190=actor;referenceClient143190=db;referenceSignature143190=signature;
  CurrencyStore.currencies=(currencies||[]).map(c=>({code:c.code,name:c.name,symbol:c.symbol,isBase:c.is_base}));
  AccountingStore.accounts=(accounts||[]).map(a=>({id:a.id,code:a.code,name:a.name,currency:a.currency_code,displayCurrency:a.currency_label||a.currency_code,baseType:a.account_type,type:a.is_technical?'SYSTEM':a.account_type,purpose:a.account_purpose||'regular',desc:a.description||'',parentCode:a.parent_code||'',isPosting:a.is_posting!==false,isTechnical:a.is_technical===true,trackForeignFunds:a.is_posting!==false&&!!a.currency_code&&!['LAK','NA'].includes(a.currency_code)}));
  const byId=new Map(AccountingStore.accounts.map(a=>[a.id,a]));
  AccountingStore.subAccounts=(subs||[]).map(s=>{const parent=byId.get(s.parent_account_id);return {id:s.id,reportLakId:(Array.isArray(s.sub_account_reporting_links)?s.sub_account_reporting_links[0]:s.sub_account_reporting_links)?.lak_account_id||null,parentId:s.parent_account_id,parentCode:parent?.code||'',currency:s.currency_code||parent?.currency||'',code:s.code,name:s.name,desc:s.description||'',postingAccountId14285:s.posting_account_id14285||null,trackForeignFunds:!!(s.currency_code||parent?.currency)&&!['LAK','NA'].includes(s.currency_code||parent?.currency)}});
  for(const sub of AccountingStore.subAccounts){const posting=byId.get(sub.postingAccountId14285);if(posting)posting.subAccountId14285=sub.id;}
  CurrencyStore.render(); refreshSettingsCurrencyOptions(); renderChartOfAccountsTable(); renderSubAccountsTable(); setupJournalColumns();return true;
}

CurrencyStore.add = async function(code,name,symbol){const actor=liveProfile?.id,db=ojmDb,isCurrent=()=>liveProfile?.id===actor&&ojmDb===db;
  const clean=String(code||'').toUpperCase().replace(/[^A-Z]/g,'').trim();
  const cleanName=String(name||'').trim(),cleanSymbol=String(symbol||'').trim();
  if(!/^[A-Z]{3}$/.test(clean)){
    showAppNotification('Currency Code Required','Use exactly three letters, such as LAK, USD, THB, EUR, or CNY.',true);
    document.getElementById('newCurrencyCode')?.focus();return false
  }
  if(!cleanName){showAppNotification('Currency Name Required','Enter the full currency name before saving.',true);document.getElementById('newCurrencyName')?.focus();return false}
  if((CurrencyStore.currencies||[]).some(item=>String(item.code).toUpperCase()===clean)){
    showAppNotification('Currency Already Exists',`${clean} is already available in Currency Manager.`,true);return false
  }
  const{error}=await db.from('currencies').insert({code:clean,name:cleanName,symbol:cleanSymbol||clean,is_base:false});
  if(!isCurrent())return;if(error){
    const constraint=String(error.message||'').includes('currencies_code_check');
    showAppNotification('Currency Save Failed',constraint?'The currency code must contain exactly three letters.':error.message,true);return false
  }
  await loadReferenceDataFromSupabase({databaseOnly:true});if(!isCurrent())return;showAppNotification('Currency Saved',`${clean} is now available to accounts and transactions.`,false);return true
};
CurrencyStore.edit = async function(code){const actor=liveProfile?.id,db=ojmDb,isCurrent=()=>liveProfile?.id===actor&&ojmDb===db;const current=this.currencies.find(c=>c.code===code);if(!current)return;const name=await ui117.prompt(`Currency name for ${code}:`,current.name);if(name===null||!isCurrent())return;const symbol=await ui117.prompt(`Symbol for ${code}:`,current.symbol);if(symbol===null||!isCurrent())return;const{error}=await db.from('currencies').update({name:name.trim(),symbol:symbol.trim()}).eq('code',code);if(!isCurrent())return;if(error){showAppNotification('Currency Update Failed',error.message,true);return}await loadReferenceDataFromSupabase({databaseOnly:true})};
CurrencyStore.remove = async function(code){const actor=liveProfile?.id,db=ojmDb,isCurrent=()=>liveProfile?.id===actor&&ojmDb===db;if(!await ui117.confirm(`Remove currency ${code}?`)||!isCurrent())return;const{error}=await db.from('currencies').delete().eq('code',code);if(!isCurrent())return;if(error){showAppNotification('Currency Delete Failed','The currency may still be linked to accounts or transactions.',true);return}await loadReferenceDataFromSupabase({databaseOnly:true})};

// The legacy database flag is asset-only; automatic report tracking is derived from currency for every account type.
handleAccountFormSubmit = async function(event){
  event.preventDefault();
  const actor=liveProfile?.id,db=ojmDb,isCurrent=()=>liveProfile?.id===actor&&ojmDb===db;
  const form=document.getElementById('formAccount');
  if(!actor||!form||form.accountSave143182)return;
  const groupChoice=document.getElementById('newAccountGroup143180');
  if(groupChoice&&!groupChoice.disabled&&!groupChoice.value){groupChoice.reportValidity();return;}
  const purpose=document.getElementById('accPurpose71');
  if(!purpose.value||(purpose.dataset.systemOnly==='true'&&purpose.value==='regular')){purpose.reportValidity();return;}
  const original=document.getElementById('accountOrigCode').value;
  const payload={code:document.getElementById('accCode').value.trim(),name:document.getElementById('accName').value.trim(),currency_code:document.getElementById('accCurrency').value,account_type:document.getElementById('accType').value,description:document.getElementById('accDesc').value.trim(),account_purpose:purpose.value,created_by:actor};
  if(!payload.code||!payload.name){showAppNotification('Account Details Required','Enter an account code and name.',true);return;}
  const existing=AccountingStore.accounts.find(a=>a.code===original);
  if(original&&!existing){showAppNotification('Account Changed','This account is no longer in the loaded chart. Reopen the chart before editing it.',true);return;}
  const groupId=!existing&&form.dataset.group143180,createId=form.dataset.create143180;
  const editorState=()=>JSON.stringify(['accountOrigCode','accCode','accName','accCurrency','accType','accDesc','accPurpose71','newAccountGroup143180'].map(id=>document.getElementById(id)?.value).concat([form.dataset.group143180,form.dataset.create143180]));
  const submittedState=editorState(),sameEditor=()=>form.isConnected&&document.getElementById('formAccount')===form&&editorState()===submittedState;
  const button=form.querySelector('[type=submit]'),wasDisabled=button?.disabled,operation={};
  form.accountSave143182=operation;if(button)button.disabled=true;
  let saved=false;
  try{
    const parent=payload.currency_code==='__PARENT__';
    payload.track_foreign_funds=!parent&&!!payload.currency_code&&!['LAK','NA'].includes(payload.currency_code)&&payload.account_type==='ASSET'&&payload.account_purpose==='regular'&&!existing?.isTechnical;
    payload.is_posting=!parent;payload.currency_label=parent?'—':payload.currency_code;
    if(parent){
      payload.currency_code=existing?.currency||CurrencyStore.currencies[0]?.code;
      if(!payload.currency_code){showAppNotification('Currency Required','Add at least one currency in Settings before creating an account.',true);return;}
      if(existing?.id){
        const used=await db.from('journal_lines').select('id').eq('account_id',existing.id).limit(1);
        if(!isCurrent())return;
        if(used.error){showAppNotification('Account Check Failed',used.error.message,true);return;}
        if(used.data?.length){showAppNotification('Account Has Transactions','Keep this account as a posting account. Create a separate parent account for grouping.',true);return;}
      }
    }
    if(!isCurrent())return;
    if(!sameEditor()){showAppNotification('Account Form Changed','Review the current account details before saving.',true);return;}
    const query=groupId?db.rpc('create_group_account143180',{p_group:groupId,p_id:createId,p_account:payload}):existing?db.from('accounts').update(payload).eq('id',existing.id):db.from('accounts').insert(payload);
    let {error,data}=await (groupId?query:query.select('id,code'));
    const rows=Array.isArray(data)?data:data?[data]:[],row=rows[0];
    if(!error&&(rows.length!==1||!row?.id||(groupId?row.id!==createId:existing&&row.id!==existing.id)||(!groupId&&row.code!==payload.code)))error={message:'Account save was not confirmed. Reopen the chart before retrying.'};
    if(!error)window.AccountSheet143191?.changed({owner:actor,db});
    if(!isCurrent())return;
    if(error)throw error;
    saved=true;
    if(sameEditor())closeModal('modalAccount');
    if(groupId)await window.AccountGroups143180?.load(true).catch(()=>{if(isCurrent())showCenterStatus('Account saved. Reopen the chart to refresh its group.',true);});
    if(isCurrent()){await loadReferenceDataFromSupabase({databaseOnly:true});if(isCurrent())showCenterStatus(parent?'Parent account saved to the database. You can now create its sub-accounts.':'Account saved to the database.');}
  }catch(error){
    if(!isCurrent())return;
    const message=error.message||'The request was interrupted.';
    showAppNotification(saved?'Account Saved — Refresh Incomplete':'Account Save Failed',saved?'Your account was saved. Reopen the chart to refresh its details.':String(message).includes('account_purpose')?'Read setup/SETUP-GUIDE-v142.20.txt for the required existing database setup.':message,true);
  }finally{
    if(form.accountSave143182===operation){delete form.accountSave143182;if(button)button.disabled=wasDisabled;}
  }
};
promptDeleteAccount = function(code){const actor=liveProfile?.id,db=ojmDb,isCurrent=()=>liveProfile?.id===actor&&ojmDb===db;const acc=AccountingStore.accounts.find(a=>a.code===code);if(!acc)return;if(acc.subAccountId14285)return promptDeleteSubAccount(code);document.getElementById('confirmDeletePrompt').innerText=`Delete account “${acc.code} — ${acc.name}”? Accounts with children cannot be deleted.`;openModal('modalConfirmDelete');document.getElementById('btnDeleteConfirmAction').onclick=async()=>{if(!isCurrent())return;const{error,data}=await db.from('accounts').delete().eq('id',acc.id).select('id');const confirmed=!error&&data?.length===1&&data[0].id===acc.id;if(confirmed)window.AccountSheet143191?.changed({owner:actor,db});if(!isCurrent())return;if(!confirmed){showAppNotification('Account Delete Failed',error?'Posted journal lines may protect this account from deletion. Deactivate it instead.':'Account deletion was not confirmed. Reopen the chart to check its current status.',true);return}closeModal('modalConfirmDelete');await loadReferenceDataFromSupabase({databaseOnly:true})}};
handleSubAccountFormSubmit = async function(event){const actor=liveProfile?.id,db=ojmDb,isCurrent=()=>liveProfile?.id===actor&&ojmDb===db;
  event.preventDefault();
  const form=document.getElementById('formSubAccount');
  const original=document.getElementById('subAccountOrigCode').value;
  const parent=AccountingStore.accounts.find(a=>a.code===document.getElementById('subParentCode').value);
  try{AccountHierarchy.validate(parent,Number(document.getElementById('subAccountLevel').value),AccountingStore.subAccounts.find(s=>s.code===original),AccountingStore.accounts,document.getElementById('subCurrency').value)}catch(error){showCenterStatus(error.message,true);return}
  const currency=document.getElementById('subCurrency').value;
  if(!CurrencyStore.currencies.some(c=>c.code===currency&&c.active!==false)){
    showCenterStatus('Choose an active currency from Currency Settings.',true);return;
  }
  const payload={track_foreign_funds:!!currency&&!['LAK','NA'].includes(currency)&&(parent.baseType||parent.type)==='ASSET'&&!parent.isTechnical&&(!parent.purpose||parent.purpose==='regular'),parent_account_id:parent.id,currency_code:currency,code:document.getElementById('subCode').value.trim(),name:document.getElementById('subName').value.trim(),description:document.getElementById('subDesc').value.trim()};
  if(!payload.code||!payload.name){showCenterStatus('Enter a sub-account code and name.',true);return}
  const existing=AccountingStore.subAccounts.find(s=>s.code===original);
  if(original&&!existing){showCenterStatus('This sub-account is no longer in the loaded chart. Reopen the chart before editing it.',true);return;}
  const editorState=()=>JSON.stringify(['subAccountOrigCode','subAccountLevel','subParentCode','subCurrency','subCode','subName','subDesc','subReportLak'].map(id=>document.getElementById(id)?.value));
  const submittedState=editorState(),sameEditor=()=>form.isConnected&&document.getElementById('formSubAccount')===form&&editorState()===submittedState;
  const button=form.querySelector('[type=submit]');
  if(button.disabled)return;
  button.disabled=true;let confirmed=false;
  try{
    if(!isCurrent())return;
    const reportingLink=document.getElementById('subReportLak');
    let {error,data}=await db.rpc('save_sub_account_with_reporting_link',{
      p_id:existing?.id||null,p_fields:payload,p_old_link:existing?.reportLakId||null,
      p_link:reportingLink.disabled?null:reportingLink.value||null
    });
    if(!error&&(data?.length!==1||!data[0].id||data[0].code!==payload.code||(existing&&data[0].id!==existing.id)))error={message:'Sub-account save was not confirmed. Reopen the chart before retrying.'};
    if(!error)window.AccountSheet143191?.changed({owner:actor,db});
    if(!isCurrent())return;if(error)throw error;
    confirmed=true;if(sameEditor())closeModal('modalSubAccount');
    await loadReferenceDataFromSupabase({databaseOnly:true});
    if(!isCurrent())return;const saved=AccountingStore.subAccounts.find(s=>s.code===payload.code);if(!saved?.postingAccountId14285)showAppNotification('Sub-account saved','Run setup/INSTALL-SUBACCOUNT-POSTING-REPAIR-v142.87.sql to make sub-accounts available in the chart and posting account picker.',true);
  }catch(error){
    if(!isCurrent())return;const message=/currency_code/i.test(error.message||'')&&['PGRST204','42703'].includes(error.code)
      ?'Run setup/INSTALL-SUBACCOUNT-CURRENCY-v142.16.sql once in Supabase, then save again.'
      :error.message||'The sub-account could not be saved.';
    showAppNotification(confirmed?'Sub-account Saved — Refresh Incomplete':'Sub-Account Save Failed',confirmed?'Your sub-account was saved to the database. Reopen the chart to refresh its details.':message,true);
  }finally{button.disabled=false}
};
promptDeleteSubAccount = function(code){const actor=liveProfile?.id,db=ojmDb,isCurrent=()=>liveProfile?.id===actor&&ojmDb===db;const sub=AccountingStore.subAccounts.find(s=>s.code===code);if(!sub)return;document.getElementById('confirmDeletePrompt').innerText=`Delete sub-account “${sub.code} — ${sub.name}”?`;openModal('modalConfirmDelete');document.getElementById('btnDeleteConfirmAction').onclick=async()=>{if(!isCurrent())return;const{error,data}=await db.from('sub_accounts').delete().eq('id',sub.id).select('id');const confirmed=!error&&data?.length===1&&data[0].id===sub.id;if(confirmed)window.AccountSheet143191?.changed({owner:actor,db});if(!isCurrent())return;if(!confirmed){showAppNotification('Delete Failed',error?.message||'Sub-account deletion was not confirmed. Reopen the chart to check its current status.',true);return}closeModal('modalConfirmDelete');await loadReferenceDataFromSupabase({databaseOnly:true})}};
