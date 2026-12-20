-- Activate only after the Edge Function has been deployed.
create or replace function liluc_private.push49_urgent(task text)
returns boolean language sql immutable set search_path='' as $$
  select coalesce(task ~ E'^Gremio: [^\\n]+ · Prioridad: Urgente\\r?\\n\\r?\\n'
       or task ~* '^\s*(🚨\s*)?(\[URGENTE\]\s*|URGENTE\s*[:–-]\s*)',false);
$$;
revoke all on function liluc_private.push49_urgent(text) from public,anon,authenticated;

-- Called by the private trigger and cron; no arbitrary URL, body, or credential can be supplied.
create or replace function liluc_private.push49_kick()
returns void language plpgsql security definer set search_path='' as $$
declare secret text; stamp text; nonce text; signature text;
begin
  delete from public.liluc_push_dispatch_nonces49 where created_at<now()-interval '10 minutes';
  -- Sessions are checked within the private trusted database function.
  delete from public.liluc_push_devices49 d
  where not exists (select 1 from auth.sessions s where s.id=d.session_id and s.user_id=d.worker_id)
     or not exists (select 1 from public.profiles p where p.id=d.worker_id and p.role in ('admin','worker'));
  update public.liluc_push_events49 set state='expired'
    where state in ('pending','sending') and created_at<now()-interval '24 hours';
  update public.liluc_push_events49 set state='failed'
    where state in ('pending','sending') and attempts>=4 and next_attempt_at<=now();
  if not exists(select 1 from public.liluc_push_events49 where state in ('pending','sending') and next_attempt_at<=now() and attempts<4) then return; end if;
  select dispatch_secret into secret from public.liluc_push_config49 where id=1;
  if secret is null then return; end if;
  stamp:=floor(extract(epoch from clock_timestamp()))::bigint::text;
  nonce:=gen_random_uuid()::text;
  signature:=encode(extensions.hmac('dispatch|'||stamp||'|'||nonce,secret,'sha256'),'hex');
  perform net.http_post(
    url:='https://kwwnoitssrlmwftovunc.supabase.co/functions/v1/liluc-push49',
    body:='{"action":"dispatch"}'::jsonb,
    headers:=jsonb_build_object('Content-Type','application/json','x-liluc-time',stamp,'x-liluc-nonce',nonce,'x-liluc-signature',signature),
    timeout_milliseconds:=45000
  );
end;
$$;
revoke all on function liluc_private.push49_kick() from public,anon,authenticated;

create or replace function liluc_private.push49_job_event()
returns trigger language plpgsql security definer set search_path='' as $$
declare wants_alert boolean:=false; urgency boolean;
begin
  if new.assigned_worker_id is null or coalesce(new.status,'') in ('Finalizado','Finalizado con observaciones','Validado y cerrado') then return new; end if;
  if not exists(select 1 from public.profiles p where p.id=new.assigned_worker_id and p.role='worker') then return new; end if;
  urgency:=liluc_private.push49_urgent(new.tasks);
  if tg_op='INSERT' then wants_alert:=true;
  elsif old.assigned_worker_id is distinct from new.assigned_worker_id or (urgency and not liluc_private.push49_urgent(old.tasks)) then wants_alert:=true;
  end if;
  if not wants_alert then return new; end if;
  insert into public.liluc_push_events49(job_id,worker_id,urgent) values (new.id,new.assigned_worker_id,urgency);
  begin
    perform liluc_private.push49_kick();
  exception when others then
    -- Queue persists even if HTTP dispatch fails. Cron retries; do not block service assignment.
    raise warning 'LiLuc V49: enqueued push; dispatch deferred';
  end;
  return new;
exception when others then
  -- Preserve the existing assignments feature if the notification module encounters an error.
  raise warning 'LiLuc V49: could not enqueue push';
  return new;
end;
$$;
revoke all on function liluc_private.push49_job_event() from public,anon,authenticated;
create trigger liluc_push49_jobs
after insert or update of assigned_worker_id,tasks on public.jobs
for each row execute function liluc_private.push49_job_event();

-- Enforce admin/worker pairing again in the database and bound sending rate.
create or replace function liluc_private.chat49_validate()
returns trigger language plpgsql security invoker set search_path='' as $$
begin
  if not exists(
    select 1 from public.profiles s, public.profiles r
      where s.id=new.sender_id and r.id=new.recipient_id
      and ((s.role='admin' and r.role='worker') or (s.role='worker' and r.role='admin'))
  ) then raise exception 'invalid chat pair'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.sender_id::text,49));
  if (select count(*) from public.liluc_chat_messages49 where sender_id=new.sender_id and created_at>now()-interval '1 minute')>=30 then
    raise exception 'chat rate limit';
  end if;
  return new;
end;
$$;
revoke all on function liluc_private.chat49_validate() from public,anon,authenticated;
create trigger liluc_chat49_validate before insert on public.liluc_chat_messages49 for each row execute function liluc_private.chat49_validate();

-- Queue the chat event atomically with durable message insertion.
create or replace function liluc_private.chat49_enqueue()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into public.liluc_push_events49(chat_message_id,worker_id,urgent)
    values (new.id,new.recipient_id,new.urgent);
  begin
    perform liluc_private.push49_kick();
  exception when others then
    raise warning 'LiLuc V49: chat enqueued; dispatch deferred';
  end;
  return new;
end;
$$;
revoke all on function liluc_private.chat49_enqueue() from public,anon,authenticated;
create trigger liluc_chat49_enqueue after insert on public.liluc_chat_messages49
for each row execute function liluc_private.chat49_enqueue();
-- Only calls the network while a due event exists; retries on temporary failures.
select cron.schedule('liluc-push49-retry','* * * * *','select liluc_private.push49_kick();');
