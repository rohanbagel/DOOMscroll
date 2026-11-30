-- Run against a disposable or local database after applying the migrations.
-- All fixtures and writes are rolled back.
begin;
set local plpgsql.check_asserts = on;

insert into auth.users (id, email, email_confirmed_at, is_anonymous) values
  ('9aecb961-578c-4478-a582-196ab33610f5', 'alex@accounts.doomscroll.invalid', now(), false),
  ('9aecb961-578c-4478-a582-196ab33610f6', 'sam@accounts.doomscroll.invalid', now(), false),
  ('9aecb961-578c-4478-a582-196ab33610f7', 'jamie@accounts.doomscroll.invalid', now(), false),
  ('9aecb961-578c-4478-a582-196ab33610f8', null, null, true);

set local role anon;

do $$
begin
  perform public.list_reel_groups();
  raise exception 'An unauthenticated client could list groups';
exception when insufficient_privilege then
  null;
end;
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub', '9aecb961-578c-4478-a582-196ab33610f8', true);

do $$
begin
  begin
    perform public.create_reel_group('Anonymous Group', 'Anonymous');
    raise exception 'An anonymous account could create a group';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.join_reel_group('0000000000000000', 'Anonymous');
    raise exception 'An anonymous account could join a group';
  exception when insufficient_privilege then null;
  end;
end;
$$;

select set_config('request.jwt.claim.sub', '9aecb961-578c-4478-a582-196ab33610f5', true);

do $$
declare
  first_id uuid;
  second_id uuid;
  code text;
begin
  first_id := public.create_reel_group('  SQL Verification  ', 'Alex');
  second_id := public.create_reel_group('sql verification', 'Different name');
  assert first_id = second_id, 'Retried group creation made a duplicate';
  select invite_code into code from public.list_reel_groups() where id = first_id;
  assert code ~ '^[0-9a-f]{16}$', 'Unexpected invite format';
  assert (select display_name from public.read_reel_group_board(first_id, current_date)) = 'alex',
    'The owner membership was not created or a retry changed the display name';
  perform set_config('doomscroll.test_group_id', first_id::text, true);
  perform set_config('doomscroll.test_group_code', code, true);
end;
$$;

select set_config('request.jwt.claim.sub', '9aecb961-578c-4478-a582-196ab33610f6', true);

do $$
declare
  target_id uuid := current_setting('doomscroll.test_group_id')::uuid;
  code text := current_setting('doomscroll.test_group_code');
begin
  assert not exists (select 1 from public.list_reel_groups()), 'Group leaked to outsider';
  begin
    perform public.read_reel_group_board(target_id, current_date);
    raise exception 'Outsider could read member rankings';
  exception when insufficient_privilege then
    null;
  end;

  assert public.join_reel_group('not a real code', 'Sam') is null, 'An invalid invite joined a group';
  assert public.join_reel_group('  ' || upper(code) || '  ', 'Sam') = target_id, 'Valid invite failed';
  assert public.join_reel_group(code, 'Different name') = target_id, 'Retry failed';
  assert (select count(*) from public.read_reel_group_board(target_id, current_date)) = 2,
    'Expected exactly two members';
end;
$$;

do $$
declare
  target_id uuid := current_setting('doomscroll.test_group_id')::uuid;
  day date := (now() at time zone 'UTC')::date;
begin
  perform public.sync_reel_group_total(day, 0);
  assert (select reel_count from public.read_reel_group_board(target_id, day) where display_name = 'sam') = 0,
    'Zero should be a reported count';
  perform public.sync_reel_group_total(day, 7);
  perform public.sync_reel_group_total(day, 7);
  perform public.sync_reel_group_total(day, 4);
  assert (select reel_count from public.read_reel_group_board(target_id, day) where display_name = 'sam') = 7,
    'Duplicate or stale sync changed the count';
  assert (select reel_count from public.read_reel_group_board(target_id, day) where display_name = 'alex') is null,
    'Sync wrote another member’s total';
end;
$$;

do $$
declare
  target_id uuid := current_setting('doomscroll.test_group_id')::uuid;
  private_id uuid := public.create_reel_group('SQL Other Group', 'Sam');
  day date := (now() at time zone 'UTC')::date;
begin
  perform public.sync_reel_group_total(day + 1, 3);
  assert (select reel_count from public.read_reel_group_board(private_id, day + 1)) = 3,
    'Sync missed a current membership';
  assert (select reel_count from public.read_reel_group_board(private_id, day)) is null,
    'Sync leaked a count into another date';
  assert (select reel_count from public.read_reel_group_board(target_id, day) where display_name = 'sam') = 7,
    'Tomorrow’s total changed the previous day';
  begin
    perform public.sync_reel_group_total(day + 2, 3);
    raise exception 'Sync accepted a date outside the supported offset';
  exception when invalid_parameter_value then
    null;
  end;
end;
$$;

do $$
declare
  target_id uuid := current_setting('doomscroll.test_group_id')::uuid;
  code text := current_setting('doomscroll.test_group_code');
  day date := (now() at time zone 'UTC')::date;
begin
  perform public.leave_reel_group(target_id);
  perform public.sync_reel_group_total(day, 12);
  assert not exists (select 1 from public.list_reel_groups() where id = target_id), 'Departure kept membership';
  begin
    perform public.read_reel_group_board(target_id, day);
    raise exception 'Former member could still read the group';
  exception when insufficient_privilege then
    null;
  end;

  perform public.join_reel_group(code, 'Sam');
  assert (select reel_count from public.read_reel_group_board(target_id, day) where display_name = 'sam') is null,
    'Departure retained a shared total';
end;
$$;

select set_config('request.jwt.claim.sub', '9aecb961-578c-4478-a582-196ab33610f7', true);

do $$
begin
  for attempt in 1..10 loop
    perform public.join_reel_group('not a real code', 'Jamie');
  end loop;
  begin
    perform public.join_reel_group(current_setting('doomscroll.test_group_code'), 'Jamie');
    raise exception 'Invite throttling did not activate' using errcode = 'XX000';
  exception when raise_exception then
    assert sqlerrm = 'Try again in a minute', 'Unexpected join failure';
  end;

  begin
    perform 1 from public.reel_group_daily_totals;
    raise exception 'The private daily totals table is exposed';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;

rollback;
