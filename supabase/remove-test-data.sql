/*
  Removes the TEST DATA from supabase/test-data.sql, so the real content can
  go in. Run it in the Supabase SQL Editor. Afterwards delete the test folder
  in the magazine storage bucket (Storage, magazine, test).
*/

/* The test issue; its pages go with it */
delete from public.magazine_issues where slug = 'test-issue';

/* The test digitals */
delete from public.digitals where alt_text = 'Test photo';

/* The test details on the profile (only when the bio is still the test bio) */
update public.profile set
  height_cm = null,
  bust_cm = null,
  waist_cm = null,
  hips_cm = null,
  top_size = null,
  bottom_size = null,
  shoe_size = null,
  hair = null,
  eyes = null,
  bio = null,
  headshot_url = null
where bio like 'Test bio.%';

/* The test projects; their gallery photos go with them */
delete from public.projects where description like 'Test project.%';

/* The test backgrounds of the /work panels (only when still a test photo) */
update public.profile set work_modelling_cover_url = null
where work_modelling_cover_url like '%/magazine/test/%';
update public.profile set work_content_cover_url = null
where work_content_cover_url like '%/magazine/test/%';
