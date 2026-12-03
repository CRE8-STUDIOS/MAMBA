-- Sound on project videos. Run once in the Supabase SQL Editor; safe to run
-- more than once. Videos always start silent (browsers block autoplay with
-- sound); with this on, the video gets a sound on/off button on the site.

-- A video block in a project page
alter table public.project_images add column if not exists has_sound boolean not null default false;

-- The video at the top of a project page
alter table public.projects add column if not exists hero_sound boolean not null default false;

comment on column public.project_images.has_sound is
  'Video blocks: show a sound on/off button (the video still starts silent).';
comment on column public.projects.hero_sound is
  'Top video: show a sound on/off button (the video still starts silent).';
