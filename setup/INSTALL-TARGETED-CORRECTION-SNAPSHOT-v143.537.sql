CREATE OR REPLACE FUNCTION public.maintenance_session_snapshot537(p_month date,p_session uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path TO 'pg_catalog','public','pg_temp' AS $$
DECLARE session_row jsonb; entries jsonb; lines jsonb;
BEGIN
 IF NOT public.voucher_admin14299() THEN RAISE EXCEPTION 'Active accounting administrator required'; END IF;
 SELECT jsonb_build_object('id',s.id,'status',s.status,'operations',s.operations) INTO session_row
 FROM public.book_sessions136 s JOIN public.accounting_periods p ON p.id=s.period_id
 WHERE s.id=p_session AND s.owner_id=auth.uid() AND s.status='editing' AND p.period_month=p_month;
 IF session_row IS NULL THEN RAISE EXCEPTION 'Correction session is unavailable'; END IF;
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',e.id,'status',e.status,'transaction_date',e.transaction_date)),'[]'::jsonb) INTO entries
 FROM public.journal_entries e;
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',l.id,'journal_entry_id',l.journal_entry_id,'account_id',l.account_id,'line_date',l.line_date,'debit',l.debit,'credit',l.credit)),'[]'::jsonb) INTO lines
 FROM public.journal_lines l JOIN public.journal_entries e ON e.id=l.journal_entry_id
 WHERE e.status='posted' AND coalesce(l.line_date,e.transaction_date) < (p_month + interval '1 month')::date;
 RETURN jsonb_build_object('version',537,'month',p_month,'tables',jsonb_build_object('book_sessions136',jsonb_build_array(session_row),'journal_entries',entries,'journal_lines',lines));
END $$;
REVOKE ALL ON FUNCTION public.maintenance_session_snapshot537(date,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.maintenance_session_snapshot537(date,uuid) TO authenticated;
