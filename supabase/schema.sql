-- =============================================================================
-- MAMBA portfolio — Supabase schema
--
-- Paste this whole file into Supabase → SQL Editor → New query → Run.
-- It is safe to run more than once: tables use IF NOT EXISTS, and policies,
-- triggers and the bucket are dropped/upserted before being (re)created.
--
-- Contents
--   0. Extensions & helpers
--   1. profile
--   2. digitals
--   3. projects
--   4. project_images
--   5. portfolio_spreads
--   6. Grants (which API roles may touch which tables)
--   7. Row Level Security policies
--   8. Storage bucket "media"
--   9. Example rows
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 0. EXTENSIONS & HELPERS
-- -----------------------------------------------------------------------------

-- gen_random_uuid() is built into Postgres 13+, which Supabase uses.
-- pgcrypto is enabled anyway in case an older project needs it.
create extension if not exists pgcrypto;

-- Trigger function: sets updated_at to now() whenever a row is updated,
-- so you never have to fill it in by hand.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;


-- -----------------------------------------------------------------------------
-- 1. PROFILE — one row with the model's info (Digitals page + home)
-- -----------------------------------------------------------------------------

create table if not exists public.profile (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,

  -- Measurements in centimetres (whole numbers; change to numeric(5,1)
  -- if you need half centimetres).
  height_cm       smallint check (height_cm between 50 and 250),
  bust_cm         smallint check (bust_cm   between 30 and 200),
  waist_cm        smallint check (waist_cm  between 30 and 200),
  hips_cm         smallint check (hips_cm   between 30 and 200),

  -- Sizes are text because they can look like "S", "36", "EU 38", "8.5".
  top_size        text,
  bottom_size     text,
  shoe_size       text,

  hair            text,
  eyes            text,
  bio             text,

  headshot_url    text,
  hero_media_url  text,   -- video for the home hero
  hero_poster_url text,   -- still image shown while the hero video loads
  menu_character_url text, -- spray-painting character in the menu (every page); empty = none
  work_modelling_cover_url text, -- background of the MODEL panel on /work; empty = light grey
  work_content_cover_url   text, -- background of the CONTENT CREATION panel on /work; empty = light grey
  instagram_url   text,
  tiktok_url      text,

  updated_at      timestamptz not null default now()
);

comment on table public.profile is
  'Single row with the model''s info, shown on the home and Digitals pages.';

-- Columns added after the first version. CREATE TABLE IF NOT EXISTS skips an
-- existing table, so these make sure a database created earlier gets them too.
alter table public.profile add column if not exists hero_poster_url text;

-- menu_image_url (the old menu sticker) was renamed to menu_character_url.
-- Rename it in a database that still has the old name, then make sure it exists.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profile' and column_name = 'menu_image_url'
  ) then
    alter table public.profile rename column menu_image_url to menu_character_url;
  end if;
end $$;
alter table public.profile add column if not exists menu_character_url text;
alter table public.profile add column if not exists work_modelling_cover_url text;
alter table public.profile add column if not exists work_content_cover_url text;

-- Guarantees the table can only ever hold ONE row: every row would have the
-- same value (true) in this index, so a second insert fails.
create unique index if not exists profile_single_row
  on public.profile ((true));

-- Keep updated_at current on every edit.
drop trigger if exists profile_set_updated_at on public.profile;
create trigger profile_set_updated_at
  before update on public.profile
  for each row execute function public.set_updated_at();


-- -----------------------------------------------------------------------------
-- 2. DIGITALS — photos in the 2x2 grid on the Digitals page
-- -----------------------------------------------------------------------------

create table if not exists public.digitals (
  id          uuid primary key default gen_random_uuid(),
  image_url   text not null,
  alt_text    text not null default '',   -- describe the photo for screen readers
  sort_order  integer not null default 0, -- lower numbers show first
  created_at  timestamptz not null default now()
);

comment on table public.digitals is
  'Photos for the 2x2 grid on the Digitals page, ordered by sort_order.';

create index if not exists digitals_sort_order_idx
  on public.digitals (sort_order);


-- -----------------------------------------------------------------------------
-- 3. PROJECTS — every piece of work (Work pages + project detail page)
-- -----------------------------------------------------------------------------

create table if not exists public.projects (
  id               uuid primary key default gen_random_uuid(),

  -- Used in URLs such as project.html?slug=cold-culture.
  -- Lowercase letters, numbers and single hyphens only.
  slug             text not null unique
                   check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),

  title            text not null,
  category         text not null
                   check (category in ('modelling', 'content_creation')),
  type             text not null,

  brand_name       text,
  brand_logo_url   text,
  cover_image_url  text,
  description      text,

  -- Big landscape image or video at the top of the detail page.
  -- Empty hero_url = the detail page uses cover_image_url instead.
  hero_url         text,
  hero_type        text not null default 'image'
                   check (hero_type in ('image', 'video')),

  -- Background colour of the detail page. Defaults to the brand brown.
  theme_color      text not null default '#33240f'
                   check (theme_color ~ '^#[0-9a-fA-F]{6}$'),

  -- Drafts stay hidden from the public site until this is set to true.
  is_published     boolean not null default false,
  sort_order       integer not null default 0,
  created_at       timestamptz not null default now(),

  -- The allowed "type" depends on the category:
  --   modelling        → brand, campaign, runway, magazine
  --   content_creation → brand, concept
  constraint projects_type_matches_category check (
    (category = 'modelling'        and type in ('brand', 'campaign', 'runway', 'magazine'))
    or
    (category = 'content_creation' and type in ('brand', 'concept'))
  )
);

comment on table public.projects is
  'All work. Only rows with is_published = true are visible to the public site.';

-- Columns added after the first version (see migrations/20261202120000_work_pages.sql),
-- so a database created earlier gets them too.
alter table public.projects add column if not exists hero_url text;
alter table public.projects add column if not exists hero_type text not null default 'image';
alter table public.projects drop constraint if exists projects_hero_type_check;
alter table public.projects add constraint projects_hero_type_check
  check (hero_type in ('image', 'video'));

-- Work pages sort by sort_order and filter by category/type.
create index if not exists projects_sort_order_idx
  on public.projects (sort_order);

create index if not exists projects_category_type_idx
  on public.projects (category, type);

-- (slug already has an index because it is UNIQUE.)


-- -----------------------------------------------------------------------------
-- 4. PROJECT_IMAGES — gallery images on a project detail page
-- -----------------------------------------------------------------------------

create table if not exists public.project_images (
  id          uuid primary key default gen_random_uuid(),

  -- Deleting a project deletes its gallery images too.
  project_id  uuid not null
              references public.projects (id) on delete cascade,

  image_url   text not null,
  alt_text    text not null default '',
  sort_order  integer not null default 0,

  -- What image_url is; videos play muted and looping on the detail page
  media_type  text not null default 'image'
              check (media_type in ('image', 'video'))
);

-- Added after the first version, so a database created earlier gets it too.
alter table public.project_images add column if not exists media_type text not null default 'image';
alter table public.project_images drop constraint if exists project_images_media_type_check;
alter table public.project_images add constraint project_images_media_type_check
  check (media_type in ('image', 'video', 'text'));

-- The detail page is built from these rows as blocks (see
-- migrations/20261203140000_project_blocks.sql): a photo, a video or a text,
-- half the width or the full width.
alter table public.project_images alter column image_url drop not null;
alter table public.project_images add column if not exists body text;
alter table public.project_images add column if not exists size text not null default 'half';
alter table public.project_images drop constraint if exists project_images_size_check;
alter table public.project_images add constraint project_images_size_check
  check (size in ('half', 'full'));
alter table public.project_images drop constraint if exists project_images_content_check;
alter table public.project_images add constraint project_images_content_check
  check (
    (media_type = 'text' and body is not null)
    or (media_type <> 'text' and image_url is not null)
  );

comment on table public.project_images is
  'The blocks of one project''s detail page: photos, videos and texts, half or full width.';

-- Videos can get a sound on/off button (migrations/20261203150000_video_sound.sql)
alter table public.project_images add column if not exists has_sound boolean not null default false;
alter table public.projects add column if not exists hero_sound boolean not null default false;

-- The detail page asks for "images of project X, in order", so one index on
-- both columns covers the lookup and the sorting (and the foreign key).
create index if not exists project_images_project_sort_idx
  on public.project_images (project_id, sort_order);

create index if not exists project_images_sort_order_idx
  on public.project_images (sort_order);


-- -----------------------------------------------------------------------------
-- 5. PORTFOLIO_SPREADS — magazine spreads in the Portfolio slider
-- -----------------------------------------------------------------------------

create table if not exists public.portfolio_spreads (
  id          uuid primary key default gen_random_uuid(),
  image_url   text not null,
  caption     text,          -- e.g. "PUMA X HORATI"
  note        text,          -- small red text under the caption

  -- Optional link to the related project. If that project is deleted,
  -- the spread stays and the link is simply cleared.
  project_id  uuid
              references public.projects (id) on delete set null,

  sort_order  integer not null default 0
);

comment on table public.portfolio_spreads is
  'Magazine spreads for the Portfolio slider, optionally linked to a project.';

create index if not exists portfolio_spreads_sort_order_idx
  on public.portfolio_spreads (sort_order);

create index if not exists portfolio_spreads_project_id_idx
  on public.portfolio_spreads (project_id);


-- -----------------------------------------------------------------------------
-- 6. GRANTS
-- Supabase's API connects as "anon" (visitors) or "authenticated" (signed-in
-- users). Grants decide which commands a role may attempt at all; the RLS
-- policies in section 7 then decide which ROWS it may see or change.
-- -----------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;

grant select
  on public.profile, public.digitals, public.projects,
     public.project_images, public.portfolio_spreads
  to anon, authenticated;

grant insert, update, delete
  on public.profile, public.digitals, public.projects,
     public.project_images, public.portfolio_spreads
  to authenticated;


-- -----------------------------------------------------------------------------
-- 7. ROW LEVEL SECURITY
-- With RLS on, nobody can read or write a row unless a policy allows it.
--   • Visitors (anon) can read everything public.
--   • Unpublished projects — and their gallery images — are hidden from them.
--   • Admins (emails in public.admins, see section 7b) can read everything,
--     including drafts, and can insert, update and delete. Other signed-in
--     users have no extra rights.
-- -----------------------------------------------------------------------------

alter table public.profile           enable row level security;
alter table public.digitals          enable row level security;
alter table public.projects          enable row level security;
alter table public.project_images    enable row level security;
alter table public.portfolio_spreads enable row level security;


-- ---- profile ---------------------------------------------------------------

drop policy if exists "profile: public read"        on public.profile;
drop policy if exists "profile: authenticated write" on public.profile;

create policy "profile: public read"
  on public.profile for select
  to anon, authenticated
  using (true);


-- ---- digitals --------------------------------------------------------------

drop policy if exists "digitals: public read"         on public.digitals;
drop policy if exists "digitals: authenticated write" on public.digitals;

create policy "digitals: public read"
  on public.digitals for select
  to anon, authenticated
  using (true);


-- ---- projects --------------------------------------------------------------

drop policy if exists "projects: public read published" on public.projects;
drop policy if exists "projects: authenticated read all" on public.projects;
drop policy if exists "projects: authenticated write"   on public.projects;

-- Visitors only see published projects.
create policy "projects: public read published"
  on public.projects for select
  to anon, authenticated
  using (is_published = true);


-- ---- project_images --------------------------------------------------------

drop policy if exists "project_images: public read published" on public.project_images;
drop policy if exists "project_images: authenticated read all" on public.project_images;
drop policy if exists "project_images: authenticated write"   on public.project_images;

-- Visitors only see images whose project is published, so a draft's gallery
-- can't be read early by querying this table directly.
create policy "project_images: public read published"
  on public.project_images for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.projects p
      where p.id = project_images.project_id
        and p.is_published = true
    )
  );


-- ---- portfolio_spreads -----------------------------------------------------

drop policy if exists "portfolio_spreads: public read"         on public.portfolio_spreads;
drop policy if exists "portfolio_spreads: authenticated write" on public.portfolio_spreads;

create policy "portfolio_spreads: public read"
  on public.portfolio_spreads for select
  to anon, authenticated
  using (true);


-- -----------------------------------------------------------------------------
-- 7b. ADMIN ACCESS, SITE TEXTS AND ADMIN STORAGE RULES
-- Same as supabase/migrations/20261203120000_admin.sql. The magazine tables
-- (migrations/20261130130000_magazine.sql) must exist before this part runs.
-- -----------------------------------------------------------------------------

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


-- ---- Invite-only accounts (same as migrations/20261203130000_admin_signup.sql) ----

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


-- -----------------------------------------------------------------------------
-- 8. STORAGE — public bucket "media" for images and videos
-- A public bucket serves files at
--   https://<project>.supabase.co/storage/v1/object/public/media/<path>
-- to anyone. Uploading, replacing and deleting are for admins only (7b).
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do update set public = true;

drop policy if exists "media: public read"          on storage.objects;
drop policy if exists "media: authenticated upload" on storage.objects;
drop policy if exists "media: authenticated update" on storage.objects;
drop policy if exists "media: authenticated delete" on storage.objects;

-- Lets the API list and download files in "media" (public URLs work anyway).
create policy "media: public read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'media');


-- -----------------------------------------------------------------------------
-- 9. EXAMPLE ROWS
-- Placeholder content so every page has something to show. Replace the text
-- and the image URLs with real content (upload images to the "media" bucket
-- and paste their public URLs). Each insert is skipped if the row already
-- exists, so running this file again doesn't create duplicates.
-- -----------------------------------------------------------------------------

-- Profile (the table only allows one row)
insert into public.profile (
  name, height_cm, bust_cm, waist_cm, hips_cm,
  top_size, bottom_size, shoe_size, hair, eyes, bio,
  headshot_url, hero_media_url, hero_poster_url,
  instagram_url, tiktok_url
)
select
  'Mamba', 175, 82, 62, 90,
  'S', '36', '39', 'Dark brown', 'Brown',
  'Model and content creator. Replace this with the real bio.',
  'https://ivbqqemouzzipxkpputf.supabase.co/storage/v1/object/public/media/examples/headshot.jpg',
  -- Upload the hero video to media/home/hero.mp4 (or change this URL to match)
  'https://ivbqqemouzzipxkpputf.supabase.co/storage/v1/object/public/media/home/hero.mp4',
  'https://ivbqqemouzzipxkpputf.supabase.co/storage/v1/object/public/media/home/hero-poster.png',
  -- menu_character_url stays empty until the character is drawn
  'https://www.instagram.com/',
  'https://www.tiktok.com/'
where not exists (select 1 from public.profile);

-- One published project: /work/content-creation/cold-culture
insert into public.projects (
  slug, title, category, type, brand_name, cover_image_url,
  description, theme_color, is_published, sort_order
)
values (
  'cold-culture', 'Cold Culture', 'content_creation', 'concept', 'Cold Culture',
  'https://ivbqqemouzzipxkpputf.supabase.co/storage/v1/object/public/media/examples/cold-culture-cover.jpg',
  'Example concept project. Replace this with the real description.',
  '#33240f', true, 1
)
on conflict (slug) do nothing;

-- Two gallery images for cold-culture (only added if it has none yet)
insert into public.project_images (project_id, image_url, alt_text, sort_order)
select p.id, img.image_url, img.alt_text, img.sort_order
from public.projects p
cross join (
  values
    ('https://ivbqqemouzzipxkpputf.supabase.co/storage/v1/object/public/media/examples/cold-culture-1.jpg',
     'Cold Culture — image 1', 1),
    ('https://ivbqqemouzzipxkpputf.supabase.co/storage/v1/object/public/media/examples/cold-culture-2.jpg',
     'Cold Culture — image 2', 2)
) as img (image_url, alt_text, sort_order)
where p.slug = 'cold-culture'
  and not exists (select 1 from public.project_images pi where pi.project_id = p.id);

-- One magazine spread for the Portfolio slider
insert into public.portfolio_spreads (image_url, caption, note, sort_order)
select
  'https://ivbqqemouzzipxkpputf.supabase.co/storage/v1/object/public/media/examples/puma-x-horati.jpg',
  'PUMA X HORATI',
  'Example note',
  1
where not exists (select 1 from public.portfolio_spreads where caption = 'PUMA X HORATI');

-- =============================================================================
-- End of schema
-- =============================================================================
