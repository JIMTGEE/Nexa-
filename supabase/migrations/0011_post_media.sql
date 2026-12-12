-- Nexa: video/audio attachments on posts, alongside the existing image_path from
-- 0007_post_images.sql. Two more nullable columns rather than a rename to a single
-- generic "media" column/type pair -- additive, no risk to existing rows. A separate
-- bucket (post-media) from post-images, same own-folder RLS shape.

alter table public.posts add column video_path text check (video_path is null or char_length(video_path) between 1 and 300);
alter table public.posts add column audio_path text check (audio_path is null or char_length(audio_path) between 1 and 300);

insert into storage.buckets (id, name, public)
values ('post-media', 'post-media', true)
on conflict (id) do nothing;

create policy post_media_read on storage.objects for select to authenticated
  using (bucket_id = 'post-media');
create policy post_media_insert_own on storage.objects for insert to authenticated
  with check (bucket_id = 'post-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy post_media_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'post-media' and (storage.foldername(name))[1] = auth.uid()::text);
