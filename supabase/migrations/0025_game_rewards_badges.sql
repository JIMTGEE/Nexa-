-- Nexa: rewards economy for Games (coins, XP, badges). Purely additive.
--
-- Score-keeping only for now -- nothing in the app spends coins yet. Both tables
-- are world-readable (same as profiles/certificates: shown on anyone's profile),
-- but have NO insert/update policy for authenticated -- the only way a user's
-- coins/XP/badges change is through award_rewards()/check_and_award_badges(),
-- and those two helper functions have execute revoked from everyone (including
-- authenticated): they can only ever be called from inside another
-- SECURITY DEFINER function's body (which runs as the function owner), never
-- directly by a client RPC call. That's what stops a client from minting its
-- own rewards.

create table public.player_rewards (
  user_id uuid primary key references auth.users on delete cascade,
  coins integer not null default 0 check (coins >= 0),
  xp integer not null default 0 check (xp >= 0),
  updated_at timestamptz not null default now()
);

create table public.badges (
  code text primary key check (char_length(code) between 1 and 40),
  name text not null check (char_length(name) between 1 and 60),
  description text not null check (char_length(description) between 1 and 200),
  order_index smallint not null default 0
);

create table public.player_badges (
  user_id uuid not null references auth.users on delete cascade,
  badge_code text not null references public.badges(code) on delete cascade,
  earned_at timestamptz not null default now(),
  primary key (user_id, badge_code)
);
create index player_badges_user_idx on public.player_badges (user_id);

alter table public.player_rewards enable row level security;
alter table public.badges enable row level security;
alter table public.player_badges enable row level security;

create policy player_rewards_read_any on public.player_rewards for select to authenticated using (true);
create policy badges_read_any on public.badges for select to authenticated using (true);
create policy player_badges_read_any on public.player_badges for select to authenticated using (true);
-- No insert/update/delete policies anywhere here on purpose.

insert into public.badges (code, name, description, order_index) values
  ('first_win', 'First Win', 'Win your first match against another player.', 1),
  ('chess_rookie', 'Chess Rookie', 'Win your first chess match.', 2),
  ('quiz_whiz', 'Quiz Whiz', 'Win 3 quiz battles.', 3),
  ('sudoku_starter', 'Sudoku Starter', 'Complete your first sudoku puzzle.', 4),
  ('sudoku_solver', 'Sudoku Solver', 'Complete 5 sudoku puzzles.', 5),
  ('on_a_roll', 'On a Roll', 'Win 10 matches total, any game.', 6);

-- Internal only: adds to a player's running coin/XP totals. Execute is revoked
-- from public/anon/authenticated below, so this is reachable only from the body
-- of another SECURITY DEFINER function owned by the same role (which always has
-- implicit execute on its own functions regardless of grants).
create function public.award_rewards(p_user uuid, p_coins int, p_xp int)
returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into player_rewards (user_id, coins, xp, updated_at)
  values (p_user, greatest(p_coins, 0), greatest(p_xp, 0), now())
  on conflict (user_id) do update
    set coins = player_rewards.coins + greatest(p_coins, 0),
        xp = player_rewards.xp + greatest(p_xp, 0),
        updated_at = now();
end;
$$;

-- Internal only, same reasoning as award_rewards above. Re-checks every badge's
-- condition and inserts whichever newly apply; on conflict do nothing makes
-- re-running it for a player who already has a badge a harmless no-op.
create function public.check_and_award_badges(p_user uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_total_wins int;
  v_chess_wins int;
  v_quiz_wins int;
  v_sudoku_done int;
begin
  select count(*) into v_total_wins from game_matches where winner_id = p_user and status = 'completed';
  select count(*) into v_chess_wins from game_matches where winner_id = p_user and status = 'completed' and game_type = 'chess';
  select count(*) into v_quiz_wins from game_matches where winner_id = p_user and status = 'completed' and game_type = 'quiz_battle';
  select count(*) into v_sudoku_done from sudoku_attempts where user_id = p_user and completed = true;

  if v_total_wins >= 1 then
    insert into player_badges (user_id, badge_code) values (p_user, 'first_win') on conflict do nothing;
  end if;
  if v_total_wins >= 10 then
    insert into player_badges (user_id, badge_code) values (p_user, 'on_a_roll') on conflict do nothing;
  end if;
  if v_chess_wins >= 1 then
    insert into player_badges (user_id, badge_code) values (p_user, 'chess_rookie') on conflict do nothing;
  end if;
  if v_quiz_wins >= 3 then
    insert into player_badges (user_id, badge_code) values (p_user, 'quiz_whiz') on conflict do nothing;
  end if;
  if v_sudoku_done >= 1 then
    insert into player_badges (user_id, badge_code) values (p_user, 'sudoku_starter') on conflict do nothing;
  end if;
  if v_sudoku_done >= 5 then
    insert into player_badges (user_id, badge_code) values (p_user, 'sudoku_solver') on conflict do nothing;
  end if;
end;
$$;

revoke execute on function public.award_rewards(uuid, int, int) from public, anon, authenticated;
revoke execute on function public.check_and_award_badges(uuid) from public, anon, authenticated;
