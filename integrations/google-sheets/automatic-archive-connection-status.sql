create or replace function public.accounting_auto_archive_status() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare conn record;
begin
 if auth.uid() is null or public.is_admin() is distinct from true or public.active_account14228() is distinct from true or public.accounting_workspace_allowed123() is distinct from true then raise exception 'Administrator required' using errcode='42501';end if;
 select g.email,g.expires_at,g.refresh_token is not null as authorized into conn from public.google_connections143150 g join public.budget_settings14313 b on b.data->'googleSheets143129'->>'sheet'=g.sheet where b.id=true;
 return (select jsonb_build_object('enabled',enabled,'pending',revision<>saved_revision,'last_saved',last_saved,'last_error',last_error,'attempts',attempts,'processing',coalesce(lock_until>now(),false),'cursor',cursor,'google_email',conn.email,'authorized',coalesce(conn.authorized,false),'google_token_current',coalesce(conn.expires_at>now(),false)) from private.accounting_auto_archive where singleton);
end $$;
