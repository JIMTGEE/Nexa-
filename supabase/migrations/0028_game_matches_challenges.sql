-- Nexa: challenges and matches for Games (chess, quiz battles). Purely additive --
-- extends notifications with three new kinds plus a nullable match_id, and adds
-- two new tables. No destructive statements.
--
-- "Anyone on Nexa" can challenge anyone else, same as chat/follow today -- there is
-- no gated friends list in the app, so this adds no new concept there.
--
-- Everything is async, turn-based: a player makes a move or submits answers
-- whenever they get to it, the other player is notified, same model as chat
-- notifications already in use. There is no realtime game-state sync here.
--
-- Trust model, stated plainly: chess move legality is checked client-side (via
-- the chess.js library) before make_chess_move() is called -- this function
-- checks *whose turn it is* and that the match is active, but trusts the
-- resulting position it's given, the same level of trust GoalRush already places
-- in client-reported results (submit_game_score clamps/rate-limits but doesn't
-- re-simulate the game). This is a casual social game with no stakes attached,
-- so a from-scratch server-side chess engine would be a lot of complexity for
-- very little real protection.

create table public.game_matches (
  id uuid primary key default gen_random_uuid(),
  game_type text not null check (game_type in ('chess', 'quiz_battle')),
  status text not null default 'pending' check (status in ('pending', 'active', 'completed', 'declined')),
  created_by uuid not null references auth.users on delete cascade,
  turn_user_id uuid references auth.users on delete set null,
  winner_id uuid references auth.users on delete set null,
  state jsonb not null default '{}'::jsonb,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index game_matches_created_by_idx on public.game_matches (created_by);

create table public.game_match_players (
  match_id uuid not null references public.game_matches on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  primary key (match_id, user_id)
);
create index game_match_players_user_idx on public.game_match_players (user_id);

alter table public.game_matches enable row level security;
alter table public.game_match_players enable row level security;

create policy game_matches_read_participant on public.game_matches for select to authenticated
  using (exists (select 1 from game_match_players gmp where gmp.match_id = game_matches.id and gmp.user_id = auth.uid()));

create policy game_match_players_read_participant on public.game_match_players for select to authenticated
  using (exists (
    select 1 from game_match_players gmp2
    where gmp2.match_id = game_match_players.match_id and gmp2.user_id = auth.uid()
  ));
-- No insert/update/delete policies on either table: writes only go through the
-- functions below.

alter publication supabase_realtime add table public.game_matches;

-- Extend notifications (0012_notifications.sql) with the three new kinds this
-- round needs, plus a nullable reference to the match they're about.
alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('reaction', 'comment', 'follow', 'message', 'game_challenge', 'game_turn', 'game_result'));
alter table public.notifications add column match_id uuid references public.game_matches(id) on delete cascade;

-- Starts a new challenge. For chess, seeds the standard starting position; for
-- quiz_battle, assigns a random question set up front so both players answer
-- the same one. The match starts 'pending' until the opponent responds.
create function public.create_challenge(p_opponent uuid, p_game_type text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  v_match_id uuid;
  v_quiz_id uuid;
  v_state jsonb;
  v_meta jsonb := '{}'::jsonb;
begin
  if me is null then raise exception 'not authenticated'; end if;
  if p_opponent is null or p_opponent = me then raise exception 'invalid opponent'; end if;
  if p_game_type not in ('chess', 'quiz_battle') then raise exception 'invalid game'; end if;
  if not exists (select 1 from profiles where id = p_opponent) then raise exception 'opponent not found'; end if;

  if p_game_type = 'chess' then
    v_state := jsonb_build_object('fen', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'moves', '[]'::jsonb);
  else
    select id into v_quiz_id from game_quizzes order by random() limit 1;
    if v_quiz_id is null then raise exception 'no quizzes available'; end if;
    v_state := jsonb_build_object('answers', '{}'::jsonb, 'scores', '{}'::jsonb);
    v_meta := jsonb_build_object('quiz_id', v_quiz_id);
  end if;

  insert into game_matches (game_type, status, created_by, state, meta)
  values (p_game_type, 'pending', me, v_state, v_meta)
  returning id into v_match_id;

  insert into game_match_players (match_id, user_id) values (v_match_id, me), (v_match_id, p_opponent);

  insert into notifications (recipient_id, actor_id, kind, match_id) values (p_opponent, me, 'game_challenge', v_match_id);

  return v_match_id;
end;
$$;

-- Accepting a chess challenge makes the challenger (who sent it) move first, by
-- convention; quiz_battle has no turn order, both answer independently.
create function public.respond_to_challenge(p_match_id uuid, p_accept boolean)
returns void
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  v_creator uuid;
  v_game_type text;
  v_status text;
begin
  if me is null then raise exception 'not authenticated'; end if;
  select created_by, game_type, status into v_creator, v_game_type, v_status
    from game_matches where id = p_match_id for update;
  if v_creator is null then raise exception 'match not found'; end if;
  if v_creator = me then raise exception 'cannot respond to your own challenge'; end if;
  if not exists (select 1 from game_match_players where match_id = p_match_id and user_id = me) then
    raise exception 'not your match';
  end if;
  if v_status <> 'pending' then raise exception 'challenge already resolved'; end if;

  if p_accept then
    update game_matches set status = 'active',
      turn_user_id = case when v_game_type = 'chess' then v_creator else null end,
      updated_at = now()
      where id = p_match_id;
    insert into notifications (recipient_id, actor_id, kind, match_id) values (v_creator, me, 'game_turn', p_match_id);
  else
    update game_matches set status = 'declined', updated_at = now() where id = p_match_id;
    insert into notifications (recipient_id, actor_id, kind, match_id) values (v_creator, me, 'game_result', p_match_id);
  end if;
end;
$$;

-- p_status is 'active' for an ordinary move, or 'checkmate'/'draw' when the move
-- the client just made (and already recognized locally via chess.js) ends the
-- game. See the trust-model note at the top of this file.
create function public.make_chess_move(p_match_id uuid, p_fen text, p_san text, p_status text default 'active')
returns void
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  v_opponent uuid;
  v_game_type text;
  v_status text;
  v_turn uuid;
  v_state jsonb;
  v_winner uuid;
  v_loser uuid;
begin
  if me is null then raise exception 'not authenticated'; end if;
  if p_status not in ('active', 'checkmate', 'draw') then raise exception 'invalid status'; end if;
  if p_fen is null or char_length(p_fen) = 0 or p_san is null or char_length(p_san) = 0 then
    raise exception 'invalid move';
  end if;

  select game_type, status, turn_user_id, state into v_game_type, v_status, v_turn, v_state
    from game_matches where id = p_match_id for update;
  if v_game_type is distinct from 'chess' then raise exception 'not a chess match'; end if;
  if v_status <> 'active' then raise exception 'match is not active'; end if;
  if v_turn is distinct from me then raise exception 'not your turn'; end if;

  select user_id into v_opponent from game_match_players where match_id = p_match_id and user_id <> me;

  v_state := jsonb_set(v_state, '{fen}', to_jsonb(p_fen));
  v_state := jsonb_set(v_state, '{moves}', coalesce(v_state -> 'moves', '[]'::jsonb) || to_jsonb(p_san));

  if p_status = 'active' then
    update game_matches set state = v_state, turn_user_id = v_opponent, updated_at = now() where id = p_match_id;
    insert into notifications (recipient_id, actor_id, kind, match_id) values (v_opponent, me, 'game_turn', p_match_id);
  else
    v_winner := case when p_status = 'checkmate' then me else null end;
    update game_matches set state = v_state, status = 'completed', turn_user_id = null,
      winner_id = v_winner, updated_at = now()
      where id = p_match_id;

    if v_winner is not null then
      v_loser := v_opponent;
      perform award_rewards(v_winner, 20, 50);
      perform award_rewards(v_loser, 5, 10);
    else
      perform award_rewards(me, 10, 20);
      perform award_rewards(v_opponent, 10, 20);
    end if;
    perform check_and_award_badges(me);
    perform check_and_award_badges(v_opponent);
    insert into notifications (recipient_id, actor_id, kind, match_id) values (v_opponent, me, 'game_result', p_match_id);
  end if;
end;
$$;

-- Generic resignation for any active match (chess or quiz battle): the other
-- player wins outright.
create function public.resign_match(p_match_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  v_opponent uuid;
  v_status text;
begin
  if me is null then raise exception 'not authenticated'; end if;
  select status into v_status from game_matches where id = p_match_id for update;
  if v_status is null then raise exception 'match not found'; end if;
  if v_status <> 'active' then raise exception 'match is not active'; end if;
  if not exists (select 1 from game_match_players where match_id = p_match_id and user_id = me) then
    raise exception 'not your match';
  end if;

  select user_id into v_opponent from game_match_players where match_id = p_match_id and user_id <> me;

  update game_matches set status = 'completed', winner_id = v_opponent, turn_user_id = null, updated_at = now()
    where id = p_match_id;

  perform award_rewards(v_opponent, 20, 50);
  perform award_rewards(me, 5, 10);
  perform check_and_award_badges(v_opponent);
  perform check_and_award_badges(me);
  insert into notifications (recipient_id, actor_id, kind, match_id) values (v_opponent, me, 'game_result', p_match_id);
end;
$$;

-- Strips correct_index before returning -- same reasoning as
-- get_quiz_for_course() in 0016_courses_quizzes_certificates.sql.
create function public.get_quiz_battle_questions(p_match_id uuid)
returns table(prompt text, options jsonb)
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  v_quiz_id uuid;
begin
  if me is null then raise exception 'not authenticated'; end if;
  if not exists (select 1 from game_match_players where match_id = p_match_id and user_id = me) then
    raise exception 'not your match';
  end if;
  select (meta ->> 'quiz_id')::uuid into v_quiz_id from game_matches
    where id = p_match_id and game_type = 'quiz_battle';
  if v_quiz_id is null then raise exception 'not a quiz battle'; end if;

  return query
    select elem ->> 'prompt', elem -> 'options'
    from game_quizzes gq, jsonb_array_elements(gq.questions) as elem
    where gq.id = v_quiz_id;
end
$$;

-- Trusted grading, same shape as submit_quiz_attempt(): the client sends raw
-- answers, never a score. The second player to submit triggers scoring,
-- completion, rewards and badges for both players in one pass.
create function public.submit_quiz_battle_answers(p_match_id uuid, p_answers jsonb)
returns table(your_score smallint, completed boolean, opponent_score smallint, winner_id uuid)
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  v_opponent uuid;
  v_game_type text;
  v_status text;
  v_quiz_id text;
  v_questions jsonb;
  v_state jsonb;
  v_total int;
  v_correct int := 0;
  v_score smallint;
  v_opp_score smallint;
  v_winner uuid;
  i int;
begin
  if me is null then raise exception 'not authenticated'; end if;
  if jsonb_typeof(p_answers) is distinct from 'array' then raise exception 'invalid answers'; end if;

  select game_type, status, state, meta ->> 'quiz_id' into v_game_type, v_status, v_state, v_quiz_id
    from game_matches where id = p_match_id for update;
  if v_game_type is distinct from 'quiz_battle' then raise exception 'not a quiz battle'; end if;
  if v_status <> 'active' then raise exception 'match is not active'; end if;
  if not exists (select 1 from game_match_players where match_id = p_match_id and user_id = me) then
    raise exception 'not your match';
  end if;
  if v_state -> 'scores' ? me::text then raise exception 'already answered'; end if;

  select questions into v_questions from game_quizzes where id = v_quiz_id::uuid;
  v_total := jsonb_array_length(v_questions);
  if v_total = 0 or jsonb_array_length(p_answers) <> v_total then raise exception 'answer count mismatch'; end if;

  for i in 0 .. v_total - 1 loop
    if (v_questions -> i ->> 'correct_index') = (p_answers ->> i) then v_correct := v_correct + 1; end if;
  end loop;
  v_score := v_correct;

  v_state := jsonb_set(v_state, array['answers', me::text], p_answers);
  v_state := jsonb_set(v_state, array['scores', me::text], to_jsonb(v_score));

  select user_id into v_opponent from game_match_players where match_id = p_match_id and user_id <> me;

  if v_state -> 'scores' ? v_opponent::text then
    v_opp_score := (v_state -> 'scores' ->> v_opponent::text)::smallint;
    if v_score > v_opp_score then v_winner := me;
    elsif v_opp_score > v_score then v_winner := v_opponent;
    else v_winner := null;
    end if;

    update game_matches set state = v_state, status = 'completed', winner_id = v_winner, turn_user_id = null, updated_at = now()
      where id = p_match_id;

    if v_winner is not null then
      perform award_rewards(v_winner, 15, 30);
      perform award_rewards(case when v_winner = me then v_opponent else me end, 5, 10);
    else
      perform award_rewards(me, 10, 20);
      perform award_rewards(v_opponent, 10, 20);
    end if;
    perform check_and_award_badges(me);
    perform check_and_award_badges(v_opponent);
    insert into notifications (recipient_id, actor_id, kind, match_id) values (v_opponent, me, 'game_result', p_match_id);

    return query select v_score, true, v_opp_score, v_winner;
  else
    update game_matches set state = v_state, updated_at = now() where id = p_match_id;
    insert into notifications (recipient_id, actor_id, kind, match_id) values (v_opponent, me, 'game_turn', p_match_id);
    return query select v_score, false, null::smallint, null::uuid;
  end if;
end
$$;

-- Flattened read helper, same style as list_conversations() in 0001_init.sql:
-- joins in the opponent's name so the client doesn't need a second query per row.
create function public.list_my_matches()
returns table(
  id uuid, game_type text, status text, turn_user_id uuid, winner_id uuid,
  opponent_id uuid, opponent_name text, created_by uuid, created_at timestamptz, updated_at timestamptz
)
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not authenticated'; end if;
  return query
    select gm.id, gm.game_type, gm.status, gm.turn_user_id, gm.winner_id,
      p.id, p.display_name, gm.created_by, gm.created_at, gm.updated_at
    from game_matches gm
    join game_match_players me_gmp on me_gmp.match_id = gm.id and me_gmp.user_id = me
    join game_match_players opp_gmp on opp_gmp.match_id = gm.id and opp_gmp.user_id <> me
    join profiles p on p.id = opp_gmp.user_id
    order by gm.updated_at desc;
end
$$;

-- Same idea as list_my_matches(), scoped to one match -- used when opening a
-- match page directly (e.g. from a notification link).
create function public.get_match(p_match_id uuid)
returns table(
  id uuid, game_type text, status text, turn_user_id uuid, winner_id uuid, state jsonb,
  created_by uuid, opponent_id uuid, opponent_name text, created_at timestamptz, updated_at timestamptz
)
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not authenticated'; end if;
  return query
    select gm.id, gm.game_type, gm.status, gm.turn_user_id, gm.winner_id, gm.state,
      gm.created_by, p.id, p.display_name, gm.created_at, gm.updated_at
    from game_matches gm
    join game_match_players me_gmp on me_gmp.match_id = gm.id and me_gmp.user_id = me
    join game_match_players opp_gmp on opp_gmp.match_id = gm.id and opp_gmp.user_id <> me
    join profiles p on p.id = opp_gmp.user_id
    where gm.id = p_match_id;
end
$$;

revoke execute on function public.create_challenge(uuid, text) from public, anon;
grant execute on function public.create_challenge(uuid, text) to authenticated;
revoke execute on function public.respond_to_challenge(uuid, boolean) from public, anon;
grant execute on function public.respond_to_challenge(uuid, boolean) to authenticated;
revoke execute on function public.make_chess_move(uuid, text, text, text) from public, anon;
grant execute on function public.make_chess_move(uuid, text, text, text) to authenticated;
revoke execute on function public.resign_match(uuid) from public, anon;
grant execute on function public.resign_match(uuid) to authenticated;
revoke execute on function public.get_quiz_battle_questions(uuid) from public, anon;
grant execute on function public.get_quiz_battle_questions(uuid) to authenticated;
revoke execute on function public.submit_quiz_battle_answers(uuid, jsonb) from public, anon;
grant execute on function public.submit_quiz_battle_answers(uuid, jsonb) to authenticated;
revoke execute on function public.list_my_matches() from public, anon;
grant execute on function public.list_my_matches() to authenticated;
revoke execute on function public.get_match(uuid) from public, anon;
grant execute on function public.get_match(uuid) to authenticated;
