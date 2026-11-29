-- Introduction video for the bottom of the Digitals page.
-- Empty = the page shows a grey placeholder. Safe to run more than once.

alter table public.profile add column if not exists intro_video_url text;

comment on column public.profile.intro_video_url is
  'Introduction video (file URL), shown at the bottom of the Digitals page.';
