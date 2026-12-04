-- Business version conflicts must return once, never request a transaction retry.
-- PostgREST 14 retries SQLSTATE 40001 indefinitely, including after client disconnect.
DO $migration$
DECLARE signature text; definition text;
BEGIN
 FOREACH signature IN ARRAY ARRAY[
  'public.change_journal14385(text,uuid,text,text,jsonb,jsonb)',
  'public.audit_cleanup313(text,date,text,text,boolean,text)',
  'public.delete_audit_offline143174(text,text,text,jsonb,text,uuid)',
  'public.permanent_voided_journal143174(uuid,text,text)',
  'private.finish_number_review335(uuid,text)',
  'public.save_budget_utilization(uuid,integer,jsonb)',
  'public.validate_template_collection275()'
 ] LOOP
  definition:=pg_get_functiondef(signature::regprocedure);
  IF position('''40001''' IN definition)>0 THEN
   EXECUTE replace(definition,'''40001''','''PT409''');
  END IF;
 END LOOP;
END $migration$;
NOTIFY pgrst, 'reload schema';
