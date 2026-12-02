-- Extra columns for the Work pages. Run once in the Supabase SQL Editor.
-- Safe to run more than once: everything checks whether it already exists first.

-- Background photos of the two panels on the /work choice page.
-- Empty = the panel is plain light grey.
alter table public.profile add column if not exists work_modelling_cover_url text;
alter table public.profile add column if not exists work_content_cover_url text;

comment on column public.profile.work_modelling_cover_url is
  'Background of the MODEL panel on /work.';
comment on column public.profile.work_content_cover_url is
  'Background of the CONTENT CREATION panel on /work.';

-- Big landscape image or video at the top of a project's detail page.
-- Empty hero_url = the detail page uses cover_image_url instead.
alter table public.projects add column if not exists hero_url text;
alter table public.projects add column if not exists hero_type text not null default 'image';

alter table public.projects drop constraint if exists projects_hero_type_check;
alter table public.projects add constraint projects_hero_type_check
  check (hero_type in ('image', 'video'));

comment on column public.projects.hero_url is
  'Landscape image or video at the top of the detail page; empty = cover_image_url.';
comment on column public.projects.hero_type is
  'What hero_url is: image or video.';

-- Gallery items can be videos too (played muted and looping).
alter table public.project_images add column if not exists media_type text not null default 'image';

alter table public.project_images drop constraint if exists project_images_media_type_check;
alter table public.project_images add constraint project_images_media_type_check
  check (media_type in ('image', 'video'));

comment on column public.project_images.media_type is
  'What image_url is: image or video.';
