-- Explicit, receipt-backed deletion of a voided manual journal. Ordinary
-- audit_cleanup313 remains log-only and cannot remove financial entries.
DO $upgrade$
DECLARE definition text:=pg_get_functiondef('public.audit_classify469(text,text,jsonb,jsonb,text,boolean)'::regprocedure);
 needle text:='IF a=''AUDIT_LOG_CLEARED'' THEN RETURN ''O9'';END IF;';
BEGIN
 IF strpos(definition,needle)=0 THEN RAISE EXCEPTION 'Unexpected audit classifier version'; END IF;
 EXECUTE replace(definition,needle,
  'IF a=''DELETE_RECORD'' AND t=''journal_entries'' AND p_old->>''archive_reason''=''Explicit permanent deletion of voided journal'' THEN RETURN ''R1'';END IF;'||E'\n '||needle);
END $upgrade$;

CREATE OR REPLACE FUNCTION public.permanent_voided_journal143174(
 p_entry_id uuid, p_entry_no text, p_request_key text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'pg_catalog','public','pg_temp' AS $$
DECLARE actor uuid:=auth.uid(); entry public.journal_entries;
 prior public.operation_receipts14228; payload jsonb; result jsonb;
 last_audit jsonb; removed_logs integer; latest boolean;
BEGIN
 IF actor IS NULL OR NOT public.is_admin() OR NOT public.active_account14228()
    OR NOT public.accounting_workspace_allowed123() OR public.password_change_required14257()
 THEN RAISE EXCEPTION 'Active administrator access required' USING ERRCODE='42501'; END IF;
 IF p_entry_id IS NULL OR nullif(p_entry_no,'') IS NULL OR p_request_key IS NULL
    OR length(p_request_key) NOT BETWEEN 10 AND 200
 THEN RAISE EXCEPTION 'Exact journal and stable deletion reference required'; END IF;
 payload:=jsonb_build_object('entry_id',p_entry_id,'entry_no',p_entry_no);
 PERFORM pg_advisory_xact_lock(hashtextextended(actor::text||':'||p_request_key,0));
 SELECT * INTO prior FROM public.operation_receipts14228
 WHERE actor_id=actor AND request_key=p_request_key;
 IF FOUND THEN
  IF prior.operation<>'permanent-voided-journal143174' OR prior.payload IS DISTINCT FROM payload
  THEN RAISE EXCEPTION 'Deletion reference belongs to different data'; END IF;
  RETURN prior.result;
 END IF;
 PERFORM pg_advisory_xact_lock(143120,1);
 SELECT * INTO entry FROM public.journal_entries WHERE id=p_entry_id FOR UPDATE;
 IF NOT FOUND OR entry.entry_no IS DISTINCT FROM p_entry_no OR entry.status<>'voided'
    OR entry.source<>'manual'
 THEN RAISE EXCEPTION 'The voided journal changed or was removed. Refresh before deleting.' USING ERRCODE='40001'; END IF;
 IF EXISTS(SELECT 1 FROM public.accounting_periods
           WHERE period_month=date_trunc('month',entry.transaction_date)::date AND status<>'open')
    OR EXISTS(SELECT 1 FROM public.year_closings136 WHERE year=extract(year FROM entry.transaction_date)::integer)
 THEN RAISE EXCEPTION 'A closed or locked journal cannot be permanently deleted.' USING ERRCODE='40001'; END IF;
 IF EXISTS(SELECT 1 FROM public.staff_journal_lines WHERE journal_entry_id=p_entry_id)
 THEN RAISE EXCEPTION 'This journal remains linked to a sub-user report.' USING ERRCODE='40001'; END IF;
 IF EXISTS(SELECT 1 FROM public.audit_log a WHERE a.table_name='journal_entries'
    AND a.record_id=p_entry_id::text
    AND private.audit_delete_policy143124('audit_log',a.id::text) IS DISTINCT FROM 'green')
 THEN RAISE EXCEPTION 'Protected Red audit history prevents permanent deletion.' USING ERRCODE='40001'; END IF;
 SELECT to_jsonb(a) INTO last_audit FROM public.audit_log a
 WHERE a.table_name='journal_entries' AND a.record_id=p_entry_id::text
 ORDER BY a.created_at DESC,a.id DESC LIMIT 1;
 latest:=NOT EXISTS(SELECT 1 FROM public.journal_entries e
   WHERE e.source='manual' AND e.id<>p_entry_id
   AND (e.created_at,length(e.entry_no),e.entry_no)>
       (entry.created_at,length(entry.entry_no),entry.entry_no));
 -- The normal Orange-log guard deliberately prevents this deletion from
 -- cascading into a journal purge. Archive the complete voided entry ourselves.
 PERFORM set_config('app.audit_log_only313','on',true);
 PERFORM set_config('app.audit_clear_batch469','on',true);
 DELETE FROM public.audit_log WHERE table_name='journal_entries' AND record_id=p_entry_id::text;
 GET DIAGNOSTICS removed_logs=ROW_COUNT;
 PERFORM set_config('app.audit_clear_batch469','off',true);
 INSERT INTO public.record_deletions108(table_name,record_id,record_data)
 VALUES('journal_entries',p_entry_id,jsonb_build_object(
  'entry',to_jsonb(entry),
  'lines',(SELECT coalesce(jsonb_agg(to_jsonb(l) ORDER BY l.line_no),'[]'::jsonb)
           FROM public.journal_lines l WHERE l.journal_entry_id=p_entry_id),
  'accounts',(SELECT coalesce(jsonb_agg(to_jsonb(a) ORDER BY a.code),'[]'::jsonb)
              FROM public.accounts a WHERE a.id IN
               (SELECT account_id FROM public.journal_lines WHERE journal_entry_id=p_entry_id)),
  'last_audit',last_audit,'archive_reason','Explicit permanent deletion of voided journal'));
 DELETE FROM public.journal_lines WHERE journal_entry_id=p_entry_id;
 DELETE FROM public.journal_entries WHERE id=p_entry_id AND status='voided';
 IF FOUND IS DISTINCT FROM true THEN RAISE EXCEPTION 'Journal deletion was not confirmed' USING ERRCODE='40001'; END IF;
 IF latest THEN
  INSERT INTO private.reusable_journal_ids143120(entry_no,original_entry,entry_date)
  VALUES(entry.entry_no,entry.id,entry.transaction_date)
  ON CONFLICT(entry_no) DO NOTHING;
 END IF;
 INSERT INTO public.audit_log(table_name,record_id,action,new_data,reason,actor_id)
 VALUES('audit_logs',p_entry_id::text,'AUDIT_LOG_CLEARED',
   jsonb_build_object('source','explicit-voided-journal','entry_no',p_entry_no,'count',removed_logs),
   'Voided journal and linked Orange logs permanently deleted; recovery archive retained',actor);
 result:=jsonb_build_object('entry_id',p_entry_id,'entry_no',p_entry_no,
   'request_key',p_request_key,'deleted_journal',true,'deleted_logs',removed_logs,
   'archived',true,'kind','permanent-voided-journal');
 INSERT INTO public.operation_receipts14228(actor_id,request_key,operation,payload,result)
 VALUES(actor,p_request_key,'permanent-voided-journal143174',payload,result);
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.permanent_voided_journal143174(uuid,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.permanent_voided_journal143174(uuid,text,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.audit_delete_receipt143174(p_request_key text)
RETURNS jsonb LANGUAGE sql SECURITY DEFINER
SET search_path TO 'pg_catalog','public','pg_temp' AS $$
 SELECT jsonb_build_object('payload',r.payload,'result',r.result)
 FROM public.operation_receipts14228 r
 WHERE r.actor_id=auth.uid() AND r.request_key=p_request_key
   AND r.operation IN ('audit-delete143174','permanent-voided-journal143174')
   AND public.is_admin() AND public.active_account14228()
   AND public.accounting_workspace_allowed123();
$$;
NOTIFY pgrst,'reload schema';
