-- Reject stale edits before the per-request advisory lock. A saved operation
-- still reaches the receipt lookup, including a successful void retried later.
DO $migration$
DECLARE
  definition text;
  needle text := ' PERFORM pg_advisory_xact_lock(hashtextextended(actor::text||'':''||p_request_key,0));';
  replacement text := $body$
 IF NOT EXISTS (SELECT 1 FROM public.journal_entries WHERE id=p_entry_id AND status='posted')
    AND NOT EXISTS (SELECT 1 FROM public.operation_receipts14228 WHERE actor_id=actor AND request_key=p_request_key) THEN
  RAISE EXCEPTION 'Entry changed or was voided. Review the retained device change.' USING ERRCODE='40001';
 END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(actor::text||':'||p_request_key,0));$body$;
BEGIN
  definition := pg_get_functiondef('public.change_journal14385(text,uuid,text,text,jsonb,jsonb)'::regprocedure);
  IF position(replacement IN definition)>0 THEN RETURN; END IF;
  IF position(needle IN definition)=0 THEN RAISE EXCEPTION 'Unexpected journal change function; review before patching'; END IF;
  EXECUTE replace(definition,needle,replacement);
END $migration$;
