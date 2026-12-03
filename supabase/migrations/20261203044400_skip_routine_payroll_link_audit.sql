-- Keep routine payroll link snapshots out of audit classification and startup reads.
CREATE OR REPLACE FUNCTION public.audit_classify469(p_action text,p_table text,p_old jsonb,p_new jsonb,p_reason text,p_closed boolean)
RETURNS text LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog,public AS $$
DECLARE a text:=upper(coalesce(p_action,''));t text:=lower(coalesce(p_table,'')); account_pattern text:='^(account_id|accountId|account_code|accountCode|sub_account_id|fund_account_id|currency_code|currency)$'; money_pattern text:='^(debit|credit|amount|base_debit|base_credit|total|balance|salary|gross|net|tax|pit|sso|deduction|withholding|paid|price|wage|bonus|allowance|fx_rate_lak|book_rate_lak)$';
BEGIN
 IF a='AUDIT_LOG_CLEARED' THEN RETURN 'O9';END IF;
 -- Payroll journal linking is a routine event; historical snapshots can contain entire payroll runs.
 IF a='LINK_PAYROLL' THEN RETURN NULL;END IF;
 IF t !~ '(journal|ledger|payroll|salary|cash|reconcil|amort|recurr|schedul|fund|opening|voucher|entry|submission|period|transaction|account|balance|receipt|financial|book_session)' THEN RETURN NULL;END IF;
 IF a ~ '(DELETE|PURGE|REMOVE|VOID|REVERSE)' OR p_old->>'status'='posted' AND p_new->>'status'='voided' THEN
  RETURN CASE WHEN coalesce(p_closed,false) THEN CASE WHEN a~'(VOID|REVERSE)' THEN 'R5' WHEN a~'(BULK|PERIOD|MONTH|YEAR|QUARTER)' THEN 'R4' ELSE 'R1' END ELSE 'O4' END;
 END IF;
 -- Reopening/closing is administrative; the resulting financial edits have separate before/after logs.
 IF t~'(accounting_period|book_session|year_closing|closing)' AND (a~'(REOPEN|CLOSE|LOCK)' OR p_old IS NULL) THEN RETURN 'O3';END IF;
 -- Routine new postings remain excluded; edits keep their before/after snapshots.
 IF a IN ('INSERT','POST','CREATE') AND p_old IS NULL THEN RETURN NULL;END IF;
 IF public.audit_fields469(p_old,money_pattern) IS DISTINCT FROM public.audit_fields469(p_new,money_pattern) THEN RETURN CASE WHEN coalesce(p_closed,false) THEN 'R2' ELSE 'O1' END;END IF;
 IF public.audit_fields469(p_old,account_pattern) IS DISTINCT FROM public.audit_fields469(p_new,account_pattern) OR public.audit_fields469(p_old,money_pattern||'|'||account_pattern) IS DISTINCT FROM public.audit_fields469(p_new,money_pattern||'|'||account_pattern) THEN RETURN CASE WHEN coalesce(p_closed,false) THEN 'R8' ELSE 'O5' END;END IF;
 IF (coalesce(p_old,'{}')-ARRAY['updated_at','updated_by','created_at']) IS DISTINCT FROM (coalesce(p_new,'{}')-ARRAY['updated_at','updated_by','created_at']) OR a~'(REOPEN|REASON|MEMO|DESCRIPTION)' THEN RETURN 'O3';END IF;
 RETURN NULL;
END $$;
