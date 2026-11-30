create table public.doom_comments (
  id text primary key,
  milestone integer not null check (milestone between 0 and 2100),
  remark text not null check (char_length(btrim(remark)) between 1 and 160),
  style text not null check (char_length(style) between 1 and 32),
  enabled boolean not null default true
);

alter table public.doom_comments enable row level security;
revoke all on public.doom_comments from public, anon, authenticated;
grant select on public.doom_comments to anon, authenticated;
grant select, insert, update, delete on public.doom_comments to service_role;

create policy "Read enabled DOOM comments"
  on public.doom_comments for select to anon, authenticated
  using (enabled);

create index doom_comments_enabled_by_milestone on public.doom_comments(milestone, id) where enabled;
