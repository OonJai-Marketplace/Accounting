-- Reconcile a grandfathered posted amortization only when the reviewed
-- correction exactly matches the current approved schedule. No ledger migration.
CREATE TABLE IF NOT EXISTS private.reopened_amortization_history540 (
 session_id uuid NOT NULL, plan_id uuid NOT NULL, occurrence_no integer NOT NULL,
 journal_entry_id uuid NOT NULL, prior_allocation jsonb NOT NULL, prior_lines jsonb NOT NULL,
 aligned_lines jsonb NOT NULL, aligned_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(session_id,plan_id,occurrence_no)
);
REVOKE ALL ON private.reopened_amortization_history540 FROM PUBLIC,anon,authenticated,service_role;

CREATE OR REPLACE FUNCTION private.align_reopened_amortization540(p_session uuid,v jsonb)
RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE
 o private.journal_plan_occurrences280; p private.journal_plans280;
 prior private.prior_posted_plan_allocations; h public.journal_entries;
 expected jsonb; actual jsonb; old_snapshot jsonb; n integer;
 l jsonb; d jsonb; e jsonb; normalized jsonb:='[]'; snapshot jsonb:='[]';
BEGIN
 SELECT * INTO o FROM private.journal_plan_occurrences280
 WHERE journal_entry_id=(v->>'p_entry_id')::uuid AND status='posted' FOR UPDATE;
 IF NOT FOUND THEN RETURN v; END IF;
 SELECT * INTO p FROM private.journal_plans280 WHERE id=o.plan_id FOR UPDATE;
 IF p.kind IS DISTINCT FROM 'amortization' THEN RETURN v; END IF;
 SELECT * INTO prior FROM private.prior_posted_plan_allocations
 WHERE plan_id=o.plan_id AND occurrence_no=o.occurrence_no FOR UPDATE;
 IF NOT FOUND THEN RETURN v; END IF;
 SELECT * INTO h FROM public.journal_entries WHERE id=o.journal_entry_id FOR UPDATE;
 IF NOT FOUND OR h.status::text IS DISTINCT FROM 'posted'
 OR h.transaction_date IS DISTINCT FROM o.due_date
 OR h.reference IS DISTINCT FROM ('PLAN280:'||o.plan_id::text||':'||o.occurrence_no)
 OR prior.journal_entry_id IS DISTINCT FROM o.journal_entry_id
 OR prior.due_date IS DISTINCT FROM o.due_date
 OR (v->>'p_transaction_date')::date IS DISTINCT FROM o.due_date THEN RETURN v; END IF;
 SELECT jsonb_agg(jsonb_build_array(j.account_id,j.currency_code,j.debit,j.credit,j.base_debit,j.base_credit) ORDER BY j.line_no)
 INTO actual FROM public.journal_lines j WHERE j.journal_entry_id=h.id;
 SELECT jsonb_agg(jsonb_build_array(x->>'account_id',x->>'currency_code',(x->>'debit')::numeric,(x->>'credit')::numeric,
 round((x->>'debit')::numeric*CASE WHEN x->>'currency_code'='LAK' THEN 1 ELSE (x->>'book_rate_lak')::numeric END,2),
 round((x->>'credit')::numeric*CASE WHEN x->>'currency_code'='LAK' THEN 1 ELSE (x->>'book_rate_lak')::numeric END,2)) ORDER BY i)
 INTO old_snapshot FROM jsonb_array_elements(o.lines) WITH ORDINALITY q(x,i);
 IF actual IS DISTINCT FROM prior.expected_lines OR old_snapshot IS DISTINCT FROM prior.expected_lines THEN RETURN v; END IF;
 SELECT m.lines INTO expected FROM private.expected_amortization281(p.definition) m
 WHERE m.occurrence_no=o.occurrence_no AND m.due_date=o.due_date;
 IF expected IS NULL OR expected=prior.expected_lines
 OR jsonb_typeof(v->'p_lines') IS DISTINCT FROM 'array'
 OR jsonb_array_length(v->'p_lines') IS DISTINCT FROM jsonb_array_length(expected)
 OR jsonb_array_length(p.definition->'lines') IS DISTINCT FROM jsonb_array_length(expected)
 THEN RETURN v; END IF;
 FOR n IN 0..jsonb_array_length(expected)-1 LOOP
  l:=v->'p_lines'->n; d:=p.definition->'lines'->n; e:=expected->n;
  IF l->>'account_id' IS DISTINCT FROM e->>0 OR l->>'currency_code' IS DISTINCT FROM e->>1
  OR (l->>'debit')::numeric IS DISTINCT FROM (e->>2)::numeric
  OR (l->>'credit')::numeric IS DISTINCT FROM (e->>3)::numeric
  OR (l->>'fx_rate_lak')::numeric IS DISTINCT FROM (d->>'fx_rate_lak')::numeric
  OR (l->>'book_rate_lak' IS NOT NULL AND (l->>'book_rate_lak')::numeric IS DISTINCT FROM (d->>'book_rate_lak')::numeric)
  OR coalesce((l->>'line_date')::date,o.due_date) IS DISTINCT FROM o.due_date
  OR l->>'sub_account_id' IS NOT NULL THEN RETURN v; END IF;
  -- Only the absent BR is restored, from the already approved definition.
  l:=l||jsonb_build_object('book_rate_lak',d->'book_rate_lak');
  normalized:=normalized||jsonb_build_array(l);
  snapshot:=snapshot||jsonb_build_array(jsonb_build_object('account_id',l->'account_id','currency_code',l->'currency_code',
   'description',l->'description','debit',l->'debit','credit',l->'credit','fx_rate_lak',l->'fx_rate_lak','book_rate_lak',l->'book_rate_lak'));
 END LOOP;
 INSERT INTO private.reopened_amortization_history540(session_id,plan_id,occurrence_no,journal_entry_id,prior_allocation,prior_lines,aligned_lines)
 VALUES(p_session,o.plan_id,o.occurrence_no,o.journal_entry_id,to_jsonb(prior),o.lines,snapshot);
 UPDATE private.journal_plan_occurrences280 SET lines=snapshot WHERE plan_id=o.plan_id AND occurrence_no=o.occurrence_no;
 DELETE FROM private.prior_posted_plan_allocations WHERE plan_id=o.plan_id AND occurrence_no=o.occurrence_no;
 RETURN jsonb_set(v,'{p_lines}',normalized);
END $$;
REVOKE ALL ON FUNCTION private.align_reopened_amortization540(uuid,jsonb) FROM PUBLIC,anon,authenticated,service_role;

DO $migration$
DECLARE
 f text:=pg_get_functiondef('public.finish_book_session136(uuid,boolean)'::regprocedure);
 g text:=pg_get_functiondef('public.guard_maintenance14324()'::regprocedure);
 needle text:='PERFORM public.revise_open_journal_entry(p_entry_id=>(v->>''p_entry_id'')::uuid,';
 error_needle text:='RAISE EXCEPTION ''Closing blocked: %'',checkup->''issues'';';
BEGIN
 IF (length(f)-length(replace(f,needle,'')))/length(needle)<>1 THEN RAISE EXCEPTION 'Revision hook changed'; END IF;
 IF (length(g)-length(replace(g,error_needle,'')))/length(error_needle)<>1 THEN RAISE EXCEPTION 'Closing guard changed'; END IF;
 EXECUTE replace(f,needle,'v:=private.align_reopened_amortization540(p_session,v); '||needle);
 EXECUTE replace(g,error_needle,$message$RAISE EXCEPTION 'Closing blocked: %',
   (SELECT string_agg((x->>'title')||': '||left(x->>'detail',450),'; ' ORDER BY x->>'id')
    FROM (SELECT value x FROM jsonb_array_elements(checkup->'issues') WHERE value->>'severity'='block' ORDER BY value->>'id' LIMIT 5) blockers);$message$);
END $migration$;
