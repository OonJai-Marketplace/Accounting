create or replace function private.accounting_auto_snapshot() returns jsonb language plpgsql security definer set search_path='' as $$
declare stmt text; result jsonb;
begin
 select string_agg(format('select %L as name,coalesce(jsonb_agg(to_jsonb(x)::text order by to_jsonb(x)::text),''[]''::jsonb) as rows from %s x', t,
 case when t='storage.objects' then '(select id,bucket_id,name,created_at,updated_at,metadata->>''size'' as bytes from storage.objects)' else format('%I.%I',s,t) end),' union all ' order by t)
 into stmt from private.accounting_auto_sources() where t in ('journal_entries','journal_lines','accounts','sub_accounts','profiles','staff_journals','staff_journal_lines','payroll_runs','payroll_employees','payroll_leave_records','accounting_id_settings','business_settings','operational_reports','hr_calendar_history14306','hr_calendar_events14306','hr_calendar_settings14306','tax_sso_records','fund_adjustment_requests','fund_adjustment_lines','entry_submissions','audit_log','year_closings136','accounting_periods','currencies','employees','payroll_lines','payroll_tax_settings','journal_fx_evidence288','journal_sources14253','reconciliation_records305','reconciliation_periods305','reconciliation_settings305','budget_report_wording','budget_utilization_journals','storage.objects');
 execute 'select jsonb_object_agg(name,rows) from ('||stmt||') q' into result;
 return result;
end $$;
-- Restrict wakeups to financial/filing data; leave historical technical exports intact.
create or replace function private.accounting_auto_dirty() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if (case when TG_TABLE_SCHEMA='storage' then 'storage.'||TG_TABLE_NAME else TG_TABLE_NAME end) not in ('journal_entries','journal_lines','accounts','sub_accounts','profiles','staff_journals','staff_journal_lines','payroll_runs','payroll_employees','payroll_leave_records','accounting_id_settings','business_settings','operational_reports','hr_calendar_history14306','hr_calendar_events14306','hr_calendar_settings14306','tax_sso_records','fund_adjustment_requests','fund_adjustment_lines','entry_submissions','audit_log','year_closings136','accounting_periods','currencies','employees','payroll_lines','payroll_tax_settings','journal_fx_evidence288','journal_sources14253','reconciliation_records305','reconciliation_periods305','reconciliation_settings305','budget_report_wording','budget_utilization_journals','storage.objects') then return null;end if;
 if current_setting('app.accounting_auto_dirty',true) is distinct from 'yes' then
 perform set_config('app.accounting_auto_dirty','yes',true);
 update private.accounting_auto_archive set revision=revision+1,
 due_at=case when attempts>=7 or due_at is null then now()+interval '2 minutes' else due_at end,
 attempts=case when attempts>=7 then 0 else attempts end where singleton;
 end if;
 return null;
end $$;
