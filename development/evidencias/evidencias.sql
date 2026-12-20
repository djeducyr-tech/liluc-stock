-- Only LiLuc-Pruebas. Backup and verification required before applying.
-- Additive, no retroactive changes to previously closed jobs or legacy media.
begin;
create table public.liluc_work_evidence (
 id uuid primary key default gen_random_uuid(),
 work_log_id uuid not null references public.work_logs(id) on delete restrict,
 job_id uuid not null references public.jobs(id) on delete restrict,
 uploaded_by uuid not null references public.profiles(id) on delete restrict,
 uploader_name text not null,
 phase text not null check (phase in ('before','during','after','video')),
 storage_path text not null unique,
 mime_type text not null,
 file_bytes bigint not null check(file_bytes between 1 and 52428800),
 duration_seconds numeric,
 created_at timestamptz not null default clock_timestamp(),
 check ((phase='video' and duration_seconds is not null and duration_seconds>0 and duration_seconds<=50) or (phase<>'video' and duration_seconds is null))
);
create index liluc_evidence_job_time on public.liluc_work_evidence(job_id,created_at desc);
create index liluc_evidence_log_phase on public.liluc_work_evidence(work_log_id,phase);
create index liluc_evidence_uploader on public.liluc_work_evidence(uploaded_by);
alter table public.liluc_work_evidence enable row level security;
revoke all on public.liluc_work_evidence from public, anon, authenticated;
grant select on public.liluc_work_evidence to authenticated;
grant insert(work_log_id,phase,storage_path,duration_seconds) on public.liluc_work_evidence to authenticated;
create policy liluc_evidence_read on public.liluc_work_evidence for select to authenticated using (
 (select auth.uid()) is not null and exists(select 1 from public.jobs j where j.id=job_id and
 ((select liluc_private.is_admin()) or j.assigned_worker_id=(select auth.uid())))
);
create policy liluc_evidence_append on public.liluc_work_evidence for insert to authenticated with check (
 uploaded_by=(select auth.uid()) and exists(select 1 from public.jobs j where j.id=job_id and j.assigned_worker_id=(select auth.uid()))
);
-- Metadata is derived from Storage, not trusted from the app. Row-level authorization
-- and a row lock serialize additions to each open work log.
create function liluc_private.register_work_evidence() returns trigger
 language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid();
 log_row public.work_logs%rowtype;
 job_row public.jobs%rowtype;
 profile_row public.profiles%rowtype;
 obj storage.objects%rowtype;
 content_type text;
 bytes_text text;
 count_phase integer;
begin
 if actor is null then raise exception 'Sesión requerida' using errcode='42501';end if;
 select * into profile_row from public.profiles where id=actor;
 if not found or profile_row.role is distinct from 'worker' then raise exception 'Solo el operario puede adjuntar evidencias' using errcode='42501';end if;
 -- Lock job before log, as job closure also locks the job first.
 select * into log_row from public.work_logs where id=new.work_log_id;
 if not found then raise exception 'Parte no disponible' using errcode='42501';end if;
 select * into job_row from public.jobs where id=log_row.job_id for share;
 if not found or job_row.assigned_worker_id is distinct from actor then raise exception 'Servicio no autorizado' using errcode='42501';end if;
 if coalesce(job_row.status,'') in ('Finalizado','Finalizado con observaciones','Validado y cerrado') then raise exception 'Servicio cerrado';end if;
 select * into log_row from public.work_logs where id=new.work_log_id for update;
 if not found or log_row.worker_id is distinct from actor or log_row.job_id is distinct from job_row.id or log_row.ended_at is not null then raise exception 'Parte no disponible o cerrado' using errcode='42501';end if;
 if new.phase is null or new.phase not in ('before','during','after','video') then raise exception 'Fase no válida';end if;
 if split_part(new.storage_path,'/',1) is distinct from job_row.id::text or split_part(new.storage_path,'/',2) is distinct from log_row.id::text or
    new.storage_path !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|jpeg|png|webp|mp4|mov|webm)$' then raise exception 'Archivo no pertenece a esta intervención';end if;
 select * into obj from storage.objects where bucket_id='job-report-media' and name=new.storage_path;
 if not found or coalesce(obj.owner_id,obj.owner::text) is distinct from actor::text then raise exception 'Archivo no subido por este operario' using errcode='42501';end if;
 content_type:=lower(coalesce(obj.metadata->>'mimetype',''));
 bytes_text:=obj.metadata->>'size';
 if bytes_text is null or bytes_text !~ '^[0-9]{1,10}$' or bytes_text::bigint not between 1 and 52428800 then raise exception 'Tamaño de archivo no válido';end if;
 if new.phase='video' then
   if content_type not in ('video/mp4','video/quicktime','video/webm') or new.duration_seconds is null or new.duration_seconds<=0 or new.duration_seconds>50 then raise exception 'Vídeo inválido o superior a 50 segundos';end if;
 else
   if content_type not in ('image/jpeg','image/png','image/webp') or new.duration_seconds is not null then raise exception 'Fotografía inválida';end if;
 end if;
 select count(*) into count_phase from public.liluc_work_evidence where work_log_id=log_row.id and phase=new.phase;
 if count_phase>=(case when new.phase='video' then 1 else 4 end) then raise exception 'Límite de evidencias alcanzado';end if;
 new.job_id:=job_row.id;new.uploaded_by:=actor;
 new.uploader_name:=coalesce(nullif(btrim(profile_row.full_name),''),'Operario');
 new.mime_type:=content_type;new.file_bytes:=bytes_text::bigint;new.created_at:=clock_timestamp();
 return new;
end $$;
revoke all on function liluc_private.register_work_evidence() from public,anon,authenticated;
create trigger liluc_register_work_evidence before insert on public.liluc_work_evidence for each row execute function liluc_private.register_work_evidence();

-- Require stored objects for all four phases of the same work log.
-- Storage object ownership, type, and size were verified when registered.
create function liluc_private.work_evidence_complete(log_id uuid) returns boolean
 language sql stable security definer set search_path='' as $$
 select count(distinct e.phase)=4 from public.liluc_work_evidence e
 join storage.objects o on o.bucket_id='job-report-media' and o.name=e.storage_path
 where e.work_log_id=log_id and coalesce(o.owner_id,o.owner::text)=e.uploaded_by::text
$$;
revoke all on function liluc_private.work_evidence_complete(uuid) from public,anon,authenticated;

create function liluc_private.guard_work_evidence_close() returns trigger
 language plpgsql security definer set search_path='' as $$
declare service_status text;
begin
 if tg_op='INSERT' then
  select status into service_status from public.jobs where id=new.job_id for share;
  if not found or coalesce(service_status,'') in ('Finalizado','Finalizado con observaciones','Validado y cerrado') then raise exception 'Servicio cerrado o no disponible';end if;
  if new.ended_at is not null then raise exception 'Abre el parte antes de adjuntar las evidencias';end if;
  return new;
 end if;
 if (new.job_id,new.worker_id) is distinct from (old.job_id,old.worker_id) and
    exists(select 1 from public.liluc_work_evidence e where e.work_log_id=old.id) then
    raise exception 'No se puede cambiar la identidad de un parte con evidencias';
 end if;
 if old.ended_at is not null and new.ended_at is null and exists(select 1 from public.liluc_work_evidence e where e.work_log_id=old.id) then raise exception 'Un parte cerrado con evidencias no se puede reabrir';end if;
 if old.ended_at is null and new.ended_at is not null and not liluc_private.work_evidence_complete(old.id) then
  raise exception 'Faltan evidencias: antes, durante, después y vídeo';
 end if;
 return new;
end $$;
revoke all on function liluc_private.guard_work_evidence_close() from public,anon,authenticated;
create trigger liluc_guard_work_evidence_close before insert or update on public.work_logs for each row execute function liluc_private.guard_work_evidence_close();

create function liluc_private.guard_job_evidence_close() returns trigger
 language plpgsql security definer set search_path='' as $$
begin
 if coalesce(new.status,'') not in ('Finalizado','Finalizado con observaciones','Validado y cerrado') then return new;end if;
 if tg_op='INSERT' then raise exception 'Un nuevo servicio no puede crearse finalizado';end if;
 -- Already-closed legacy jobs are not retroactively altered.
 if coalesce(old.status,'') in ('Finalizado','Finalizado con observaciones','Validado y cerrado') then return new;end if;
 if not exists(select 1 from public.work_logs where job_id=new.id and ended_at is not null)
    or exists(select 1 from public.work_logs w where w.job_id=new.id and (w.ended_at is null or not liluc_private.work_evidence_complete(w.id))) then
    raise exception 'Finalización bloqueada: todos los partes deben estar cerrados con sus fotografías y vídeo';
 end if;
 return new;
end $$;
revoke all on function liluc_private.guard_job_evidence_close() from public,anon,authenticated;
create trigger liluc_guard_job_evidence_close before insert or update on public.jobs for each row execute function liluc_private.guard_job_evidence_close();
commit;
