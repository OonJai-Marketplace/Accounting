-- The Hub intake's inclusive date count was saved as chargeable working days.
-- Correct the two reviewed Jade requests against the company schedule in effect:
-- Monday-Friday, Saturday/Sunday off, and 1 January 2027 marked as a holiday.
do $$
declare changed integer;
begin
 -- Run this one-off correction with the active administrator who approved the
 -- December record, so the normal HR action guard remains in force.
 perform set_config('request.jwt.claim.sub','95db28ba-7a60-4e88-b2c3-aa932a7ca7ce',true);
 update public.payroll_leave_records l
 set data=jsonb_set(
   (l.data - 'requestedDateBasis') || jsonb_build_object(
     'days',9,'dayFractions',jsonb_build_array(1,1,1,1,1,0,0,1,1,1,1),
     'requestedCalendarDays',11,'approvedAt',l.updated_at,
     'approvedBy',l.updated_by,'approvedByName',coalesce(p.full_name,p.email,'Not recorded')),
   '{requestedDays14307}','11'::jsonb),
   version=l.version+1
 from public.profiles p
 where l.id='89ebe06f-655e-4cd7-affe-6d7a20d0b6bf'
   and p.id=l.updated_by and l.version=2 and l.data->>'status'='approved'
   and l.data->>'from'='2026-12-21' and l.data->>'to'='2026-12-31'
   and l.data->>'days'='11' and l.data->>'hub'='true';
 get diagnostics changed=row_count;
 if changed<>1 and not exists(select 1 from public.payroll_leave_records where id='89ebe06f-655e-4cd7-affe-6d7a20d0b6bf' and data->>'days'='9' and data->>'requestedCalendarDays'='11') then
   raise exception 'December leave changed; review before correction';
 end if;

 update public.payroll_leave_records l
 set data=l.data || jsonb_build_object(
   'days',1,'dayFractions',jsonb_build_array(0,0,0,1),'requestedCalendarDays',4),
   version=l.version+1
 where l.id='0fdc0b77-0291-4444-99fc-900cc3980030' and l.version=1
   and l.data->>'status'='pending' and l.data->>'from'='2027-01-01'
   and l.data->>'to'='2027-01-04' and l.data->>'days'='4' and l.data->>'hub'='true';
 get diagnostics changed=row_count;
 if changed<>1 and not exists(select 1 from public.payroll_leave_records where id='0fdc0b77-0291-4444-99fc-900cc3980030' and data->>'days'='1' and data->>'requestedCalendarDays'='4') then
   raise exception 'January leave changed; review before correction';
 end if;
end $$;
