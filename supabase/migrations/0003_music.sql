-- Nexa: music catalog (section 5 of ARCHITECTURE.md). Read-only to clients — the
-- catalog is operator-curated, never user-uploaded, so there is no insert/update/delete
-- policy for authenticated users on any of these tables.

create table public.tracks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  artist_name text not null check (char_length(artist_name) between 1 and 120),
  artwork_path text,
  playback_reference text not null,      -- URL or storage path; never a provider credential
  rights_status text not null default 'pending' check (rights_status in ('pending', 'cleared', 'demo')),
  duration_seconds integer check (duration_seconds > 0),
  published_at timestamptz not null default now()
);

create table public.playlists (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 80),
  description text check (char_length(description) <= 280),
  artwork_path text,
  published_at timestamptz not null default now()
);

create table public.playlist_tracks (
  playlist_id uuid not null references public.playlists on delete cascade,
  track_id uuid not null references public.tracks on delete cascade,
  position integer not null check (position >= 0),
  primary key (playlist_id, track_id)
);
create index playlist_tracks_order_idx on public.playlist_tracks (playlist_id, position);

alter table public.tracks enable row level security;
alter table public.playlists enable row level security;
alter table public.playlist_tracks enable row level security;

-- Only tracks with documented rights are visible to the app at all. 'pending' rows
-- stay invisible to every client until someone flips them to 'cleared' or 'demo'
-- from the database directly (there is no client-facing write path here by design).
create policy tracks_read_cleared on public.tracks for select to authenticated
  using (rights_status in ('cleared', 'demo'));
create policy playlists_read on public.playlists for select to authenticated using (true);
create policy playlist_tracks_read on public.playlist_tracks for select to authenticated using (true);

-- Seed data: freely redistributable demo audio (SoundHelix's algorithmically generated
-- "Song" series, published by SoundHelix explicitly for testing media players — not
-- commercial recordings, no real artist or song being impersonated). rights_status is
-- 'demo' so this is clearly marked as placeholder catalog content, not a real release.
with seeded_tracks as (
  insert into public.tracks (title, artist_name, playback_reference, rights_status, duration_seconds) values
    ('Demo Track 1', 'SoundHelix (demo audio)', 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3', 'demo', 237),
    ('Demo Track 2', 'SoundHelix (demo audio)', 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3', 'demo', 356),
    ('Demo Track 3', 'SoundHelix (demo audio)', 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3', 'demo', 196),
    ('Demo Track 4', 'SoundHelix (demo audio)', 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3', 'demo', 207)
  returning id, title
),
seeded_playlist as (
  insert into public.playlists (title, description) values
    ('Placeholder mix', 'Demo audio standing in for a real catalog until licensed tracks are added.')
  returning id
)
insert into public.playlist_tracks (playlist_id, track_id, position)
select seeded_playlist.id, seeded_tracks.id, row_number() over (order by seeded_tracks.title) - 1
from seeded_playlist, seeded_tracks;
