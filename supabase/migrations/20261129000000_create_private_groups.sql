create table public.reel_groups (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users (id) on delete cascade,
  name text not null check (name = btrim(name) and char_length(name) between 1 and 48),
  invite_code text not null unique default left(replace(gen_random_uuid()::text, '-', ''), 16),
  created_at timestamptz not null default now()
);

alter table public.reel_groups enable row level security;
revoke all on table public.reel_groups from public, anon, authenticated;

create unique index reel_groups_owner_name_idx
  on public.reel_groups (created_by, lower(name));
