  async function chooseReconciliation14345(batch){const owner=S.owner,epoch=S.epoch;const c=await rpc('submission_context14345',{p_journal:batch.id});if(!current(owner,epoch))return false;return new Promise(resolve=>{const dialog=$('dialog');dialog.close();$('dialogBody').innerHTML='<h2>Confirm remaining funds</h2>'+submissionReconciliation14345.fields(c);$('dialogButtons').innerHTML='<button class="btn" value="cancel">Cancel</button><button class="btn primary" value="yes" disabled>Submit</button>';submissionReconciliation14345.bind($('dialogBody'),$('dialogButtons').querySelector('[value=yes]'));dialog.onclose=()=>{if(dialog.returnValue!=='yes'){resolve(false);return;}try{resolve({context:c,actuals:submissionReconciliation14345.answers($('dialogBody'))})}catch(e){notice(e.message,true);resolve(false)}};dialog.returnValue='cancel';dialog.showModal()})}
  async function submit(){if(S.submitting)return;const owner=S.owner,epoch=S.epoch;S.submitting=true;render(S.page!=='post');try{return await submitPeriod();}finally{if(current(owner,epoch)){S.submitting=false;render(S.page!=='post');}}}
  // Current Entries spans all open reports; the History/Home month is only a viewing filter.
  function submissionCandidates(){
    return headers().filter(j=>editable14348(j)).map(j=>({
      ...j,lineCount:(S.data.months?.[String(j.period_start).slice(0,7)]?.lines||[])
        .filter(l=>l.staff_journal_id===j.id&&!l.voided_at&&l.status!=='voided'&&!l.journal_entry_id).length
    })).filter(j=>j.lineCount>0).sort((a,b)=>String(b.period_start).localeCompare(String(a.period_start))||String(a.id).localeCompare(String(b.id)));
  }
  async function submitPeriod(){
    if(!permission('sub-users-workspace','edit')){notice('Submission is not enabled for this account.',true);return;}
    if(queue().length||S.syncing||S.saving||draftFilled()){notice('Save or clear your current draft, then sync all device entries before submitting.',true);return;}
    if(!navigator.onLine){notice('Reconnect before submitting. Your entries remain saved on this device.',true);return;}
    const owner=S.owner,epoch=S.epoch;await refresh();if(!current(owner,epoch)||!S.online)return;
    const candidates=submissionCandidates();
    if(!candidates.length){notice('There are no unsubmitted saved entries ready for review.');return;}
    try{
    const available=(await http('report_types14253',{select:'id,name,active',active:'eq.true',order:'name.asc'})).data||[];
    if(!current(owner,epoch))return;
    if(!available.length){notice('Ask the administrator to add an active report type.',true);return;}
    const selection=await chooseReportTypes14294(available,candidates);if(!selection)return;
    if(!current(owner,epoch)||draftFilled())return;
    const batch=submissionCandidates().find(j=>j.id===selection.id);
    if(!batch){notice('This report is no longer available for submission. Refresh your entries.',true);return;}
    const month=String(batch.period_start).slice(0,7),chosen=selection.types;
    const alreadyPending=await record(owner);if(!current(owner,epoch))return;if((alreadyPending.queue||[]).length){notice('Another tab has pending entries. Sync them before submitting.',true);return;}
      await access();if(!current(owner,epoch))return;
      {
        const review=await chooseReconciliation14345(batch);if(!review||!current(owner,epoch))return;
        const latest=await record(owner);if(!current(owner,epoch))return;
        if((latest.queue||[]).length||draftFilled()){notice('Save and sync pending entries before submitting.',true);return;}
        const pending=await persist(owner,{pendingSubmit:{id:batch.id,month,createdAt:Date.now()}});if(!current(owner,epoch))return;S.data=pending;
        const result=await rpc('submit_reconciled14345',{p_journal:batch.id,p_types:chosen,p_as_of:review.context.asOf,p_fingerprint:review.context.fingerprint,p_actuals:review.actuals});if(!current(owner,epoch))return;if(result?.id!==batch.id||result?.status!=='submitted')throw Error('Submission was not confirmed.');
        reopened14348.delete(correctionKey14348(batch));notice('Submitted for review.');
        const stored=await record(owner,old=>({...old,headers:(old.headers||[]).map(j=>j.id===batch.id?{...j,...result}:j),pendingSubmit:null}));if(!current(owner,epoch))return;S.data=stored;
      }
      notice('Submitted for review.');render();void refresh();void window.WorkingStanding379?.refresh();
    }catch(e){if(!current(owner,epoch))return;if(denied(e))await revoke(e);else{if(!ambiguous(e)){const stored=await persist(owner,{pendingSubmit:null});if(!current(owner,epoch))return;S.data=stored}notice('Submission was not confirmed. Refresh to check its status before retrying. '+e.message,true);render();}}
  }
