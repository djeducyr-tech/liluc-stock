-- Internal triggers only. A change to a confirmed, arrived or completed
-- service cancels unsent reminders. No client can create or extend a deadline.
create or replace function liluc_private.contact50_job_event()
returns trigger language plpgsql security definer set search_path='' as $$
declare active_id uuid; active_worker uuid; active_urgent boolean; old_due timestamptz;
  urgency boolean; start_time timestamptz; due_time timestamptz; first_time timestamptz; second_time timestamptz; new_id uuid;
begin
  if new.assigned_worker_id is null or coalesce(new.status,'') not in ('Pendiente de contactar','Cliente no localizado')
      or not exists(select 1 from public.profiles p where p.id=new.assigned_worker_id and p.role='worker') then
    delete from public.liluc_contact_deadlines50 where job_id=new.id;
    return new;
  end if;
  urgency:=liluc_private.push47_urgent(new.tasks);
  select id,worker_id,urgent,deadline_at into active_id,active_worker,active_urgent,old_due from public.liluc_contact_deadlines50 where job_id=new.id;
  if active_id is not null and active_worker=new.assigned_worker_id then
    -- A normal edit or contact attempt cannot reset the original clock.
    if active_urgent or not urgency then return new; end if;
    -- Escalation can tighten a deadline, never extend it.
    due_time:=least(old_due,clock_timestamp()+interval '30 minutes');
  elsif active_id is null and tg_op='UPDATE' then
    -- Existing pre-V50 test jobs are not retroactively alarmed by unrelated edits.
    if old.assigned_worker_id is not distinct from new.assigned_worker_id
      and old.status in ('Pendiente de contactar','Cliente no localizado')
      and not (urgency and not liluc_private.push47_urgent(old.tasks)) then return new; end if;
  end if;
  if due_time is null then due_time:=clock_timestamp()+case when urgency then interval '30 minutes' else interval '60 minutes' end; end if;
  start_time:=due_time-case when urgency then interval '30 minutes' else interval '60 minutes' end;
  first_time:=due_time-case when urgency then interval '10 minutes' else interval '15 minutes' end;
  second_time:=due_time-interval '5 minutes';
  delete from public.liluc_contact_deadlines50 where job_id=new.id;
  insert into public.liluc_contact_deadlines50(job_id,worker_id,urgent,starts_at,deadline_at)
    values(new.id,new.assigned_worker_id,urgency,start_time,due_time) returning id into new_id;
  insert into public.liluc_contact_events50(deadline_id,stage,due_at,expires_at,next_attempt_at)
    values(new_id,1,first_time,second_time,first_time),
          (new_id,2,second_time,due_time,second_time),
          (new_id,3,due_time,due_time+interval '2 hours',due_time);
  return new;
end;
$$;
revoke all on function liluc_private.contact50_job_event() from public,anon,authenticated;
create trigger liluc_contact50_jobs after insert or update of assigned_worker_id,status,tasks
on public.jobs for each row execute function liluc_private.contact50_job_event();

create or replace function liluc_private.contact50_kick()
returns void language plpgsql security definer set search_path='' as $$
declare secret text; stamp text; nonce text; signature text;
begin
 delete from public.liluc_contact_nonces50 where created_at<now()-interval '10 minutes';
 -- Remove markers for invalid sessions (V49 also removes stale subscriptions).
 delete from public.liluc_contact_devices50 c using public.liluc_push_devices49 d
 where c.endpoint=d.endpoint and (not exists(select 1 from auth.sessions s where s.id=d.session_id and s.user_id=d.worker_id)
 or not exists(select 1 from public.profiles p where p.id=d.worker_id and p.role='worker'));
 update public.liluc_contact_events50 set state='skipped'
   where state in('pending','sending') and expires_at<=now();
 update public.liluc_contact_events50 set state='failed'
   where state in('pending','sending') and attempts>=4 and next_attempt_at<=now();
 if not exists(select 1 from public.liluc_contact_events50 where state in('pending','sending') and attempts<4 and due_at<=now() and next_attempt_at<=now() and expires_at>now()) then return;end if;
 select dispatch_secret into secret from public.liluc_contact_config50 where id=1;
 stamp:=floor(extract(epoch from clock_timestamp()))::bigint::text;
 nonce:=gen_random_uuid()::text;
 signature:=encode(extensions.hmac('dispatch|'||stamp||'|'||nonce,secret,'sha256'),'hex');
 perform net.http_post(url:='https://kwwnoitssrlmwftovunc.supabase.co/functions/v1/liluc-contact50',
 body:='{"action":"dispatch"}'::jsonb,
 headers:=jsonb_build_object('Content-Type','application/json','x-liluc-time',stamp,'x-liluc-nonce',nonce,'x-liluc-signature',signature),
 timeout_milliseconds:=45000);
end;
$$;
revoke all on function liluc_private.contact50_kick() from public,anon,authenticated;
-- Each event is picked up on the next minute, also when the phone is closed.
select cron.schedule('liluc-contact50-reminders','* * * * *','select liluc_private.contact50_kick();');
