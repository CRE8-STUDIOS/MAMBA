/*
  TEST DATA, so every page shows something until the real content is added.
  Everything here is clearly fake: photos are named test-photo, alt texts say
  "Test photo", the bio says it is a test. Remove it all with
  supabase/remove-test-data.sql before adding the real content.

  The photos live in the magazine storage bucket under test/ (uploaded in
  the dashboard).
  Safe to run more than once.
*/

/* A published test issue for the Portfolio magazine */
insert into public.magazine_issues (slug, masthead, issue_label, season_label, is_published)
values ('test-issue', 'MAMBA', 'Issue 01', 'Spring 2026', true)
on conflict (slug) do nothing;

/* Seven test pages: cover, five inside pages and the back cover */
insert into public.magazine_pages (issue_id, position, image_path, alt, credit, focus_x, focus_y)
select i.id, p.position, p.image_path, 'Test photo', p.credit, 50, 30
from public.magazine_issues i
cross join (
  values
    (1, 'test/test-photo-1.jpg', 'PUMA'),
    (2, 'test/test-photo-2.jpg', 'HORATI'),
    (3, 'test/test-photo-3.jpg', null),
    (4, 'test/test-photo-1.jpg', 'PUMA'),
    (5, 'test/test-photo-2.jpg', 'NIKE'),
    (6, 'test/test-photo-3.jpg', 'HORATI'),
    (7, 'test/test-photo-1.jpg', null)
) as p (position, image_path, credit)
where i.slug = 'test-issue'
on conflict (issue_id, position) do nothing;

/* Test details on the profile for the Digitals page. The intro video reuses
   the home page video. Social links are only filled in when still empty. */
update public.profile set
  height_cm = 176,
  bust_cm = 82,
  waist_cm = 62,
  hips_cm = 90,
  top_size = 'S / 36',
  bottom_size = 'S / 36',
  shoe_size = '40 EU',
  hair = 'Brown',
  eyes = 'Brown',
  bio = 'Test bio. This is placeholder text to show how the introduction looks on the page, with a model and content creator based in the Netherlands working across editorial, runway, commercial and campaign work.

A second paragraph of test text, to show the space between paragraphs and how longer copy wraps next to the portrait.',
  headshot_url = 'https://ivbqqemouzzipxkpputf.supabase.co/storage/v1/object/public/magazine/test/test-photo-2.jpg',
  intro_video_url = coalesce(intro_video_url, hero_media_url),
  instagram_url = coalesce(instagram_url, 'https://www.instagram.com/'),
  tiktok_url = coalesce(tiktok_url, 'https://www.tiktok.com/');

/* Four test digitals, only when there are none yet */
insert into public.digitals (image_url, alt_text, sort_order)
select 'https://ivbqqemouzzipxkpputf.supabase.co/storage/v1/object/public/magazine/test/' || f, 'Test photo', n
from (values ('test-photo-1.jpg', 1), ('test-photo-2.jpg', 2), ('test-photo-3.jpg', 3), ('test-photo-1.jpg', 4)) as d (f, n)
where not exists (select 1 from public.digitals);

/* Test backgrounds for the two panels on /work, only when still empty */
update public.profile set
  work_modelling_cover_url = coalesce(work_modelling_cover_url, 'https://ivbqqemouzzipxkpputf.supabase.co/storage/v1/object/public/magazine/test/test-photo-1.jpg'),
  work_content_cover_url = coalesce(work_content_cover_url, 'https://ivbqqemouzzipxkpputf.supabase.co/storage/v1/object/public/magazine/test/test-photo-2.jpg');

/* Four test modelling projects, one per type, so the grid, every filter and
   the detail page have content. The descriptions start with "Test project."
   so remove-test-data.sql can find them. One has a light theme colour, to
   check the detail page switches to black text. */
insert into public.projects
  (slug, title, category, type, brand_name, cover_image_url, description, theme_color, is_published, sort_order)
select
  p.slug, p.title, 'modelling', p.type, p.brand,
  'https://ivbqqemouzzipxkpputf.supabase.co/storage/v1/object/public/magazine/test/' || p.cover,
  'Test project. Placeholder text to show how a project description looks next to the first photo on the detail page.

A second paragraph of test text, to show the space between paragraphs.',
  p.color, true, p.n
from (
  values
    ('puma-x-horati', 'PUMA X HORATI', 'brand', 'PUMA', 'test-photo-1.jpg', '#33240f', 1),
    ('test-summer-campaign', 'SUMMER CAMPAIGN', 'campaign', 'HORATI', 'test-photo-2.jpg', '#8b1712', 2),
    ('test-spring-runway', 'SPRING RUNWAY', 'runway', 'TEST STUDIO', 'test-photo-3.jpg', '#111111', 3),
    ('test-issue-editorial', 'ISSUE 01 EDITORIAL', 'magazine', 'MAMBA', 'test-photo-2.jpg', '#e8e2d6', 4)
) as p (slug, title, type, brand, cover, color, n)
on conflict (slug) do nothing;

/* Gallery for each test project: four photos. The first sits next to the
   description, the other three fill the grid, so the last one shows full
   width. Only added when the project has no gallery yet. */
insert into public.project_images (project_id, image_url, alt_text, sort_order)
select pr.id, 'https://ivbqqemouzzipxkpputf.supabase.co/storage/v1/object/public/magazine/test/' || g.f, 'Test photo', g.n
from public.projects pr
cross join (
  values ('test-photo-1.jpg', 1), ('test-photo-2.jpg', 2), ('test-photo-3.jpg', 3), ('test-photo-1.jpg', 4)
) as g (f, n)
where pr.description like 'Test project.%'
  and not exists (select 1 from public.project_images i where i.project_id = pr.id);

/* Three test content creation projects, so that grid and its filters have
   content too. Same "Test project." description, so they get removed with
   the others. */
insert into public.projects
  (slug, title, category, type, brand_name, cover_image_url, description, theme_color, is_published, sort_order)
select
  p.slug, p.title, 'content_creation', p.type, p.brand,
  'https://ivbqqemouzzipxkpputf.supabase.co/storage/v1/object/public/magazine/test/' || p.cover,
  'Test project. Placeholder text to show how a project description looks next to the first photo on the detail page.

A second paragraph of test text, to show the space between paragraphs.',
  p.color, true, p.n
from (
  values
    ('test-cold-culture', 'COLD CULTURE', 'brand', 'COLD CULTURE', 'test-photo-3.jpg', '#7ed3d6', 1),
    ('test-city-nights', 'CITY NIGHTS', 'concept', 'MAMBA', 'test-photo-1.jpg', '#111111', 2),
    ('test-summer-drop', 'SUMMER DROP', 'brand', 'TEST BRAND', 'test-photo-2.jpg', '#fff05a', 3)
) as p (slug, title, type, brand, cover, color, n)
on conflict (slug) do nothing;

/* Gallery for the new test projects (same rule as above: only when empty) */
insert into public.project_images (project_id, image_url, alt_text, sort_order)
select pr.id, 'https://ivbqqemouzzipxkpputf.supabase.co/storage/v1/object/public/magazine/test/' || g.f, 'Test photo', g.n
from public.projects pr
cross join (
  values ('test-photo-2.jpg', 1), ('test-photo-3.jpg', 2), ('test-photo-1.jpg', 3), ('test-photo-2.jpg', 4), ('test-photo-3.jpg', 5)
) as g (f, n)
where pr.description like 'Test project.%'
  and not exists (select 1 from public.project_images i where i.project_id = pr.id);

/* Videos, reusing the home page video: PUMA X HORATI gets a video hero, and
   CITY NIGHTS gets a video in its gallery */
update public.projects set
  hero_url = (select hero_media_url from public.profile limit 1),
  hero_type = 'video'
where slug = 'puma-x-horati' and description like 'Test project.%' and hero_url is null;

insert into public.project_images (project_id, image_url, alt_text, sort_order, media_type)
select pr.id, pf.hero_media_url, 'Test video', 6, 'video'
from public.projects pr
cross join (select hero_media_url from public.profile limit 1) pf
where pr.slug = 'test-city-nights'
  and pf.hero_media_url is not null
  and not exists (select 1 from public.project_images i where i.project_id = pr.id and i.media_type = 'video');
