-- Nexa: Sudoku (solo puzzle game). Purely additive.
--
-- Same shape as quizzes in 0016_courses_quizzes_certificates.sql: sudoku_puzzles
-- has NO select policy, so the solution column can never be read directly by a
-- client -- puzzles are only reachable through get_sudoku_puzzle(), which never
-- selects the solution column, and grading happens entirely server-side in
-- submit_sudoku_result(): the client sends its filled-in grid, never a
-- "solved" flag, so a completion (and the coins/XP/badge it unlocks) can't be
-- forged.
--
-- Puzzles are generated with a small backtracking generator (not copied from any
-- published puzzle book or site), so there's no rights question here.

create table public.sudoku_puzzles (
  id uuid primary key default gen_random_uuid(),
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  puzzle text not null check (char_length(puzzle) = 81),
  solution text not null check (char_length(solution) = 81),
  created_at timestamptz not null default now()
);
create index sudoku_puzzles_difficulty_idx on public.sudoku_puzzles (difficulty);

create table public.sudoku_attempts (
  user_id uuid not null references auth.users on delete cascade,
  puzzle_id uuid not null references public.sudoku_puzzles on delete cascade,
  completed boolean not null default false,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, puzzle_id)
);

alter table public.sudoku_puzzles enable row level security;
alter table public.sudoku_attempts enable row level security;

-- Deliberately no select policy on sudoku_puzzles -- see note above.
create policy sudoku_attempts_read_own on public.sudoku_attempts for select to authenticated using (user_id = auth.uid());
-- No insert/update policy: writes only go through submit_sudoku_result() below.

insert into public.sudoku_puzzles (difficulty, puzzle, solution) values
  ('easy', '000620100400078900701030468507300009934081526800090010640810250103257604070040000',
           '398624175456178932721539468517362849934781526862495713649813257183257694275946381'),
  ('easy', '520800093000070501091506047375689000084020050200457930040000075159760300000200009',
           '527814693463972581891536247375689412984123756216457938642391875159768324738245169'),
  ('medium', '020097030094003150163500090000760080001200700006000900000035070900006803630800500',
             '825197436794623158163548297249761385381259764576384921418935672952476813637812549'),
  ('medium', '600080270008402009300706000000000002050307890080050307000000008069003415040900020',
             '694581273578432169321796584937148652452367891186259347715624938269873415843915726'),
  ('hard', '200071098806200000007300200008003000300060000062000530000030000000012000023000901',
           '245671398836295174197348256518723469374569812962184537481936725759412683623857941'),
  ('hard', '000340670000000000400876000200030000000090000007000532502060000080025094000900000',
           '821349675679152843453876921268537419345291768917684532592463187186725394734918256');

-- Returns a random puzzle of the requested difficulty with the solution column
-- left out, so the client never sees the answer.
create function public.get_sudoku_puzzle(p_difficulty text)
returns table(id uuid, difficulty text, puzzle text)
language plpgsql security definer set search_path = public as $$
begin
  if p_difficulty not in ('easy', 'medium', 'hard') then raise exception 'invalid difficulty'; end if;
  return query
    select sp.id, sp.difficulty, sp.puzzle
    from sudoku_puzzles sp
    where sp.difficulty = p_difficulty
    order by random()
    limit 1;
end
$$;

-- Trusted grading: the client sends its filled-in 81-character grid, never a
-- "solved" flag. Rewards (and the first-time/5-puzzle badges) are only granted
-- the first time a given puzzle is solved correctly by this player -- solving
-- the same puzzle again doesn't pay out twice.
create function public.submit_sudoku_result(p_puzzle_id uuid, p_grid text)
returns table(correct boolean, already_completed boolean)
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  v_solution text;
  v_difficulty text;
  v_was_completed boolean;
  v_correct boolean;
begin
  if me is null then raise exception 'not authenticated'; end if;
  if p_grid is null or char_length(p_grid) <> 81 then raise exception 'invalid grid'; end if;

  select sp.solution, sp.difficulty into v_solution, v_difficulty
    from sudoku_puzzles sp where sp.id = p_puzzle_id;
  if v_solution is null then raise exception 'puzzle not found'; end if;

  select sa.completed into v_was_completed from sudoku_attempts sa
    where sa.user_id = me and sa.puzzle_id = p_puzzle_id;
  v_was_completed := coalesce(v_was_completed, false);

  v_correct := (p_grid = v_solution);

  insert into sudoku_attempts (user_id, puzzle_id, completed, completed_at, updated_at)
  values (me, p_puzzle_id, v_correct, case when v_correct then now() else null end, now())
  on conflict (user_id, puzzle_id) do update
    set completed = sudoku_attempts.completed or excluded.completed,
        completed_at = coalesce(sudoku_attempts.completed_at, excluded.completed_at),
        updated_at = now();

  if v_correct and not v_was_completed then
    perform award_rewards(me,
      case v_difficulty when 'easy' then 5 when 'medium' then 10 else 15 end,
      case v_difficulty when 'easy' then 10 when 'medium' then 20 else 35 end);
    perform check_and_award_badges(me);
  end if;

  return query select v_correct, v_was_completed;
end
$$;

revoke execute on function public.get_sudoku_puzzle(text) from public, anon;
grant execute on function public.get_sudoku_puzzle(text) to authenticated;
revoke execute on function public.submit_sudoku_result(uuid, text) from public, anon;
grant execute on function public.submit_sudoku_result(uuid, text) to authenticated;
