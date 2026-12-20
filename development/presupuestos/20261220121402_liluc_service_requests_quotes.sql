-- LiLuc-Pruebas only. Separate additive workflow; no changes to current jobs or work logs.
create function liluc_private.quote_subtotal(lines jsonb) returns bigint
language plpgsql immutable strict set search_path = '' as $$
declare item jsonb; qty bigint; price bigint; total bigint := 0;
begin
 if jsonb_typeof(lines) <> 'array' or jsonb_array_length(lines) > 20 then raise exception 'Máximo 20 conceptos'; end if;
 for item in select value from jsonb_array_elements(lines) loop
   if jsonb_typeof(item) <> 'object' or jsonb_typeof(item->'description') is distinct from 'string'
      or length(btrim(item->>'description')) not between 1 and 200
      or (item->>'category') is null or (item->>'category') not in ('Mano de obra','Material','Otros')
      or coalesce(item->>'qty100','') !~ '^[0-9]{1,7}$'
      or coalesce(item->>'cents','') !~ '^[0-9]{1,8}$'
      or jsonb_typeof(item->'qty100') is distinct from 'number'
      or jsonb_typeof(item->'cents') is distinct from 'number' then raise exception 'Concepto de presupuesto inválido'; end if;
   qty := (item->>'qty100')::bigint; price := (item->>'cents')::bigint;
   if qty not between 1 and 1000000 or price not between 0 and 10000000 then raise exception 'Cantidad o importe fuera de rango'; end if;
   total := total + (qty * price + 50)/100;
   if total > 100000000 then raise exception 'Importe superior al límite de pruebas'; end if;
 end loop;
 return total;
end $$;
revoke all on function liluc_private.quote_subtotal(jsonb) from public,anon;
grant execute on function liluc_private.quote_subtotal(jsonb) to authenticated;

create table public.liluc_service_requests (
 id uuid primary key default gen_random_uuid(),
 source_job_id uuid not null references public.jobs(id),
 created_by uuid not null default auth.uid() references public.profiles(id),
 created_at timestamptz not null default now(),
 client_name text not null,
 client_address text not null,
 trade text not null check (trade in ('Fontanería','Albañilería','Escayola / pladur','Electricidad','Cristalería','Cerrajería','Parquet','Pintura','Carpintería','Otros servicios')),
 requested_date date,
 requested_time time check (requested_time in ('08:00','10:00','12:00','14:00','16:00','18:00') and requested_date is not null),
 urgent boolean not null default false,
 quote_required boolean not null default false,
 self_perform boolean not null default false,
 comments text not null check (length(btrim(comments)) between 1 and 1500),
 client_email text check (client_email is null or (length(client_email) between 3 and 254 and client_email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')),
 quote_lines jsonb not null default '[]'::jsonb,
 vat_percent integer not null default 21 check (vat_percent in (0,4,10,21)),
 subtotal_cents bigint generated always as (liluc_private.quote_subtotal(quote_lines)) stored,
 total_cents bigint generated always as ((liluc_private.quote_subtotal(quote_lines) * (100+vat_percent)+50)/100) stored,
 status text not null default 'Pendiente de revisión' check (status in ('Pendiente de revisión','Aprobado','Rechazado')),
 review_notes text check (length(review_notes)<=1000),
 reviewed_by uuid references public.profiles(id),
 reviewed_at timestamptz,
 check (quote_required or quote_lines='[]'::jsonb),
 check (quote_lines='[]'::jsonb or client_email is not null),
 check ((status='Pendiente de revisión' and reviewed_at is null and reviewed_by is null) or (status<>'Pendiente de revisión' and reviewed_at is not null and reviewed_by is not null)),
 check (status<>'Aprobado' or not quote_required or jsonb_array_length(quote_lines)>0)
);
create index liluc_requests_job_idx on public.liluc_service_requests(source_job_id);
create index liluc_requests_created_by_idx on public.liluc_service_requests(created_by);
create index liluc_requests_reviewed_by_idx on public.liluc_service_requests(reviewed_by);
create index liluc_requests_status_created_idx on public.liluc_service_requests(status,created_at desc);

create function liluc_private.request_snapshot() returns trigger
language plpgsql set search_path = '' as $$
begin
 if tg_op='INSERT' then
   select j.client_name,j.address into strict new.client_name,new.client_address from public.jobs j where j.id=new.source_job_id and j.assigned_worker_id=(select auth.uid());
   new.created_by := (select auth.uid());
   if new.created_by is null then raise exception 'Usuario no autorizado'; end if;
   new.status := 'Pendiente de revisión';
   new.reviewed_at := null; new.reviewed_by := null; new.review_notes := null;
 else
   if not (select liluc_private.is_admin()) then raise exception 'Solo administración puede revisar'; end if;
   if old.status <> 'Pendiente de revisión' then raise exception 'La revisión ya está cerrada'; end if;
   if new.status not in ('Aprobado','Rechazado') then raise exception 'Selecciona aprobar o rechazar'; end if;
   new.reviewed_at := now(); new.reviewed_by := (select auth.uid());
 end if;
 return new;
end $$;
revoke all on function liluc_private.request_snapshot() from public,anon,authenticated;
create trigger liluc_request_snapshot before insert or update on public.liluc_service_requests for each row execute function liluc_private.request_snapshot();

alter table public.liluc_service_requests enable row level security;
revoke all on public.liluc_service_requests from public,anon,authenticated;
grant select on public.liluc_service_requests to authenticated;
grant insert (source_job_id,trade,requested_date,requested_time,urgent,quote_required,self_perform,comments,client_email,quote_lines,vat_percent) on public.liluc_service_requests to authenticated;
grant update (status,review_notes) on public.liluc_service_requests to authenticated;
create policy liluc_request_read on public.liluc_service_requests for select to authenticated using (
 (select liluc_private.is_admin()) or (created_by=(select auth.uid()) and exists(select 1 from public.jobs j where j.id=source_job_id and j.assigned_worker_id=(select auth.uid())))
);
create policy liluc_request_create on public.liluc_service_requests for insert to authenticated with check (
 created_by=(select auth.uid()) and exists(select 1 from public.jobs j where j.id=source_job_id and j.assigned_worker_id=(select auth.uid()))
);
create policy liluc_request_review on public.liluc_service_requests for update to authenticated using ((select liluc_private.is_admin()) and status='Pendiente de revisión') with check ((select liluc_private.is_admin()) and status in ('Aprobado','Rechazado'));
