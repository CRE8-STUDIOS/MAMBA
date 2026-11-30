/*
  Removes the TEST DATA from supabase/test-data.sql, so the real content can
  go in. Run it in the Supabase SQL Editor. Afterwards delete the test folder
  in the magazine storage bucket (Storage, magazine, test). Keep decor/ if you
  still use that spray star, or upload the real one there.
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
