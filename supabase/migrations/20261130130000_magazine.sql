/*
  Magazine for the Portfolio page.
  An issue is one magazine; its pages are the photos you flip through.
  Run once in the Supabase SQL Editor. Safe to run again: everything checks
  whether it already exists first.
*/


/* Issues: the cover text comes from here (masthead, issue and season labels).
   The site shows the newest issue that is published. */
create table if not exists public.magazine_issues (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique
                check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),  /* used in links, e.g. issue-01 */
  masthead      text not null default 'MAMBA',               /* big title on the cover */
  issue_label   text not null,                               /* e.g. Issue 01 */
  season_label  text,                                        /* e.g. Spring 2026 */
  is_published  boolean not null default false,              /* false keeps it hidden */
  created_at    timestamptz not null default now()
);

comment on table public.magazine_issues is
  'Magazine issues for the Portfolio page. The newest published issue is shown.';


/* Pages: one photo per page. Position 1 is the cover, the highest position is
   the back cover. Deleting an issue deletes its pages too. */
create table if not exists public.magazine_pages (
  id          uuid primary key default gen_random_uuid(),
  issue_id    uuid not null references public.magazine_issues (id) on delete cascade,
  position    integer not null check (position > 0),
  image_path  text not null,                 /* path in the magazine bucket, e.g. issue-01/01.jpg */
  alt         text not null default '',      /* describes the photo for screen readers */
  credit      text,                          /* brand shown small in the corner, e.g. PUMA */

  /* Which point of the photo stays in view when it is cropped (on phones).
     0 0 is the top left, 100 100 the bottom right, 50 50 the middle. */
  focus_x     integer not null default 50 check (focus_x between 0 and 100),
  focus_y     integer not null default 50 check (focus_y between 0 and 100),

  created_at  timestamptz not null default now(),

  /* An issue can't have two pages in the same spot. This also makes
     "pages of this issue, in order" fast. */
  unique (issue_id, position)
);

comment on table public.magazine_pages is
  'Pages of a magazine issue in reading order. image_path is a path in the magazine storage bucket.';


/* Access: visitors can only read published issues and the pages of those
   issues. There are no write policies, so nobody can change anything through
   the website. You edit the content in the Supabase dashboard instead, which
   is allowed to bypass these rules. */
grant select on public.magazine_issues, public.magazine_pages to anon, authenticated;

alter table public.magazine_issues enable row level security;
alter table public.magazine_pages  enable row level security;

drop policy if exists "magazine_issues: read published" on public.magazine_issues;
create policy "magazine_issues: read published"
  on public.magazine_issues for select
  to anon, authenticated
  using (is_published = true);

/* A page is only visible when its issue is published, so the pages of a
   draft issue can't be read early by asking for this table directly. */
drop policy if exists "magazine_pages: read published" on public.magazine_pages;
create policy "magazine_pages: read published"
  on public.magazine_pages for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.magazine_issues i
      where i.id = magazine_pages.issue_id
        and i.is_published = true
    )
  );


/* Storage: a public bucket for the page photos. Public means every file has a
   link anyone can open, which the site uses to show the photos. Uploading is
   only possible from the dashboard, since there are no upload policies. */
insert into storage.buckets (id, name, public)
values ('magazine', 'magazine', true)
on conflict (id) do update set public = true;
