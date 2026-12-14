-- Nexa: seed the 22 courses (one per existing Learn subject) and link every
-- existing lesson to its course via course_id/order_index. Purely additive/update,
-- no destructive statements -- existing lesson rows are updated in place, not
-- replaced, and nothing is deleted.

insert into public.courses (slug, title, description, order_index) values
('languages', 'Languages', 'Simple everyday phrases and greetings across several languages.', 0),
('coding-basics', 'Coding basics', 'Core programming vocabulary and control-flow concepts used in almost every language.', 1),
('math-fundamentals', 'Math fundamentals', 'Everyday arithmetic, percentages, and the basics of algebra.', 2),
('business-money-basics', 'Business & money basics', 'The vocabulary behind running a business and managing everyday money.', 3),
('web-development', 'Web development basics', 'How websites are built, styled, made interactive, and put online.', 4),
('sql-databases', 'SQL & databases basics', 'How data is stored, organized, and queried in a relational database.', 5),
('cybersecurity', 'Cybersecurity basics', 'Everyday threats, defenses, and good security habits.', 6),
('artificial-intelligence', 'Artificial intelligence basics', 'How AI and machine learning systems work, and how to use them responsibly.', 7),
('personal-finance-investing', 'Personal finance & investing', 'Budgeting, saving, taxes, and the basics of growing money through investing.', 8),
('public-speaking', 'Public speaking basics', 'Structuring a talk, holding a room, and speaking with confidence.', 9),
('time-management', 'Time management basics', 'Prioritizing, focusing, and building habits that make time go further.', 10),
('digital-marketing', 'Digital marketing basics', 'Reaching an audience online through search, social, and email.', 11),
('graphic-design', 'Graphic design basics', 'The building blocks of a design: type, color, layout, and branding.', 12),
('photography', 'Photography basics', 'Camera settings, composition, and basic editing for better photos.', 13),
('nutrition', 'Nutrition basics', 'What''s in food, how to read a label, and how to plan balanced meals.', 14),
('fitness', 'Fitness basics', 'Cardio, strength, recovery, and how to build a routine that sticks.', 15),
('spanish', 'Spanish basics', 'Everyday Spanish greetings, numbers, and common phrases.', 16),
('writing-grammar', 'Writing & grammar basics', 'Grammar fundamentals and the habits of clear, punctuation-correct writing.', 17),
('critical-thinking', 'Critical thinking basics', 'Spotting weak arguments, biases, and unreliable evidence.', 18),
('entrepreneurship', 'Entrepreneurship basics', 'Turning an idea into a startup: product, funding, and finding fit.', 19),
('career-interview-skills', 'Career & interview skills', 'Resumes, interviews, negotiation, and building a professional presence.', 20),
('environmental-sustainability', 'Environmental sustainability basics', 'Climate, resources, and the habits of sustainable living and business.', 21);

update public.lessons set course_id = (select id from public.courses where slug = 'languages'), order_index = 0 where slug = 'twi-greetings';
update public.lessons set course_id = (select id from public.courses where slug = 'languages'), order_index = 1 where slug = 'french-basics';
update public.lessons set course_id = (select id from public.courses where slug = 'coding-basics'), order_index = 0 where slug = 'coding-key-terms';
update public.lessons set course_id = (select id from public.courses where slug = 'coding-basics'), order_index = 1 where slug = 'coding-control-flow';
update public.lessons set course_id = (select id from public.courses where slug = 'math-fundamentals'), order_index = 0 where slug = 'math-numbers-operations';
update public.lessons set course_id = (select id from public.courses where slug = 'math-fundamentals'), order_index = 1 where slug = 'math-percentages-ratios';
update public.lessons set course_id = (select id from public.courses where slug = 'business-money-basics'), order_index = 0 where slug = 'business-starting-out';
update public.lessons set course_id = (select id from public.courses where slug = 'business-money-basics'), order_index = 1 where slug = 'money-everyday-basics';
update public.lessons set course_id = (select id from public.courses where slug = 'web-development'), order_index = 0 where slug = 'web-dev-basics';
update public.lessons set course_id = (select id from public.courses where slug = 'sql-databases'), order_index = 0 where slug = 'sql-databases-basics';
update public.lessons set course_id = (select id from public.courses where slug = 'cybersecurity'), order_index = 0 where slug = 'cybersecurity-basics';
update public.lessons set course_id = (select id from public.courses where slug = 'artificial-intelligence'), order_index = 0 where slug = 'ai-basics';
update public.lessons set course_id = (select id from public.courses where slug = 'personal-finance-investing'), order_index = 0 where slug = 'finance-investing-basics';
update public.lessons set course_id = (select id from public.courses where slug = 'public-speaking'), order_index = 0 where slug = 'public-speaking-basics';
update public.lessons set course_id = (select id from public.courses where slug = 'time-management'), order_index = 0 where slug = 'time-management-basics';
update public.lessons set course_id = (select id from public.courses where slug = 'digital-marketing'), order_index = 0 where slug = 'digital-marketing-basics';
update public.lessons set course_id = (select id from public.courses where slug = 'graphic-design'), order_index = 0 where slug = 'graphic-design-basics';
update public.lessons set course_id = (select id from public.courses where slug = 'photography'), order_index = 0 where slug = 'photography-basics';
update public.lessons set course_id = (select id from public.courses where slug = 'nutrition'), order_index = 0 where slug = 'nutrition-basics';
update public.lessons set course_id = (select id from public.courses where slug = 'fitness'), order_index = 0 where slug = 'fitness-basics';
update public.lessons set course_id = (select id from public.courses where slug = 'spanish'), order_index = 0 where slug = 'spanish-basics';
update public.lessons set course_id = (select id from public.courses where slug = 'writing-grammar'), order_index = 0 where slug = 'writing-grammar-basics';
update public.lessons set course_id = (select id from public.courses where slug = 'critical-thinking'), order_index = 0 where slug = 'critical-thinking-basics';
update public.lessons set course_id = (select id from public.courses where slug = 'entrepreneurship'), order_index = 0 where slug = 'entrepreneurship-basics';
update public.lessons set course_id = (select id from public.courses where slug = 'career-interview-skills'), order_index = 0 where slug = 'career-interview-basics';
update public.lessons set course_id = (select id from public.courses where slug = 'environmental-sustainability'), order_index = 0 where slug = 'sustainability-basics';
