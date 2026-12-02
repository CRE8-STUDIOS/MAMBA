-- Admin access for the /admin portal, and the site_text table for every fixed
-- word on the site. Run once in the Supabase SQL Editor. Safe to run more
-- than once: everything checks whether it already exists first.
--
-- Before this, any signed-in Supabase user could change content. Now only
-- emails listed in public.admins can: the database itself checks it, so it
-- also holds if someone gets past the admin pages.


-- ---- Who is an admin ---------------------------------------------------------

create table if not exists public.admins (
  email text primary key
);

comment on table public.admins is
  'Emails that may edit the site. Add one with: insert into public.admins (email) values (''you@example.com'');';

-- No policies: the list can't be read or changed through the API at all.
alter table public.admins enable row level security;

-- True when the signed-in user's email is in public.admins. "security definer"
-- lets it look in admins even though nobody can read that table directly.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admins where email = (auth.jwt() ->> 'email')
  );
$$;


-- ---- Every fixed word on the site ----------------------------------------------
-- One row per text, e.g. key 'menu.work' → value 'Work'. The site shows its
-- built-in word when a key has no row or an empty value.

create table if not exists public.site_text (
  key        text primary key check (key ~ '^[a-z0-9_.]+$'),
  value      text not null default '',
  updated_at timestamptz not null default now()
);

comment on table public.site_text is
  'Fixed words on the site (menu, buttons, labels, page titles). Empty = the built-in word.';

alter table public.site_text enable row level security;

drop trigger if exists site_text_set_updated_at on public.site_text;
create trigger site_text_set_updated_at
  before update on public.site_text
  for each row execute function public.set_updated_at();

drop policy if exists "site_text: public read" on public.site_text;
create policy "site_text: public read"
  on public.site_text for select
  to anon, authenticated
  using (true);


-- ---- Admin-only writing on every content table ---------------------------------
-- The old "authenticated write" / "authenticated read all" policies let any
-- signed-in user in; they are replaced by one "admin all" policy per table.
-- Visitors keep reading what is published, signed in or not.

grant select, insert, update, delete
  on public.profile, public.digitals, public.projects, public.project_images,
     public.portfolio_spreads, public.magazine_issues, public.magazine_pages, public.site_text
  to authenticated;

drop policy if exists "profile: authenticated write"            on public.profile;
drop policy if exists "digitals: authenticated write"           on public.digitals;
drop policy if exists "projects: authenticated read all"        on public.projects;
drop policy if exists "projects: authenticated write"           on public.projects;
drop policy if exists "project_images: authenticated read all"  on public.project_images;
drop policy if exists "project_images: authenticated write"     on public.project_images;
drop policy if exists "portfolio_spreads: authenticated write"  on public.portfolio_spreads;

-- Published projects and their galleries: readable by everyone again (before,
-- signed-in users read them through the policy that is now gone)
drop policy if exists "projects: public read published" on public.projects;
create policy "projects: public read published"
  on public.projects for select
  to anon, authenticated
  using (is_published = true);

drop policy if exists "project_images: public read published" on public.project_images;
create policy "project_images: public read published"
  on public.project_images for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.projects p
      where p.id = project_images.project_id and p.is_published = true
    )
  );

-- Admins: read everything (drafts too), add, change and delete
do $$
declare
  t text;
begin
  foreach t in array array[
    'profile', 'digitals', 'projects', 'project_images', 'portfolio_spreads',
    'magazine_issues', 'magazine_pages', 'site_text'
  ] loop
    execute format('drop policy if exists "%1$s: admin all" on public.%1$I', t);
    execute format(
      'create policy "%1$s: admin all" on public.%1$I for all to authenticated
         using (public.is_admin()) with check (public.is_admin())',
      t
    );
  end loop;
end $$;


-- ---- Storage: only admins upload, replace and delete files ---------------------
-- Both buckets stay public (every file has a link the site shows). Storage
-- only deletes files the user may also select, so admins get a select policy.

drop policy if exists "media: authenticated upload" on storage.objects;
drop policy if exists "media: authenticated update" on storage.objects;
drop policy if exists "media: authenticated delete" on storage.objects;

do $$
declare
  b text;
begin
  foreach b in array array['media', 'magazine'] loop
    execute format('drop policy if exists "%1$s: admin select" on storage.objects', b);
    execute format('drop policy if exists "%1$s: admin upload" on storage.objects', b);
    execute format('drop policy if exists "%1$s: admin update" on storage.objects', b);
    execute format('drop policy if exists "%1$s: admin delete" on storage.objects', b);

    execute format(
      'create policy "%1$s: admin select" on storage.objects for select to authenticated
         using (bucket_id = %1$L and public.is_admin())', b);
    execute format(
      'create policy "%1$s: admin upload" on storage.objects for insert to authenticated
         with check (bucket_id = %1$L and public.is_admin())', b);
    execute format(
      'create policy "%1$s: admin update" on storage.objects for update to authenticated
         using (bucket_id = %1$L and public.is_admin())
         with check (bucket_id = %1$L and public.is_admin())', b);
    execute format(
      'create policy "%1$s: admin delete" on storage.objects for delete to authenticated
         using (bucket_id = %1$L and public.is_admin())', b);
  end loop;
end $$;


-- ---- Add the admin(s) ----------------------------------------------------------
-- Replace with the email you sign in with (the account itself is made in
-- Supabase: Authentication → Users → Add user):
-- insert into public.admins (email) values ('you@example.com') on conflict do nothing;
