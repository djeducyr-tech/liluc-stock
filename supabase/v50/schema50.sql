-- LiLuc-Pruebas V50. Private, server-generated contact deadlines; no backfill
-- of old test jobs and no mutation of the V49 chat/push schema.
create table public.liluc_contact_deadlines50(
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null unique references public.jobs(id) on delete cascade,
  worker_id uuid not null references public.profiles(id) on delete cascade,
  urgent boolean not null,
  starts_at timestamptz not null,
  deadline_at timestamptz not null,
  check(deadline_at=starts_at+case when urgent then interval '30 minutes' else interval '60 minutes' end)
);
create index liluc_contact50_worker on public.liluc_contact_deadlines50(worker_id,deadline_at);
create table public.liluc_contact_events50(
  id uuid primary key default gen_random_uuid(),
  deadline_id uuid not null references public.liluc_contact_deadlines50(id) on delete cascade,
  stage integer not null check(stage between 1 and 3),
  due_at timestamptz not null,
  expires_at timestamptz not null,
  next_attempt_at timestamptz not null,
  state text not null default 'pending' check(state in ('pending','sending','sent','failed','skipped','no_device')),
  attempts integer not null default 0 check(attempts between 0 and 4),
  sent_count integer not null default 0 check(sent_count>=0),
  failed_count integer not null default 0 check(failed_count>=0),
  sent_at timestamptz,
  unique(deadline_id,stage),
  check(expires_at>due_at)
);
create index liluc_contact50_due on public.liluc_contact_events50(next_attempt_at) where state in ('pending','sending');
-- A V50 subscription uses the already proven V49 web push transport. Only
-- consenting V50 subscriptions can receive the new contact reminders.
create table public.liluc_contact_devices50(
  endpoint text primary key references public.liluc_push_devices49(endpoint) on delete cascade,
  registered_at timestamptz not null default now()
);
create table public.liluc_contact_config50(
  id integer primary key check(id=1),
  dispatch_secret text not null default(replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-',''))
);
insert into public.liluc_contact_config50(id) values(1);
create table public.liluc_contact_nonces50(nonce uuid primary key, created_at timestamptz not null default now());
alter table public.liluc_contact_deadlines50 enable row level security;
alter table public.liluc_contact_events50 enable row level security;
alter table public.liluc_contact_devices50 enable row level security;
alter table public.liluc_contact_config50 enable row level security;
alter table public.liluc_contact_nonces50 enable row level security;
revoke all on public.liluc_contact_deadlines50,public.liluc_contact_events50,public.liluc_contact_devices50,public.liluc_contact_config50,public.liluc_contact_nonces50 from public,anon,authenticated;
grant select on public.liluc_contact_deadlines50,public.liluc_contact_config50 to service_role;
grant select,update on public.liluc_contact_events50 to service_role;
grant select,insert,update,delete on public.liluc_contact_devices50,public.liluc_contact_nonces50 to service_role;
