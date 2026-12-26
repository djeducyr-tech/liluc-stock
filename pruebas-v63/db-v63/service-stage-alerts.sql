-- Additive V63.1 migration. No existing records are modified or backfilled.
create table public.liluc_stage_events63 (
 id uuid primary key default gen_random_uuid(),
 job_id uuid not null references public.jobs(id) on delete cascade,
 worker_id uuid not null,
 offer_id uuid not null references public.liluc_assignment_offers63(id) on delete cascade,
 worker_name text not null,
 service_number bigint,
 decision text not null check (decision in ('started','arrival','near')),
 decided_at timestamptz not null default now(),
 source_key text not null unique,
 push_state text not null default 'pending' check(push_state in ('pending','sending','sent','no_device','failed','expired')),
 attempts int not null default 0,
 next_attempt_at timestamptz not null default now(),
 sent_at timestamptz,
 sent_count int not null default 0
);
alter table public.liluc_stage_events63 enable row level security;
revoke all on public.liluc_stage_events63 from public, anon, authenticated;
grant select,insert,update,delete on public.liluc_stage_events63 to service_role;
create index stage63_due on public.liluc_stage_events63(next_attempt_at) where push_state in ('pending','sending');
create index stage63_recent on public.liluc_stage_events63(decided_at desc);
create table public.liluc_service_destinations63 (
 job_id uuid primary key references public.jobs(id) on delete cascade,
 address_snapshot text not null check(length(btrim(address_snapshot))>0),
 latitude double precision not null check(latitude between -90 and 90),
 longitude double precision not null check(longitude between -180 and 180),
 confirmed_at timestamptz not null default now()
);
alter table public.liluc_service_destinations63 enable row level security;
revoke all on public.liluc_service_destinations63 from public,anon,authenticated;
grant select,insert,update,delete on public.liluc_service_destinations63 to authenticated, service_role;
create policy destination63_admin_read on public.liluc_service_destinations63 for select to authenticated using ((select liluc_private.is_admin()));
create policy destination63_admin_write on public.liluc_service_destinations63 for insert to authenticated with check ((select liluc_private.is_admin()) and exists(select 1 from public.jobs j where j.id=job_id and j.address=address_snapshot));
create policy destination63_admin_update on public.liluc_service_destinations63 for update to authenticated using ((select liluc_private.is_admin())) with check ((select liluc_private.is_admin()) and exists(select 1 from public.jobs j where j.id=job_id and j.address=address_snapshot));
create policy destination63_admin_delete on public.liluc_service_destinations63 for delete to authenticated using ((select liluc_private.is_admin()));
create function liluc_private.stage63_queue(p_job uuid,p_worker uuid,p_decision text,p_key text) returns void language plpgsql security definer set search_path='' as $$
begin
 if p_decision not in ('started','arrival','near') then return; end if;
 insert into public.liluc_stage_events63(job_id,worker_id,offer_id,worker_name,service_number,decision,source_key)
 select j.id,p_worker,o.id,coalesce(nullif(btrim(p.full_name),''),'Operario'),n.service_number,p_decision,p_key
 from public.jobs j join public.liluc_assignment_offers63 o on o.job_id=j.id and o.worker_id=p_worker and o.active and o.decision='accepted'
 join public.profiles p on p.id=p_worker and p.role='worker'
 left join public.liluc_service_numbers_v60 n on n.job_id=j.id
 where j.id=p_job and j.assigned_worker_id=p_worker and j.status not in ('Finalizado','Finalizado con observaciones','Validado y cerrado')
 on conflict(source_key) do nothing;
end;$$;
revoke all on function liluc_private.stage63_queue(uuid,uuid,text,text) from public,anon,authenticated;
create function liluc_private.stage63_started() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.ended_at is null and new.worker_id=auth.uid() then
  perform liluc_private.stage63_queue(new.job_id,new.worker_id,'started','work:'||new.id::text);
 end if;
 return new;
end;$$;
revoke all on function liluc_private.stage63_started() from public,anon,authenticated;
create trigger stage63_started after insert on public.work_logs for each row execute function liluc_private.stage63_started();
create function liluc_private.stage63_arrival() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.kind='arrival' and new.author_id=auth.uid() then
  perform liluc_private.stage63_queue(new.job_id,new.author_id,'arrival','arrival:'||new.id::text);
 end if;
 return new;
end;$$;
revoke all on function liluc_private.stage63_arrival() from public,anon,authenticated;
create trigger stage63_arrival after insert on public.liluc_service_events for each row execute function liluc_private.stage63_arrival();
create function liluc_private.stage63_distance(a double precision,b double precision,c double precision,d double precision) returns double precision language sql immutable strict set search_path='' as $$
 select 12742000 * asin(sqrt(least(1::double precision,greatest(0::double precision,power(sin(radians(c-a)/2),2)+cos(radians(a))*cos(radians(c))*power(sin(radians(d-b)/2),2)))));
$$;
revoke all on function liluc_private.stage63_distance(double precision,double precision,double precision,double precision) from public,anon,authenticated;
create function liluc_private.stage63_near() returns trigger language plpgsql security definer set search_path='' as $$
declare candidate record; local_now timestamp := statement_timestamp() at time zone 'Europe/Madrid';
begin
 if new.worker_id is distinct from auth.uid() or new.accuracy_m is null or old.accuracy_m is null or new.accuracy_m > 35 or old.accuracy_m > 35 or new.accuracy_m<0 or old.accuracy_m<0
 or new.source<>'jornada' or old.source<>'jornada' or new.updated_at-old.updated_at not between interval '20 seconds' and interval '120 seconds'
 or local_now::time < time '08:00' or local_now::time >= time '20:00' then return new; end if;
 for candidate in
  select j.id,o.id as offer_id,j.scheduled_date,j.scheduled_time from public.jobs j
  join public.liluc_service_destinations63 d on d.job_id=j.id and d.address_snapshot=j.address
  join public.liluc_assignment_offers63 o on o.job_id=j.id and o.active and o.decision='accepted' and o.worker_id=new.worker_id
  where j.assigned_worker_id=new.worker_id and j.scheduled_date=local_now::date
   and local_now between j.scheduled_date+j.scheduled_time-interval '30 minutes' and j.scheduled_date+j.scheduled_time+interval '2 hours'
   and j.status not in ('Operario en domicilio','En curso','Finalizado','Finalizado con observaciones','Validado y cerrado')
   and not exists(select 1 from public.work_logs w where w.job_id=j.id and w.worker_id=new.worker_id and w.ended_at is null)
   and lower(j.address) !~ '(fictici|no acudir|sin direcci|prueba|pendiente)'
   and liluc_private.stage63_distance(new.latitude,new.longitude,d.latitude,d.longitude)+new.accuracy_m<=100
   and liluc_private.stage63_distance(old.latitude,old.longitude,d.latitude,d.longitude)+old.accuracy_m<=100
 loop
   perform liluc_private.stage63_queue(candidate.id,new.worker_id,'near','near:'||candidate.offer_id||':'||candidate.scheduled_date||':'||candidate.scheduled_time);
 end loop;
 return new;
end;$$;
revoke all on function liluc_private.stage63_near() from public,anon,authenticated;
create trigger stage63_near after update on public.liluc_worker_locations for each row execute function liluc_private.stage63_near();

CREATE OR REPLACE FUNCTION liluc_private.record_service_event()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  actor uuid := auth.uid();
  profile_row public.profiles%rowtype;
  job_row public.jobs%rowtype;
begin
  if actor is null then raise exception 'Sesión requerida' using errcode='42501'; end if;
  select * into profile_row from public.profiles where id=actor;
  if not found or profile_row.role is null or profile_row.role not in ('admin','worker') then
    raise exception 'Perfil no autorizado' using errcode='42501';
  end if;
  select * into job_row from public.jobs where id=new.job_id for update;
  if not found or (profile_row.role<>'admin' and job_row.assigned_worker_id is distinct from actor) then
    raise exception 'Servicio no autorizado' using errcode='42501';
  end if;
  if coalesce(job_row.status,'') in ('Finalizado','Finalizado con observaciones','Validado y cerrado') then
    raise exception 'Servicio cerrado';
  end if;
  new.author_id:=actor;
  new.author_name:=coalesce(nullif(btrim(profile_row.full_name),''),'Usuario');
  new.logged_at:=clock_timestamp();
  new.visit_date:=job_row.scheduled_date;
  new.visit_time:=job_row.scheduled_time;
  new.comment:=btrim(coalesce(new.comment,''));
  if char_length(new.comment)>2000 then raise exception 'Comentario demasiado largo'; end if;
  if new.kind in ('arrival','no_contact') and
     (profile_row.role<>'worker' or job_row.assigned_worker_id is distinct from actor) then
    raise exception 'Solo el operario asignado puede informar su visita' using errcode='42501';
  end if;
  if new.kind in ('no_contact','note') and new.comment='' then
    raise exception 'Escribe un comentario';
  end if;
  if new.kind='arrival' then
    if job_row.status='Operario en domicilio' or exists(select 1 from public.liluc_service_events e where e.job_id=new.job_id and e.author_id=actor and e.kind='arrival' and e.visit_date=job_row.scheduled_date and e.visit_time=job_row.scheduled_time) then raise exception 'Llegada ya registrada para esta visita'; end if;
    if job_row.status <> 'En curso' then update public.jobs set status='Operario en domicilio' where id=new.job_id; end if;
  elsif new.kind='no_contact' then
    update public.jobs set status='Cliente no localizado' where id=new.job_id;
  elsif new.kind='note' then
    null;
  else
    raise exception 'Tipo de intervención no válido';
  end if;
  return new;
end $function$
;
create or replace function liluc_private.stage63_near() returns trigger language plpgsql security definer set search_path='' as $$
declare candidate record; local_now timestamp := statement_timestamp() at time zone 'Europe/Madrid';
begin
 if new.worker_id is distinct from auth.uid() or new.accuracy_m is null or old.accuracy_m is null or new.accuracy_m > 35 or old.accuracy_m > 35 or new.accuracy_m<0 or old.accuracy_m<0
 or new.source<>'jornada' or old.source<>'jornada' or new.updated_at-old.updated_at not between interval '20 seconds' and interval '120 seconds'
 or local_now::time < time '08:00' or local_now::time >= time '20:00' then return new; end if;
 for candidate in
  select j.id,o.id as offer_id,j.scheduled_date,j.scheduled_time from public.jobs j
  join public.liluc_service_destinations63 d on d.job_id=j.id and d.address_snapshot=j.address
  join public.liluc_assignment_offers63 o on o.job_id=j.id and o.active and o.decision='accepted' and o.worker_id=new.worker_id
  where j.assigned_worker_id=new.worker_id and j.scheduled_date=local_now::date
   and local_now between j.scheduled_date+j.scheduled_time-interval '30 minutes' and j.scheduled_date+j.scheduled_time+interval '2 hours'
   and j.status not in ('Operario en domicilio','Finalizado','Finalizado con observaciones','Validado y cerrado')
   and not exists(select 1 from public.liluc_service_events e where e.job_id=j.id and e.author_id=new.worker_id and e.kind='arrival' and e.visit_date=j.scheduled_date and e.visit_time=j.scheduled_time)
   and lower(j.address) !~ '(fictici|no acudir|sin direcci|prueba|pendiente)'
   and liluc_private.stage63_distance(new.latitude,new.longitude,d.latitude,d.longitude)+new.accuracy_m<=100
   and liluc_private.stage63_distance(old.latitude,old.longitude,d.latitude,d.longitude)+old.accuracy_m<=100
 loop
   perform liluc_private.stage63_queue(candidate.id,new.worker_id,'near','near:'||candidate.offer_id||':'||candidate.scheduled_date||':'||candidate.scheduled_time);
 end loop;
 return new;
end;$$;
