create table public.liluc_dami52_budget (
  id smallint primary key check (id=1),
  used integer not null default 0 check (used between 0 and 20)
);
alter table public.liluc_dami52_budget enable row level security;
revoke all on table public.liluc_dami52_budget from public, anon, authenticated;
grant select, update on table public.liluc_dami52_budget to service_role;
insert into public.liluc_dami52_budget (id, used) values (1, 0);
