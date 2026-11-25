create table public.leaderboard (
  id bigint generated always as identity primary key,
  user_name text not null,
  group_code text not null,
  date date not null default current_date,
  reel_count integer not null default 0 check (reel_count >= 0),
  last_synced timestamptz not null default now(),
  constraint unique_user_group_date unique (user_name, group_code, date)
);

alter table public.leaderboard enable row level security;
revoke all on table public.leaderboard from anon, authenticated;
grant select, insert, update, delete on table public.leaderboard to service_role;
