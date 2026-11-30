-- Run locally or against a disposable project. All changes are rolled back.
begin;
set local plpgsql.check_asserts = on;
insert into public.doom_comments values ('verification-disabled', 50, 'Hidden remark', 'test', false);

set local role anon;
do $$
begin
  assert exists (select 1 from public.doom_comments where milestone = 2000), 'Catalog requires an account';
  assert not exists (select 1 from public.doom_comments where id = 'verification-disabled'), 'Disabled line leaked';
  begin
    insert into public.doom_comments values ('verification-write', 50, 'Blocked remark', 'test', true);
    raise exception 'A public client wrote to the catalog';
  exception when insufficient_privilege then null;
  end;
end;
$$;

set local role authenticated;
do $$
begin
  assert not exists (select 1 from public.doom_comments where id = 'verification-disabled'), 'Disabled line leaked';
  begin
    delete from public.doom_comments;
    raise exception 'A signed-in client could edit the catalog';
  exception when insufficient_privilege then null;
  end;
end;
$$;
rollback;
