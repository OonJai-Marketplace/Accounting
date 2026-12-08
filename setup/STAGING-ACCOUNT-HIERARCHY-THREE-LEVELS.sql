-- STAGING ONLY: no production application before phases 4–6.
BEGIN;
LOCK TABLE public.accounts, public.sub_accounts IN SHARE ROW EXCLUSIVE MODE;
CREATE OR REPLACE FUNCTION public.sync_subaccount_posting14285()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE p public.accounts%ROWTYPE; a public.accounts%ROWTYPE; child uuid; posted boolean;
BEGIN
 IF auth.uid() IS NULL OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=auth.uid() AND role='admin' AND status='active') THEN
  RAISE EXCEPTION 'An active administrator is required to change sub-accounts' USING ERRCODE='42501';
 END IF;
 IF TG_OP='DELETE' THEN
  IF OLD.posting_account_id14285 IS NOT NULL THEN
   IF EXISTS(SELECT 1 FROM public.journal_lines WHERE account_id=OLD.posting_account_id14285) THEN RAISE EXCEPTION 'Cannot delete sub-account % because it has journal history. % Deactivate it instead.',OLD.code,public.account_history_label14381(ARRAY[OLD.posting_account_id14285]); END IF;
   IF EXISTS(SELECT 1 FROM public.sub_accounts WHERE parent_account_id=OLD.posting_account_id14285)
      OR EXISTS(SELECT 1 FROM public.accounts WHERE parent_code=OLD.code AND id<>OLD.posting_account_id14285) THEN
    RAISE EXCEPTION 'This grouping account has child accounts. Keep the group or deactivate it instead.';
   END IF;
   DELETE FROM public.accounts WHERE id=OLD.posting_account_id14285;
  END IF;
  RETURN OLD;
 END IF;
 SELECT * INTO p FROM public.accounts WHERE id=NEW.parent_account_id FOR SHARE;
 IF p.id IS NULL OR p.is_active IS FALSE THEN RAISE EXCEPTION 'Choose an active parent account.'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.currencies WHERE code=NEW.currency_code AND is_active) THEN RAISE EXCEPTION 'Choose an active currency.'; END IF;
 IF TG_OP='UPDATE' AND NEW.posting_account_id14285 IS DISTINCT FROM OLD.posting_account_id14285 THEN RAISE EXCEPTION 'The posting account link cannot be changed.'; END IF;
 child:=CASE WHEN TG_OP='UPDATE' THEN OLD.posting_account_id14285 ELSE NULL END;
 IF child IS NULL THEN
  IF EXISTS(SELECT 1 FROM public.accounts WHERE code=NEW.code) THEN RAISE EXCEPTION 'This code already belongs to a chart account. Choose a unique sub-account code.'; END IF;
  child:=gen_random_uuid();
  INSERT INTO public.accounts(id,code,name,currency_code,account_type,description,account_purpose,is_technical,is_posting,is_active,parent_code,created_by,track_foreign_funds)
  VALUES(child,NEW.code,NEW.name,NEW.currency_code,p.account_type,NEW.description,p.account_purpose,(p.is_technical OR p.account_purpose<>'regular'),true,NEW.is_active,p.code,auth.uid(),NEW.track_foreign_funds);
 ELSE
  SELECT * INTO a FROM public.accounts WHERE id=child FOR UPDATE;
  IF a.id IS NULL THEN RAISE EXCEPTION 'The linked posting account is missing.'; END IF;
  posted:=EXISTS(SELECT 1 FROM public.journal_lines WHERE account_id=child);
  IF posted AND (a.currency_code IS DISTINCT FROM NEW.currency_code OR a.account_type IS DISTINCT FROM p.account_type OR a.is_technical IS DISTINCT FROM (p.is_technical OR p.account_purpose<>'regular') OR a.account_purpose IS DISTINCT FROM p.account_purpose) THEN RAISE EXCEPTION 'Cannot change the currency or classification of sub-account % — % because it has journal history. % Review these entries before deciding how to correct the account.',a.code,a.name,public.account_history_label14381(ARRAY[child]); END IF;
  UPDATE public.accounts SET code=NEW.code,name=NEW.name,currency_code=NEW.currency_code,account_type=p.account_type,account_purpose=p.account_purpose,is_technical=(p.is_technical OR p.account_purpose<>'regular'),description=NEW.description,parent_code=p.code,is_active=NEW.is_active,track_foreign_funds=NEW.track_foreign_funds WHERE id=child;
 END IF;
 NEW.posting_account_id14285:=child;
 RETURN NEW;
END $function$
;

CREATE OR REPLACE FUNCTION private.lock_account_hierarchy() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN PERFORM pg_advisory_xact_lock(143,3002);RETURN NULL;END $$;
REVOKE ALL ON FUNCTION private.lock_account_hierarchy() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER hierarchy_lock BEFORE INSERT OR UPDATE OR DELETE ON public.accounts FOR EACH STATEMENT EXECUTE FUNCTION private.lock_account_hierarchy();
CREATE TRIGGER hierarchy_lock BEFORE INSERT OR UPDATE OR DELETE ON public.sub_accounts FOR EACH STATEMENT EXECUTE FUNCTION private.lock_account_hierarchy();
CREATE OR REPLACE FUNCTION private.protect_account_location() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
 IF TG_TABLE_NAME='sub_accounts' THEN
  IF NEW.parent_account_id IS DISTINCT FROM OLD.parent_account_id THEN RAISE EXCEPTION 'Keep the existing parent. Create a new account for a different location.';END IF;
 ELSE
  IF NEW.parent_code IS DISTINCT FROM OLD.parent_code AND (coalesce(OLD.parent_code,'')='' OR EXISTS(SELECT FROM public.accounts WHERE code=OLD.parent_code)) THEN RAISE EXCEPTION 'Keep the existing parent. Create a new account for a different location.';END IF;
  IF (NEW.currency_code,NEW.account_type,NEW.account_purpose,NEW.is_technical,NEW.is_posting,NEW.is_active) IS DISTINCT FROM (OLD.currency_code,OLD.account_type,OLD.account_purpose,OLD.is_technical,OLD.is_posting,OLD.is_active) AND EXISTS(SELECT FROM public.accounts WHERE parent_code=OLD.code) THEN RAISE EXCEPTION 'Keep the currency, classification and status of an account with children.';END IF;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION private.protect_account_location() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER hierarchy_location BEFORE UPDATE ON public.accounts FOR EACH ROW EXECUTE FUNCTION private.protect_account_location();
CREATE TRIGGER hierarchy_location BEFORE UPDATE ON public.sub_accounts FOR EACH ROW EXECUTE FUNCTION private.protect_account_location();
CREATE OR REPLACE FUNCTION private.protect_account_children() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF EXISTS(SELECT FROM public.accounts WHERE parent_code=OLD.code) THEN RAISE EXCEPTION 'This account has children. Remove unused children separately first.';END IF;
 RETURN OLD;
END $$;
REVOKE ALL ON FUNCTION private.protect_account_children() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER hierarchy_children BEFORE DELETE ON public.accounts FOR EACH ROW EXECUTE FUNCTION private.protect_account_children();
CREATE TRIGGER hierarchy_children BEFORE DELETE ON public.sub_accounts FOR EACH ROW EXECUTE FUNCTION private.protect_account_children();
CREATE OR REPLACE FUNCTION private.validate_account_hierarchy() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF EXISTS(WITH RECURSIVE walk AS (
  SELECT id,code,parent_code,ARRAY[code] path,1 depth,false cycle FROM public.accounts
  UNION ALL SELECT w.id,p.code,p.parent_code,w.path||p.code,w.depth+1,p.code=ANY(w.path) FROM walk w JOIN public.accounts p ON p.code=w.parent_code WHERE NOT w.cycle AND w.depth<=3
 ) SELECT FROM walk WHERE cycle OR depth>3) THEN RAISE EXCEPTION 'Accounts support three levels and cannot contain circular parents.';END IF;
 IF EXISTS(SELECT FROM public.accounts a LEFT JOIN public.accounts p ON p.code=a.parent_code WHERE coalesce(a.parent_code,'')<>'' AND p.id IS NULL) THEN RAISE EXCEPTION 'The parent account must exist.';END IF;
 IF EXISTS(SELECT FROM public.sub_accounts s LEFT JOIN public.accounts a ON a.id=s.posting_account_id14285 LEFT JOIN public.accounts p ON p.id=s.parent_account_id WHERE a.id IS NULL OR p.id IS NULL OR a.parent_code IS DISTINCT FROM p.code OR a.code IS DISTINCT FROM s.code) THEN RAISE EXCEPTION 'Sub-account links must match their chart accounts.';END IF;
 IF EXISTS(SELECT FROM public.accounts a JOIN public.accounts p ON p.code=a.parent_code WHERE p.is_posting AND (a.currency_code IS DISTINCT FROM p.currency_code OR a.account_type IS DISTINCT FROM p.account_type OR a.account_purpose IS DISTINCT FROM p.account_purpose OR a.is_technical IS DISTINCT FROM p.is_technical OR NOT EXISTS(SELECT FROM public.sub_accounts s WHERE s.posting_account_id14285=p.id) OR coalesce(p.parent_code,'')='')) THEN RAISE EXCEPTION 'A subdivision must share the currency and classification of its Level 2 posting parent.';END IF;
 RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION private.validate_account_hierarchy() FROM PUBLIC,anon,authenticated;
CREATE CONSTRAINT TRIGGER hierarchy_valid AFTER INSERT OR UPDATE OR DELETE ON public.accounts DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION private.validate_account_hierarchy();
CREATE CONSTRAINT TRIGGER hierarchy_valid AFTER INSERT OR UPDATE OR DELETE ON public.sub_accounts DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION private.validate_account_hierarchy();
CREATE OR REPLACE FUNCTION private.rename_account_children() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN UPDATE public.accounts SET parent_code=NEW.code WHERE parent_code=OLD.code;RETURN NEW;END $$;
REVOKE ALL ON FUNCTION private.rename_account_children() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER hierarchy_rename AFTER UPDATE OF code ON public.accounts FOR EACH ROW WHEN(OLD.code IS DISTINCT FROM NEW.code) EXECUTE FUNCTION private.rename_account_children();
COMMIT;
