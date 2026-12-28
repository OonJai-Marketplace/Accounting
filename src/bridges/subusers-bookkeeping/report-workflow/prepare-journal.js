async function previewReport260(j,current){
 const month=String(j.period_start).slice(0,7),last=new Date(Number(month.slice(0,4)),Number(month.slice(5)),0).getDate();
 const pending=ui108.modal('Preview report journal',`<div id="reportPreview260"><p>${esc(description(j))}</p><label for="reportFormat260">Journaling format</label><select id="reportFormat260" class="je-select" aria-label="Journaling format">${Object.entries(reportModes260).map(([value,label])=>'<option value="'+value+'"'+(value==='fund_dates'?' selected':'')+'>'+esc(label)+'</option>').join('')}</select><p id="reportFormatHelp260"></p><div id="reportDateField260"><label for="reportPostingDate260">Journal date</label><input id="reportPostingDate260" class="je-input" type="date" min="${esc(month+'-01')}" max="${esc(month+'-'+last)}" value="${esc(month+'-'+last)}"></div><p id="reportPreviewStatus260" role="status" aria-live="polite"></p><div class="table-container" style="max-height:45vh;overflow:auto"><table class="je-table" style="width:100%;min-width:680px"><thead><tr><th>Date</th><th>Account</th><th>Line memo</th><th>Currency</th><th>Debit</th><th>Credit</th></tr></thead><tbody id="reportPreviewRows260"></tbody><tfoot id="reportPreviewTotals260"></tfoot></table></div><p>Original receipt dates and references stay linked. Different currencies, exchange rates and debit/credit sides stay separate. Use in Journal fills the main Journal for review; Post Entry remains a separate action.</p></div>`,[{label:'Cancel',value:false},{label:'Use in Journal',value:true,primary:true}],true);
 const host=$('reportPreview260'),root=host.closest('.ui-overlay108'),use=root.querySelector('footer .primary108'),format=$('reportFormat260'),input=$('reportPostingDate260');let selection=null;
 const render=()=>{
  selection=null;use.disabled=true;const mode=format.value,combined=['category_totals','fund_totals','fund_dates'].includes(mode);$('reportDateField260').hidden=!combined;$('reportDateField260').querySelector('label').textContent=mode==='fund_dates'?'Fund total date':'Journal date';
  $('reportFormatHelp260').textContent=mode==='category_totals'?'Total each category and main fund account.':mode==='fund_dates'?'Keep each expense or receipt on its original date. Fund totals use the selected date, initially month-end.':'Keep each submitted transaction’s debit and credit lines separately, with its original date.';
  $('reportPreviewRows260').replaceChildren();$('reportPreviewTotals260').replaceChildren();
  try{
   if(!current())throw Error('Your account changed. Reopen the report.');
   const rows=summarize(j,mode,input.value);if(!rows.length)throw Error('This report has no unposted journal transactions.');
   if([...rows.map(r=>r.line_date),...eligibleReportLines260(j).map(r=>r.transaction_date)].some(d=>PeriodReview.status(String(d).slice(0,7))!=='open'))throw Error('An original transaction or journal date belongs to a closed period. Reopen the eligible period before posting; locked periods require a separate adjustment.');
   const accounts=rows.map(r=>AccountingStore.accounts.find(a=>String(a.id)===String(r.account_id)));if(accounts.some(a=>!a))throw Error('An approved report account is unavailable. Refresh accounts.');
   const totals=new Map();for(const r of rows){const t=totals.get(r.currency_code)||{debit:0,credit:0};t.debit+=Math.round(r.debit*100);t.credit+=Math.round(r.credit*100);totals.set(r.currency_code,t);}
   const amount=n=>n?esc(formatAppNumber(n)):'';
   $('reportPreviewRows260').innerHTML=rows.map((r,i)=>'<tr><td>'+esc(formatAppDate(r.line_date))+'</td><td>'+esc(accounts[i].code+' — '+accounts[i].name)+'</td><td style="white-space:normal;overflow-wrap:anywhere">'+esc(r.description)+'</td><td>'+esc(r.currency_code)+'</td><td style="text-align:right">'+amount(r.debit)+'</td><td style="text-align:right">'+amount(r.credit)+'</td></tr>').join('');
   $('reportPreviewTotals260').innerHTML=[...totals].map(([currency,t])=>'<tr><th colspan="3">Total</th><th>'+esc(currency)+'</th><th style="text-align:right">'+amount(t.debit/100)+'</th><th style="text-align:right">'+amount(t.credit/100)+'</th></tr>').join('');
   if([...totals.values()].some(t=>!Number.isSafeInteger(t.debit)||!Number.isSafeInteger(t.credit)||t.debit!==t.credit))throw Error('Debits and credits must balance in each currency.');
   $('reportPreviewStatus260').textContent=rows.length+' journal lines · Balanced · One Entry ID allocated only when posted';selection={mode,rows,accounts,postingDate:input.value};use.disabled=false;
  }catch(e){$('reportPreviewStatus260').textContent=e.message;}
 };
 format.addEventListener('change',render);input.addEventListener('input',render);input.addEventListener('change',render);use.addEventListener('click',e=>{render();if(!selection)e.stopImmediatePropagation();},true);render();
 const accepted=await pending;return accepted&&current()?selection:null;
}
function journalOccupiedForReport(){
 if((typeof JournalModule!=='undefined'&&JournalModule.editingEntryId)||(typeof PeriodReview!=='undefined'&&PeriodReview.pendingAdjustment)||pendingWorkspacePostJournalId||
  pendingWorkspacePostOwnerId||window.personalJournal1437?.active||window.payrollJournal1429?.snapshot()||window.BudgetUtilizationJournal?.snapshot())return true;
 if($('jeGeneralMemo')?.value.trim())return true;
 if(window.entry1430?.mode==='single'&&entry1430.read().some(r=>r.source||r.affected||r.amount||r.memo))return true;
 return [...document.querySelectorAll('#jeLinesBody .je-line-acc,#jeLinesBody .je-line-memo,#jeLinesBody .je-line-dr,#jeLinesBody .je-line-cr')].some(n=>n.value.trim()&&(!n.matches('.je-line-dr,.je-line-cr')||Number(n.value.replaceAll(',',''))!==0));
}
async function prepare(j,replacePrepared=false){
 const owner=liveProfile?.id,client=ojmDb,current=()=>owner&&liveProfile?.id===owner&&ojmDb===client;
 const canFill=()=>replacePrepared&&prepared?.id===j.id&&pendingWorkspacePostJournalId===j.id||!journalOccupiedForReport();
 const safe=()=>{if(canFill())return true;showCenterStatus('Save or reset your unfinished journal, then open this approved report again.',true);return false;};
 if(!safe())return false;
 const choice=await previewReport260(j,current);if(!choice||!current()||!safe())return false;
 const {mode,rows,accounts}=choice,combined=['category_totals','fund_totals','fund_dates'].includes(mode);
 const fill=()=>{switchTab('journal');window.groupedNavigation14378?.render('journal');clearJournalEntry();window.entry1430?.restore('double',[]);setJournalDateMode(mode==='fund_dates'||!combined);$('jeLinesBody').innerHTML='';$('jeTransDate').value=combined?choice.postingDate:rows[0].line_date;$('jeGeneralMemo').value=description(j);
 for(const [index,r] of rows.entries()){const a=accounts[index];addJournalLineRow(a.code+' — '+a.name,r.description,r.debit?String(r.debit):'',r.credit?{[r.currency_code]:String(r.credit)}:{});const tr=$('jeLinesBody').lastElementChild;const dateInput=tr.querySelector('.je-line-date');dateInput.value=r.line_date;if(mode==='fund_dates'&&!r.fund)dateInput.dataset.manualDate='1';window.datePicker104?.refresh(dateInput);tr.dataset.sourceIds14253=JSON.stringify(r.source_ids);tr.dataset.fxRate14383=r.fx_rate_lak||'';}
 window.JournalFX14383?.restore(Object.fromEntries(rows.map(l=>[l.currency_code,l.fx_rate_lak])));pendingWorkspacePostOwnerId=j.owner_id;pendingWorkspacePostJournalId=j.id;pendingWorkspacePostIsLocal=false;prepared={id:j.id,owner:liveProfile.id,rows,mode,source:structuredClone(j)};let notice=$('summaryNotice14253');if(!notice){notice=document.createElement('div');notice.id='summaryNotice14253';$('jeLinesBody').closest('.table-container')?.before(notice);}notice.innerHTML=esc(reportModes260[mode])+' · One journal Entry ID; source dates and references retained. <button type="button" class="je-btn je-btn-secondary" id="summarySource14253">View detailed report</button> <button type="button" class="je-btn je-btn-secondary" id="summaryMode260">Change format</button>';notice.hidden=false;$('summarySource14253').onclick=()=>openSubmissionComparison(j.id);$('summaryMode260').onclick=async()=>{if(await ui117.confirm('Replace this prepared journal with another posting format?')&&current())await prepare(j,true);};calculateJournalBalance();window.showJournalEntry98?.(true);};if(window.JournalRendering261)JournalRendering261.batch(fill);else fill();return true;
}
