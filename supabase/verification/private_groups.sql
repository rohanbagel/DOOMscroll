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

rollback;
