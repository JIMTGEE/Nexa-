-- Nexa: fill in the two courses accidentally left at 1 lesson in 0018 (public
-- speaking and time management). Purely additive, same pattern as 0018/0019.

insert into public.lessons (slug, title, subject, course_id, order_index, steps) values
('public-speaking-nerves-qa', 'Handling nerves and Q&A', 'Public speaking basics', (select id from courses where slug = 'public-speaking'), 1, jsonb_build_array(
  jsonb_build_object('term', 'Stage fright', 'translation', 'Nervousness or fear felt before or during speaking in front of others'),
  jsonb_build_object('term', 'Grounding technique', 'translation', 'A simple physical or mental action used to calm nerves before speaking', 'example', 'Taking a few slow breaths before walking on stage.'),
  jsonb_build_object('term', 'Bridging', 'translation', 'Redirecting a tough or off-topic question back to a point you want to make'),
  jsonb_build_object('term', 'Active listening', 'translation', 'Fully focusing on a question before responding, rather than planning your answer early'),
  jsonb_build_object('term', 'Rehearsal', 'translation', 'Practicing a talk in advance, ideally out loud and more than once'),
  jsonb_build_object('term', 'Contingency plan (speaking)', 'translation', 'A backup plan for handling a technical failure or unexpected interruption'),
  jsonb_build_object('term', 'Audience read', 'translation', 'Paying attention to an audience''s reactions and adjusting delivery in response')
)),
('public-speaking-persuasion', 'Persuasive speaking basics', 'Public speaking basics', (select id from courses where slug = 'public-speaking'), 2, jsonb_build_array(
  jsonb_build_object('term', 'Ethos', 'translation', 'Persuading by establishing credibility and trustworthiness'),
  jsonb_build_object('term', 'Pathos', 'translation', 'Persuading by appealing to the audience''s emotions'),
  jsonb_build_object('term', 'Logos', 'translation', 'Persuading through logic, facts, and evidence'),
  jsonb_build_object('term', 'Rule of three', 'translation', 'Grouping ideas in sets of three, which tends to feel more memorable and complete'),
  jsonb_build_object('term', 'Rhetorical question', 'translation', 'A question asked to make a point rather than to get an answer'),
  jsonb_build_object('term', 'Storytelling (speaking)', 'translation', 'Using a narrative to make a point more memorable and relatable'),
  jsonb_build_object('term', 'Framing (speaking)', 'translation', 'Choosing how an idea is presented to shape how the audience interprets it')
)),
('time-management-goal-setting', 'Goal setting basics', 'Time management basics', (select id from courses where slug = 'time-management'), 1, jsonb_build_array(
  jsonb_build_object('term', 'SMART goal', 'translation', 'A goal that is Specific, Measurable, Achievable, Relevant, and Time-bound'),
  jsonb_build_object('term', 'Milestone', 'translation', 'A meaningful checkpoint marking progress toward a larger goal'),
  jsonb_build_object('term', 'Long-term goal', 'translation', 'A goal planned to be reached over months or years'),
  jsonb_build_object('term', 'Short-term goal', 'translation', 'A goal planned to be reached within days or weeks'),
  jsonb_build_object('term', 'Accountability', 'translation', 'Taking ownership of progress toward a goal, often by reporting it to someone else'),
  jsonb_build_object('term', 'Prioritization matrix', 'translation', 'A simple grid, often by urgency and importance, used to decide what to work on first'),
  jsonb_build_object('term', 'Review cadence', 'translation', 'A regular, scheduled check-in on how goals and plans are progressing')
)),
('time-management-habits', 'Building better habits', 'Time management basics', (select id from courses where slug = 'time-management'), 2, jsonb_build_array(
  jsonb_build_object('term', 'Habit stacking', 'translation', 'Attaching a new habit to an existing one, so the existing habit triggers the new one'),
  jsonb_build_object('term', 'Trigger (habit)', 'translation', 'The cue that prompts a habit to start', 'example', 'Putting on running shoes right after waking up.'),
  jsonb_build_object('term', 'Friction (habit)', 'translation', 'How much effort it takes to start a behavior, lower friction makes a habit easier to keep'),
  jsonb_build_object('term', 'Streak', 'translation', 'A count of consecutive days a habit has been kept up'),
  jsonb_build_object('term', 'Habit loop', 'translation', 'The cycle of cue, routine, and reward that drives a habit'),
  jsonb_build_object('term', 'Default setting', 'translation', 'Structuring your environment so the easy choice is also the desired one'),
  jsonb_build_object('term', 'Relapse (habit)', 'translation', 'A temporary lapse back into an old behavior while building a new habit')
))
on conflict (slug) do nothing;
