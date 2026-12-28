-- Preserve the existing allocation routine, but permit new on-the-spot issuance only through the atomic detail-saving API.
ALTER FUNCTION public.voucher_issue14299(text,integer,date,jsonb,uuid) RENAME TO payment_issue_legacy552;
ALTER FUNCTION public.payment_issue_legacy552(text,integer,date,jsonb,uuid) SET SCHEMA private;
REVOKE ALL ON FUNCTION private.payment_issue_legacy552(text,integer,date,jsonb,uuid) FROM PUBLIC,anon,authenticated;
-- Payment details are retained separately from journal entries and from the compact number register.
CREATE TABLE private.payment_document_details552 (
 voucher_id uuid PRIMARY KEY REFERENCES public.vouchers14299(id) ON DELETE RESTRICT,
 document jsonb NOT NULL CHECK (jsonb_typeof(document)='object'),
 detail_version integer NOT NULL DEFAULT 1 CHECK(detail_version>0),
 updated_at timestamptz NOT NULL DEFAULT now(),
 updated_by uuid NOT NULL
);
ALTER TABLE private.payment_document_details552 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.payment_document_details552 FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.payment_save552(p_id uuid,p_request_key uuid,p_date date,p_type text,p_document jsonb,p_expected_version integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE item public.vouchers14299; detail private.payment_document_details552; first_issue boolean:=p_id IS NULL;
BEGIN
 IF auth.uid() IS NULL OR NOT public.voucher_admin14299() THEN RAISE EXCEPTION 'Accounting administrator required';END IF;
 IF p_request_key IS NULL OR p_date IS NULL OR p_type IS NULL OR p_type NOT IN ('receipt','voucher','invoice') OR p_document IS NULL OR jsonb_typeof(p_document)<>'object'
 OR length(coalesce(p_document->>'html','')) NOT BETWEEN 30 AND 1500000 OR jsonb_typeof(p_document->'settings') IS DISTINCT FROM 'object'
 OR coalesce(p_document->>'currency','') NOT IN ('LAK','USD','THB') OR coalesce(p_document->>'total','') !~ '^[0-9]+([.][0-9]{1,2})?$'
 OR p_document->>'date' IS DISTINCT FROM p_date::text THEN RAISE EXCEPTION 'Valid date, amount, currency and document details required';END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_request_key::text,552));
 IF first_issue THEN
  SELECT * INTO STRICT item FROM private.payment_issue_legacy552('E',1,p_date,jsonb_build_object('documentType',p_type,'numberSeries401',true,'numberOnly547',true),p_request_key);
 ELSE
  SELECT * INTO item FROM public.vouchers14299 WHERE id=p_id AND batch_key=p_request_key AND kind='E' AND status IN ('issued','linked') FOR UPDATE;
  IF NOT FOUND OR coalesce(item.data->>'documentType','voucher')<>p_type THEN RAISE EXCEPTION 'Issued document not available';END IF;
  IF date_trunc('month',item.voucher_date)<>date_trunc('month',p_date) THEN RAISE EXCEPTION 'An issued number belongs to its original month. Create a new document for a different month.';END IF;
 END IF;
 SELECT * INTO detail FROM private.payment_document_details552 WHERE voucher_id=item.id FOR UPDATE;
 IF NOT FOUND THEN
  IF NOT first_issue AND coalesce(p_expected_version,0)<>0 THEN RAISE EXCEPTION 'Saved document details are unavailable';END IF;
  INSERT INTO private.payment_document_details552(voucher_id,document,updated_by) VALUES(item.id,p_document,auth.uid()) RETURNING * INTO detail;
 ELSIF detail.document IS DISTINCT FROM p_document THEN
  IF first_issue OR p_expected_version IS DISTINCT FROM detail.detail_version THEN RAISE EXCEPTION USING ERRCODE='PT409',MESSAGE='Document details changed. Reopen the saved reference before editing.';END IF;
  UPDATE private.payment_document_details552 SET document=p_document,detail_version=detail_version+1,updated_by=auth.uid(),updated_at=now() WHERE voucher_id=item.id RETURNING * INTO detail;
 END IF;
 -- The register date follows a corrected date within its original numbering month. Journal-linked historical rows are unchanged.
 IF item.journal_entry_id IS NULL AND item.voucher_date<>p_date THEN UPDATE public.vouchers14299 SET voucher_date=p_date WHERE id=item.id;END IF;
 RETURN jsonb_build_object('id',item.id,'number',item.number,'version',item.version,'detailVersion552',detail.detail_version);
END $$;
CREATE FUNCTION public.payment_detail552(p_id uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE result jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT public.voucher_admin14299() THEN RAISE EXCEPTION 'Accounting administrator required';END IF;
 SELECT jsonb_build_object('id',v.id,'number',v.number,'version',v.version,'requestKey',v.batch_key,'documentType',coalesce(v.data->>'documentType','voucher'),'detailVersion552',d.detail_version,'document',d.document) INTO result
 FROM public.vouchers14299 v JOIN private.payment_document_details552 d ON d.voucher_id=v.id WHERE v.id=p_id AND v.status IN ('issued','linked');
 RETURN result;
END $$;
CREATE FUNCTION public.payment_confirm552(p_id uuid,p_detail_version integer) RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT public.voucher_admin14299() THEN RAISE EXCEPTION 'Accounting administrator required';END IF;
 RETURN EXISTS(SELECT FROM private.payment_document_details552 d JOIN public.vouchers14299 v ON v.id=d.voucher_id WHERE v.id=p_id AND v.status IN ('issued','linked') AND d.detail_version=p_detail_version);
END $$;
REVOKE ALL ON FUNCTION public.payment_save552(uuid,uuid,date,text,jsonb,integer),public.payment_detail552(uuid),public.payment_confirm552(uuid,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.payment_save552(uuid,uuid,date,text,jsonb,integer),public.payment_detail552(uuid),public.payment_confirm552(uuid,integer) TO authenticated;
-- The internal reservation function remains usable by the atomic issuance routine only.
REVOKE EXECUTE ON FUNCTION public.payment_reserve401(date,integer,text,uuid) FROM PUBLIC,anon,authenticated;
-- Existing reserved/issued numbers remain protected and cannot be recycled.
-- Keep the old endpoint only for idempotent retry or already-held offline requests.
CREATE FUNCTION public.voucher_issue14299(p_kind text,p_count integer,p_date date,p_data jsonb,p_request_key uuid)
RETURNS SETOF public.vouchers14299 LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT public.voucher_admin14299() THEN RAISE EXCEPTION 'Accounting administrator required';END IF;
 IF NOT EXISTS(SELECT FROM public.vouchers14299 WHERE batch_key=p_request_key) AND NOT coalesce(p_data ? 'holds401',false) THEN RAISE EXCEPTION 'Update Accounting to save document details before issuing a new number';END IF;
 RETURN QUERY SELECT * FROM private.payment_issue_legacy552(p_kind,p_count,p_date,p_data,p_request_key);
END $$;
REVOKE ALL ON FUNCTION public.voucher_issue14299(text,integer,date,jsonb,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.voucher_issue14299(text,integer,date,jsonb,uuid) TO authenticated;

NOTIFY pgrst, 'reload schema';
