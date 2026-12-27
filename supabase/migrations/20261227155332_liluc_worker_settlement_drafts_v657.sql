-- V65.7: pending worker valuations are stored separately from actual payments.
create table public.liluc_worker_settlement_drafts_v657 (
  work_log_id uuid primary key references public.work_logs(id) on delete restrict,
  job_id uuid not null references public.jobs(id) on delete restrict,
  worker_id uuid not null references public.profiles(id) on delete restrict,
  worker_name text not null,
  client_name text not null,
  service_ended_at timestamptz not null,
  items jsonb not null check (jsonb_typeof(items)='array' and jsonb_array_length(items) between 1 and 30),
  total_cents bigint not null check (total_cents between 1 and 3000000000000),
  revision integer not null default 1 check (revision>=1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  saved_by uuid not null references public.profiles(id) on delete restrict
);
create index liluc_draft657_worker_month_idx on public.liluc_worker_settlement_drafts_v657(worker_id,service_ended_at);
alter table public.liluc_worker_settlement_drafts_v657 enable row level security;
revoke all on table public.liluc_worker_settlement_drafts_v657 from anon, authenticated;
grant select,insert,update on table public.liluc_worker_settlement_drafts_v657 to authenticated;
create policy liluc_draft657_admin_read on public.liluc_worker_settlement_drafts_v657 for select to authenticated using ((select liluc_private.is_admin()));
create policy liluc_draft657_admin_insert on public.liluc_worker_settlement_drafts_v657 for insert to authenticated with check ((select liluc_private.is_admin()) and saved_by=(select auth.uid()));
create policy liluc_draft657_admin_update on public.liluc_worker_settlement_drafts_v657 for update to authenticated using ((select liluc_private.is_admin())) with check ((select liluc_private.is_admin()) and saved_by=(select auth.uid()));

create function liluc_private.prepare_worker_draft_v657()
returns trigger language plpgsql security invoker set search_path to '' as $fn$
declare
  logrow public.work_logs%rowtype;
  jobrow public.jobs%rowtype;
  catalog_item public.liluc_catalog_v66%rowtype;
  it jsonb; snapshot jsonb:='[]'::jsonb; seen uuid[]:='{}';
  item_id uuid; qty integer; actual_price integer; row_total bigint; total bigint:=0; name text;
begin
  if auth.uid() is null or not liluc_private.is_admin() then raise exception 'Solo administración puede preparar liquidaciones' using errcode='42501'; end if;
  if tg_op='UPDATE' and new.work_log_id is distinct from old.work_log_id then raise exception 'No se puede cambiar el parte de una liquidación'; end if;
  select * into logrow from public.work_logs where id=new.work_log_id for update;
  if not found or logrow.ended_at is null or logrow.started_at is null or logrow.ended_at<logrow.started_at then raise exception 'El parte debe estar finalizado correctamente'; end if;
  select * into jobrow from public.jobs where id=logrow.job_id for update;
  if not found or coalesce(jobrow.status,'') not in ('Finalizado','Finalizado con observaciones','Validado y cerrado') then raise exception 'El servicio todavía no está finalizado'; end if;
  if exists(select 1 from public.work_logs w where w.job_id=jobrow.id and w.ended_at is null) then raise exception 'El servicio tiene partes en curso'; end if;
  if exists(select 1 from public.liluc_worker_settlements s where s.work_log_id=new.work_log_id) then raise exception 'Este parte ya está pagado' using errcode='23505'; end if;
  select full_name into name from public.profiles where id=logrow.worker_id and role='worker';
  if not found then raise exception 'El parte no corresponde a un perfil de operario'; end if;
  if new.items is null or jsonb_typeof(new.items)<>'array' or jsonb_array_length(new.items) not between 1 and 30 then raise exception 'Selecciona entre 1 y 30 baremos'; end if;
  for it in select value from jsonb_array_elements(new.items) loop
    if jsonb_typeof(it)<>'object' or jsonb_typeof(it->'qty100') is distinct from 'number' or (it->>'qty100') !~ '^[0-9]{1,7}$' or jsonb_typeof(it->'price_cents') is distinct from 'number' or (it->>'price_cents') !~ '^[0-9]{1,8}$' then raise exception 'Cantidad o precio inválido'; end if;
    qty:=(it->>'qty100')::integer; actual_price:=(it->>'price_cents')::integer;
    if qty not between 1 and 1000000 or actual_price not between 1 and 10000000 then raise exception 'Cantidad o precio fuera de rango'; end if;
    item_id:=(it->>'catalog_id')::uuid;
    if item_id is null or item_id=any(seen) or it ? 'rate_id' then raise exception 'Baremos duplicados o inválidos'; end if;
    if jsonb_typeof(it->'catalog_revision') is distinct from 'number' or (it->>'catalog_revision') !~ '^[0-9]{1,10}$' then raise exception 'Revisión del baremo inválida'; end if;
    seen:=array_append(seen,item_id);
    select * into catalog_item from public.liluc_catalog_v66 where id=item_id and active for share;
    if not found or catalog_item.revision is distinct from (it->>'catalog_revision')::integer then raise exception 'Un baremo ha cambiado. Actualiza y revisa el importe'; end if;
    row_total:=(qty::bigint*actual_price+50)/100;
    if row_total<1 then raise exception 'El importe de cada concepto debe ser al menos un céntimo'; end if;
    total:=total+row_total;
    snapshot:=snapshot||jsonb_build_array(jsonb_build_object('catalog_id',catalog_item.id,'catalog_revision',catalog_item.revision,'code',catalog_item.code,'trade',catalog_item.trade,'concept',catalog_item.concept,'unit',coalesce(catalog_item.unit,'baremo'),'qty100',qty,'reference_price_cents',catalog_item.red_cents,'price_cents',actual_price,'line_cents',row_total));
  end loop;
  if new.total_cents is distinct from total then raise exception 'El importe no coincide. Actualiza y revisa los baremos'; end if;
  new.job_id:=logrow.job_id;new.worker_id:=logrow.worker_id;new.worker_name:=name;
  new.client_name:=jobrow.client_name;new.service_ended_at:=logrow.ended_at;
  new.items:=snapshot;new.total_cents:=total;new.saved_by:=auth.uid();new.updated_at:=statement_timestamp();
  if tg_op='INSERT' then new.revision:=1;new.created_at:=statement_timestamp();else new.revision:=old.revision+1;new.created_at:=old.created_at;end if;
  return new;
end $fn$;
create trigger liluc_draft657_prepare before insert or update on public.liluc_worker_settlement_drafts_v657 for each row execute function liluc_private.prepare_worker_draft_v657();
revoke execute on function liluc_private.prepare_worker_draft_v657() from public, anon, authenticated;

create view public.liluc_pending_drafts_v657 with (security_invoker=true) as
select d.* from public.liluc_worker_settlement_drafts_v657 d
where exists (select 1 from public.liluc_pending_worker_settlements p where p.work_log_id=d.work_log_id);
revoke all on table public.liluc_pending_drafts_v657 from anon, authenticated;
grant select on table public.liluc_pending_drafts_v657 to authenticated;
comment on table public.liluc_worker_settlement_drafts_v657 is 'Valoraciones pendientes de pago, separadas de pagos realmente realizados. El historial de pagos no se modifica.';
