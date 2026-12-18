-- Nexa: podcasts and audiobooks (Music platform expansion). Both are read-only,
-- operator-curated catalogs, mirroring the existing tracks/playlists design in
-- 0003_music.sql exactly: a rights_status column gates visibility so nothing
-- without documented rights is ever shown to the app, and per-user progress
-- (resume position, completed flag) lives in its own table, the same shape as
-- lesson_progress (0002/0006).

create table public.podcast_shows (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (char_length(slug) between 1 and 60),
  title text not null check (char_length(title) between 1 and 100),
  host_name text not null check (char_length(host_name) between 1 and 100),
  description text not null check (char_length(description) between 1 and 300),
  created_at timestamptz not null default now()
);

create table public.podcast_episodes (
  id uuid primary key default gen_random_uuid(),
  show_id uuid not null references public.podcast_shows on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text not null check (char_length(description) between 1 and 500),
  playback_reference text not null,
  rights_status text not null default 'pending' check (rights_status in ('pending', 'cleared', 'demo')),
  duration_seconds integer check (duration_seconds > 0),
  episode_number smallint not null default 1 check (episode_number > 0),
  published_at timestamptz not null default now()
);
create index podcast_episodes_show_idx on public.podcast_episodes (show_id, episode_number);

create table public.podcast_progress (
  user_id uuid not null references auth.users on delete cascade,
  episode_id uuid not null references public.podcast_episodes on delete cascade,
  position_seconds integer not null default 0 check (position_seconds >= 0),
  completed boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, episode_id)
);

create table public.audiobooks (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (char_length(slug) between 1 and 60),
  title text not null check (char_length(title) between 1 and 120),
  author_name text not null check (char_length(author_name) between 1 and 100),
  narrator_name text not null check (char_length(narrator_name) between 1 and 100),
  description text not null check (char_length(description) between 1 and 500),
  created_at timestamptz not null default now()
);

create table public.audiobook_chapters (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.audiobooks on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  playback_reference text not null,
  rights_status text not null default 'pending' check (rights_status in ('pending', 'cleared', 'demo')),
  duration_seconds integer check (duration_seconds > 0),
  chapter_number smallint not null default 1 check (chapter_number > 0)
);
create index audiobook_chapters_book_idx on public.audiobook_chapters (book_id, chapter_number);

create table public.audiobook_progress (
  user_id uuid not null references auth.users on delete cascade,
  chapter_id uuid not null references public.audiobook_chapters on delete cascade,
  position_seconds integer not null default 0 check (position_seconds >= 0),
  completed boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, chapter_id)
);

alter table public.podcast_shows enable row level security;
alter table public.podcast_episodes enable row level security;
alter table public.podcast_progress enable row level security;
alter table public.audiobooks enable row level security;
alter table public.audiobook_chapters enable row level security;
alter table public.audiobook_progress enable row level security;

create policy podcast_shows_read on public.podcast_shows for select to authenticated using (true);
create policy podcast_episodes_read_cleared on public.podcast_episodes for select to authenticated
  using (rights_status in ('cleared', 'demo'));
create policy podcast_progress_read_own on public.podcast_progress for select to authenticated using (user_id = auth.uid());
create policy podcast_progress_insert_own on public.podcast_progress for insert to authenticated with check (user_id = auth.uid());
create policy podcast_progress_update_own on public.podcast_progress for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy audiobooks_read on public.audiobooks for select to authenticated using (true);
create policy audiobook_chapters_read_cleared on public.audiobook_chapters for select to authenticated
  using (rights_status in ('cleared', 'demo'));
create policy audiobook_progress_read_own on public.audiobook_progress for select to authenticated using (user_id = auth.uid());
create policy audiobook_progress_insert_own on public.audiobook_progress for insert to authenticated with check (user_id = auth.uid());
create policy audiobook_progress_update_own on public.audiobook_progress for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Seed data: same freely-redistributable SoundHelix demo audio already used for the
-- track catalog in 0003_music.sql (published by SoundHelix explicitly for testing
-- media players, not a commercial recording) -- reused here as clearly-labeled
-- placeholder episode/chapter audio. No real show, host, book, or narrator is
-- being impersonated; names are generic placeholders.
with show1 as (
  insert into public.podcast_shows (slug, title, host_name, description) values
    ('nexa-weekly', 'Nexa Weekly (demo placeholder)', 'Demo Host',
     'A placeholder show standing in for real podcast audio until licensed episodes are added.')
  returning id
)
insert into public.podcast_episodes (show_id, title, description, playback_reference, rights_status, duration_seconds, episode_number, published_at)
select show1.id, v.title, v.description, v.playback_reference, 'demo', v.duration_seconds, v.episode_number, now() - (v.days_ago || ' days')::interval
from show1, (values
  (1, 'Episode 1: Getting started', 'Placeholder episode audio (demo).', 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3', 237, 14),
  (2, 'Episode 2: Going deeper', 'Placeholder episode audio (demo).', 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3', 356, 7),
  (3, 'Episode 3: Wrapping up', 'Placeholder episode audio (demo).', 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3', 196, 1)
) as v(episode_number, title, description, playback_reference, duration_seconds, days_ago);

with book1 as (
  insert into public.audiobooks (slug, title, author_name, narrator_name, description) values
    ('demo-narration', 'Demo Narration (placeholder)', 'Demo Author', 'Demo Narrator',
     'A placeholder audiobook standing in for real narration until licensed audio is added.')
  returning id
)
insert into public.audiobook_chapters (book_id, title, playback_reference, rights_status, duration_seconds, chapter_number)
select book1.id, v.title, v.playback_reference, 'demo', v.duration_seconds, v.chapter_number
from book1, (values
  (1, 'Chapter 1', 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3', 207),
  (2, 'Chapter 2', 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3', 237)
) as v(chapter_number, title, playback_reference, duration_seconds);
