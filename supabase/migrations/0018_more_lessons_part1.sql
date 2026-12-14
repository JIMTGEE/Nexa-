-- Nexa: bring the first 11 courses up to 3 lessons each (toward a real, multi-lesson
-- course rather than a single flashcard list). Purely additive inserts; course_id is
-- looked up by the course's slug, seeded in 0017. All content below is original,
-- plain-language glossary material, not sourced from any particular text.

insert into public.lessons (slug, title, subject, course_id, order_index, steps) values
('german-basics', 'German basics', 'Languages', (select id from courses where slug = 'languages'), 2, jsonb_build_array(
  jsonb_build_object('term', 'Hallo', 'translation', 'Hello'),
  jsonb_build_object('term', 'Guten Morgen', 'translation', 'Good morning'),
  jsonb_build_object('term', 'Guten Tag', 'translation', 'Good day / hello (daytime)'),
  jsonb_build_object('term', 'Guten Abend', 'translation', 'Good evening'),
  jsonb_build_object('term', 'Wie geht''s?', 'translation', 'How are you?'),
  jsonb_build_object('term', 'Mir geht es gut, danke', 'translation', 'I am well, thank you', 'example', 'A common reply to "Wie geht''s?".'),
  jsonb_build_object('term', 'Bitte', 'translation', 'Please / you''re welcome'),
  jsonb_build_object('term', 'Auf Wiedersehen', 'translation', 'Goodbye')
)),
('coding-functions-data', 'Functions and data structures', 'Coding basics', (select id from courses where slug = 'coding-basics'), 2, jsonb_build_array(
  jsonb_build_object('term', 'Parameter', 'translation', 'A named input a function expects when it is called', 'example', 'greet(name) takes name as a parameter.'),
  jsonb_build_object('term', 'Argument', 'translation', 'The actual value passed into a function when it is called', 'example', 'greet("Jim") passes "Jim" as the argument.'),
  jsonb_build_object('term', 'Object', 'translation', 'A collection of named values grouped under one variable', 'example', '{name: "Jim", age: 30} groups two related values.'),
  jsonb_build_object('term', 'Key-value pair', 'translation', 'One named entry inside an object, made of a key and its value'),
  jsonb_build_object('term', 'Recursion', 'translation', 'A function that solves a problem by calling itself on a smaller version of it'),
  jsonb_build_object('term', 'Scope', 'translation', 'The part of the code where a variable can be seen and used'),
  jsonb_build_object('term', 'Null / undefined', 'translation', 'A value that represents "nothing here" or "not yet set"')
)),
('math-algebra-basics', 'Algebra basics', 'Math fundamentals', (select id from courses where slug = 'math-fundamentals'), 2, jsonb_build_array(
  jsonb_build_object('term', 'Variable (math)', 'translation', 'A letter standing in for an unknown or changeable number', 'example', 'In x + 3 = 7, x is the variable.'),
  jsonb_build_object('term', 'Equation', 'translation', 'A statement that two expressions are equal', 'example', '2x + 1 = 9 is an equation.'),
  jsonb_build_object('term', 'Expression', 'translation', 'A combination of numbers, variables, and operations with no equals sign', 'example', '3x + 5 is an expression.'),
  jsonb_build_object('term', 'Coefficient', 'translation', 'The number multiplying a variable', 'example', 'In 4x, 4 is the coefficient.'),
  jsonb_build_object('term', 'Solving for x', 'translation', 'Finding the value of the variable that makes an equation true'),
  jsonb_build_object('term', 'Exponent', 'translation', 'A small number showing how many times to multiply a value by itself', 'example', '2^3 means 2 x 2 x 2.'),
  jsonb_build_object('term', 'Inequality', 'translation', 'A statement that one expression is greater than, less than, or not equal to another')
)),
('business-operations-basics', 'Business operations basics', 'Business & money basics', (select id from courses where slug = 'business-money-basics'), 2, jsonb_build_array(
  jsonb_build_object('term', 'Supply chain', 'translation', 'The sequence of steps and suppliers involved in making and delivering a product'),
  jsonb_build_object('term', 'Inventory', 'translation', 'The stock of goods a business currently holds to sell or use'),
  jsonb_build_object('term', 'Overhead', 'translation', 'The ongoing costs of running a business that aren''t tied to one specific product', 'example', 'Rent and utilities are overhead.'),
  jsonb_build_object('term', 'Cash flow', 'translation', 'The movement of money in and out of a business over time'),
  jsonb_build_object('term', 'Stakeholder', 'translation', 'Anyone with an interest in how a business performs, such as an owner, employee, or customer'),
  jsonb_build_object('term', 'Scaling', 'translation', 'Growing a business'' output or reach without a matching rise in cost'),
  jsonb_build_object('term', 'Contract', 'translation', 'A legal agreement setting out what each side will do for the other')
)),
('web-dev-components', 'Building with components', 'Web development basics', (select id from courses where slug = 'web-development'), 1, jsonb_build_array(
  jsonb_build_object('term', 'Component', 'translation', 'A reusable, self-contained piece of a user interface', 'example', 'A "Button" component can be reused across many pages.'),
  jsonb_build_object('term', 'Props', 'translation', 'Data passed into a component from its parent, customizing how it behaves or looks'),
  jsonb_build_object('term', 'State', 'translation', 'Data a component keeps track of internally that can change over time', 'example', 'Whether a menu is open or closed.'),
  jsonb_build_object('term', 'Event handler', 'translation', 'A function that runs in response to a user action, like a click or keypress'),
  jsonb_build_object('term', 'DOM', 'translation', 'The browser''s in-memory representation of a web page''s structure, which code can read and change'),
  jsonb_build_object('term', 'Routing', 'translation', 'Showing different content based on the current page URL without a full page reload'),
  jsonb_build_object('term', 'Hydration', 'translation', 'Attaching interactivity to HTML that was already rendered, so it becomes a working app in the browser')
)),
('web-dev-performance-deploy', 'Web performance & deployment', 'Web development basics', (select id from courses where slug = 'web-development'), 2, jsonb_build_array(
  jsonb_build_object('term', 'Build step', 'translation', 'The process that converts source code into optimized files ready to serve to visitors'),
  jsonb_build_object('term', 'Bundling', 'translation', 'Combining many code files into fewer files to load faster'),
  jsonb_build_object('term', 'Caching', 'translation', 'Storing a copy of data or files so future requests are faster'),
  jsonb_build_object('term', 'CDN', 'translation', 'A network of servers in different locations that deliver a site''s files from the location nearest the visitor'),
  jsonb_build_object('term', 'Deployment', 'translation', 'The process of publishing a new version of a site or app so visitors can see it'),
  jsonb_build_object('term', 'Uptime', 'translation', 'The percentage of time a website or service is available and working'),
  jsonb_build_object('term', 'Lighthouse score', 'translation', 'An automated score measuring a page''s speed, accessibility, and best practices')
)),
('sql-filtering-aggregating', 'Filtering and aggregating data', 'SQL & databases basics', (select id from courses where slug = 'sql-databases'), 1, jsonb_build_array(
  jsonb_build_object('term', 'WHERE clause', 'translation', 'The part of a query that filters rows to only those matching a condition', 'example', 'WHERE age > 18 keeps only adult rows.'),
  jsonb_build_object('term', 'GROUP BY', 'translation', 'Grouping rows that share a value so you can summarize each group'),
  jsonb_build_object('term', 'Aggregate function', 'translation', 'A function that summarizes many rows into one value', 'example', 'COUNT, SUM, and AVG are aggregate functions.'),
  jsonb_build_object('term', 'ORDER BY', 'translation', 'Sorting query results by one or more columns'),
  jsonb_build_object('term', 'LIMIT', 'translation', 'Restricting a query to return only a set number of rows'),
  jsonb_build_object('term', 'NULL (SQL)', 'translation', 'A marker meaning a column has no value, distinct from zero or an empty string'),
  jsonb_build_object('term', 'Subquery', 'translation', 'A query nested inside another query, used as part of its condition or result')
)),
('sql-database-design', 'Database design basics', 'SQL & databases basics', (select id from courses where slug = 'sql-databases'), 2, jsonb_build_array(
  jsonb_build_object('term', 'Schema', 'translation', 'The overall structure of a database: its tables, columns, and the relationships between them'),
  jsonb_build_object('term', 'Normalization', 'translation', 'Organizing data to reduce repetition and keep it consistent across tables'),
  jsonb_build_object('term', 'One-to-many relationship', 'translation', 'A pattern where one row can relate to many rows in another table', 'example', 'One customer can have many orders.'),
  jsonb_build_object('term', 'Many-to-many relationship', 'translation', 'A pattern where rows on both sides can relate to many rows on the other, usually via a joining table'),
  jsonb_build_object('term', 'Constraint', 'translation', 'A rule enforced on a column or table, such as requiring a value or uniqueness'),
  jsonb_build_object('term', 'Migration', 'translation', 'A recorded, repeatable change to a database''s structure over time'),
  jsonb_build_object('term', 'Transaction', 'translation', 'A group of database operations that either all succeed together or all fail together')
)),
('cybersecurity-safe-browsing', 'Safe browsing habits', 'Cybersecurity basics', (select id from courses where slug = 'cybersecurity'), 1, jsonb_build_array(
  jsonb_build_object('term', 'HTTPS', 'translation', 'A secure version of the web protocol that encrypts data between a browser and a site'),
  jsonb_build_object('term', 'Public Wi-Fi risk', 'translation', 'The added risk of others intercepting traffic on a shared, unsecured network'),
  jsonb_build_object('term', 'Password manager', 'translation', 'A tool that generates and stores strong, unique passwords for each site'),
  jsonb_build_object('term', 'Software update', 'translation', 'A release that often fixes known security weaknesses in an app or operating system'),
  jsonb_build_object('term', 'Suspicious link', 'translation', 'A link disguised to look trustworthy but that leads to a harmful or fake site'),
  jsonb_build_object('term', 'Privacy setting', 'translation', 'A control that limits who can see your information or activity on a service'),
  jsonb_build_object('term', 'Social engineering', 'translation', 'Manipulating a person, rather than a system, into giving up access or information')
)),
('cybersecurity-network-basics', 'Network security basics', 'Cybersecurity basics', (select id from courses where slug = 'cybersecurity'), 2, jsonb_build_array(
  jsonb_build_object('term', 'VPN', 'translation', 'A service that routes your internet traffic through an encrypted tunnel to a remote server'),
  jsonb_build_object('term', 'IP address', 'translation', 'A numeric address identifying a device on a network'),
  jsonb_build_object('term', 'DDoS attack', 'translation', 'Flooding a service with traffic from many sources to knock it offline'),
  jsonb_build_object('term', 'Router', 'translation', 'A device that directs data between a local network and the internet'),
  jsonb_build_object('term', 'Zero-day', 'translation', 'A security flaw that is exploited before a fix is available'),
  jsonb_build_object('term', 'Access control', 'translation', 'Rules determining who or what is allowed to use a system or resource'),
  jsonb_build_object('term', 'Audit log', 'translation', 'A record of actions taken on a system, used to review or investigate activity later')
)),
('ai-training-process', 'How AI models are trained', 'Artificial intelligence basics', (select id from courses where slug = 'artificial-intelligence'), 1, jsonb_build_array(
  jsonb_build_object('term', 'Dataset', 'translation', 'A structured collection of examples used to train or test a model'),
  jsonb_build_object('term', 'Labeling', 'translation', 'Marking data with the correct answer so a model can learn from it', 'example', 'Tagging photos as "cat" or "dog" before training.'),
  jsonb_build_object('term', 'Overfitting', 'translation', 'When a model learns its training data too closely and performs poorly on new data'),
  jsonb_build_object('term', 'Inference', 'translation', 'Using a trained model to make a prediction on new input'),
  jsonb_build_object('term', 'Fine-tuning', 'translation', 'Further training an existing model on a smaller, specific dataset'),
  jsonb_build_object('term', 'Parameter (AI)', 'translation', 'An internal value a model adjusts during training to improve its predictions'),
  jsonb_build_object('term', 'Hallucination (AI)', 'translation', 'When a model confidently produces information that is false or made up')
)),
('ai-responsible-use', 'Using AI responsibly', 'Artificial intelligence basics', (select id from courses where slug = 'artificial-intelligence'), 2, jsonb_build_array(
  jsonb_build_object('term', 'Fact-checking AI output', 'translation', 'Verifying what an AI system produces against a trustworthy source before relying on it'),
  jsonb_build_object('term', 'Data privacy', 'translation', 'Protecting personal information from being collected or used without consent'),
  jsonb_build_object('term', 'Transparency (AI)', 'translation', 'Being clear with people about when and how AI is being used'),
  jsonb_build_object('term', 'Human in the loop', 'translation', 'Keeping a person involved in reviewing or approving an AI system''s decisions'),
  jsonb_build_object('term', 'Attribution', 'translation', 'Giving credit to the original source of information or creative work'),
  jsonb_build_object('term', 'Automation risk', 'translation', 'The possibility that a task or job changes significantly because a machine can now do it'),
  jsonb_build_object('term', 'Guardrail', 'translation', 'A rule or limit built into a system to keep its behavior within safe, intended bounds')
)),
('finance-budgeting-saving', 'Budgeting and saving basics', 'Personal finance & investing', (select id from courses where slug = 'personal-finance-investing'), 1, jsonb_build_array(
  jsonb_build_object('term', 'Budget', 'translation', 'A plan for how much money will come in and go out over a period'),
  jsonb_build_object('term', 'Fixed expense', 'translation', 'A cost that stays the same each period, like rent'),
  jsonb_build_object('term', 'Variable expense', 'translation', 'A cost that changes from period to period, like groceries'),
  jsonb_build_object('term', 'Emergency fund', 'translation', 'Money set aside specifically for unexpected costs'),
  jsonb_build_object('term', 'Savings rate', 'translation', 'The share of income that is saved rather than spent'),
  jsonb_build_object('term', 'Net worth', 'translation', 'The value of everything owned minus everything owed'),
  jsonb_build_object('term', 'Automatic transfer', 'translation', 'A scheduled, automatic movement of money, often used to save without thinking about it')
)),
('finance-taxes-basics', 'Understanding taxes basics', 'Personal finance & investing', (select id from courses where slug = 'personal-finance-investing'), 2, jsonb_build_array(
  jsonb_build_object('term', 'Taxable income', 'translation', 'The portion of income that tax is actually calculated on, after allowed deductions'),
  jsonb_build_object('term', 'Deduction', 'translation', 'An amount subtracted from income before tax is calculated, lowering the tax owed'),
  jsonb_build_object('term', 'Tax credit', 'translation', 'An amount subtracted directly from the tax owed, rather than from income'),
  jsonb_build_object('term', 'Withholding', 'translation', 'Tax taken out of a paycheck in advance by an employer, on the employee''s behalf'),
  jsonb_build_object('term', 'Filing', 'translation', 'Submitting the paperwork that reports income and calculates tax owed or refunded'),
  jsonb_build_object('term', 'Tax bracket', 'translation', 'A range of income taxed at a particular rate'),
  jsonb_build_object('term', 'Refund', 'translation', 'Money returned when more tax was paid in advance than was actually owed')
))
on conflict (slug) do nothing;
