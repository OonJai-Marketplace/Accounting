-- Distance between a captured attendance position and its configured worksite.
CREATE OR REPLACE FUNCTION employee_hr.clock_distance_metres(
  latitude double precision, longitude double precision,
  site_latitude double precision, site_longitude double precision
) RETURNS double precision
LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE SET search_path='' AS $$
  SELECT 12742017.6 * asin(sqrt(least(1.0,
    sin(radians(latitude-site_latitude)/2)^2 +
    cos(radians(latitude))*cos(radians(site_latitude))*
    sin(radians(longitude-site_longitude)/2)^2
  )))
$$;
REVOKE ALL ON FUNCTION employee_hr.clock_distance_metres(double precision,double precision,double precision,double precision) FROM PUBLIC;

ALTER TABLE employee_hr.clock_events
 ALTER image_path DROP NOT NULL, ALTER image_format DROP NOT NULL, ALTER size_bytes DROP NOT NULL,
 ALTER width DROP NOT NULL, ALTER height DROP NOT NULL, ALTER latitude DROP NOT NULL,
 ALTER longitude DROP NOT NULL, ALTER accuracy_metres DROP NOT NULL, ALTER acquired_at DROP NOT NULL,
 ADD COLUMN effective_at timestamptz;
CREATE TABLE employee_hr.clock_requests(
 id uuid PRIMARY KEY, employee_id uuid NOT NULL REFERENCES public.payroll_employees,
 name text NOT NULL, work_date date NOT NULL, submitted_at timestamptz NOT NULL,
 requested_at timestamptz, reason text, latitude float8, longitude float8, accuracy float8, distance float8,
 status text NOT NULL CHECK(status IN ('pending','approved','declined')),
 reviewed_by uuid, reviewed_at timestamptz);
ALTER TABLE employee_hr.clock_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON employee_hr.clock_requests FROM PUBLIC,anon,authenticated;

CREATE FUNCTION employee_hr.accept_clock_request(r employee_hr.clock_requests) RETURNS void
LANGUAGE plpgsql SET search_path='' AS $$
DECLARE existing employee_hr.clock_events;
BEGIN
 SELECT * INTO existing FROM employee_hr.clock_events WHERE employee_id=r.employee_id AND work_date=r.work_date AND kind='clock-in' FOR UPDATE;
 IF FOUND THEN
  IF r.requested_at IS NULL THEN RAISE EXCEPTION 'Already clocked in'; END IF;
  IF EXISTS(SELECT FROM employee_hr.clock_events WHERE clock_in_id=existing.event_id AND official_at<r.requested_at) THEN RAISE EXCEPTION 'Requested time follows clock-out'; END IF;
  UPDATE employee_hr.clock_events SET effective_at=r.requested_at WHERE event_id=existing.event_id;
 ELSE
  INSERT INTO employee_hr.clock_events(event_id,submission,employee_id,submitted_name,work_date,kind,official_at,effective_at,latitude,longitude,accuracy_metres,acquired_at,expires_at,image_status,location_status)
  VALUES(r.id,r.id,r.employee_id,r.name,r.work_date,'clock-in',r.submitted_at,r.requested_at,r.latitude,r.longitude,r.accuracy,CASE WHEN r.latitude IS NOT NULL THEN r.submitted_at END,r.submitted_at+interval '1 year','not required',CASE WHEN r.latitude IS NULL THEN 'missed punch' ELSE 'available' END);
 END IF;
END $$;
REVOKE ALL ON FUNCTION employee_hr.accept_clock_request(employee_hr.clock_requests) FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.hr_location_clock(p_digest text,p_data jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE ident jsonb:=public.employee_hr_session('me',p_digest); emp uuid:=(ident->>'id')::uuid;
 r employee_hr.clock_requests; stamp timestamptz:=clock_timestamp(); d date:=(stamp AT TIME ZONE 'Asia/Vientiane')::date;
BEGIN
 IF emp IS NULL THEN RETURN NULL; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(emp::text,3));
 SELECT * INTO r FROM employee_hr.clock_requests WHERE id=(p_data->>'submission')::uuid AND employee_id=emp;
 IF NOT FOUND THEN
  r.id:=(p_data->>'submission')::uuid;r.employee_id:=emp;r.name:=coalesce(ident->>'name',ident->>'code','');r.submitted_at:=stamp;r.work_date:=d;
  IF p_data->>'kind'='correction' THEN
   r.requested_at:=(p_data->>'requested')::timestamptz;r.reason:=trim(p_data->>'reason');
   IF r.requested_at IS NULL OR NOT isfinite(r.requested_at) OR r.requested_at>stamp OR coalesce(length(r.reason),0) NOT BETWEEN 1 AND 500 THEN RAISE EXCEPTION 'Invalid time correction'; END IF;
   r.work_date:=(r.requested_at AT TIME ZONE 'Asia/Vientiane')::date;r.status:='pending';
  ELSIF p_data->>'kind'='clock-in' THEN
   r.latitude:=(p_data->>'lat')::float8;r.longitude:=(p_data->>'lon')::float8;r.accuracy:=(p_data->>'accuracy')::float8;
   IF r.latitude IS NULL OR r.longitude IS NULL OR r.accuracy IS NULL OR r.latitude NOT BETWEEN -90 AND 90 OR r.longitude NOT BETWEEN -180 AND 180 OR r.accuracy NOT BETWEEN 0 AND 1e8 THEN RAISE EXCEPTION 'Location required'; END IF;
   IF EXISTS(SELECT FROM employee_hr.clock_events WHERE employee_id=emp AND work_date=d AND kind='clock-in') THEN RAISE EXCEPTION 'Already clocked in'; END IF;
   r.distance:=employee_hr.clock_distance_metres(r.latitude,r.longitude,17.965259,102.624168);
   r.status:=CASE WHEN r.distance<=500 THEN 'approved' ELSE 'pending' END;
  ELSE RAISE EXCEPTION 'Invalid clock operation'; END IF;
  IF EXISTS(SELECT FROM employee_hr.clock_requests q WHERE q.employee_id=emp AND q.work_date=r.work_date AND q.status='pending' AND (q.requested_at IS NULL)=(r.requested_at IS NULL)) THEN RAISE EXCEPTION 'A request is already pending'; END IF;
  INSERT INTO employee_hr.clock_requests SELECT r.*;
  IF r.status='approved' THEN PERFORM employee_hr.accept_clock_request(r); END IF;
 END IF;
 RETURN jsonb_build_object('status',r.status,'submitted',r.submitted_at,'distance',r.distance);
END $$;
REVOKE ALL ON FUNCTION public.hr_location_clock(text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.hr_location_clock(text,jsonb) TO service_role;

CREATE FUNCTION public.hr_review_clock(p_id uuid,p_approve boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r employee_hr.clock_requests;
BEGIN
 PERFORM employee_hr.require_admin(auth.uid(),(auth.jwt()->>'session_id')::uuid);
 IF public.accounting_workspace_allowed123() IS NOT TRUE OR public.password_change_required14257() IS NOT FALSE OR p_approve IS NULL THEN RAISE insufficient_privilege; END IF;
 SELECT * INTO STRICT r FROM employee_hr.clock_requests WHERE id=p_id;
 PERFORM pg_advisory_xact_lock(hashtextextended(r.employee_id::text,3));
 SELECT * INTO STRICT r FROM employee_hr.clock_requests WHERE id=p_id FOR UPDATE;
 IF r.status<>'pending' THEN RAISE EXCEPTION 'Request already reviewed'; END IF;
 IF p_approve THEN PERFORM employee_hr.accept_clock_request(r); END IF;
 UPDATE employee_hr.clock_requests SET status=CASE WHEN p_approve THEN 'approved' ELSE 'declined' END,reviewed_by=auth.uid(),reviewed_at=clock_timestamp() WHERE id=p_id;
END $$;
REVOKE ALL ON FUNCTION public.hr_review_clock(uuid,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.hr_review_clock(uuid,boolean) TO authenticated;
create or replace function employee_hr.clock_days(emp uuid, first_day date,last_day date)
returns table(info jsonb) language sql stable set search_path='' as $$
 select jsonb_build_object('employeeId',a.employee_id,'date',a.work_date,'clockIn',coalesce(a.effective_at,a.official_at),'originalClockIn',a.official_at,'clockOut',b.official_at,
   'status',case when b.event_id is not null then 'Clocked out' when a.work_date=(statement_timestamp() at time zone 'Asia/Vientiane')::date
     then 'Currently clocked in' else 'Incomplete attendance' end,
   'durationSeconds',floor(extract(epoch from b.official_at-coalesce(a.effective_at,a.official_at)))::int)
 from employee_hr.clock_events a left join employee_hr.clock_events b on b.clock_in_id=a.event_id
 where a.kind='clock-in' and (emp is null or a.employee_id=emp) and a.work_date between first_day and last_day
 order by a.work_date desc,a.employee_id
$$;

CREATE OR REPLACE FUNCTION public.hr_clock_registers(p_month date) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 PERFORM employee_hr.require_admin(auth.uid(),(auth.jwt()->>'session_id')::uuid);
 IF public.accounting_workspace_allowed123() IS NOT TRUE OR public.password_change_required14257() IS NOT FALSE THEN RAISE insufficient_privilege; END IF;
 RETURN (SELECT coalesce(jsonb_agg(info||jsonb_build_object(
   'name',p.data->>'name','latitude',e.latitude,'longitude',e.longitude,'accuracyMetres',e.accuracy_metres,
   'distanceMetres',employee_hr.clock_distance_metres(e.latitude,e.longitude,17.965259,102.624168))
   ORDER BY info->>'date' DESC,p.data->>'name'),'[]')
   FROM employee_hr.clock_days(null,date_trunc('month',p_month)::date,(date_trunc('month',p_month)+interval '1 month - 1 day')::date)
   JOIN public.payroll_employees p ON p.id=(info->>'employeeId')::uuid
   JOIN employee_hr.clock_events e ON e.employee_id=p.id AND e.work_date=(info->>'date')::date AND e.kind='clock-in') || (SELECT coalesce(jsonb_agg(jsonb_build_object(
   'name',q.name,'date',q.work_date,'clockIn',q.submitted_at,'reviewStatus',q.status,'requestId',q.id,
   'requested',q.requested_at,'reason',q.reason,'distanceMetres',q.distance,'latitude',q.latitude,
   'longitude',q.longitude,'accuracyMetres',q.accuracy) ORDER BY q.submitted_at),'[]'::jsonb)
   FROM employee_hr.clock_requests q WHERE q.work_date>=date_trunc('month',p_month)::date AND q.work_date<(date_trunc('month',p_month)+interval '1 month')::date AND (q.status<>'approved' OR q.requested_at IS NOT NULL));
END $$;


-- Retire legacy photo-based clock-ins; the existing photo clock-out still works.
CREATE FUNCTION employee_hr.require_location_clock_in() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NEW.kind='clock-in' AND NEW.image_path IS NOT NULL THEN RAISE EXCEPTION 'Open the updated Hub to clock in with location'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER hr_location_clock_in BEFORE INSERT ON employee_hr.clock_events FOR EACH ROW EXECUTE FUNCTION employee_hr.require_location_clock_in();
