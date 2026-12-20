-- Messages are never directly exposed to the browser. The Edge Function checks
-- the authenticated sender/recipient pair for every read and write.
create table public.liluc_chat_messages49 (
  id uuid primary key,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  urgent boolean not null default false,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  check (sender_id <> recipient_id)
);
create index liluc_chat49_sender on public.liluc_chat_messages49(sender_id,recipient_id,created_at desc);
create index liluc_chat49_recipient on public.liluc_chat_messages49(recipient_id,sender_id,created_at desc);
create index liluc_chat49_unread on public.liluc_chat_messages49(recipient_id) where read_at is null;
alter table public.liluc_chat_messages49 enable row level security;
revoke all on public.liluc_chat_messages49 from public,anon,authenticated;
grant select,insert,update on public.liluc_chat_messages49 to service_role;
-- LiLuc-Pruebas V49: server-only push records. No existing table values are modified.
create table public.liluc_push_config49 (
  id integer primary key check (id=1),
  dispatch_secret text not null default (replace(gen_random_uuid()::text,'-','') || replace(gen_random_uuid()::text,'-','')),
  vapid_public text,
  vapid_private text,
  created_at timestamptz not null default now(),
  check ((vapid_public is null)=(vapid_private is null))
);
insert into public.liluc_push_config49(id) values (1);

create table public.liluc_push_devices49 (
  endpoint text primary key check (length(endpoint) between 16 and 2048),
  worker_id uuid not null references public.profiles(id) on delete cascade,
  session_id uuid not null,
  p256dh text not null check (length(p256dh) between 80 and 100),
  auth_secret text not null check (length(auth_secret) between 20 and 30),
  updated_at timestamptz not null default now()
);
create index liluc_push_devices49_worker on public.liluc_push_devices49(worker_id);

create table public.liluc_push_events49 (
  id uuid primary key default gen_random_uuid(),
  job_id uuid references public.jobs(id) on delete cascade,
  chat_message_id uuid unique references public.liluc_chat_messages49(id) on delete cascade,
  check ((job_id is null) <> (chat_message_id is null)),
  worker_id uuid not null references public.profiles(id) on delete cascade,
  urgent boolean not null,
  created_at timestamptz not null default now(),
  state text not null default 'pending' check(state in ('pending','sending','sent','no_device','failed','cancelled','expired')),
  attempts integer not null default 0 check(attempts between 0 and 4),
  next_attempt_at timestamptz not null default now(),
  sent_count integer not null default 0 check(sent_count>=0),
  failed_count integer not null default 0 check(failed_count>=0),
  sent_at timestamptz,
  ack_at timestamptz
);
create index liluc_push_events49_dispatch on public.liluc_push_events49(next_attempt_at) where state in ('pending','sending');
create index liluc_push_events49_jobs on public.liluc_push_events49(job_id,created_at desc);
create index liluc_push_events49_worker on public.liluc_push_events49(worker_id,job_id);
alter table public.liluc_push_config49 enable row level security;
alter table public.liluc_push_devices49 enable row level security;
alter table public.liluc_push_events49 enable row level security;
revoke all on public.liluc_push_config49,public.liluc_push_devices49,public.liluc_push_events49 from public,anon,authenticated;
grant select,insert,update,delete on public.liluc_push_config49,public.liluc_push_devices49,public.liluc_push_events49 to service_role;

create table public.liluc_push_dispatch_nonces49(
  nonce uuid primary key,
  created_at timestamptz not null default now()
);
alter table public.liluc_push_dispatch_nonces49 enable row level security;
revoke all on public.liluc_push_dispatch_nonces49 from public,anon,authenticated;
grant select,insert,delete on public.liluc_push_dispatch_nonces49 to service_role;
