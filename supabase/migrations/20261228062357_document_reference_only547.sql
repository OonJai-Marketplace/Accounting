-- Keep the issued number registry and historical journal references, not document contents.
-- Old request digests remain unchanged, so committed offline requests can still be retried.
CREATE OR REPLACE FUNCTION private.voucher_pack(doc jsonb)
RETURNS jsonb LANGUAGE sql IMMUTABLE SET search_path='' AS $$
 SELECT CASE WHEN doc IS NULL THEN NULL ELSE jsonb_strip_nulls(jsonb_build_object(
 'documentType',doc->'documentType','id_format',doc->'id_format','date',doc->'date',
 'numberOnly547',doc->'numberOnly547',
 'journal',CASE WHEN doc ? 'journal' THEN jsonb_build_object('entry_id',doc#>'{journal,entry_id}','entry_no',doc#>'{journal,entry_no}') END
 )) END
$$;
CREATE OR REPLACE FUNCTION private.voucher_keep_parts()
RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN NEW.form_parts:='{}'::jsonb; RETURN NEW; END $$;
-- Allow a reference-only issuance while retaining compatibility with pre-update requests.
DO $$
DECLARE d text:=pg_get_functiondef('public.voucher_issue14299(text,integer,date,jsonb,uuid)'::regprocedure);
 old text;
BEGIN
 old:=d;
 d:=replace(d, 'if p_kind=''E'' and (p_count<>1 or length', 'if p_kind=''E'' and (p_count<>1 or (not coalesce(p_data->>''numberOnly547''=''true'',false) and (length');
 d:=replace(d, 'not in (''LAK'',''USD'',''THB'')) then raise exception ''Valid document content, amount and currency required''', 'not in (''LAK'',''USD'',''THB'')))) then raise exception ''Valid document content, amount and currency required''');
 IF d=old OR position('numberOnly547' in d)=0 THEN RAISE EXCEPTION 'Unexpected issuance definition'; END IF;
 -- Avoid passing HTML into storage or even constructing a document payload.
 old:=d;
 d:=replace(d, 'if p_kind=''H'' then p_data:=private.voucher_pack(p_data); end if; for i in 1..p_count loop', 'for i in 1..p_count loop');
 d:=regexp_replace(d, E'  doc:=p_data-[^\n]*\n  if p_kind=''E'' then doc:=jsonb_set[^\n]*\n', E'  doc:=jsonb_build_object(''documentType'',t,''numberOnly547'',true);\n');
 IF d=old OR position('doc:=p_data-' in d)>0 OR position('doc:=jsonb_build_object(''documentType'',t,''numberOnly547'',true)' in d)=0 THEN RAISE EXCEPTION 'Unexpected document storage definition'; END IF;
 EXECUTE d;
END $$;
-- Existing journal associations stay readable for original reference labels. Newly issued numbers
-- cannot be linked by an old cached UI. Already queued historical associations may finish.
DO $$
DECLARE d text:=pg_get_functiondef('public.voucher_link14299(uuid,uuid)'::regprocedure);
BEGIN
 IF position('IF item.journal_entry_id=p_entry_id THEN RETURN item;END IF;' in d)=0 THEN RAISE EXCEPTION 'Unexpected link definition'; END IF;
 d:=replace(d,'IF item.journal_entry_id=p_entry_id THEN RETURN item;END IF;',
 'IF item.journal_entry_id=p_entry_id THEN RETURN item;END IF; IF item.data->>''numberOnly547''=''true'' THEN RAISE EXCEPTION ''Document reference numbers are independent of journals''; END IF;');
 EXECUTE d;
END $$;
-- The compaction trigger now retains only the reference metadata above.
DO $$
DECLARE before_refs text; before_counters text; before_journals bigint; after_refs text; after_counters text;
BEGIN
 SELECT md5(coalesce(string_agg(concat_ws('|',id,number,journal_entry_id,journal_number,version),';' ORDER BY id),'')) INTO before_refs FROM public.vouchers14299;
 SELECT md5(coalesce(string_agg(concat_ws('|',doc_type,month_start,serial,number,reservation,owner_id,issued_by),';' ORDER BY number),'')) INTO before_counters FROM private.payment_numbers401;
 SELECT count(*) INTO before_journals FROM public.journal_entries;
 UPDATE public.vouchers14299 SET data=private.voucher_pack(data);
 UPDATE public.voucher_versions14299 SET data=private.voucher_pack(data),reason='Reference history retained; document contents removed';
 UPDATE public.voucher_settings14299 SET form_parts='{}'::jsonb;
 SELECT md5(coalesce(string_agg(concat_ws('|',id,number,journal_entry_id,journal_number,version),';' ORDER BY id),'')) INTO after_refs FROM public.vouchers14299;
 SELECT md5(coalesce(string_agg(concat_ws('|',doc_type,month_start,serial,number,reservation,owner_id,issued_by),';' ORDER BY number),'')) INTO after_counters FROM private.payment_numbers401;
 IF before_refs IS DISTINCT FROM after_refs OR before_counters IS DISTINCT FROM after_counters OR before_journals<>(SELECT count(*) FROM public.journal_entries) THEN RAISE EXCEPTION 'Reference or journal preservation check failed'; END IF;
 IF EXISTS(SELECT FROM public.vouchers14299 WHERE data IS DISTINCT FROM private.voucher_pack(data)) OR EXISTS(SELECT FROM public.voucher_versions14299 WHERE data IS DISTINCT FROM private.voucher_pack(data)) OR EXISTS(SELECT FROM public.voucher_settings14299 WHERE form_parts<>'{}'::jsonb) THEN RAISE EXCEPTION 'Document content purge incomplete'; END IF;
END $$;
REVOKE ALL ON FUNCTION private.voucher_pack(jsonb),private.voucher_keep_parts() FROM public,anon,authenticated;
