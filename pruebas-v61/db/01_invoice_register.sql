
-- LiLuc V60 · Registro de documentos de facturación y movimientos reales. Solo entorno de pruebas.
-- Aditivo: no modifica tablas, registros ni políticas de versiones anteriores.
create table public.liluc_invoice_register_v60 (
 id uuid primary key default gen_random_uuid(),
 kind text not null check (kind in ('client','worker')),
 worker_id uuid references public.profiles(id) on delete restrict,
 invoice_number text not null check (length(btrim(invoice_number)) between 1 and 100),
 party_name text not null check (length(btrim(party_name)) between 1 and 200),
 issued_on date not null,
 due_on date check (due_on is null or due_on >= issued_on),
 base_cents bigint check (base_cents between 0 and 3000000000000),
 total_cents bigint not null check (total_cents between 1 and 3000000000000),
 notes text check (notes is null or length(notes)<=1000),
 created_at timestamptz not null default now(),
 created_by uuid not null default auth.uid() references public.profiles(id) on delete restrict,
 voided_at timestamptz,
 voided_by uuid references public.profiles(id) on delete restrict,
 void_reason text check (void_reason is null or length(btrim(void_reason)) between 1 and 500),
 check (kind <> 'worker' or worker_id is not null),
 check ((voided_at is null and voided_by is null and void_reason is null) or (voided_at is not null and voided_by is not null and void_reason is not null))
);
create unique index liluc_v60_client_invoice_number on public.liluc_invoice_register_v60 (lower(btrim(invoice_number))) where kind='client' and voided_at is null;
create unique index liluc_v60_worker_invoice_number on public.liluc_invoice_register_v60 (worker_id,lower(btrim(invoice_number))) where kind='worker' and voided_at is null;
create index liluc_v60_invoice_kind_date on public.liluc_invoice_register_v60(kind,issued_on desc,id);
create index liluc_v60_invoice_worker_date on public.liluc_invoice_register_v60(worker_id,issued_on desc,id);
create table public.liluc_invoice_jobs_v60 (
 invoice_id uuid not null references public.liluc_invoice_register_v60(id) on delete restrict,
 job_id uuid not null references public.jobs(id) on delete restrict,
 primary key(invoice_id,job_id)
);
create index liluc_v60_invoice_jobs_job on public.liluc_invoice_jobs_v60(job_id);
create table public.liluc_invoice_payments_v60 (
 id uuid primary key default gen_random_uuid(),
 invoice_id uuid not null references public.liluc_invoice_register_v60(id) on delete restrict,
 amount_cents bigint not null check (amount_cents between 1 and 3000000000000),
 paid_on date not null,
 method text not null check (method in ('Transferencia','Efectivo','Tarjeta','Otro')),
 reference text check (reference is null or length(reference)<=120),
 created_at timestamptz not null default now(),
 recorded_by uuid not null default auth.uid() references public.profiles(id) on delete restrict
);
create index liluc_v60_invoice_payment_invoice on public.liluc_invoice_payments_v60(invoice_id,paid_on,id);
create unique index liluc_v60_invoice_payment_reference on public.liluc_invoice_payments_v60(invoice_id,lower(btrim(reference))) where reference is not null and btrim(reference)<>'';

alter table public.liluc_invoice_register_v60 enable row level security;
alter table public.liluc_invoice_jobs_v60 enable row level security;
alter table public.liluc_invoice_payments_v60 enable row level security;
revoke all on public.liluc_invoice_register_v60, public.liluc_invoice_jobs_v60, public.liluc_invoice_payments_v60 from public, anon, authenticated;
grant select on public.liluc_invoice_register_v60, public.liluc_invoice_jobs_v60, public.liluc_invoice_payments_v60 to authenticated;
grant insert(kind,worker_id,invoice_number,party_name,issued_on,due_on,base_cents,total_cents,notes) on public.liluc_invoice_register_v60 to authenticated;
grant update(voided_at,void_reason) on public.liluc_invoice_register_v60 to authenticated;
grant insert(invoice_id,job_id) on public.liluc_invoice_jobs_v60 to authenticated;
grant insert(id,invoice_id,amount_cents,paid_on,method,reference) on public.liluc_invoice_payments_v60 to authenticated;
create policy liluc_v60_invoice_select on public.liluc_invoice_register_v60 for select to authenticated using (
 (select liluc_private.is_admin()) or (kind='worker' and worker_id=(select auth.uid()) and exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='worker'))
);
create policy liluc_v60_invoice_insert on public.liluc_invoice_register_v60 for insert to authenticated with check ((select liluc_private.is_admin()) and created_by=(select auth.uid()));
create policy liluc_v60_invoice_void on public.liluc_invoice_register_v60 for update to authenticated using ((select liluc_private.is_admin())) with check ((select liluc_private.is_admin()));
create policy liluc_v60_invoice_jobs_select on public.liluc_invoice_jobs_v60 for select to authenticated using (exists(select 1 from public.liluc_invoice_register_v60 i where i.id=invoice_id));
create policy liluc_v60_invoice_jobs_insert on public.liluc_invoice_jobs_v60 for insert to authenticated with check ((select liluc_private.is_admin()));
create policy liluc_v60_invoice_payments_select on public.liluc_invoice_payments_v60 for select to authenticated using (exists(select 1 from public.liluc_invoice_register_v60 i where i.id=invoice_id));
create policy liluc_v60_invoice_payments_insert on public.liluc_invoice_payments_v60 for insert to authenticated with check ((select liluc_private.is_admin()) and recorded_by=(select auth.uid()));

create function liluc_private.v60_guard_invoice() returns trigger language plpgsql security invoker set search_path='' as $$
declare worker_name text;
begin
 if auth.uid() is null or not liluc_private.is_admin() then raise exception 'Solo administración puede registrar facturas' using errcode='42501'; end if;
 if tg_op='INSERT' then
   if new.issued_on>(now() at time zone 'Europe/Madrid')::date then raise exception 'La fecha de factura no puede ser futura'; end if;
   if new.worker_id is not null then
      select full_name into worker_name from public.profiles where id=new.worker_id and role='worker';
      if not found then raise exception 'Selecciona un perfil de operario válido'; end if;
   end if;
   if new.kind='worker' then new.party_name=worker_name; end if;
   new.invoice_number=btrim(new.invoice_number);
   new.party_name=btrim(new.party_name);
   new.notes=nullif(btrim(new.notes),'');
   new.created_by=auth.uid();
   new.voided_at=null; new.voided_by=null; new.void_reason=null;
 else
   if old.voided_at is not null or new.voided_at is null or nullif(btrim(new.void_reason),'') is null then raise exception 'Solo se permite anular un registro activo, indicando motivo'; end if;
   if (to_jsonb(new)-array['voided_at','voided_by','void_reason']) is distinct from (to_jsonb(old)-array['voided_at','voided_by','void_reason']) then raise exception 'Los datos registrados no se pueden modificar'; end if;
   if exists(select 1 from public.liluc_invoice_payments_v60 p where p.invoice_id=old.id) then raise exception 'No se puede anular un registro con movimientos'; end if;
   new.voided_at=statement_timestamp(); new.voided_by=auth.uid(); new.void_reason=btrim(new.void_reason);
 end if;
 return new;
end $$;
create trigger liluc_v60_guard_invoice before insert or update on public.liluc_invoice_register_v60 for each row execute function liluc_private.v60_guard_invoice();

create function liluc_private.v60_guard_invoice_job() returns trigger language plpgsql security invoker set search_path='' as $$
declare inv public.liluc_invoice_register_v60%rowtype;
begin
 if not liluc_private.is_admin() then raise exception 'Solo administración' using errcode='42501'; end if;
 select * into inv from public.liluc_invoice_register_v60 where id=new.invoice_id for update;
 if not found or inv.voided_at is not null then raise exception 'Registro inexistente o anulado'; end if;
 if inv.worker_id is not null and not exists(select 1 from public.jobs j where j.id=new.job_id and j.assigned_worker_id=inv.worker_id) and not exists(select 1 from public.work_logs w where w.job_id=new.job_id and w.worker_id=inv.worker_id) then raise exception 'El servicio no corresponde al operario elegido'; end if;
 return new;
end $$;
create trigger liluc_v60_guard_invoice_job before insert on public.liluc_invoice_jobs_v60 for each row execute function liluc_private.v60_guard_invoice_job();

create function liluc_private.v60_guard_invoice_payment() returns trigger language plpgsql security invoker set search_path='' as $$
declare inv public.liluc_invoice_register_v60%rowtype; already_paid bigint;
begin
 if auth.uid() is null or not liluc_private.is_admin() then raise exception 'Solo administración puede registrar movimientos' using errcode='42501'; end if;
 select * into inv from public.liluc_invoice_register_v60 where id=new.invoice_id for update;
 if not found or inv.voided_at is not null then raise exception 'Registro inexistente o anulado'; end if;
 if new.paid_on>(now() at time zone 'Europe/Madrid')::date then raise exception 'No se puede registrar un movimiento futuro'; end if;
 select coalesce(sum(amount_cents),0) into already_paid from public.liluc_invoice_payments_v60 where invoice_id=new.invoice_id;
 if new.amount_cents is null or new.amount_cents<1 or new.amount_cents>inv.total_cents-already_paid then raise exception 'El importe excede el saldo pendiente'; end if;
 new.reference=nullif(btrim(new.reference),'');
 new.recorded_by=auth.uid();
 return new;
end $$;
create trigger liluc_v60_guard_invoice_payment before insert on public.liluc_invoice_payments_v60 for each row execute function liluc_private.v60_guard_invoice_payment();
revoke all on function liluc_private.v60_guard_invoice(),liluc_private.v60_guard_invoice_job(),liluc_private.v60_guard_invoice_payment() from public,anon,authenticated;

create function public.liluc_v60_register_invoice(p_kind text,p_worker_id uuid,p_invoice_number text,p_party_name text,p_issued_on date,p_due_on date,p_base_cents bigint,p_total_cents bigint,p_notes text,p_jobs uuid[]) returns uuid
language plpgsql security invoker set search_path='' as $$
declare new_id uuid; job_count integer;
begin
 if auth.uid() is null or not liluc_private.is_admin() then raise exception 'Solo administración' using errcode='42501'; end if;
 p_jobs=coalesce(p_jobs,'{}'::uuid[]);
 if cardinality(p_jobs)>100 or array_position(p_jobs,null) is not null then raise exception 'Máximo 100 servicios válidos por factura'; end if;
 select count(distinct x) into job_count from unnest(p_jobs) x;
 if job_count<>cardinality(p_jobs) then raise exception 'Servicios duplicados'; end if;
 insert into public.liluc_invoice_register_v60(kind,worker_id,invoice_number,party_name,issued_on,due_on,base_cents,total_cents,notes)
 values(p_kind,p_worker_id,p_invoice_number,p_party_name,p_issued_on,p_due_on,p_base_cents,p_total_cents,p_notes)
 returning id into new_id;
 insert into public.liluc_invoice_jobs_v60(invoice_id,job_id) select new_id,x from unnest(p_jobs) x;
 return new_id;
end $$;
revoke all on function public.liluc_v60_register_invoice(text,uuid,text,text,date,date,bigint,bigint,text,uuid[]) from public,anon,authenticated;
grant execute on function public.liluc_v60_register_invoice(text,uuid,text,text,date,date,bigint,bigint,text,uuid[]) to authenticated;

create view public.liluc_invoice_overview_v60 with(security_invoker=true) as
 select i.*, coalesce(p.paid_cents,0)::bigint as paid_cents,
 case when i.voided_at is not null then 0 else i.total_cents-coalesce(p.paid_cents,0) end::bigint as outstanding_cents,
 case when i.voided_at is not null then 'Anulado' when coalesce(p.paid_cents,0)=i.total_cents then 'Liquidado' when coalesce(p.paid_cents,0)>0 then 'Parcial' else 'Pendiente' end as payment_status,
 coalesce(j.job_count,0)::integer as job_count
 from public.liluc_invoice_register_v60 i
 left join lateral (select sum(m.amount_cents) paid_cents from public.liluc_invoice_payments_v60 m where m.invoice_id=i.id) p on true
 left join lateral (select count(*) job_count from public.liluc_invoice_jobs_v60 l where l.invoice_id=i.id) j on true;
revoke all on public.liluc_invoice_overview_v60 from public,anon,authenticated;
grant select on public.liluc_invoice_overview_v60 to authenticated;
comment on table public.liluc_invoice_register_v60 is 'Registro administrativo de facturas externas; no emite documentos fiscales ni ejecuta pagos.';
comment on table public.liluc_invoice_payments_v60 is 'Movimientos realmente realizados y registrados manualmente; separado de las liquidaciones de partes de trabajo.';
