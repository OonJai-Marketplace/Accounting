-- A stale device version cannot succeed. Check it before acquiring the
-- per-request advisory lock; the original locked check remains authoritative.
DO $migration$
DECLARE
  definition text;
  needle text := ' PERFORM pg_advisory_xact_lock(hashtextextended(actor::text||'':''||p_request_key,0));';
  replacement text := $body$
 IF p_expected IS NOT NULL AND jsonb_typeof(p_expected->'lines')='array'
    AND NOT EXISTS (SELECT 1 FROM public.operation_receipts14228 WHERE actor_id=actor AND request_key=p_request_key) THEN
  SELECT * INTO entry FROM public.journal_entries WHERE id=p_entry_id AND status='posted';
  IF FOUND THEN
   SELECT public.journal_shape14385(entry.transaction_date,entry.memo,jsonb_agg(to_jsonb(l) ORDER BY l.line_no))
    INTO actual FROM public.journal_lines l WHERE l.journal_entry_id=p_entry_id;
   expected:=public.journal_shape14385((p_expected->>'date')::date,p_expected->>'memo',p_expected->'lines');
   IF actual IS DISTINCT FROM expected THEN
    RAISE EXCEPTION 'Entry changed in another session. Review both versions before saving.' USING ERRCODE='40001';
   END IF;
  END IF;
 END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(actor::text||':'||p_request_key,0));$body$;
BEGIN
  definition := pg_get_functiondef('public.change_journal14385(text,uuid,text,text,jsonb,jsonb)'::regprocedure);
  IF position(replacement IN definition)>0 THEN RETURN; END IF;
  IF position(needle IN definition)=0 THEN RAISE EXCEPTION 'Unexpected journal change function; review before patching'; END IF;
  EXECUTE replace(definition,needle,replacement);
END $migration$;
