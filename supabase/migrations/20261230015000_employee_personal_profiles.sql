-- Employee-maintained personal information is separate from salary, credentials and payroll snapshots.
create table employee_hr.personal_profiles (
 employee_id uuid primary key references public.payroll_employees(id) on delete restrict,
 data jsonb not null check(jsonb_typeof(data)='object' and octet_length(data::text)<=450000),
 revision bigint not null default 1,
 updated_at timestamptz not null default now()
);
alter table employee_hr.personal_profiles enable row level security;
revoke all on employee_hr.personal_profiles from public,anon,authenticated;
grant select,insert,update on employee_hr.personal_profiles to service_role;
grant update(expires_at) on employee_hr.sessions to service_role;

create function employee_hr.personal_profile_read(emp uuid) returns jsonb
language sql security invoker set search_path='' as $$
 select jsonb_build_object('revision',coalesce(p.revision,0),'updatedAt',p.updated_at,'data',
 jsonb_build_object('nameEnglish',coalesce(e.data->>'name',''),'nameLao','','birthday','','address',coalesce(e.data->>'address',''),
 'email',coalesce(e.data->>'profileEmail',''),'phone',coalesce(e.data->>'phone',''),'emergencyName',coalesce(e.data->>'emergencyContact',''),
 'emergencyPhone','','emergencyRelationship','','nationality','','bankName','','bankAccountName','','bankAccountNumber','','bankCurrency','',
 'photo',coalesce(e.data->>'photoData',''),'salaryQr','')||coalesce(p.data,'{}'::jsonb))
 from public.payroll_employees e left join employee_hr.personal_profiles p on p.employee_id=e.id where e.id=emp;
$$;
create function public.employee_hr_personal_profile(p_digest text,p_action text,p_data jsonb default '{}',p_revision bigint default 0) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare ident jsonb; emp uuid; prior bigint; k text; v jsonb; val text;
begin
 ident:=public.employee_hr_session('me',p_digest);
 if ident is null then return null; end if;
 emp:=(ident->>'id')::uuid;
 perform 1 from employee_hr.sessions where digest=p_digest and employee_id=emp and expires_at>clock_timestamp() for share;
 if not found then return null; end if;
 if p_action='read' then return employee_hr.personal_profile_read(emp); end if;
 if p_action<>'save' or jsonb_typeof(p_data) is distinct from 'object' or octet_length(p_data::text)>450000 then raise exception 'Invalid profile'; end if;
 for k,v in select key,value from jsonb_each(p_data) loop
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
 select revision into prior from employee_hr.personal_profiles where employee_id=emp;
 if coalesce(prior,0) is distinct from p_revision then raise exception 'Profile changed. Refresh before saving.'; end if;
 insert into employee_hr.personal_profiles as p(employee_id,data) values(emp,p_data)
 on conflict(employee_id) do update set data=p.data||excluded.data,revision=p.revision+1,updated_at=now();
 return employee_hr.personal_profile_read(emp);
end $$;
create function public.employee_hr_admin_profile(p_actor uuid,p_sid uuid,p_employee uuid) returns jsonb
language plpgsql security invoker set search_path='' as $$
begin
 perform employee_hr.require_admin(p_actor,p_sid);
 return employee_hr.personal_profile_read(p_employee);
end $$;
revoke all on function employee_hr.personal_profile_read(uuid),public.employee_hr_personal_profile(text,text,jsonb,bigint),public.employee_hr_admin_profile(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function employee_hr.personal_profile_read(uuid),public.employee_hr_personal_profile(text,text,jsonb,bigint),public.employee_hr_admin_profile(uuid,uuid,uuid) to service_role;
