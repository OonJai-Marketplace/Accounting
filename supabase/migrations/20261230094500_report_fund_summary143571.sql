-- Report-only calculation: posted ledger plus the current report's unlinked
-- movements. No journals, source entries, or historic snapshots are modified.
CREATE OR REPLACE FUNCTION public.report_fund_summary143571(p_journal uuid,p_owner uuid,p_period date)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO 'public','pg_temp'
AS $$
WITH funds AS (
 SELECT a.id,a.name,a.currency_code,a.code
 FROM public.accounts a
 WHERE a.id IN (SELECT s.fund_account_id FROM public.staff_journal_lines s WHERE s.staff_journal_id=p_journal)
 OR a.id::text IN (SELECT jsonb_array_elements_text(coalesce(to_jsonb(up)->'assigned_fund_account_ids','[]'::jsonb)) FROM public.user_permissions up WHERE up.user_id=p_owner)
), ledger AS (
 SELECT l.account_id,
 sum(l.debit-l.credit) FILTER(WHERE coalesce(l.line_date,e.transaction_date)<p_period) opening,
 sum(l.debit) FILTER(WHERE coalesce(l.line_date,e.transaction_date)>=p_period) received,
 sum(l.credit) FILTER(WHERE coalesce(l.line_date,e.transaction_date)>=p_period) used
 FROM public.journal_lines l JOIN public.journal_entries e ON e.id=l.journal_entry_id
 JOIN funds f ON f.id=l.account_id
 WHERE e.status::text='posted' AND coalesce(l.line_date,e.transaction_date)>=date_trunc('year',p_period)::date
 AND coalesce(l.line_date,e.transaction_date)<(p_period+interval '1 month')::date
 GROUP BY l.account_id
), pending AS (
 SELECT s.fund_account_id,
 sum(s.amount) FILTER(WHERE s.direction='in' AND counterpart.account_type<>'ASSET') received,
 sum(s.amount) FILTER(WHERE s.direction='out') used
 FROM public.staff_journal_lines s
 JOIN public.staff_journals j ON j.id=s.staff_journal_id AND j.owner_id=p_owner
 JOIN public.accounts counterpart ON counterpart.id=s.account_id
 WHERE s.staff_journal_id=p_journal AND s.journal_entry_id IS NULL
 AND s.transaction_date>=p_period AND s.transaction_date<(p_period+interval '1 month')::date
 GROUP BY s.fund_account_id
), totals AS (
 SELECT f.id account_id,f.name,f.code,f.currency_code currency,
 coalesce(l.opening,0) opening,coalesce(l.received,0)+coalesce(p.received,0) received,
 coalesce(l.used,0)+coalesce(p.used,0) used,0::numeric handover
 FROM funds f LEFT JOIN ledger l ON l.account_id=f.id LEFT JOIN pending p ON p.fund_account_id=f.id
)
SELECT coalesce(jsonb_agg((to_jsonb(t)-'code')||jsonb_build_object('closing',opening+received-used-handover) ORDER BY code),'[]'::jsonb)
FROM totals t;
$$;
REVOKE ALL ON FUNCTION public.report_fund_summary143571(uuid,uuid,date) FROM PUBLIC,anon,authenticated,service_role;

CREATE OR REPLACE FUNCTION public.staff_report1434(p_journal uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare j public.staff_journals%rowtype; actor_permissions jsonb; owner_permissions jsonb;
 source_lines jsonb; posted_entries jsonb; account_rows jsonb; user_data jsonb;
 linked uuid[]; permitted boolean; reviewer boolean;
begin
 IF NOT public.journal_visible14229(p_journal) THEN RAISE EXCEPTION 'Report access denied';END IF;
 if auth.uid() is null or not exists(select 1 from public.profiles where id=auth.uid() and status='active') then raise exception 'Active sign-in required'; end if;
 select * into j from public.staff_journals where id=p_journal;
 if not found then raise exception 'Saved report not found'; end if;
 if exists(select 1 from public.approved_reports1443 where journal_id=p_journal) then return public.approved_report1443(p_journal); end if;
 select to_jsonb(p) into actor_permissions from public.user_permissions p where user_id=auth.uid();
 select to_jsonb(p) into owner_permissions from public.user_permissions p where user_id=j.owner_id;
 permitted:=public.report_access1443(j.owner_id);
 reviewer:=coalesce(actor_permissions->'module_actions113'->'user-entry-review','[]'::jsonb) @> '["view","export"]'::jsonb
  and owner_permissions->>'manager_id'=auth.uid()::text;
 if not public.is_admin() then
  if not coalesce(permitted,false) or not ((j.owner_id=auth.uid() and coalesce(actor_permissions->'module_actions113'->'sub-users-workspace','[]'::jsonb) @> '["view"]'::jsonb) or coalesce(reviewer,false)) then raise exception 'Report print permission required'; end if;
  if j.status::text not in ('approved','posted','reviewed','approved_posted') then raise exception 'Only approved reports can be printed'; end if;
 end if;
 select coalesce(jsonb_agg(to_jsonb(l) order by l.transaction_date,l.line_no),'[]'::jsonb),
  coalesce(array_agg(distinct l.journal_entry_id) filter(where l.journal_entry_id is not null),array[]::uuid[])
 into source_lines,linked from public.staff_journal_lines l where staff_journal_id=j.id;
 select coalesce(jsonb_agg(to_jsonb(e)||jsonb_build_object('lines',
  (select coalesce(jsonb_agg(to_jsonb(l) order by l.id),'[]'::jsonb) from public.journal_lines l where l.journal_entry_id=e.id))),'[]'::jsonb)
 into posted_entries from public.journal_entries e where e.id=any(linked) and e.status::text='posted';
 if jsonb_array_length(posted_entries)<>cardinality(linked) then raise exception 'A linked journal is missing or no longer posted. Review this report before printing'; end if;
 with recursive report_account_ids(id) as (
  select a.id from public.accounts a where a.id in (
   select account_id from public.staff_journal_lines where staff_journal_id=j.id
   union select fund_account_id from public.staff_journal_lines where staff_journal_id=j.id
   union select account_id from public.journal_lines where journal_entry_id=any(linked)
  )
  union
  select parent.id from public.accounts parent join public.accounts child
   on parent.code=to_jsonb(child)->>'parent_code'
  join report_account_ids selected on selected.id=child.id
 )
 select coalesce(jsonb_agg(jsonb_build_object('id',a.id,'code',a.code,'name',a.name,
  'currency_code',a.currency_code,'account_type',a.account_type,'parent_code',to_jsonb(a)->>'parent_code')),'[]'::jsonb)
 into account_rows from public.accounts a join report_account_ids selected on selected.id=a.id;
 select jsonb_build_object('id',p.id,'full_name',p.full_name,'email',p.email,'role',p.role,'job_title',owner_permissions->>'job_title') into user_data
 from public.profiles p where p.id=j.owner_id;
 return jsonb_build_object('journal',to_jsonb(j)||jsonb_build_object('lines',source_lines),
  'user',user_data,'accounts',account_rows,'posted',posted_entries,
  'fund_snapshot14254',public.report_fund_summary143571(j.id,j.owner_id,j.period_start),
  'fund_snapshot_at14254',now(),'fund_snapshot_combined143571',true);
end $function$;

CREATE OR REPLACE FUNCTION public.capture_report_funds14254()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_temp'
AS $$
DECLARE period date;
BEGIN
 period := (NEW.snapshot->'journal'->>'period_start')::date;
 IF period IS NULL THEN RAISE EXCEPTION 'Report period is required'; END IF;
 NEW.snapshot := NEW.snapshot || jsonb_build_object(
 'fund_snapshot14254',public.report_fund_summary143571(NEW.journal_id,NEW.owner_id,period),
 'fund_snapshot_at14254',now(),'fund_snapshot_combined143571',true);
 RETURN NEW;
END $$;

