-- Nexa: view-only playlist sharing. A user can mark one of their own playlists
-- shared; once shared, any signed-in user can view it (not edit it) via its id.
-- This is NOT collaborative editing -- that stays explicitly out of scope (see
-- 0008_user_playlists.sql). The owner-only insert/update/delete policies from
-- 0008 are untouched; this only adds a new, purely additive SELECT policy for
-- shared rows. Postgres OR's multiple permissive policies on the same table
-- together, so the existing owner-only read policy still applies unchanged.

alter table public.user_playlists add column is_shared boolean not null default false;

create policy user_playlists_read_shared on public.user_playlists for select to authenticated
  using (is_shared = true);

create policy user_playlist_tracks_read_shared on public.user_playlist_tracks for select to authenticated
  using (exists (select 1 from public.user_playlists up where up.id = playlist_id and up.is_shared = true));
