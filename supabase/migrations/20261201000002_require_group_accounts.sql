begin;

create schema doomscroll_private;
revoke all on schema doomscroll_private from public, anon, authenticated;

alter function public.create_reel_group(text, text) set schema doomscroll_private;
alter function public.join_reel_group(text, text) set schema doomscroll_private;
revoke all on function doomscroll_private.create_reel_group(text, text) from public, anon, authenticated;
revoke all on function doomscroll_private.join_reel_group(text, text) from public, anon, authenticated;

create function doomscroll_private.group_account_username()
returns text
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  username text;
begin
  select split_part(u.email, '@', 1) into username
    from auth.users as u
    where u.id = auth.uid()
      and not u.is_anonymous
      and u.email_confirmed_at is not null
      and u.email ~ '^[a-z0-9_]{3,24}@accounts\.doomscroll\.invalid$';
  if username is null then
    raise exception 'A DOOMscroll Groups account is required' using errcode = '42501';
  end if;
  return username;
end;
$$;
revoke all on function doomscroll_private.group_account_username() from public, anon, authenticated;

-- Keep the RPC signatures stable for installed clients. The username comes
-- from the authenticated account rather than from the submitted display name.
create function public.create_reel_group(p_name text, p_display_name text)
returns uuid
language sql
security definer
set search_path = ''
as $$
  select doomscroll_private.create_reel_group(p_name, doomscroll_private.group_account_username());
$$;
revoke all on function public.create_reel_group(text, text) from public, anon, authenticated;
grant execute on function public.create_reel_group(text, text) to authenticated;

create function public.join_reel_group(p_code text, p_display_name text)
returns uuid
language sql
security definer
set search_path = ''
as $$
  select doomscroll_private.join_reel_group(p_code, doomscroll_private.group_account_username());
$$;
revoke all on function public.join_reel_group(text, text) from public, anon, authenticated;
grant execute on function public.join_reel_group(text, text) to authenticated;

commit;
