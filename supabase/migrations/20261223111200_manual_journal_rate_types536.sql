-- Store explicit classifications with the same atomic manual journal receipt.
-- Older clients omit this metadata: do not reinterpret older rates or journals.
create function private.manual_journal_rate_types536() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
declare item record; line record; header public.journal_entries; kinds jsonb; kind text;
begin
 if jsonb_typeof(new.payload) is distinct from 'array' then return new; end if;
 for item in select value as entry, ordinality as ordinal from jsonb_array_elements(new.payload) with ordinality loop
   if not exists(select 1 from jsonb_array_elements(item.entry->'p_lines') l where l ? 'fx_rate_kind') then continue; end if;
   select * into strict header from public.journal_entries where id=(new.result->(item.ordinal::integer-1)->>'entry_id')::uuid;
   if header.status::text <> 'posted' or header.posted_by is distinct from new.actor_id then raise exception 'Rate evidence requires the matching posted journal'; end if;
   kinds:='{}'::jsonb;
   for line in select value as data, ordinality as ordinal from jsonb_array_elements(item.entry->'p_lines') with ordinality loop
     kind:=line.data->>'fx_rate_kind';
     if kind is null or line.data->>'currency_code'='LAK' then continue; end if;
     if kind not in ('actual','valuation','book') then raise exception 'Invalid journal rate type'; end if;
     if not exists(select 1 from public.journal_lines l where l.journal_entry_id=header.id and l.line_no=line.ordinal and l.currency_code=line.data->>'currency_code' and l.account_id::text=line.data->>'account_id') then raise exception 'Rate evidence does not match the posted line'; end if;
     if kind='book' and not exists(select 1 from public.journal_lines l where l.journal_entry_id=header.id and l.line_no=line.ordinal and l.book_rate_lak>0 and l.fx_rate_lak=l.book_rate_lak) then raise exception 'Book rate evidence must match the carrying rate'; end if;
     kinds:=kinds||jsonb_build_object(line.ordinal::text,kind);
   end loop;
   if kinds<>'{}'::jsonb then
     insert into public.journal_fx_evidence288(entry_id,entry_updated_at,display_memo,line_kinds)
       values(header.id,header.updated_at,header.memo,kinds);
   end if;
 end loop;
 return new;
end $$;
revoke all on function private.manual_journal_rate_types536() from public,anon,authenticated,service_role;
create trigger manual_journal_rate_types536 after insert on public.operation_receipts14228
 for each row when (new.operation='journal') execute function private.manual_journal_rate_types536();
