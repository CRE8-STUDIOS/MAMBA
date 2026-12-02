-- Invite-only accounts for the admin. Run once in the Supabase SQL Editor
-- (after 20261203120000_admin.sql). Safe to run more than once.
--
-- "Create account" on /admin/signup only works for emails an admin has put on
-- the list in public.admins (the Admins page in the admin). Every other new
-- account is refused by the database itself, so strangers can't sign up, even
-- by talking to Supabase directly. This also applies to "Add user" in the
-- Supabase dashboard: add the email to public.admins first.


-- ---- Refuse new accounts for emails that aren't invited ----------------------

create or replace function public.only_invited_signups()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.admins where lower(email) = lower(new.email)) then
    raise exception 'This email is not invited to the MAMBA admin';
  end if;
  return new;
end;
$$;

drop trigger if exists only_invited_signups on auth.users;
create trigger only_invited_signups
  before insert on auth.users
  for each row execute function public.only_invited_signups();


-- ---- Admins can manage the list of admins --------------------------------------
-- They can see it, add an email and remove one, but never their own email,
-- so nobody can lock themselves (and with that everyone) out by accident.

grant select, insert, delete on public.admins to authenticated;

drop policy if exists "admins: admin read" on public.admins;
create policy "admins: admin read"
  on public.admins for select
  to authenticated
  using (public.is_admin());

drop policy if exists "admins: admin add" on public.admins;
create policy "admins: admin add"
  on public.admins for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "admins: admin remove others" on public.admins;
create policy "admins: admin remove others"
  on public.admins for delete
  to authenticated
  using (public.is_admin() and email <> (auth.jwt() ->> 'email'));
