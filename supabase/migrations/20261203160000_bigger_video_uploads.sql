-- Bigger uploads for the Digitals introduction video. Run once in the
-- Supabase SQL Editor; safe to run more than once.
-- The media bucket allowed 50 MB per file. It now allows 500 MB; the admin
-- itself still holds every other field to 50 MB (see #lib/adminUpload.js),
-- so only the Digitals video field can use the extra room.
-- (The project-wide limit under Storage → Settings must be at least 500 MB too.)

update storage.buckets
   set file_size_limit = 500 * 1024 * 1024
 where id = 'media';
