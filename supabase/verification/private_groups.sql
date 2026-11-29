-- Run against a disposable or local database after applying the migrations.
-- All fixtures and writes are rolled back.
begin;
set local plpgsql.check_asserts = on;

insert into auth.users (id) values
  ('9aecb961-578c-4478-a582-196ab33610f5'),
  ('9aecb961-578c-4478-a582-196ab33610f6'),
  ('9aecb961-578c-4478-a582-196ab33610f7');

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
  assert (select display_name from public.read_reel_group_board(first_id, current_date)) = 'Alex',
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

rollback;
