-- Nexa: quiz-battle question sets for Games. Purely additive.
--
-- Separate from Learn's `quizzes` table on purpose -- these are short general-
-- knowledge rounds for a 1v1 game, not course certification content, and keeping
-- them apart means nothing about a game result touches a course's quiz_attempts
-- or certificates.
--
-- Same no-select-policy shape as quizzes/sudoku_puzzles: the answer key
-- (correct_index) is only ever reachable through get_quiz_battle_questions()
-- (added in the next migration, once game_matches exists), which strips it
-- before returning. All five questions in every set below are original,
-- plainly-stated facts written for this app, not copied from any trivia
-- source.

create table public.game_quizzes (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 80),
  questions jsonb not null,             -- ordered array of {prompt, options: string[4], correct_index}
  created_at timestamptz not null default now()
);

alter table public.game_quizzes enable row level security;
-- Deliberately no select policy -- see note above.

insert into public.game_quizzes (title, questions) values
  ('General Knowledge', '[
    {"prompt": "What is the largest planet in our solar system?", "options": ["Jupiter", "Mars", "Saturn", "Venus"], "correct_index": 0},
    {"prompt": "How many continents are there on Earth?", "options": ["5", "6", "7", "8"], "correct_index": 2},
    {"prompt": "What is the chemical symbol for gold?", "options": ["Ag", "Au", "Gd", "Go"], "correct_index": 1},
    {"prompt": "Which ocean is the largest by area?", "options": ["Atlantic", "Indian", "Arctic", "Pacific"], "correct_index": 3},
    {"prompt": "What is the freezing point of water in Celsius?", "options": ["0", "32", "100", "-10"], "correct_index": 0}
  ]'::jsonb),
  ('Science & Nature', '[
    {"prompt": "What gas do plants primarily absorb for photosynthesis?", "options": ["Oxygen", "Carbon dioxide", "Nitrogen", "Hydrogen"], "correct_index": 1},
    {"prompt": "How many bones are in the adult human body?", "options": ["106", "206", "306", "406"], "correct_index": 1},
    {"prompt": "Which star is closest to Earth?", "options": ["Proxima Centauri", "Sirius", "The Sun", "Alpha Centauri"], "correct_index": 2},
    {"prompt": "Which animal is traditionally called the \\"King of the Jungle\\"?", "options": ["Tiger", "Elephant", "Lion", "Leopard"], "correct_index": 2},
    {"prompt": "Which part of a cell contains its genetic material?", "options": ["Mitochondria", "Nucleus", "Ribosome", "Cytoplasm"], "correct_index": 1}
  ]'::jsonb),
  ('Geography', '[
    {"prompt": "What is the capital of Japan?", "options": ["Osaka", "Kyoto", "Tokyo", "Nagoya"], "correct_index": 2},
    {"prompt": "Which is traditionally cited as the longest river in the world?", "options": ["Amazon", "Nile", "Yangtze", "Mississippi"], "correct_index": 1},
    {"prompt": "Which is the largest hot desert in the world?", "options": ["Sahara", "Gobi", "Kalahari", "Mojave"], "correct_index": 0},
    {"prompt": "Which mountain is the tallest above sea level?", "options": ["K2", "Everest", "Kilimanjaro", "Denali"], "correct_index": 1},
    {"prompt": "Which is the smallest country in the world by area?", "options": ["Monaco", "Vatican City", "San Marino", "Liechtenstein"], "correct_index": 1}
  ]'::jsonb);
