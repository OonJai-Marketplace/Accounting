-- STAGING ONLY. Install after phase 2; no production rollout yet.
BEGIN;
CREATE OR REPLACE FUNCTION private.reconciliation_direct_three_levels(p_account uuid, p_from date, p_to date, p_basis text, p_session uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
DECLARE a public.accounts; ops jsonb='[]'; item record; baseline date; effective date; opening numeric=0; debit numeric=0; credit numeric=0; dr numeric; cr numeric; lines jsonb='[]'; movements jsonb='[]'; result jsonb;
BEGIN
 SELECT * INTO a FROM public.accounts WHERE id=p_account AND is_posting AND NOT is_technical;
 IF a.id IS NULL OR p_from IS NULL OR p_to IS NULL OR p_to<p_from OR p_basis NOT IN('posting','receipt') THEN RAISE EXCEPTION 'Invalid reconciliation account or period'; END IF;
 IF p_session IS NOT NULL THEN
  SELECT s.operations INTO ops FROM public.book_sessions136 s JOIN public.accounting_periods p ON p.id=s.period_id WHERE s.id=p_session AND s.owner_id=auth.uid() AND s.status='editing' AND p.period_month=date_trunc('month',p_to)::date;
  IF ops IS NULL THEN RAISE EXCEPTION 'Correction session is no longer available'; END IF;
 END IF;
 WITH operations AS (SELECT value op,ordinality n FROM jsonb_array_elements(ops) WITH ORDINALITY), latest AS (
 SELECT DISTINCT ON(coalesce(op->'payload'->>'p_entry_id',op->>'id')) op,n FROM operations ORDER BY coalesce(op->'payload'->>'p_entry_id',op->>'id'),n DESC), source AS (
 SELECT e.id::text entry_id,e.entry_no,coalesce(l.line_date,e.transaction_date) posting_date,coalesce(nullif(l.description,''),e.memo,'') memo,coalesce(e.memo,'') general_memo,coalesce(e.reference,'') reference,l.debit,l.credit
 FROM public.journal_lines l JOIN public.journal_entries e ON e.id=l.journal_entry_id WHERE l.account_id=p_account AND l.currency_code=a.currency_code AND e.status='posted' AND NOT EXISTS(SELECT 1 FROM latest o WHERE o.op->'payload'->>'p_entry_id'=e.id::text)
 UNION ALL SELECT coalesce(o.op->'payload'->>'p_entry_id','preview:'||(o.op->>'id')),coalesce(e.entry_no,'Pending correction'),coalesce(nullif(l->>'line_date','')::date,(o.op->'payload'->>'p_transaction_date')::date),coalesce(l->>'description',o.op->'payload'->>'p_memo',''),coalesce(o.op->'payload'->>'p_memo',''),coalesce(e.reference,''),coalesce((l->>'debit')::numeric,0),coalesce((l->>'credit')::numeric,0)
 FROM latest o CROSS JOIN LATERAL jsonb_array_elements(o.op->'payload'->'p_lines') l LEFT JOIN public.journal_entries e ON e.id::text=o.op->'payload'->>'p_entry_id'
 WHERE o.op->>'kind' IN('post','revise') AND l->>'account_id'=p_account::text AND coalesce(l->>'currency_code',a.currency_code)=a.currency_code)
 SELECT coalesce(jsonb_agg(to_jsonb(s) ORDER BY s.posting_date,s.entry_no,s.debit,s.credit),'[]') INTO movements FROM source s;
 SELECT max((x->>'posting_date')::date) INTO baseline FROM jsonb_array_elements(movements) x WHERE (x->>'reference' LIKE 'ANNUAL-OPENING-%' OR x->>'general_memo' LIKE 'Annual opening balances %' OR x->>'general_memo'='Opening Balances') AND (x->>'posting_date')::date<=p_from;
 FOR item IN SELECT *,reference LIKE 'ANNUAL-OPENING-%' OR general_memo LIKE 'Annual opening balances %' OR general_memo='Opening Balances' annual FROM jsonb_to_recordset(movements) AS x(entry_id text,entry_no text,posting_date date,memo text,general_memo text,reference text,debit numeric,credit numeric) LOOP
  dr=round(item.debit*100);cr=round(item.credit*100);effective=item.posting_date;
  IF p_basis='posting' AND date_trunc('year',p_from)=date_trunc('year',p_to) THEN
   IF effective>p_to OR effective<date_trunc('year',p_to)::date THEN CONTINUE; END IF;
   IF item.annual OR effective<p_from THEN opening=opening+dr-cr;CONTINUE;END IF;
  ELSE
   IF item.annual THEN IF item.posting_date=baseline THEN opening=opening+dr-cr;END IF;CONTINUE; END IF;
   IF p_basis='receipt' THEN SELECT coalesce((array_agg(m[1]))[count(*)::integer],item.posting_date::text)::date INTO effective FROM regexp_matches(item.memo,'\[Receipt date: ([0-9]{4}-[0-9]{2}-[0-9]{2})\]','g') m; END IF;
   IF baseline IS NOT NULL AND item.posting_date<baseline THEN IF effective<baseline THEN CONTINUE;END IF;opening=opening-dr+cr;END IF;
   IF effective>p_to THEN CONTINUE; END IF;
   IF effective<p_from THEN opening=opening+dr-cr;CONTINUE;END IF;
  END IF;
  debit=debit+dr;credit=credit+cr;
  lines=lines||jsonb_build_array(jsonb_build_object('id',item.entry_no,'dbEntryId',item.entry_id,'date',effective,'postingDate',item.posting_date,'memo',item.memo,'generalMemo',item.general_memo,'currency',a.currency_code,'debit',dr/100,'credit',cr/100,'dr',dr,'cr',cr));
 END LOOP;
 SELECT coalesce(jsonb_agg(x ORDER BY x->>'date',x->>'id'),'[]') INTO lines FROM jsonb_array_elements(lines) x;
 result=jsonb_build_object('opening',opening,'debit',debit,'credit',credit,'closing',opening+debit-credit,'lines',lines,'dateBasis',p_basis,'session',p_session);
 SELECT coalesce(jsonb_agg(jsonb_build_array(x->>'date',x->>'postingDate',(x->>'dr')::numeric,(x->>'cr')::numeric) ORDER BY x->>'date',x->>'postingDate',(x->>'dr')::numeric,(x->>'cr')::numeric),'[]') INTO movements FROM jsonb_array_elements(lines) x;
 RETURN result||jsonb_build_object('fingerprint',md5(jsonb_build_array(p_account,p_from,p_to,p_basis,a.currency_code,opening,debit,credit,movements)::text));
END $function$
;
REVOKE ALL ON FUNCTION private.reconciliation_direct_three_levels(uuid,date,date,text,uuid) FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.account_ledger379(p_account uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog'
AS $function$
BEGIN
 IF auth.uid() IS NULL OR NOT coalesce(public.is_admin() AND public.active_account14228()
   AND public.accounting_workspace_allowed123() AND NOT public.password_change_required14257()
   AND public.can_action113('journal','view'),false) THEN RAISE EXCEPTION 'Administrator journal access required' USING ERRCODE='42501';END IF;
 RETURN (WITH RECURSIVE members AS (
 SELECT id,code,ARRAY[id] path FROM public.accounts WHERE id=p_account
 UNION ALL SELECT a.id,a.code,m.path||a.id FROM public.accounts a JOIN members m ON a.parent_code=m.code WHERE NOT a.id=ANY(m.path)
 ) SELECT coalesce(jsonb_agg(jsonb_build_object('date',coalesce(l.line_date,e.transaction_date),'id',e.entry_no,'dbEntryId',e.id,
   'accountId',l.account_id,'accountName',a.name,'memo',coalesce(nullif(l.description,''),e.memo),'currency',l.currency_code,'debit',l.debit,'credit',l.credit,
   'annualOpening',coalesce(e.reference LIKE 'ANNUAL-OPENING-%' OR e.memo='Opening Balances' OR e.memo LIKE 'Annual opening balances %',false))
   ORDER BY coalesce(l.line_date,e.transaction_date),e.created_at,e.id,l.line_no),'[]'::jsonb)
  FROM public.journal_lines l JOIN public.accounts a ON a.id=l.account_id JOIN public.journal_entries e ON e.id=l.journal_entry_id
  WHERE l.account_id IN (SELECT id FROM members) AND e.status='posted' AND e.voided_at IS NULL);
END $function$
;
REVOKE ALL ON FUNCTION public.account_ledger379(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.account_ledger379(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION private.reconciliation_snapshot305(p_account uuid,p_from date,p_to date,p_basis text,p_session uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SET search_path='' AS $$
DECLARE own jsonb; child record; part jsonb; lines jsonb; fingerprints jsonb='[]'; result jsonb;
opening numeric; debit numeric; credit numeric; changed boolean=false;
BEGIN
 own:=private.reconciliation_direct_three_levels(p_account,p_from,p_to,p_basis,p_session);
 opening:=(own->>'opening')::numeric;debit:=(own->>'debit')::numeric;credit:=(own->>'credit')::numeric;lines:=own->'lines';
 FOR child IN WITH RECURSIVE members AS (
  SELECT id,code,currency_code,ARRAY[id] path FROM public.accounts WHERE id=p_account
  UNION ALL SELECT a.id,a.code,a.currency_code,m.path||a.id FROM public.accounts a JOIN members m ON a.parent_code=m.code WHERE NOT a.id=ANY(m.path)
 ) SELECT m.id,m.currency_code FROM members m WHERE m.id<>p_account ORDER BY m.id
 LOOP
  IF child.currency_code IS DISTINCT FROM (SELECT currency_code FROM public.accounts WHERE id=p_account) THEN RAISE EXCEPTION 'Reconciliation subdivisions must share the parent currency.';END IF;
  part:=private.reconciliation_direct_three_levels(child.id,p_from,p_to,p_basis,p_session);
  -- Empty subdivisions do not invalidate earlier reconciliation certificates.
  IF (part->>'opening')::numeric<>0 OR (part->>'debit')::numeric<>0 OR (part->>'credit')::numeric<>0 OR jsonb_array_length(part->'lines')>0 THEN
   changed:=true;fingerprints:=fingerprints||jsonb_build_array(jsonb_build_array(child.id,part->>'fingerprint'));
   opening:=opening+(part->>'opening')::numeric;debit:=debit+(part->>'debit')::numeric;credit:=credit+(part->>'credit')::numeric;lines:=lines||(part->'lines');
  END IF;
 END LOOP;
 IF NOT changed THEN RETURN own;END IF;
 SELECT coalesce(jsonb_agg(value ORDER BY value->>'date',value->>'id'),'[]') INTO lines FROM jsonb_array_elements(lines);
 result:=own||jsonb_build_object('opening',opening,'debit',debit,'credit',credit,'closing',opening+debit-credit,'lines',lines,'includesSubdivisions',true);
 RETURN result||jsonb_build_object('fingerprint',md5(jsonb_build_array(own->>'fingerprint',fingerprints)::text));
END $$;
REVOKE ALL ON FUNCTION private.reconciliation_snapshot305(uuid,date,date,text,uuid) FROM PUBLIC,anon,authenticated;
COMMIT;
