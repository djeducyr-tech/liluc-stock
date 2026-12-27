CREATE OR REPLACE FUNCTION liluc_private.prepare_worker_settlement()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  logrow public.work_logs%rowtype;
  jobrow public.jobs%rowtype;
  rate public.liluc_worker_rates%rowtype;
  catalog_item public.liluc_catalog_v66%rowtype;
  it jsonb; snapshot jsonb := '[]'::jsonb;
  seen uuid[] := '{}';
  qty integer; row_total bigint; total bigint := 0;
  rate_id uuid; item_catalog_id uuid; actual_price integer; name text;
begin
  if auth.uid() is null or not liluc_private.is_admin() then raise exception 'Solo administración puede registrar pagos' using errcode='42501'; end if;
  select * into logrow from public.work_logs where id=new.work_log_id for update;
  if not found or logrow.ended_at is null or logrow.started_at is null or logrow.ended_at<logrow.started_at then raise exception 'El parte debe estar finalizado correctamente'; end if;
  select * into jobrow from public.jobs where id=logrow.job_id for update;
  if not found or coalesce(jobrow.status,'') not in ('Finalizado','Finalizado con observaciones','Validado y cerrado') then raise exception 'El servicio todavía no está finalizado'; end if;
  if exists(select 1 from public.work_logs w where w.job_id=jobrow.id and w.ended_at is null) then raise exception 'El servicio tiene partes en curso'; end if;
  if exists(select 1 from public.liluc_worker_settlements s where s.work_log_id=new.work_log_id) then raise exception 'Este parte ya está pagado' using errcode='23505'; end if;
  select full_name into name from public.profiles where id=logrow.worker_id and role='worker';
  if not found then raise exception 'El parte no corresponde a un perfil de operario'; end if;
  if new.items is null or jsonb_typeof(new.items) <> 'array' or jsonb_array_length(new.items) not between 1 and 30 then raise exception 'Selecciona entre 1 y 30 baremos'; end if;
  for it in select value from jsonb_array_elements(new.items) loop
    if jsonb_typeof(it)<>'object' or jsonb_typeof(it->'qty100') is distinct from 'number' or (it->>'qty100') !~ '^[0-9]{1,7}$' or jsonb_typeof(it->'price_cents') is distinct from 'number' or (it->>'price_cents') !~ '^[0-9]{1,8}$' then raise exception 'Cantidad o precio inválido'; end if;
    qty := (it->>'qty100')::integer;
    actual_price := (it->>'price_cents')::integer;
    if qty not between 1 and 1000000 or actual_price not between 1 and 10000000 then raise exception 'Cantidad o precio fuera de rango'; end if;
    if it ? 'catalog_id' then
      if it ? 'rate_id' then raise exception 'Selecciona un único origen por baremo'; end if;
      item_catalog_id := (it->>'catalog_id')::uuid;
      if item_catalog_id is null or item_catalog_id=any(seen) then raise exception 'Baremos duplicados'; end if;
      if jsonb_typeof(it->'catalog_revision') is distinct from 'number' or (it->>'catalog_revision') !~ '^[0-9]{1,10}$' then raise exception 'Revisión del baremo inválida'; end if;
      seen:=array_append(seen,item_catalog_id);
      select * into catalog_item from public.liluc_catalog_v66 where id=item_catalog_id and active for share;
      if not found or catalog_item.revision is distinct from (it->>'catalog_revision')::integer then raise exception 'Un baremo ha cambiado. Actualiza y revisa el importe'; end if;
      row_total := (qty::bigint*actual_price+50)/100;
      snapshot:=snapshot||jsonb_build_array(jsonb_build_object('catalog_id',catalog_item.id,'catalog_revision',catalog_item.revision,'code',catalog_item.code,'trade',catalog_item.trade,'concept',catalog_item.concept,'unit',coalesce(catalog_item.unit,'baremo'),'qty100',qty,'reference_price_cents',catalog_item.red_cents,'price_cents',actual_price,'line_cents',row_total));
    else
      rate_id := (it->>'rate_id')::uuid;
      if rate_id is null or rate_id=any(seen) then raise exception 'Baremos duplicados'; end if;
      seen:=array_append(seen,rate_id);
      select * into rate from public.liluc_worker_rates where id=rate_id and active for share;
      if not found or rate.price_cents is distinct from actual_price then raise exception 'Un baremo ha cambiado. Actualiza y revisa el importe'; end if;
      row_total := (qty::bigint*rate.price_cents+50)/100;
      snapshot:=snapshot||jsonb_build_array(jsonb_build_object('rate_id',rate.id,'code',rate.code,'trade',rate.trade,'concept',rate.concept,'unit',rate.unit,'qty100',qty,'price_cents',rate.price_cents,'line_cents',row_total));
    end if;
    if row_total<1 then raise exception 'El importe de cada concepto debe ser al menos un céntimo'; end if;
    total:=total+row_total;
  end loop;
  if new.total_cents is distinct from total then raise exception 'El importe no coincide. Actualiza y revisa los baremos'; end if;
  new.job_id:=logrow.job_id; new.worker_id:=logrow.worker_id; new.worker_name:=name;
  new.client_name:=jobrow.client_name; new.work_description:=logrow.description; new.service_ended_at:=logrow.ended_at;
  new.items:=snapshot; new.total_cents:=total; new.paid_at:=statement_timestamp(); new.paid_by:=auth.uid();
  new.payment_reference:=nullif(btrim(new.payment_reference),'');
  return new;
end $function$;
