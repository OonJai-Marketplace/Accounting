ALTER TABLE employee_hr.clock_requests ADD COLUMN received_at timestamptz, ADD COLUMN gps_at timestamptz;
CREATE OR REPLACE FUNCTION employee_hr.accept_clock_request(r employee_hr.clock_requests) RETURNS void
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
  VALUES(r.id,r.id,r.employee_id,r.name,r.work_date,'clock-in',r.submitted_at,r.requested_at,r.latitude,r.longitude,r.accuracy,CASE WHEN r.latitude IS NOT NULL THEN coalesce(r.gps_at,r.submitted_at) END,r.submitted_at+interval '1 year','not required',CASE WHEN r.latitude IS NULL THEN 'missed punch' ELSE 'available' END);
 END IF;
END $$;
CREATE OR REPLACE FUNCTION public.hr_location_clock(p_digest text,p_data jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE ident jsonb:=public.employee_hr_session('me',p_digest); emp uuid:=(ident->>'id')::uuid;
 r employee_hr.clock_requests; stamp timestamptz:=clock_timestamp(); d date:=(stamp AT TIME ZONE 'Asia/Vientiane')::date;
BEGIN
 IF emp IS NULL THEN RETURN NULL; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(emp::text,3));
 SELECT * INTO r FROM employee_hr.clock_requests WHERE id=(p_data->>'submission')::uuid AND employee_id=emp;
 IF NOT FOUND THEN
  r.id:=(p_data->>'submission')::uuid;r.employee_id:=emp;r.name:=coalesce(ident->>'name',ident->>'code','');r.received_at:=stamp;r.submitted_at:=stamp;r.work_date:=d;
  IF p_data->>'kind'='correction' THEN
   r.requested_at:=(p_data->>'requested')::timestamptz;r.reason:=trim(p_data->>'reason');
   IF r.requested_at IS NULL OR NOT isfinite(r.requested_at) OR r.requested_at>stamp OR coalesce(length(r.reason),0) NOT BETWEEN 1 AND 500 THEN RAISE EXCEPTION 'Invalid time correction'; END IF;
   r.work_date:=(r.requested_at AT TIME ZONE 'Asia/Vientiane')::date;r.status:='pending';
  ELSIF p_data->>'kind'='clock-in' THEN
   IF p_data ? 'tappedAt' THEN
    r.submitted_at:=(p_data->>'tappedAt')::timestamptz;
    IF r.submitted_at IS NULL OR NOT isfinite(r.submitted_at) THEN RAISE EXCEPTION 'Invalid clock-in time'; END IF;
    d:=(r.submitted_at AT TIME ZONE 'Asia/Vientiane')::date;r.work_date:=d;
   END IF;
   r.gps_at:=(p_data->>'acquired')::timestamptz;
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
