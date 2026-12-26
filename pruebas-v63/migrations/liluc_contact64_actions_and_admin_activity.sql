-- LiLuc-Pruebas V64.5: appointment actions and administrator stage notifications.
begin;
alter table public.liluc_stage_events63 drop constraint liluc_stage_events63_decision_check;
alter table public.liluc_stage_events63 add constraint liluc_stage_events63_decision_check check(decision in ('started','arrival','near','confirmed','modified','no_contact','finished','finished_notes'));
create function liluc_private.stage64_queue(p_job uuid,p_worker uuid,p_decision text,p_key text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is distinct from p_worker or p_decision not in ('confirmed','modified','no_contact','finished','finished_notes') then return; end if;
 insert into public.liluc_stage_events63(job_id,worker_id,offer_id,worker_name,service_number,decision,source_key)
 select j.id,p_worker,o.id,coalesce(nullif(btrim(p.full_name),''),'Operario'),n.service_number,p_decision,p_key
 from public.jobs j join public.liluc_assignment_offers63 o on o.job_id=j.id and o.worker_id=p_worker and o.active and o.decision='accepted'
 join public.profiles p on p.id=p_worker and p.role='worker'
 left join public.liluc_service_numbers_v60 n on n.job_id=j.id
 where j.id=p_job and j.assigned_worker_id=p_worker
 on conflict(source_key) do nothing;
end;$$;
revoke all on function liluc_private.stage64_queue(uuid,uuid,text,text) from public,anon,authenticated;
create function liluc_private.stage64_job() returns trigger language plpgsql security definer set search_path='' as $$
declare d text;
begin
 if new.assigned_worker_id is distinct from auth.uid() or new.assigned_worker_id is distinct from old.assigned_worker_id then return new; end if;
 if new.status='Cita confirmada' and new.status is distinct from old.status then d:='confirmed';
 elsif new.status='Cita modificada' and (new.status,new.scheduled_date,new.scheduled_time) is distinct from (old.status,old.scheduled_date,old.scheduled_time) then d:='modified';
 elsif new.status='Finalizado' and new.status is distinct from old.status then d:='finished';
 elsif new.status='Finalizado con observaciones' and new.status is distinct from old.status then d:='finished_notes'; end if;
 if d is not null then perform liluc_private.stage64_queue(new.id,new.assigned_worker_id,d,'job64:'||gen_random_uuid()::text); end if;
 return new;
end;$$;
revoke all on function liluc_private.stage64_job() from public,anon,authenticated;
create trigger stage64_job after update of status,scheduled_date,scheduled_time on public.jobs for each row execute function liluc_private.stage64_job();
create function liluc_private.stage64_no_contact() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.kind='no_contact' and new.author_id=auth.uid() then perform liluc_private.stage64_queue(new.job_id,new.author_id,'no_contact','contact64:'||new.id::text); end if;
 return new;
end;$$;
revoke all on function liluc_private.stage64_no_contact() from public,anon,authenticated;
create trigger stage64_no_contact after insert on public.liluc_service_events for each row execute function liluc_private.stage64_no_contact();
-- Security invoker: existing job and event RLS continue to apply. The event and date changes commit together.
create function public.liluc_contact64_update(p_job uuid,p_action text,p_date date,p_time time,p_comment text,p_expected_status text,p_expected_date date,p_expected_time time)
returns void language plpgsql security invoker set search_path='' as $$
declare j public.jobs%rowtype; a uuid:=auth.uid(); reason text:=btrim(coalesce(p_comment,'')); schedule_text text;
begin
 if a is null or not exists(select 1 from public.profiles where id=a and role='worker') then raise exception 'Operario no autorizado' using errcode='42501'; end if;
 if p_action is null or p_action not in ('confirm','modify','no_contact') or p_date is null or p_time is null or p_time not in (time '08:00',time '10:00',time '12:00',time '14:00',time '16:00',time '18:00') or char_length(reason)>1800 then raise exception 'Datos de cita no válidos'; end if;
 select * into j from public.jobs where id=p_job and assigned_worker_id=a for update;
 if not found then raise exception 'Servicio no autorizado' using errcode='42501'; end if;
 if (j.status,j.scheduled_date,j.scheduled_time) is distinct from (p_expected_status,p_expected_date,p_expected_time) then raise exception 'El servicio ha cambiado. Actualiza la agenda.'; end if;
 if j.status not in ('Pendiente de contactar','Cliente no localizado','Cita confirmada','Cita modificada','Pendiente de reconfirmar') or exists(select 1 from public.work_logs where job_id=p_job and worker_id=a and ended_at is null) then raise exception 'No se puede modificar la cita de un servicio en curso o cerrado'; end if;
 schedule_text:=to_char(p_date,'DD/MM/YYYY')||' · '||to_char(p_time,'HH24:MI');
 if p_action='confirm' then
  if j.status not in ('Pendiente de contactar','Cliente no localizado','Pendiente de reconfirmar') or (j.scheduled_date,j.scheduled_time) is distinct from (p_date,p_time) then raise exception 'Confirma la cita vigente o modifica su horario'; end if;
  update public.jobs set status='Cita confirmada' where id=p_job and assigned_worker_id=a;
  insert into public.liluc_service_events(job_id,kind,comment) values(p_job,'note','Cita confirmada: '||schedule_text);
 elsif p_action='modify' then
  if (j.scheduled_date,j.scheduled_time) is not distinct from (p_date,p_time) then raise exception 'Selecciona una nueva fecha o franja'; end if;
  update public.jobs set status='Cita modificada',scheduled_date=p_date,scheduled_time=p_time where id=p_job and assigned_worker_id=a;
  insert into public.liluc_service_events(job_id,kind,comment) values(p_job,'note','Cita modificada: '||to_char(j.scheduled_date,'DD/MM/YYYY')||' · '||to_char(j.scheduled_time,'HH24:MI')||' → '||schedule_text||case when reason<>'' then ' · '||reason else '' end);
 else
  if reason='' then raise exception 'Indica el motivo del intento de contacto'; end if;
  insert into public.liluc_service_events(job_id,kind,comment) values(p_job,'no_contact',reason||case when (j.scheduled_date,j.scheduled_time) is distinct from (p_date,p_time) then ' · Nuevo intento: '||schedule_text else '' end);
  if (j.scheduled_date,j.scheduled_time) is distinct from (p_date,p_time) then update public.jobs set scheduled_date=p_date,scheduled_time=p_time where id=p_job and assigned_worker_id=a; end if;
 end if;
end;$$;
revoke all on function public.liluc_contact64_update(uuid,text,date,time,text,text,date,time) from public,anon;
grant execute on function public.liluc_contact64_update(uuid,text,date,time,text,text,date,time) to authenticated;
notify pgrst,'reload schema';
commit;