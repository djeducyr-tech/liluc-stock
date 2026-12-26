
-- LiLuc V60 · Numeración estable de órdenes, sin reescribir los servicios existentes.
create table public.liluc_service_numbers_v60 (
 job_id uuid primary key references public.jobs(id) on delete cascade,
 service_number bigint generated always as identity unique not null,
 created_at timestamptz not null default now()
);
-- Bloquea altas concurrentes durante el backfill; numeración inicial por antigüedad.
lock table public.jobs in share row exclusive mode;
insert into public.liluc_service_numbers_v60(job_id)
 select id from public.jobs order by created_at asc nulls last,id;
alter table public.liluc_service_numbers_v60 enable row level security;
revoke all on public.liluc_service_numbers_v60 from public,anon,authenticated;
grant select on public.liluc_service_numbers_v60 to authenticated;
create policy liluc_v60_service_number_read on public.liluc_service_numbers_v60 for select to authenticated using (
 (select liluc_private.is_admin()) or exists(select 1 from public.jobs j where j.id=job_id and j.assigned_worker_id=(select auth.uid()))
);
create function liluc_private.v60_assign_service_number() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op<>'INSERT' or tg_table_schema<>'public' or tg_table_name<>'jobs' then raise exception 'Trigger inválido'; end if;
 insert into public.liluc_service_numbers_v60(job_id) values(new.id);
 return new;
end $$;
revoke all on function liluc_private.v60_assign_service_number() from public,anon,authenticated;
create trigger liluc_v60_assign_service_number after insert on public.jobs for each row execute function liluc_private.v60_assign_service_number();
create view public.liluc_service_directory_v60 with(security_invoker=true) as
 select j.id,j.client_name,j.phone,j.address,j.tasks,j.scheduled_date,j.scheduled_time,j.status,j.assigned_worker_id,n.service_number
 from public.jobs j join public.liluc_service_numbers_v60 n on n.job_id=j.id;
revoke all on public.liluc_service_directory_v60 from public,anon,authenticated;
grant select on public.liluc_service_directory_v60 to authenticated;
comment on table public.liluc_service_numbers_v60 is 'Número identificador permanente mientras exista el servicio. La secuencia no se reutiliza; puede tener saltos. Los permisos siguen los del servicio original.';
