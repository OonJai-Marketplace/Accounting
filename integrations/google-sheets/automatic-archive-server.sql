-- Pending-only automatic accounting archive. Separate from retired legacy jobs.
create table private.accounting_auto_archive (
 singleton boolean primary key default true check(singleton),
 secret uuid not null default gen_random_uuid(), enabled boolean not null default false,
 revision bigint not null default 1, saved_revision bigint not null default 0,
 work_revision bigint, cursor integer not null default 0, snapshot jsonb, operation uuid,
 captured_at timestamptz, lock_id uuid, lock_until timestamptz,
 attempts integer not null default 0, due_at timestamptz default now(),
 last_saved timestamptz, last_error text
);
alter table private.accounting_auto_archive enable row level security;
revoke all on private.accounting_auto_archive from public,anon,authenticated;
insert into private.accounting_auto_archive(singleton) values(true);
create function private.accounting_auto_sources() returns table(t text,s text,pk text)
language sql immutable set search_path='' as $$ values
('account_groups143180','public', 'id'),
('accounting_feature_samples','public', 'sample_key'),
('accounting_id_settings','public', 'id'),
('accounting_periods','public', 'id'),
('accounts','public', 'id'),
('approved_reports1443','public', 'journal_id'),
('audit_log','public', 'id'),
('audit_reviews136','public', 'id'),
('backup_audit113','public', 'id'),
('backup_registry113','public', 'table_name'),
('book_sessions136','public', 'id'),
('budget_settings14313','public', 'id'),
('budget_templates14313','public', 'id'),
('business_settings','public', 'id'),
('cashier_currency_counts','public', 'id'),
('cashier_shift_closes','public', 'id'),
('cashier_shift_tenders','public', 'id'),
('company_documents105','public', 'id'),
('currencies','public', 'code'),
('drive_draft_dispositions143160','public', 'sheet,draft'),
('employees','public', 'id'),
('entry_prefix_reservations','public', 'stem'),
('entry_submissions','public', 'id'),
('fund_adjustment_lines','public', 'id'),
('fund_adjustment_requests','public', 'id'),
('hope_messages183','public', 'id'),
('hope_reads183','public', 'message_id,app,actor'),
('hr_calendar_events14306','public', 'id'),
('hr_calendar_history14306','public', 'id'),
('hr_calendar_settings14306','public', 'id'),
('hr_inbox_audit143168','public', 'id'),
('hr_inbox143168','public', 'sheet,request_id'),
('journal_entries','public', 'id'),
('journal_lines','public', 'id'),
('journal_sources14253','public', 'journal_line_id,source_line_id'),
('legal_documents','public', 'id'),
('opening_state14234','public', 'id'),
('operation_receipts14228','public', 'actor_id,request_key'),
('operational_reports','public', 'id'),
('payroll_employees','public', 'id'),
('payroll_leave_records','public', 'id'),
('payroll_lines','public', 'id'),
('payroll_runs','public', 'id'),
('payroll_tax_settings','public', 'id'),
('period_findings','public', 'id'),
('presentation_settings113','public', 'area'),
('print_settings','public', 'id'),
('profiles','public', 'id'),
('record_deletions108','public', 'id'),
('recovery_audit113','public', 'id'),
('recurring_reminders','public', 'id'),
('recurring_transactions','public', 'id'),
('report_types14253','public', 'id'),
('review_routes14229','public', 'journal_id'),
('scanner_documents208','public', 'id'),
('scheduled_journal_occurrences','public', 'id'),
('scheduled_journals','public', 'id'),
('staff_entry_sequences','public', 'user_id'),
('staff_journal_lines','public', 'id'),
('staff_journals','public', 'id'),
('sub_accounts','public', 'id'),
('tax_sso_records','public', 'id'),
('todo_completions1443','public', 'id'),
('todo_starter_installs14335','public', 'owner_id'),
('transaction_template_lines','public', 'id'),
('transaction_templates','public', 'id'),
('upcoming_reminders14229','public', 'owner_id'),
('user_fund_assignments','public', 'id'),
('user_permissions','public', 'user_id'),
('user_print_preferences1434','public', 'owner_id'),
('voucher_sequences14299','public', 'year_no,kind'),
('voucher_settings14299','public', 'id'),
('voucher_versions14299','public', 'id'),
('vouchers14299','public', 'id'),
('workspace_actor_audit138','public', 'id'),
('workspace_notifications','public', 'id'),
('workspace_todos136','public', 'id'),
('year_closings136','public', 'year'),
('journal_fx_evidence288','public', 'entry_id'),
('reconciliation_versions306','private', 'record_id,saved_at'),
('budget_report_wording','public', 'report_id'),
('portable_leave328','private', 'run_id,employee_id,leave_date,leave_type'),
('journal_template_collections275','public', 'owner_id'),
('workspace_fund_revision379','public', 'owner_id'),
('payroll_corrections277','private', 'id'),
('journal_plans280','private', 'id'),
('journal_plan_occurrences280','private', 'plan_id,occurrence_no'),
('hub_leave_intake','public', 'id'),
('reconciliation_periods305','private', 'month'),
('reconciliation_settings305','private', 'singleton'),
('reconciliation_records305','private', 'record_id'),
('budget_payroll_amendments','private', 'id'),
('negative_fund_notices475','public', 'owner_id'),
('sub_account_reporting_links','public', 'sub_account_id'),
('budget_utilization_journals','private', 'report_id'),
('storage.objects','storage','id')
$$;
revoke all on function private.accounting_auto_sources() from public,anon,authenticated;
create function private.accounting_auto_snapshot() returns jsonb language plpgsql security definer set search_path='' as $$
declare stmt text; result jsonb;
begin
 select string_agg(format('select %L as name,coalesce(jsonb_agg(to_jsonb(x)::text order by to_jsonb(x)::text),''[]''::jsonb) as rows from %s x', t,
 case when t='storage.objects' then '(select id,bucket_id,name,created_at,updated_at,metadata->>''size'' as bytes from storage.objects)' else format('%I.%I',s,t) end),' union all ' order by t)
 into stmt from private.accounting_auto_sources();
 execute 'select jsonb_object_agg(name,rows) from ('||stmt||') q' into result;
 return result;
end $$;
revoke all on function private.accounting_auto_snapshot() from public,anon,authenticated;
create function private.accounting_auto_dirty() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if current_setting('app.accounting_auto_dirty',true) is distinct from 'yes' then
 perform set_config('app.accounting_auto_dirty','yes',true);
 update private.accounting_auto_archive set revision=revision+1,
 due_at=case when attempts>=7 or due_at is null then now()+interval '1 minute' else due_at end,
 attempts=case when attempts>=7 then 0 else attempts end where singleton;
 end if;
 return null;
end $$;
revoke all on function private.accounting_auto_dirty() from public,anon,authenticated;
do $$declare r record; begin
 for r in select * from private.accounting_auto_sources() loop
 execute format('create trigger accounting_auto_dirty after insert or update or delete or truncate on %I.%I for each statement execute function private.accounting_auto_dirty()',case when r.t='company_documents105' then 'company_document_store' else r.s end,case when r.t='storage.objects' then 'objects' else r.t end);
 end loop;
end $$;
create function public.accounting_auto_archive_claim(p_secret uuid,p_lock uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare c private.accounting_auto_archive; owner_id uuid; connection_sheet text; books jsonb; newop uuid;
begin
 select * into c from private.accounting_auto_archive where singleton for update;
 if c.secret is distinct from p_secret then raise exception 'Unauthorized' using errcode='42501';end if;
 if not c.enabled or c.revision=c.saved_revision or c.attempts>=7 or c.due_at>now() or c.lock_until>now() then return null;end if;
 select data->'googleSheets143129'->>'sheet' into connection_sheet from public.budget_settings14313 where id=true;
 select owner into owner_id from public.google_connections143150 where sheet=connection_sheet;
 if owner_id is null then raise exception 'Google connection missing';end if;
 newop:=coalesce(c.operation,gen_random_uuid());
 insert into private.manual_archive_lease as l(actor,operation,expires_at) values(owner_id,newop,now()+interval '10 minutes')
 on conflict(singleton) do update set actor=excluded.actor,operation=excluded.operation,expires_at=excluded.expires_at
 where l.expires_at<now() or l.operation=excluded.operation;
 if not found then return null;end if;
 if c.snapshot is null then
 update private.accounting_auto_archive set snapshot=private.accounting_auto_snapshot(),work_revision=revision,cursor=0,captured_at=now(),operation=newop where singleton returning * into c;
 end if;
 update private.accounting_auto_archive set lock_id=p_lock,lock_until=now()+interval '3 minutes' where singleton;
 select jsonb_agg(jsonb_build_object('id',workbook_id,'name',title,'year',accounting_year) order by (purpose='current') desc) into books from private.manual_archive_destinations;
 return jsonb_build_object('snapshot',c.snapshot,'revision',c.work_revision,'cursor',c.cursor,'captured_at',c.captured_at,'operation',c.operation,'connection_sheet',connection_sheet,'books',books);
end $$;
revoke all on function public.accounting_auto_archive_claim(uuid,uuid) from public,anon,authenticated;
grant execute on function public.accounting_auto_archive_claim(uuid,uuid) to service_role;
create function public.accounting_auto_archive_progress(p_lock uuid,p_cursor integer,p_done boolean,p_error text default null) returns boolean
language plpgsql security definer set search_path='' as $$
declare c private.accounting_auto_archive;
begin
 select * into c from private.accounting_auto_archive where singleton and lock_id=p_lock for update;
 if not found then return false;end if;
 if p_error is not null then
 delete from private.manual_archive_lease where operation=c.operation;
 update private.accounting_auto_archive set attempts=attempts+1,last_error=left(p_error,350),
 due_at=now()+make_interval(mins=>least(30,power(2,attempts)::int)),lock_id=null,lock_until=null,
 snapshot=null,operation=null,cursor=0,work_revision=null where singleton;
 elsif p_done then
 delete from private.manual_archive_lease where operation=c.operation;
 update private.accounting_auto_archive set saved_revision=work_revision,last_saved=now(),last_error=null,attempts=0,
 due_at=case when revision=work_revision then null else now()+interval '1 minute' end,
 lock_id=null,lock_until=null,snapshot=null,operation=null,cursor=0,work_revision=null where singleton;
 else
 update private.accounting_auto_archive set cursor=p_cursor,lock_id=null,lock_until=null,due_at=now(),last_error=null where singleton;
 end if;
 return true;
end $$;
revoke all on function public.accounting_auto_archive_progress(uuid,integer,boolean,text) from public,anon,authenticated;
grant execute on function public.accounting_auto_archive_progress(uuid,integer,boolean,text) to service_role;
create function public.accounting_auto_archive_status() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or public.is_admin() is distinct from true or public.active_account14228() is distinct from true or public.accounting_workspace_allowed123() is distinct from true then raise exception 'Administrator required' using errcode='42501';end if;
 return (select jsonb_build_object('enabled',enabled,'pending',revision<>saved_revision,'last_saved',last_saved,'last_error',last_error,'attempts',attempts,'processing',lock_until>now(),'cursor',cursor) from private.accounting_auto_archive where singleton);
end $$;
revoke all on function public.accounting_auto_archive_status() from public,anon;
grant execute on function public.accounting_auto_archive_status() to authenticated;
create function private.accounting_auto_wake() returns bigint language plpgsql security definer set search_path='' as $$
declare c private.accounting_auto_archive; request_id bigint;
begin
 select * into c from private.accounting_auto_archive where singleton and enabled and revision<>saved_revision and attempts<7 and due_at<=now() and (lock_until is null or lock_until<now());
 if not found then return null;end if;
 select net.http_post(url:='https://nhjsesfhapnjtwlxvirm.supabase.co/functions/v1/accounting-sheet-archive',headers:=jsonb_build_object('Content-Type','application/json','x-archive-key',c.secret::text),body:='{}'::jsonb,timeout_milliseconds:=120000) into request_id;
 return request_id;
end $$;
revoke all on function private.accounting_auto_wake() from public,anon,authenticated;
select cron.schedule('accounting-auto-archive-pending','* * * * *',$job$select private.accounting_auto_wake()$job$);

