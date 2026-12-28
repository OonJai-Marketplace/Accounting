-- Restore shared company artwork only; voucher contents remain purged.
CREATE OR REPLACE FUNCTION private.voucher_keep_parts()
RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 SELECT coalesce(jsonb_object_agg(key,value),'{}'::jsonb) INTO NEW.form_parts
 FROM jsonb_each(coalesce(OLD.form_parts,'{}'::jsonb)||coalesce(NEW.form_parts,'{}'::jsonb))
 WHERE jsonb_typeof(value)='string' AND left(value#>>'{}',11)='data:image/'
 AND key=encode(sha256(convert_to(value::text,'UTF8')),'hex');
 RETURN NEW;
END $$;
-- Recover exact shared header and current company footer from retained design settings.
UPDATE public.voucher_settings14299 s
 SET form_parts=(SELECT coalesce(jsonb_object_agg(encode(sha256(convert_to(v::text,'UTF8')),'hex'),v),'{}'::jsonb)
 FROM jsonb_each(s.receipt_layout245) AS a(k,v)
 WHERE k in ('headerImage','footerImage') AND jsonb_typeof(v)='string' AND left(v#>>'{}',11)='data:image/');
-- A missing historical asset must not make every saved company document unreadable.
-- Retain its original hash, and explicitly mark a current letterhead substitution on read.
CREATE OR REPLACE FUNCTION company_document_store.expand_document(doc jsonb, artwork jsonb)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path='' AS $$
DECLARE parts jsonb; layout jsonb; asset record; image jsonb; notices jsonb:='[]'::jsonb;
BEGIN
 IF artwork='{}'::jsonb THEN RETURN doc; END IF;
 SELECT s.form_parts,s.receipt_layout245 INTO parts,layout FROM public.voucher_settings14299 s WHERE s.id=1;
 FOR asset IN SELECT * FROM jsonb_each_text(artwork) LOOP
  image:=parts->asset.value;
  IF jsonb_typeof(image) IS DISTINCT FROM 'string' THEN
   image:=CASE WHEN asset.key IN ('headerImage','footerImage') THEN layout->asset.key END;
   notices:=notices||jsonb_build_array(jsonb_build_object('field',asset.key,'originalHash',asset.value,'currentArtwork',coalesce(jsonb_typeof(image)='string',false)));
  END IF;
  IF jsonb_typeof(image)='string' THEN doc:=jsonb_set(doc,ARRAY['settings',asset.key],image); END IF;
 END LOOP;
 IF notices<>'[]'::jsonb THEN doc:=doc||jsonb_build_object('artworkFallback548',notices); END IF;
 RETURN doc;
END $$;
DO $$
BEGIN
 IF EXISTS (SELECT 1 FROM public.vouchers14299 WHERE data IS DISTINCT FROM private.voucher_pack(data)) THEN RAISE EXCEPTION 'Voucher contents were not purged'; END IF;
 IF (SELECT count(*) FROM public.company_documents105 WHERE data IS NOT NULL)<>(SELECT count(*) FROM company_document_store.company_documents105) THEN RAISE EXCEPTION 'Document read incomplete'; END IF;
END $$;
NOTIFY pgrst,'reload schema';
