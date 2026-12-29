create or replace function private.accounting_auto_wake() returns bigint language plpgsql security definer set search_path='' as $$
declare c private.accounting_auto_archive; request_id bigint;
begin
 -- A hard Edge runtime termination cannot execute its catch/finally handler.
 update private.accounting_auto_archive set attempts=attempts+1,last_error='Archive worker timed out; retry pending.',
 lock_id=null,lock_until=null,due_at=now()+make_interval(mins=>least(30,power(2,attempts)::int))
 where singleton and enabled and lock_id is not null and lock_until<now();
 select * into c from private.accounting_auto_archive where singleton and enabled and revision<>saved_revision and attempts<7 and due_at<=now() and (lock_until is null or lock_until<now());
 if not found then return null;end if;
 select net.http_post(url:='https://nhjsesfhapnjtwlxvirm.supabase.co/functions/v1/accounting-sheet-archive',headers:=jsonb_build_object('Content-Type','application/json','x-archive-key',c.secret::text),body:='{}'::jsonb,timeout_milliseconds:=120000) into request_id;
 return request_id;
end $$;
