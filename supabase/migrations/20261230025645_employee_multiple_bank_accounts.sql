-- Multiple employee-supplied payment accounts; preserve legacy single-account profiles.
alter table employee_hr.personal_profiles drop constraint personal_profiles_data_check;
alter table employee_hr.personal_profiles add constraint personal_profiles_data_check
 check(jsonb_typeof(data)='object' and octet_length(data::text)<=1400000);

create function employee_hr.profile_bank_accounts(d jsonb) returns jsonb
language sql immutable security invoker set search_path='' as $$
 select case when jsonb_typeof(d->'bankAccounts')='array' then d->'bankAccounts'
 when coalesce(d->>'bankName','')<>'' or coalesce(d->>'bankAccountName','')<>'' or
      coalesce(d->>'bankAccountNumber','')<>'' or coalesce(d->>'bankCurrency','')<>'' or coalesce(d->>'salaryQr','')<>''
 then jsonb_build_array(jsonb_build_object('bankName',coalesce(d->>'bankName',''),
 'bankAccountName',coalesce(d->>'bankAccountName',''),'bankAccountNumber',coalesce(d->>'bankAccountNumber',''),
 'bankCurrency',coalesce(d->>'bankCurrency',''),'salaryQr',coalesce(d->>'salaryQr','')))
 else '[]'::jsonb end
$$;
revoke all on function employee_hr.profile_bank_accounts(jsonb) from public,anon,authenticated;
grant execute on function employee_hr.profile_bank_accounts(jsonb) to service_role;

create or replace function employee_hr.personal_profile_read(emp uuid) returns jsonb
language sql security invoker set search_path='' as $$
 select jsonb_build_object('revision',coalesce(p.revision,0),'updatedAt',p.updated_at,'data',
 jsonb_build_object('nameEnglish',coalesce(e.data->>'name',''),'nameLao','','birthday','','address',coalesce(e.data->>'address',''),
 'email',coalesce(e.data->>'profileEmail',''),'phone',coalesce(e.data->>'phone',''),'emergencyName',coalesce(e.data->>'emergencyContact',''),
 'emergencyPhone','','emergencyRelationship','','nationality','','bankName','','bankAccountName','','bankAccountNumber','','bankCurrency','',
 'photo',coalesce(e.data->>'photoData',''),'salaryQr','')||coalesce(p.data,'{}'::jsonb)||jsonb_build_object('bankName','','bankAccountName','','bankAccountNumber','','bankCurrency','','salaryQr','')||coalesce(a.accounts->0,'{}'::jsonb)||jsonb_build_object('bankAccounts',a.accounts))
 from public.payroll_employees e left join employee_hr.personal_profiles p on p.employee_id=e.id cross join lateral (select employee_hr.profile_bank_accounts(coalesce(p.data,'{}'::jsonb)) as accounts) a where e.id=emp;
$$;
create or replace function public.employee_hr_personal_profile(p_digest text,p_action text,p_data jsonb default '{}',p_revision bigint default 0) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare ident jsonb; emp uuid; prior bigint; k text; v jsonb; val text; prior_data jsonb; accounts jsonb; account jsonb; first_account jsonb; legacy_patch jsonb; merged jsonb;
begin
 ident:=public.employee_hr_session('me',p_digest);
 if ident is null then return null; end if;
 emp:=(ident->>'id')::uuid;
 perform 1 from employee_hr.sessions where digest=p_digest and employee_id=emp and expires_at>clock_timestamp() for share;
 if not found then return null; end if;
 if p_action='read' then return employee_hr.personal_profile_read(emp); end if;
 if p_action<>'save' or jsonb_typeof(p_data) is distinct from 'object' or octet_length(p_data::text)>1400000 then raise exception 'Invalid profile'; end if;
 for k,v in select key,value from jsonb_each(p_data) loop
   if k='bankAccounts' then
     if jsonb_typeof(v)<>'array' then raise exception 'Invalid bank accounts'; end if;
     if jsonb_array_length(v)>5 then raise exception 'Up to five bank accounts are supported'; end if;
     for account in select value from jsonb_array_elements(v) loop
       if jsonb_typeof(account)<>'object' then raise exception 'Invalid bank account'; end if;
       if (account-array['bankName','bankAccountName','bankAccountNumber','bankCurrency','salaryQr'])<>'{}'::jsonb then raise exception 'Invalid bank account field'; end if;
       if exists(select 1 from jsonb_each(account) e where jsonb_typeof(e.value)<>'string' or
           (e.key<>'salaryQr' and length(e.value#>>'{}')>254) or
           (e.key='salaryQr' and (length(e.value#>>'{}')>210000 or
            (e.value#>>'{}'<>'' and e.value#>>'{}' !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$'))))
       then raise exception 'Invalid bank account details'; end if;
     end loop;
     continue;
   end if;
   if jsonb_typeof(v)<>'string' then raise exception 'Invalid profile field'; end if;
   val:=v#>>'{}';
   if k in ('photo','salaryQr') then
     if length(val)>210000 or (val<>'' and val !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$') then raise exception 'Invalid image'; end if;
   elsif k not in ('nameEnglish','nameLao','birthday','address','email','phone','emergencyName','emergencyPhone','emergencyRelationship','nationality','bankName','bankAccountName','bankAccountNumber','bankCurrency') or length(val)>(case when k='address' then 1200 else 254 end) then raise exception 'Invalid profile field'; end if;
 end loop;
 if coalesce(btrim(p_data->>'nameEnglish'),'')='' then raise exception 'Enter full English name'; end if;
 if coalesce(p_data->>'birthday','')<>'' and (p_data->>'birthday' !~ '^\d{4}-\d{2}-\d{2}$' or (p_data->>'birthday')::date> (now() at time zone 'Asia/Vientiane')::date or (p_data->>'birthday')::date<'1900-01-01') then raise exception 'Invalid date of birth'; end if;
 if coalesce(p_data->>'email','')<>'' and p_data->>'email' !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'Invalid email'; end if;
 perform pg_advisory_xact_lock(hashtextextended('employee_profile:'||emp::text,0));
 select revision,data into prior,prior_data from employee_hr.personal_profiles where employee_id=emp;
 if coalesce(prior,0) is distinct from p_revision then raise exception 'Profile changed. Refresh before saving.'; end if;
 accounts:=employee_hr.profile_bank_accounts(coalesce(prior_data,'{}'::jsonb));
 if p_data?'bankAccounts' then
   accounts:=p_data->'bankAccounts';
 else
   -- A cached older client can edit only the first account; retain every additional account.
   select coalesce(jsonb_object_agg(key,value),'{}'::jsonb) into legacy_patch
   from jsonb_each(p_data) where key in ('bankName','bankAccountName','bankAccountNumber','bankCurrency','salaryQr');
   if legacy_patch<>'{}'::jsonb then
     first_account:=coalesce(accounts->0,'{}'::jsonb)||legacy_patch;
     accounts:=jsonb_build_array(first_account)||(accounts-0);
   end if;
 end if;
 select coalesce(jsonb_agg(value order by ord),'[]'::jsonb) into accounts
 from jsonb_array_elements(accounts) with ordinality a(value,ord)
 where exists(select 1 from jsonb_each(a.value) e where coalesce(btrim(e.value#>>'{}'),'')<>'');
 merged:=(coalesce(prior_data,'{}'::jsonb)||p_data)-array['bankName','bankAccountName','bankAccountNumber','bankCurrency','salaryQr','bankAccounts'];
 merged:=merged||jsonb_build_object('bankAccounts',accounts);
 insert into employee_hr.personal_profiles as p(employee_id,data) values(emp,merged)
 on conflict(employee_id) do update set data=excluded.data,revision=p.revision+1,updated_at=now();
 return employee_hr.personal_profile_read(emp);
end $$;
