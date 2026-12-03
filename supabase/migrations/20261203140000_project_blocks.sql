-- Project detail pages built from blocks. Run once in the Supabase SQL Editor.
-- Safe to run more than once.
--
-- Every row in project_images is now one block on the detail page, in
-- sort_order: a photo, a video or a text. Each block is half the width (two
-- side by side) or the full width.

alter table public.project_images alter column image_url drop not null;
alter table public.project_images add column if not exists body text;
alter table public.project_images add column if not exists size text not null default 'half';

alter table public.project_images drop constraint if exists project_images_size_check;
alter table public.project_images add constraint project_images_size_check
  check (size in ('half', 'full'));

-- media_type: what the block is ('text' is new)
alter table public.project_images drop constraint if exists project_images_media_type_check;
alter table public.project_images add constraint project_images_media_type_check
  check (media_type in ('image', 'video', 'text'));

-- A photo/video needs a file, a text needs a body (may be empty while typing)
alter table public.project_images drop constraint if exists project_images_content_check;
alter table public.project_images add constraint project_images_content_check
  check (
    (media_type = 'text' and body is not null)
    or (media_type <> 'text' and image_url is not null)
  );

comment on table public.project_images is
  'The blocks of one project''s detail page: photos, videos and texts, half or full width.';

-- Existing projects keep the look they had: the first item next to the
-- description (now a half-width text block), the rest two per row and, with an
-- odd number, the last one over the full width. Only while there are no text
-- blocks at all yet, so running this again changes nothing.
do $$
begin
  if not exists (select 1 from public.project_images where media_type = 'text') then
    with ranked as (
      select id,
             row_number() over (partition by project_id order by sort_order, id) as rn,
             count(*) over (partition by project_id) as n
      from public.project_images
    )
    update public.project_images p
       set sort_order = r.rn * 10,
           size = case when r.rn > 1 and r.n % 2 = 0 and r.rn = r.n then 'full' else 'half' end
      from ranked r
     where p.id = r.id;

    insert into public.project_images (project_id, media_type, body, size, sort_order)
    select id, 'text', description, 'half', 15
      from public.projects
     where coalesce(trim(description), '') <> '';
  end if;
end $$;
