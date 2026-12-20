-- LiLuc-Pruebas only. Applied on 20/12/2026 after verified backup. Do not reapply.
-- New append-only service log; no data backfill, no existing rows deleted.

create table public.liluc_service_events (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete restrict,
  author_id uuid not null references public.profiles(id) on delete restrict,
  author_name text not null,
  kind text not null check (kind in ('arrival','no_contact','note')),
  comment text not null default '' check (char_length(comment)<=2000),
  logged_at timestamptz not null default clock_timestamp(),
  visit_date date not null,
  visit_time time without time zone not null,
  check (kind not in ('no_contact','note') or char_length(btrim(comment))>0)
);
create index liluc_service_events_job_time on public.liluc_service_events(job_id,logged_at desc,id);
create index liluc_service_events_author on public.liluc_service_events(author_id);
alter table public.liluc_service_events enable row level security;
revoke all on public.liluc_service_events from public, anon, authenticated;
grant select on public.liluc_service_events to authenticated;
grant insert (job_id,kind,comment) on public.liluc_service_events to authenticated;
create policy liluc_service_events_read on public.liluc_service_events
for select to authenticated using (
  (select auth.uid()) is not null and
  exists(select 1 from public.jobs j where j.id=job_id and
    (j.assigned_worker_id=(select auth.uid()) or (select liluc_private.is_admin())))
);
create policy liluc_service_events_append on public.liluc_service_events
for insert to authenticated with check (
  author_id=(select auth.uid()) and
  exists(select 1 from public.jobs j where j.id=job_id and
    ((j.assigned_worker_id=(select auth.uid())) or (select liluc_private.is_admin())))
);

-- Private trigger: the client never supplies author, timestamp or appointment.
-- Explicit authorization precedes the privileged operation. Job row lock serializes changes.
create function liluc_private.record_service_event()
returns trigger language plpgsql security definer set search_path='' as $$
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
    if job_row.status in ('Operario en domicilio','En curso') then raise exception 'Llegada ya registrada o servicio en curso'; end if;
    update public.jobs set status='Operario en domicilio' where id=new.job_id;
  elsif new.kind='no_contact' then
    update public.jobs set status='Cliente no localizado' where id=new.job_id;
  elsif new.kind='note' then
    null;
  else
    raise exception 'Tipo de intervención no válido';
  end if;
  return new;
end $$;
revoke all on function liluc_private.record_service_event() from public, anon, authenticated;
create trigger liluc_record_service_event before insert on public.liluc_service_events
for each row execute function liluc_private.record_service_event();

-- Existing job permissions remain; direct client updates to these two states now
-- require an event with authenticated identity and (for no_contact) a comment.
create function liluc_private.guard_service_event_state()
returns trigger language plpgsql security invoker set search_path='' as $$
begin
  if current_user in ('authenticated','anon') and
     new.status is distinct from old.status and
     new.status in ('Operario en domicilio','Cliente no localizado') then
     raise exception 'Registra la intervención desde la ficha del servicio' using errcode='42501';
  end if;
  return new;
end $$;
revoke all on function liluc_private.guard_service_event_state() from public, anon, authenticated;
create trigger liluc_guard_service_event_state before update on public.jobs
for each row execute function liluc_private.guard_service_event_state();

-- Prevent records that retain a previous worker's arrival status on reassignment.
create function liluc_private.reset_service_visit_on_reassign()
returns trigger language plpgsql security invoker set search_path='' as $$
begin
  if new.assigned_worker_id is distinct from old.assigned_worker_id
     and new.status='Operario en domicilio' then
    new.status:='Pendiente de contactar';
  end if;
  return new;
end $$;
revoke all on function liluc_private.reset_service_visit_on_reassign() from public, anon, authenticated;
create trigger liluc_reset_service_visit before update on public.jobs
for each row execute function liluc_private.reset_service_visit_on_reassign();
