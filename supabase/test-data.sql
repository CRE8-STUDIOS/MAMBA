/*
  TEST DATA, so every page shows something until the real content is added.
  Everything here is clearly fake: photos are named test-photo, alt texts say
  "Test photo", the bio says it is a test. Remove it all with
  supabase/remove-test-data.sql before adding the real content.

  The photos live in the magazine storage bucket under test/ and the spray
  star under decor/spray-star.png (uploaded in the dashboard).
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
