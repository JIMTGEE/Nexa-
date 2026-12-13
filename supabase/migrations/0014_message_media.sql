-- Message attachments (image/video/file) and voice notes (audio), additive
-- only: new nullable columns on messages, plus a *private* bucket (unlike
-- post-images/post-media which are public) since DMs must stay member-only.
-- Path convention: {conversation_id}/{user_id}/{uuid}.{ext} -- the first
-- folder segment lets read/insert policies reuse the existing is_member()/
-- is_blocked_in() functions, the second lets delete stay own-file-only.

alter table public.messages add column image_path text check (image_path is null or char_length(image_path) between 1 and 300);
alter table public.messages add column video_path text check (video_path is null or char_length(video_path) between 1 and 300);
alter table public.messages add column audio_path text check (audio_path is null or char_length(audio_path) between 1 and 300);
alter table public.messages add column file_path text check (file_path is null or char_length(file_path) between 1 and 300);
alter table public.messages add column file_name text check (file_name is null or char_length(file_name) between 1 and 200);

insert into storage.buckets (id, name, public)
values ('message-media', 'message-media', false)
on conflict (id) do nothing;

create policy message_media_read on storage.objects for select to authenticated
  using (bucket_id = 'message-media' and is_member(((storage.foldername(name))[1])::uuid));

create policy message_media_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'message-media'
    and is_member(((storage.foldername(name))[1])::uuid)
    and (storage.foldername(name))[2] = auth.uid()::text
    and not is_blocked_in(((storage.foldername(name))[1])::uuid)
  );

create policy message_media_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'message-media' and (storage.foldername(name))[2] = auth.uid()::text);
