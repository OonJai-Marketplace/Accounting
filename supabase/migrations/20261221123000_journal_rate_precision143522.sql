-- Compare journal revisions at the precision actually stored by journal_lines.
-- This accepts an existing device edit whose expected BR had extra calculated
-- digits before the original post was rounded to numeric(24,10). It does not
-- change any posted journal or accept a genuinely different stored rate.
CREATE OR REPLACE FUNCTION public.journal_shape14385(p_date date,p_memo text,p_lines jsonb)
RETURNS jsonb LANGUAGE sql IMMUTABLE SET search_path=public,pg_temp AS $$
 SELECT jsonb_build_object('date',p_date,'memo',trim(coalesce(p_memo,'')),'lines',coalesce(jsonb_agg(jsonb_build_object(
 'account_id',l->>'account_id','description',coalesce(nullif(l->>'description',''),trim(p_memo)),
 'currency_code',l->>'currency_code','debit',coalesce((l->>'debit')::numeric,0),'credit',coalesce((l->>'credit')::numeric,0),
 'fx_rate_lak',CASE WHEN l->>'currency_code'='LAK' THEN 1 ELSE round(nullif(l->>'fx_rate_lak','')::numeric,10) END,
 'book_rate_lak',round(nullif(l->>'book_rate_lak','')::numeric,10)) ORDER BY n),'[]'::jsonb))
 FROM jsonb_array_elements(p_lines) WITH ORDINALITY AS items(l,n);
$$;
REVOKE ALL ON FUNCTION public.journal_shape14385(date,text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.journal_shape14385(date,text,jsonb) TO authenticated;
