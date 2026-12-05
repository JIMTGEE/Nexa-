-- Nexa: one lightweight game (scores) and one learning flow (lessons + resume state).
-- RLS is deny-by-default, matching 0001_init.sql.

create table public.game_scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  game_id text not null check (char_length(game_id) between 1 and 40),
  score smallint not null check (score between 0 and 10),
  created_at timestamptz not null default now()
);
create index game_scores_user_idx on public.game_scores (user_id, game_id, created_at desc);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (char_length(slug) between 1 and 60),
  title text not null check (char_length(title) between 1 and 80),
  steps jsonb not null,                 -- ordered array of {term, translation, example?}
  version int not null default 1,
  published_at timestamptz not null default now()
);

create table public.lesson_progress (
  user_id uuid not null references auth.users on delete cascade,
  lesson_id uuid not null references public.lessons on delete cascade,
  step smallint not null default 0 check (step >= 0),
  status text not null default 'in_progress' check (status in ('in_progress', 'completed')),
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

-- RLS
alter table public.game_scores enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_progress enable row level security;

-- Scores are private to the player; no leaderboard in the MVP.
create policy game_scores_read_own on public.game_scores for select to authenticated using (user_id = auth.uid());
-- No insert policy here on purpose: writes only go through submit_game_score() below,
-- which is the only place rate limiting and score bounds are enforced server-side.

create policy lessons_read on public.lessons for select to authenticated using (true);

create policy lesson_progress_read_own on public.lesson_progress for select to authenticated using (user_id = auth.uid());
create policy lesson_progress_insert_own on public.lesson_progress for insert to authenticated with check (user_id = auth.uid());
create policy lesson_progress_update_own on public.lesson_progress for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Trusted score submission: clamps the score and rejects a second submission for the
-- same game within 5 seconds, so a client can't spam writes even if it tries to.
create function public.submit_game_score(p_game_id text, p_score smallint) returns void
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  last_at timestamptz;
begin
  if me is null then raise exception 'not authenticated'; end if;
  if p_game_id is null or char_length(p_game_id) = 0 then raise exception 'invalid game'; end if;
  if p_score < 0 or p_score > 10 then raise exception 'invalid score'; end if;

  select created_at into last_at from game_scores
    where user_id = me and game_id = p_game_id
    order by created_at desc limit 1;
  if last_at is not null and now() - last_at < interval '5 seconds' then
    raise exception 'too many score submissions, slow down';
  end if;

  insert into game_scores (user_id, game_id, score) values (me, p_game_id, p_score);
end
$$;

revoke execute on function public.submit_game_score(text, smallint) from public, anon;
grant execute on function public.submit_game_score(text, smallint) to authenticated;

-- Seed the two lessons. Plain vocabulary facts, not excerpts from any source.
insert into public.lessons (slug, title, steps) values
('twi-greetings', 'Twi greetings', jsonb_build_array(
  jsonb_build_object('term', 'Akwaaba', 'translation', 'Welcome'),
  jsonb_build_object('term', 'Mema wo akye', 'translation', 'Good morning', 'example', 'Said any time before noon.'),
  jsonb_build_object('term', 'Mema wo aha', 'translation', 'Good afternoon'),
  jsonb_build_object('term', 'Mema wo adwo', 'translation', 'Good evening'),
  jsonb_build_object('term', 'Ɛte sɛn?', 'translation', 'How are you?'),
  jsonb_build_object('term', 'Me ho yɛ', 'translation', 'I am fine', 'example', 'A common reply to "Ɛte sɛn?".'),
  jsonb_build_object('term', 'Medaase', 'translation', 'Thank you'),
  jsonb_build_object('term', 'Yɛbɛhyia bio', 'translation', 'See you again / goodbye')
)),
('french-basics', 'French basics', jsonb_build_array(
  jsonb_build_object('term', 'Bonjour', 'translation', 'Hello / good day'),
  jsonb_build_object('term', 'Bonsoir', 'translation', 'Good evening'),
  jsonb_build_object('term', 'Comment ça va?', 'translation', 'How are you?'),
  jsonb_build_object('term', 'Ça va bien, merci', 'translation', 'I am well, thank you'),
  jsonb_build_object('term', 'Je m''appelle…', 'translation', 'My name is…', 'example', '"Je m''appelle Jim." = "My name is Jim."'),
  jsonb_build_object('term', 'Enchanté(e)', 'translation', 'Nice to meet you'),
  jsonb_build_object('term', 's''il vous plaît', 'translation', 'please'),
  jsonb_build_object('term', 'Au revoir', 'translation', 'Goodbye')
));
