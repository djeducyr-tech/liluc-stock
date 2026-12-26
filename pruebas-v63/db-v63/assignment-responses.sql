-- V63 · respuestas de asignación (solo LiLuc-Pruebas)
create table public.liluc_assignment_offers63 (
 id uuid primary key default gen_random_uuid(), job_id uuid not null, worker_id uuid not null,
 active boolean not null default true, offered_at timestamptz not null default now(),
 decision text not null default 'pending' check(decision in ('pending','accepted','rejected')),
 decided_at timestamptz, worker_name text, service_number bigint,
 push_state text not null default 'none' check(push_state in ('none','pending','sending','sent','no_device','failed','expired')),
 attempts integer not null default 0, next_attempt_at timestamptz not null default now(),
 sent_at timestamptz, sent_count int not null default 0,
 check ((decision='pending' and decided_at is null) or (decision<>'pending' and decided_at is not null))
);
create unique index liluc_assignment63_current on public.liluc_assignment_offers63(job_id) where active;
create index liluc_assignment63_worker on public.liluc_assignment_offers63(worker_id,job_id) where active;
create index liluc_assignment63_recent on public.liluc_assignment_offers63(decided_at desc) where decided_at is not null;
create index liluc_assignment63_outbox on public.liluc_assignment_offers63(next_attempt_at) where push_state in ('pending','sending');
alter table public.liluc_assignment_offers63 enable row level security;
revoke all on public.liluc_assignment_offers63 from public,anon,authenticated;
grant select,insert,update,delete on public.liluc_assignment_offers63 to service_role;
create table public.liluc_assignment_devices63(
 endpoint text primary key references public.liluc_push_devices49(endpoint) on delete cascade,
 attached_at timestamptz not null default now()
);
alter table public.liluc_assignment_devices63 enable row level security;
revoke all on public.liluc_assignment_devices63 from public,anon,authenticated;
grant select,insert,update,delete on public.liluc_assignment_devices63 to service_role;
create function liluc_private.assignment63_job_offer() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='DELETE' then
   update public.liluc_assignment_offers63 set active=false where job_id=old.id and active;
   return old;
 end if;
 if tg_op='UPDATE' and old.assigned_worker_id is not distinct from new.assigned_worker_id then return new; end if;
 update public.liluc_assignment_offers63 set active=false where job_id=new.id and active;
 if new.assigned_worker_id is not null and coalesce(new.status,'') not in ('Finalizado','Finalizado con observaciones','Validado y cerrado') and exists(select 1 from public.profiles where id=new.assigned_worker_id and role='worker') then
   insert into public.liluc_assignment_offers63(job_id,worker_id) values(new.id,new.assigned_worker_id);
 end if;
 return new;
end $$;
revoke all on function liluc_private.assignment63_job_offer() from public,anon,authenticated;
create trigger liluc_assignment63_job_offer after insert or update of assigned_worker_id or delete on public.jobs for each row execute function liluc_private.assignment63_job_offer();
-- Historical work already in progress or confirmed remains untouched.
insert into public.liluc_assignment_offers63(job_id,worker_id)
 select j.id,j.assigned_worker_id from public.jobs j join public.profiles p on p.id=j.assigned_worker_id and p.role='worker'
 where coalesce(j.status,'') in ('Pendiente','Pendiente de contactar','Cliente no localizado') and not exists(select 1 from public.work_logs w where w.job_id=j.id) on conflict do nothing;
create function public.liluc_assignment_decide63(p_offer uuid,p_worker uuid,p_decision text) returns jsonb language plpgsql security invoker set search_path='' as $$
declare v_job_id uuid; v_job public.jobs%rowtype; v_offer public.liluc_assignment_offers63%rowtype; v_name text; v_number bigint;
begin
 if p_decision not in ('accepted','rejected') then return jsonb_build_object('error','Respuesta inválida'); end if;
 select job_id into v_job_id from public.liluc_assignment_offers63 where id=p_offer and worker_id=p_worker;
 if not found then return jsonb_build_object('error','Asignación no disponible'); end if;
 select * into v_job from public.jobs where id=v_job_id for update;
 if not found or v_job.assigned_worker_id is distinct from p_worker or v_job.status in ('Finalizado','Finalizado con observaciones','Validado y cerrado') then return jsonb_build_object('error','El servicio ya no está disponible'); end if;
 select full_name into v_name from public.profiles where id=p_worker and role='worker';
 if not found then return jsonb_build_object('error','Operario no autorizado'); end if;
 select * into v_offer from public.liluc_assignment_offers63 where id=p_offer and worker_id=p_worker and active for update;
 if not found then return jsonb_build_object('error','La asignación ha cambiado'); end if;
 if v_offer.decision=p_decision then return jsonb_build_object('id',v_offer.id,'decision',v_offer.decision,'decided_at',v_offer.decided_at); end if;
 if v_offer.decision<>'pending' then return jsonb_build_object('error','La asignación ya tiene una respuesta'); end if;
 select service_number into v_number from public.liluc_service_numbers_v60 where job_id=v_job_id;
 update public.liluc_assignment_offers63 set decision=p_decision,decided_at=now(),worker_name=coalesce(nullif(trim(v_name),''),'Operario'),service_number=v_number,push_state='pending',next_attempt_at=now() where id=p_offer
 returning * into v_offer;
 return jsonb_build_object('id',v_offer.id,'decision',v_offer.decision,'decided_at',v_offer.decided_at);
end $$;
revoke all on function public.liluc_assignment_decide63(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.liluc_assignment_decide63(uuid,uuid,text) to service_role;
create function liluc_private.assignment63_admin_devices() returns table(endpoint text,p256dh text,auth_secret text,worker_id uuid) language sql security definer set search_path='' as $$
 select d.endpoint,d.p256dh,d.auth_secret,d.worker_id from public.liluc_assignment_devices63 a
 join public.liluc_push_devices49 d on d.endpoint=a.endpoint join public.profiles p on p.id=d.worker_id and p.role='admin'
 join auth.sessions s on s.id=d.session_id and s.user_id=d.worker_id
 where (s.not_after is null or s.not_after>now());
$$;
revoke all on function liluc_private.assignment63_admin_devices() from public,anon,authenticated;
grant usage on schema liluc_private to service_role;
grant execute on function liluc_private.assignment63_admin_devices() to service_role;
create function public.liluc_assignment_admin_devices63() returns table(endpoint text,p256dh text,auth_secret text,worker_id uuid) language sql security invoker set search_path='' as $$ select * from liluc_private.assignment63_admin_devices(); $$;
revoke all on function public.liluc_assignment_admin_devices63() from public,anon,authenticated;
grant execute on function public.liluc_assignment_admin_devices63() to service_role;
create function liluc_private.assignment63_kick() returns void language plpgsql security definer set search_path='' as $$
declare secret text; stamp text; nonce text; signature text;
begin
 update public.liluc_assignment_offers63 set push_state='expired' where push_state in ('pending','sending') and decided_at<now()-interval '24 hours';
 update public.liluc_assignment_offers63 set push_state='failed' where push_state in ('pending','sending') and attempts>=4 and next_attempt_at<=now();
 if not exists(select 1 from public.liluc_assignment_offers63 where push_state in ('pending','sending') and next_attempt_at<=now() and attempts<4) then return; end if;
 select dispatch_secret into secret from public.liluc_push_config49 where id=1;
 if secret is null then return; end if;
 stamp:=floor(extract(epoch from clock_timestamp()))::bigint::text;nonce:=gen_random_uuid()::text;
 signature:=encode(extensions.hmac('assignment63|'||stamp||'|'||nonce,secret,'sha256'),'hex');
 perform net.http_post(url:='https://kwwnoitssrlmwftovunc.supabase.co/functions/v1/liluc-assignment63',body:='{"action":"dispatch"}'::jsonb,
 headers:=jsonb_build_object('Content-Type','application/json','x-liluc-time',stamp,'x-liluc-nonce',nonce,'x-liluc-signature',signature),timeout_milliseconds:=45000);
end $$;
revoke all on function liluc_private.assignment63_kick() from public,anon,authenticated;
select cron.schedule('liluc-assignment63-retry','* * * * *','select liluc_private.assignment63_kick()');
