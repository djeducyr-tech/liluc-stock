
create table public.liluc_historical_concepts_v659 (
  id bigint generated always as identity primary key,
  source_month date not null check (extract(day from source_month)=1),
  trade text not null,
  concept text not null,
  occurrences integer not null check (occurrences>0),
  distinct_amounts integer[] not null,
  total_cents bigint not null check (total_cents>=0),
  unique(source_month,trade,concept)
);
alter table public.liluc_historical_concepts_v659 enable row level security;
revoke all on public.liluc_historical_concepts_v659 from public,anon,authenticated;
grant select on public.liluc_historical_concepts_v659 to authenticated;
create policy historical_admin_read_v659 on public.liluc_historical_concepts_v659 for select to authenticated using ((select liluc_private.is_admin()));

create table public.liluc_monthly_review_v659 (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references public.profiles(id),
  period_start date not null check (extract(day from period_start)=1),
  revision integer not null default 1 check (revision>0),
  expected_revisions jsonb not null,
  parts jsonb not null default '[]',
  base_cents bigint not null default 0 check(base_cents>=0),
  vat_percent integer not null default 0 check(vat_percent in (0,4,10,21)),
  vat_cents bigint not null default 0 check(vat_cents>=0),
  status text not null default 'sent' check(status in ('sent','confirmed','disputed')),
  response_note text check(length(response_note)<=1000),
  sent_at timestamptz not null default now(),
  sent_by uuid not null references public.profiles(id),
  responded_at timestamptz,
  unique(worker_id,period_start,revision)
);
alter table public.liluc_monthly_review_v659 enable row level security;
revoke all on public.liluc_monthly_review_v659 from public,anon,authenticated;
grant select,insert on public.liluc_monthly_review_v659 to authenticated;
grant update(status,response_note) on public.liluc_monthly_review_v659 to authenticated;
create policy monthly_review_read_v659 on public.liluc_monthly_review_v659 for select to authenticated
using ((select liluc_private.is_admin()) or (worker_id=(select auth.uid()) and exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='worker')));
create policy monthly_review_admin_send_v659 on public.liluc_monthly_review_v659 for insert to authenticated
with check ((select liluc_private.is_admin()) and sent_by=(select auth.uid()));
create policy monthly_review_worker_respond_v659 on public.liluc_monthly_review_v659 for update to authenticated
using (worker_id=(select auth.uid()) and status='sent' and exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='worker'))
with check (worker_id=(select auth.uid()) and status in ('confirmed','disputed') and exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='worker'));

create function liluc_private.monthly_review_prepare_v659() returns trigger
language plpgsql security invoker set search_path='' as $fn$
declare start_at timestamptz; end_at timestamptz; actual jsonb; last_revision integer;
begin
 if auth.uid() is null or not liluc_private.is_admin() then raise exception 'Solo administración puede enviar borradores' using errcode='42501'; end if;
 if not exists(select 1 from public.profiles p where p.id=new.worker_id and p.role='worker') then raise exception 'Operario inválido'; end if;
 if extract(day from new.period_start)<>1 or new.period_start is null then raise exception 'Periodo inválido'; end if;
 perform pg_advisory_xact_lock(hashtextextended(new.worker_id::text||':'||new.period_start::text,659));
 start_at:=new.period_start::timestamp at time zone 'Europe/Madrid';
 end_at:=(new.period_start+interval '1 month')::timestamp at time zone 'Europe/Madrid';
 if exists(select 1 from public.liluc_pending_worker_settlements p where p.worker_id=new.worker_id and p.service_ended_at>=start_at and p.service_ended_at<end_at and not exists(select 1 from public.liluc_pending_drafts_v657 d where d.work_log_id=p.work_log_id)) then
   raise exception 'Hay partes pendientes sin valorar en este periodo. Valóralos antes de enviar el borrador';
 end if;
 select coalesce(jsonb_object_agg(d.work_log_id::text,d.revision),'{}'::jsonb),
        coalesce(jsonb_agg(jsonb_build_object('work_log_id',d.work_log_id,'job_id',d.job_id,'service_number',n.service_number,'service_ended_at',d.service_ended_at,'draft_revision',d.revision,'total_cents',d.total_cents,'items',(select jsonb_agg(i.value-'reference_price_cents' order by i.ordinality) from jsonb_array_elements(d.items) with ordinality i(value,ordinality))) order by d.service_ended_at,d.work_log_id),'[]'::jsonb),
        coalesce(sum(d.total_cents),0)
 into actual,new.parts,new.base_cents
 from public.liluc_pending_drafts_v657 d left join public.liluc_service_numbers_v60 n on n.job_id=d.job_id
 where d.worker_id=new.worker_id and d.service_ended_at>=start_at and d.service_ended_at<end_at;
 if new.base_cents<=0 or new.parts='[]'::jsonb then raise exception 'No hay partes valorados pendientes'; end if;
 if new.expected_revisions is distinct from actual then raise exception 'El listado ha cambiado. Actualiza el cierre y revisa antes de enviar'; end if;
 select coalesce(max(revision),0) into last_revision from public.liluc_monthly_review_v659 r where r.worker_id=new.worker_id and r.period_start=new.period_start;
 if exists(select 1 from public.liluc_monthly_review_v659 r where r.worker_id=new.worker_id and r.period_start=new.period_start and r.revision=last_revision and r.expected_revisions=actual and r.vat_percent=new.vat_percent and r.status in ('sent','confirmed')) then raise exception 'Este mismo borrador ya se ha enviado'; end if;
 new.revision:=last_revision+1;new.vat_cents:=(new.base_cents*new.vat_percent+50)/100;
 new.status:='sent';new.response_note:=null;new.sent_at:=statement_timestamp();new.sent_by:=auth.uid();new.responded_at:=null;
 return new;
end $fn$;
create trigger monthly_review_prepare_v659 before insert on public.liluc_monthly_review_v659 for each row execute function liluc_private.monthly_review_prepare_v659();
revoke execute on function liluc_private.monthly_review_prepare_v659() from public,anon,authenticated;

create function liluc_private.monthly_review_response_v659() returns trigger
language plpgsql security invoker set search_path='' as $fn$
begin
 if auth.uid() is null or auth.uid()<>old.worker_id or old.status<>'sent' or new.status not in ('confirmed','disputed') then raise exception 'Respuesta no permitida' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(hashtextextended(old.worker_id::text||':'||old.period_start::text,659));
 if exists(select 1 from public.liluc_monthly_review_v659 r where r.worker_id=old.worker_id and r.period_start=old.period_start and r.revision>old.revision) then raise exception 'Este borrador ha sido reemplazado. Actualiza'; end if;
 new.response_note:=nullif(btrim(new.response_note),'');
 if new.status='disputed' and new.response_note is null then raise exception 'Indica qué trabajo debemos revisar'; end if;
 new.responded_at:=statement_timestamp();
 return new;
end $fn$;
create trigger monthly_review_response_v659 before update on public.liluc_monthly_review_v659 for each row execute function liluc_private.monthly_review_response_v659();
revoke execute on function liluc_private.monthly_review_response_v659() from public,anon,authenticated;

-- The existing preparation trigger validates the paid lines first. This gate
-- then requires the exact confirmed monthly draft. No transfer is initiated.
create function liluc_private.monthly_review_payment_gate_v659() returns trigger
language plpgsql security invoker set search_path='' as $fn$
declare month_start date; review_row public.liluc_monthly_review_v659%rowtype; d public.liluc_worker_settlement_drafts_v657%rowtype; approved jsonb; normalized jsonb;
begin
 month_start:=date_trunc('month',new.service_ended_at at time zone 'Europe/Madrid')::date;
 perform pg_advisory_xact_lock(hashtextextended(new.worker_id::text||':'||month_start::text,659));
 select * into review_row from public.liluc_monthly_review_v659 r where r.worker_id=new.worker_id and r.period_start=month_start order by r.revision desc limit 1;
 if not found or review_row.status<>'confirmed' then raise exception 'Primero envía el borrador mensual y espera la conformidad del operario'; end if;
 select value into approved from jsonb_array_elements(review_row.parts) where value->>'work_log_id'=new.work_log_id::text;
 select * into d from public.liluc_worker_settlement_drafts_v657 where work_log_id=new.work_log_id;
 if approved is null or d.work_log_id is null or (approved->>'draft_revision')::integer<>d.revision or (approved->>'total_cents')::bigint<>new.total_cents then raise exception 'Este parte no coincide con el borrador confirmado. Genera una nueva revisión'; end if;
 select jsonb_agg(value-'reference_price_cents' order by value->>'catalog_id',value->>'rate_id') into normalized from jsonb_array_elements(new.items);
 if normalized is distinct from (select jsonb_agg(value order by value->>'catalog_id',value->>'rate_id') from jsonb_array_elements(approved->'items')) then raise exception 'Los trabajos o importes han cambiado. Genera un nuevo borrador'; end if;
 return new;
end $fn$;
create trigger zz_monthly_review_payment_gate_v659 before insert on public.liluc_worker_settlements for each row execute function liluc_private.monthly_review_payment_gate_v659();
revoke execute on function liluc_private.monthly_review_payment_gate_v659() from public,anon,authenticated;
comment on table public.liluc_monthly_review_v659 is 'Borrador por operario y mes, snapshot revisable. Confirmación no equivale a factura ni pago.';
