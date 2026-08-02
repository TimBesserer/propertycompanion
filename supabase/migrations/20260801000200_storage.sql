-- ===========================================================================
-- Storage — visit photos
--
-- The bucket is PRIVATE and gets no storage.objects policies at all. That is
-- deliberate: neither anon nor authenticated can read an object directly.
-- Every read is a 1-hour signed URL minted server-side, and only after an
-- RLS-checked query has proven the viewer may see that visit.
-- ===========================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'visit-photos',
  'visit-photos',
  false,
  15728640, -- 15 MB; phone photos get resized to 1600px before they land here
  array['image/jpeg', 'image/png', 'image/heic', 'image/heif', 'image/webp']
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
