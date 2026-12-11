-- Nexa: user-owned playlists. The existing playlists/playlist_tracks tables are
-- explicitly operator-curated and read-only (see 0003_music.sql), so a user's own
-- playlist needs its own tables rather than opening those up for writes. Private to
-- the owner -- no sharing in this pass. Tracks still only come from the existing
-- curated catalog (public.tracks); users build a playlist by picking from it.

create table public.user_playlists (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  title text not null check (char_length(title) between 1 and 60),
  created_at timestamptz not null default now()
);
create index user_playlists_owner_idx on public.user_playlists (owner_id, created_at desc);

create table public.user_playlist_tracks (
  playlist_id uuid not null references public.user_playlists on delete cascade,
  track_id uuid not null references public.tracks on delete cascade,
  added_at timestamptz not null default now(),
  primary key (playlist_id, track_id)
);

alter table public.user_playlists enable row level security;
alter table public.user_playlist_tracks enable row level security;

create policy user_playlists_read_own on public.user_playlists for select to authenticated using (owner_id = auth.uid());
create policy user_playlists_insert_own on public.user_playlists for insert to authenticated with check (owner_id = auth.uid());
create policy user_playlists_update_own on public.user_playlists for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy user_playlists_delete_own on public.user_playlists for delete to authenticated using (owner_id = auth.uid());

create policy user_playlist_tracks_read_own on public.user_playlist_tracks for select to authenticated
  using (exists (select 1 from user_playlists up where up.id = playlist_id and up.owner_id = auth.uid()));
create policy user_playlist_tracks_insert_own on public.user_playlist_tracks for insert to authenticated
  with check (exists (select 1 from user_playlists up where up.id = playlist_id and up.owner_id = auth.uid()));
create policy user_playlist_tracks_delete_own on public.user_playlist_tracks for delete to authenticated
  using (exists (select 1 from user_playlists up where up.id = playlist_id and up.owner_id = auth.uid()));
