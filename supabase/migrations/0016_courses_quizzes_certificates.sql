-- Nexa: turn Learn's flat lessons into real courses. Each course groups several
-- lessons in order, ends with a graded quiz, and awards an in-app certificate once
-- every lesson is completed and the quiz is passed. Purely additive -- new tables
-- plus two new nullable columns on lessons, no destructive statements.
--
-- Security: quizzes has NO select policy for authenticated/anon, so the answer key
-- (correct_index) can never be read directly by a client -- it is only reachable
-- through get_quiz_for_course(), which strips correct_index before returning.
-- Grading happens entirely server-side in submit_quiz_attempt(): the client sends
-- raw answers, never a score or a "passed" flag, so a certificate can't be forged.

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (char_length(slug) between 1 and 60),
  title text not null check (char_length(title) between 1 and 80),
  description text not null check (char_length(description) between 1 and 300),
  order_index smallint not null default 0,
  created_at timestamptz not null default now()
);

alter table public.lessons
  add column course_id uuid references public.courses on delete set null,
  add column order_index smallint not null default 0;
create index lessons_course_idx on public.lessons (course_id, order_index);

create table public.quizzes (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null unique references public.courses on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  passing_score smallint not null default 70 check (passing_score between 0 and 100),
  questions jsonb not null,             -- ordered array of {prompt, options: string[4], correct_index}
  created_at timestamptz not null default now()
);

create table public.quiz_attempts (
  user_id uuid not null references auth.users on delete cascade,
  quiz_id uuid not null references public.quizzes on delete cascade,
  score smallint not null check (score between 0 and 100),
  passed boolean not null default false,
  attempt_count smallint not null default 1 check (attempt_count >= 1),
  updated_at timestamptz not null default now(),
  primary key (user_id, quiz_id)
);

create table public.certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  course_id uuid not null references public.courses on delete cascade,
  certificate_code text not null unique check (char_length(certificate_code) = 10),
  issued_at timestamptz not null default now(),
  unique (user_id, course_id)
);

-- RLS
alter table public.courses enable row level security;
alter table public.quizzes enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.certificates enable row level security;

create policy courses_read on public.courses for select to authenticated using (true);

-- Deliberately no select/insert/update policy on quizzes: the questions (and their
-- answer key) are reachable only via get_quiz_for_course(), never a direct query.

create policy quiz_attempts_read_own on public.quiz_attempts for select to authenticated using (user_id = auth.uid());
-- No insert/update policy: writes only go through submit_quiz_attempt() below.

-- Certificates are meant to be verifiable by anyone signed into Nexa, same as a
-- public profile -- so, like profiles_read, this is a blanket read for authenticated.
create policy certificates_read_any on public.certificates for select to authenticated using (true);
-- No insert/update/delete policy: certificates are only ever issued by submit_quiz_attempt().

-- Returns a course's quiz with the answer key stripped out, so the client can render
-- the quiz without ever seeing correct_index.
create function public.get_quiz_for_course(p_course_id uuid)
returns table(id uuid, title text, passing_score smallint, questions jsonb)
language plpgsql security definer set search_path = public as $$
begin
  return query
    select q.id, q.title, q.passing_score,
      coalesce((
        select jsonb_agg(jsonb_build_object('prompt', elem->>'prompt', 'options', elem->'options'))
        from jsonb_array_elements(q.questions) as elem
      ), '[]'::jsonb)
    from quizzes q
    where q.course_id = p_course_id;
end
$$;

-- Trusted grading: the client sends raw answers (an ordered array of chosen option
-- indices), never a score. The function grades against the real answer key, records
-- the attempt, and -- only if the quiz is passed AND every lesson in the course is
-- already marked completed -- issues a certificate (idempotent: re-passing doesn't
-- issue a second one).
create function public.submit_quiz_attempt(p_course_id uuid, p_answers jsonb)
returns table(score smallint, passed boolean, certificate_code text)
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  v_quiz_id uuid;
  v_questions jsonb;
  v_passing_score smallint;
  v_total int;
  v_correct int := 0;
  v_score smallint;
  v_passed boolean;
  v_lessons_total int;
  v_lessons_done int;
  v_cert_code text;
  i int;
begin
  if me is null then raise exception 'not authenticated'; end if;
  if jsonb_typeof(p_answers) is distinct from 'array' then raise exception 'invalid answers'; end if;

  select q.id, q.questions, q.passing_score into v_quiz_id, v_questions, v_passing_score
    from quizzes q where q.course_id = p_course_id;
  if v_quiz_id is null then raise exception 'no quiz for this course'; end if;

  v_total := jsonb_array_length(v_questions);
  if v_total = 0 or jsonb_array_length(p_answers) <> v_total then
    raise exception 'answer count mismatch';
  end if;

  for i in 0 .. v_total - 1 loop
    if (v_questions -> i ->> 'correct_index') = (p_answers ->> i) then
      v_correct := v_correct + 1;
    end if;
  end loop;

  v_score := round((v_correct::numeric / v_total) * 100);
  v_passed := v_score >= v_passing_score;

  insert into quiz_attempts (user_id, quiz_id, score, passed, attempt_count, updated_at)
  values (me, v_quiz_id, v_score, v_passed, 1, now())
  on conflict (user_id, quiz_id) do update
    set score = greatest(quiz_attempts.score, excluded.score),
        passed = quiz_attempts.passed or excluded.passed,
        attempt_count = quiz_attempts.attempt_count + 1,
        updated_at = now();

  if v_passed then
    select count(*) into v_lessons_total from lessons l where l.course_id = p_course_id;
    select count(*) into v_lessons_done
      from lesson_progress lp
      join lessons l on l.id = lp.lesson_id
      where l.course_id = p_course_id and lp.user_id = me and lp.status = 'completed';

    if v_lessons_total > 0 and v_lessons_done >= v_lessons_total then
      insert into certificates (user_id, course_id, certificate_code)
      values (me, p_course_id, upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)))
      on conflict (user_id, course_id) do nothing;
    end if;
  end if;

  select c.certificate_code into v_cert_code from certificates c
    where c.user_id = me and c.course_id = p_course_id;

  return query select v_score, v_passed, v_cert_code;
end
$$;

revoke execute on function public.get_quiz_for_course(uuid) from public, anon;
grant execute on function public.get_quiz_for_course(uuid) to authenticated;
revoke execute on function public.submit_quiz_attempt(uuid, jsonb) from public, anon;
grant execute on function public.submit_quiz_attempt(uuid, jsonb) to authenticated;
