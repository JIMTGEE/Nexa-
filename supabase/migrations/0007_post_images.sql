-- Nexa: photo posts. Posts were text-only. Add a nullable image_path on posts
-- (the feed/profile RPCs are left untouched -- the client reads image_path with a
-- plain select against posts, which posts_read (using (true)) already permits, so
-- there is no need to change list_feed/list_user_posts' return shape) plus a public
-- storage bucket for the files themselves, with object-level RLS so a user can only
-- write and delete under their own uid folder.

alter table public.posts add column image_path text check (image_path is null or char_length(image_path) between 1 and 300);

insert into storage.buckets (id, name, public)
values ('post-images', 'post-images', true)
on conflict (id) do nothing;

create policy post_images_read on storage.objects for select to authenticated
  using (bucket_id = 'post-images');
create policy post_images_insert_own on storage.objects for insert to authenticated
  with check (bucket_id = 'post-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy post_images_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'post-images' and (storage.foldername(name))[1] = auth.uid()::text);
