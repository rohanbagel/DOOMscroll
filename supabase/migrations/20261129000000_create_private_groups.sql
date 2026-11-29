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

create table public.reel_group_members (
  group_id uuid not null references public.reel_groups (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  display_name text not null check (display_name = btrim(display_name) and char_length(display_name) between 1 and 32),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

alter table public.reel_group_members enable row level security;
revoke all on table public.reel_group_members from public, anon, authenticated;

create index reel_group_members_user_idx
  on public.reel_group_members (user_id, group_id);

create table public.reel_group_daily_totals (
  group_id uuid not null,
  user_id uuid not null,
  local_date date not null,
  reel_count integer not null check (reel_count >= 0),
  primary key (group_id, user_id, local_date),
  foreign key (group_id, user_id)
    references public.reel_group_members (group_id, user_id) on delete cascade
);

alter table public.reel_group_daily_totals enable row level security;
revoke all on table public.reel_group_daily_totals from public, anon, authenticated;

create function public.create_reel_group(p_name text, p_display_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  new_group_id uuid;
begin
  if caller is null then
    raise exception 'Sign in to create a group' using errcode = '42501';
  end if;

  insert into public.reel_groups (created_by, name)
    values (caller, btrim(p_name))
    on conflict (created_by, lower(name)) do update set name = reel_groups.name
    returning id into new_group_id;

  insert into public.reel_group_members (group_id, user_id, display_name)
    values (new_group_id, caller, btrim(p_display_name))
    on conflict (group_id, user_id) do nothing;

  return new_group_id;
end;
$$;

revoke all on function public.create_reel_group(text, text) from public, anon, authenticated;
grant execute on function public.create_reel_group(text, text) to authenticated;

create table public.reel_group_join_attempts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  window_started_at timestamptz not null,
  attempt_count integer not null check (attempt_count > 0)
);

alter table public.reel_group_join_attempts enable row level security;
revoke all on table public.reel_group_join_attempts from public, anon, authenticated;

create function public.join_reel_group(p_code text, p_display_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  target_group_id uuid;
  attempt_allowed boolean;
begin
  if caller is null then
    raise exception 'Sign in to join a group' using errcode = '42501';
  end if;

  insert into public.reel_group_join_attempts as attempts
    (user_id, window_started_at, attempt_count)
    values (caller, now(), 1)
    on conflict (user_id) do update
      set attempt_count = case when attempts.window_started_at <= now() - interval '1 minute'
        then 1 else attempts.attempt_count + 1 end,
      window_started_at = case when attempts.window_started_at <= now() - interval '1 minute'
        then now() else attempts.window_started_at end
      where attempts.window_started_at <= now() - interval '1 minute' or attempts.attempt_count < 10
    returning true into attempt_allowed;

  if attempt_allowed is not true then
    raise exception 'Try again in a minute' using errcode = 'P0001';
  end if;

  select groups.id into target_group_id
    from public.reel_groups as groups
    where groups.invite_code = lower(btrim(p_code));

  if target_group_id is null then
    return null; -- Commit the attempt even if the code was invalid.
  end if;

  insert into public.reel_group_members (group_id, user_id, display_name)
    values (target_group_id, caller, btrim(p_display_name))
    on conflict (group_id, user_id) do nothing;

  return target_group_id;
end;
$$;

revoke all on function public.join_reel_group(text, text) from public, anon, authenticated;
grant execute on function public.join_reel_group(text, text) to authenticated;

create function public.list_reel_groups()
returns table (id uuid, name text, invite_code text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  return query
    select groups.id, groups.name, groups.invite_code
    from public.reel_groups as groups
    join public.reel_group_members as members on members.group_id = groups.id
    where members.user_id = auth.uid()
    order by members.joined_at desc, groups.id;
end;
$$;

revoke all on function public.list_reel_groups() from public, anon, authenticated;
grant execute on function public.list_reel_groups() to authenticated;

create function public.read_reel_group_board(p_group_id uuid, p_date date)
returns table (member_id uuid, display_name text, reel_count integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
begin
  if caller is null or not exists (
    select 1 from public.reel_group_members as members
      where members.group_id = p_group_id and members.user_id = caller
  ) then
    raise exception 'Group is unavailable' using errcode = '42501';
  end if;

  return query
    select members.user_id, members.display_name, totals.reel_count
    from public.reel_group_members as members
    left join public.reel_group_daily_totals as totals
      on totals.group_id = members.group_id and totals.user_id = members.user_id
      and totals.local_date = p_date
    where members.group_id = p_group_id
    order by totals.reel_count nulls last, lower(members.display_name), members.user_id;
end;
$$;

revoke all on function public.read_reel_group_board(uuid, date) from public, anon, authenticated;
grant execute on function public.read_reel_group_board(uuid, date) to authenticated;

create function public.sync_reel_group_total(p_date date, p_reel_count integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  today_utc date := (now() at time zone 'UTC')::date;
begin
  if caller is null then
    raise exception 'Sign in to sync totals' using errcode = '42501';
  end if;

  if p_date is null or p_date < today_utc - 1 or p_date > today_utc + 1
    or p_reel_count is null or p_reel_count < 0 then
    raise exception 'Invalid daily total' using errcode = '22023';
  end if;

  insert into public.reel_group_daily_totals as totals (group_id, user_id, local_date, reel_count)
    select members.group_id, members.user_id, p_date, p_reel_count
      from public.reel_group_members as members
      where members.user_id = caller
      order by members.group_id
      for key share
    on conflict (group_id, user_id, local_date) do update
      set reel_count = excluded.reel_count
      where excluded.reel_count > totals.reel_count;
end;
$$;

revoke all on function public.sync_reel_group_total(date, integer) from public, anon, authenticated;
grant execute on function public.sync_reel_group_total(date, integer) to authenticated;

create function public.leave_reel_group(p_group_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.reel_group_members as members
    where members.group_id = p_group_id and members.user_id = auth.uid();
end;
$$;

revoke all on function public.leave_reel_group(uuid) from public, anon, authenticated;
grant execute on function public.leave_reel_group(uuid) to authenticated;
