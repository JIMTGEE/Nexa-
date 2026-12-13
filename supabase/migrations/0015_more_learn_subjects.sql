-- Nexa: expand Learn to at least 20 subjects (Jim's explicit ask). Purely additive --
-- no schema change needed, the `subject` column already exists (see 0006). Adds one
-- lesson each for 18 new subjects, reusing the existing {term, translation, example?}
-- flashcard shape. Combined with the 4 existing subjects (Languages, Coding basics,
-- Math fundamentals, Business & money basics) this brings the total to 22 subjects.
-- All content below is original, plain-language glossary material, not sourced from
-- any particular text.

insert into public.lessons (slug, title, subject, steps) values
('web-dev-basics', 'Web development fundamentals', 'Web development basics', jsonb_build_array(
  jsonb_build_object('term', 'HTML', 'translation', 'The markup language that structures content on a web page', 'example', 'Tags like <h1> and <p> define headings and paragraphs.'),
  jsonb_build_object('term', 'CSS', 'translation', 'The language that controls how a web page looks', 'example', 'A CSS rule can turn every heading on a page blue.'),
  jsonb_build_object('term', 'JavaScript', 'translation', 'The language that adds interactivity to a web page', 'example', 'A click handler can show a message when a button is pressed.'),
  jsonb_build_object('term', 'Responsive design', 'translation', 'Building a page that adapts to different screen sizes', 'example', 'A menu that collapses into an icon on a phone screen.'),
  jsonb_build_object('term', 'API', 'translation', 'A set of rules that lets one piece of software talk to another', 'example', 'A weather app calls an API to fetch the forecast.'),
  jsonb_build_object('term', 'Frontend', 'translation', 'The part of a website a user sees and interacts with directly'),
  jsonb_build_object('term', 'Backend', 'translation', 'The server-side part of a website that stores data and runs logic')
)),
('sql-databases-basics', 'SQL and databases basics', 'SQL & databases basics', jsonb_build_array(
  jsonb_build_object('term', 'Database', 'translation', 'An organized collection of data stored for easy access and updating'),
  jsonb_build_object('term', 'Table', 'translation', 'A set of rows and columns that holds one kind of data', 'example', 'A "customers" table has one row per customer.'),
  jsonb_build_object('term', 'Query', 'translation', 'A request to read or change data in a database', 'example', '"SELECT * FROM customers" asks for every row in that table.'),
  jsonb_build_object('term', 'Primary key', 'translation', 'A column, or set of columns, that uniquely identifies each row'),
  jsonb_build_object('term', 'Foreign key', 'translation', 'A column that links a row to a matching row in another table'),
  jsonb_build_object('term', 'Index', 'translation', 'A structure that speeds up finding rows, similar to a book''s index'),
  jsonb_build_object('term', 'Join', 'translation', 'Combining rows from two tables based on a related column')
)),
('cybersecurity-basics', 'Cybersecurity fundamentals', 'Cybersecurity basics', jsonb_build_array(
  jsonb_build_object('term', 'Phishing', 'translation', 'A fake message designed to trick someone into giving up sensitive information', 'example', 'An email pretending to be your bank, asking for your password.'),
  jsonb_build_object('term', 'Malware', 'translation', 'Software designed to damage a device or gain unauthorized access to it'),
  jsonb_build_object('term', 'Firewall', 'translation', 'A system that filters network traffic to block threats'),
  jsonb_build_object('term', 'Two-factor authentication', 'translation', 'Requiring a second proof of identity beyond just a password', 'example', 'A one-time code sent to your phone after your password.'),
  jsonb_build_object('term', 'Encryption', 'translation', 'Scrambling data so only someone with the right key can read it'),
  jsonb_build_object('term', 'Strong password', 'translation', 'A password that is long, unique, and hard to guess'),
  jsonb_build_object('term', 'Data breach', 'translation', 'An incident where protected information is accessed without authorization')
)),
('ai-basics', 'Artificial intelligence fundamentals', 'Artificial intelligence basics', jsonb_build_array(
  jsonb_build_object('term', 'Artificial intelligence', 'translation', 'Software built to perform tasks that normally require human intelligence'),
  jsonb_build_object('term', 'Machine learning', 'translation', 'A way of building AI where a system learns patterns from data instead of being explicitly programmed'),
  jsonb_build_object('term', 'Training data', 'translation', 'The examples used to teach a machine learning model'),
  jsonb_build_object('term', 'Neural network', 'translation', 'A model loosely inspired by the brain, made of connected layers that process information'),
  jsonb_build_object('term', 'Model', 'translation', 'The trained system that takes an input and produces a prediction or output'),
  jsonb_build_object('term', 'Prompt', 'translation', 'The instruction or question given to an AI system to get a response'),
  jsonb_build_object('term', 'Bias (in AI)', 'translation', 'A systematic skew in a model''s outputs caused by patterns in its training data')
)),
('finance-investing-basics', 'Investing basics', 'Personal finance & investing', jsonb_build_array(
  jsonb_build_object('term', 'Stock', 'translation', 'A share of ownership in a company'),
  jsonb_build_object('term', 'Bond', 'translation', 'A loan an investor makes to a company or government, repaid with interest'),
  jsonb_build_object('term', 'Diversification', 'translation', 'Spreading money across different investments to reduce risk'),
  jsonb_build_object('term', 'Compound interest', 'translation', 'Interest earned on both the original amount and on interest already earned'),
  jsonb_build_object('term', 'Risk tolerance', 'translation', 'How much uncertainty or potential loss someone is comfortable with in pursuit of a return'),
  jsonb_build_object('term', 'Portfolio', 'translation', 'The full collection of investments someone holds'),
  jsonb_build_object('term', 'Inflation', 'translation', 'A general rise in prices over time that reduces what money can buy')
)),
('public-speaking-basics', 'Public speaking essentials', 'Public speaking basics', jsonb_build_array(
  jsonb_build_object('term', 'Hook', 'translation', 'An opening line designed to grab the audience''s attention'),
  jsonb_build_object('term', 'Pacing', 'translation', 'The speed and rhythm of speech during a talk'),
  jsonb_build_object('term', 'Filler word', 'translation', 'An unnecessary word like "um" or "like" used while thinking of what to say next'),
  jsonb_build_object('term', 'Eye contact', 'translation', 'Looking at members of the audience to build connection and confidence'),
  jsonb_build_object('term', 'Structure', 'translation', 'Organizing a talk into a clear beginning, middle, and end'),
  jsonb_build_object('term', 'Pause', 'translation', 'A deliberate moment of silence used for emphasis'),
  jsonb_build_object('term', 'Call to action', 'translation', 'A direct request for the audience to do something after the talk')
)),
('time-management-basics', 'Time management essentials', 'Time management basics', jsonb_build_array(
  jsonb_build_object('term', 'Priority', 'translation', 'Deciding which tasks matter most and should be done first'),
  jsonb_build_object('term', 'Time block', 'translation', 'Setting aside a fixed period of time for one specific task'),
  jsonb_build_object('term', 'Procrastination', 'translation', 'Delaying a task despite knowing it should be done'),
  jsonb_build_object('term', 'Deadline', 'translation', 'A point in time by which something must be finished'),
  jsonb_build_object('term', 'Pomodoro technique', 'translation', 'Working in focused intervals, often 25 minutes, separated by short breaks'),
  jsonb_build_object('term', 'To-do list', 'translation', 'A written list of tasks to be completed'),
  jsonb_build_object('term', 'Delegation', 'translation', 'Assigning a task to someone else instead of doing it yourself')
)),
('digital-marketing-basics', 'Digital marketing fundamentals', 'Digital marketing basics', jsonb_build_array(
  jsonb_build_object('term', 'SEO', 'translation', 'Search engine optimization: improving a site so it ranks higher in search results'),
  jsonb_build_object('term', 'Conversion rate', 'translation', 'The percentage of visitors who complete a desired action, like making a purchase'),
  jsonb_build_object('term', 'Engagement', 'translation', 'How much an audience interacts with content, through likes, comments, or shares'),
  jsonb_build_object('term', 'Target audience', 'translation', 'The specific group of people a marketing effort is aimed at'),
  jsonb_build_object('term', 'Call to action', 'translation', 'Text or a button that tells the viewer what to do next', 'example', 'A "Sign up free" button on a landing page.'),
  jsonb_build_object('term', 'Brand', 'translation', 'The overall identity and reputation a business presents to the world'),
  jsonb_build_object('term', 'Analytics', 'translation', 'Data collected about how people interact with a site or campaign')
)),
('graphic-design-basics', 'Graphic design fundamentals', 'Graphic design basics', jsonb_build_array(
  jsonb_build_object('term', 'Typography', 'translation', 'The art of arranging text so it is readable and visually appealing'),
  jsonb_build_object('term', 'Color palette', 'translation', 'The set of colors chosen to use consistently across a design'),
  jsonb_build_object('term', 'Contrast', 'translation', 'The visual difference between elements', 'example', 'Light text on a dark background.'),
  jsonb_build_object('term', 'White space', 'translation', 'The empty space around elements that helps a design feel uncluttered'),
  jsonb_build_object('term', 'Alignment', 'translation', 'Lining up elements so a design looks organized rather than scattered'),
  jsonb_build_object('term', 'Hierarchy', 'translation', 'Arranging elements so the eye naturally sees the most important ones first'),
  jsonb_build_object('term', 'Vector graphic', 'translation', 'An image built from shapes and paths rather than pixels, so it scales without blurring')
)),
('photography-basics', 'Photography fundamentals', 'Photography basics', jsonb_build_array(
  jsonb_build_object('term', 'Aperture', 'translation', 'The opening in a lens that controls how much light enters'),
  jsonb_build_object('term', 'Shutter speed', 'translation', 'How long the camera''s sensor is exposed to light'),
  jsonb_build_object('term', 'ISO', 'translation', 'A setting that controls the camera''s sensitivity to light'),
  jsonb_build_object('term', 'Exposure', 'translation', 'The overall brightness of a photo, controlled by aperture, shutter speed, and ISO together'),
  jsonb_build_object('term', 'Rule of thirds', 'translation', 'A composition guide that places key subjects along lines dividing the frame into thirds'),
  jsonb_build_object('term', 'Depth of field', 'translation', 'How much of a photo, from near to far, appears in sharp focus'),
  jsonb_build_object('term', 'White balance', 'translation', 'A setting that adjusts colors so whites appear neutral under different lighting')
)),
('nutrition-basics', 'Nutrition fundamentals', 'Nutrition basics', jsonb_build_array(
  jsonb_build_object('term', 'Macronutrient', 'translation', 'A nutrient needed in large amounts: protein, carbohydrate, or fat'),
  jsonb_build_object('term', 'Micronutrient', 'translation', 'A nutrient needed in small amounts, such as a vitamin or mineral'),
  jsonb_build_object('term', 'Calorie', 'translation', 'A unit measuring the energy that food provides'),
  jsonb_build_object('term', 'Protein', 'translation', 'A macronutrient that helps build and repair muscle and tissue'),
  jsonb_build_object('term', 'Fiber', 'translation', 'A type of carbohydrate that aids digestion and helps with fullness'),
  jsonb_build_object('term', 'Hydration', 'translation', 'Maintaining enough water in the body for it to function well'),
  jsonb_build_object('term', 'Balanced diet', 'translation', 'Eating a variety of foods in amounts that meet the body''s nutritional needs')
)),
('fitness-basics', 'Fitness fundamentals', 'Fitness basics', jsonb_build_array(
  jsonb_build_object('term', 'Cardio', 'translation', 'Exercise that raises heart rate and improves heart and lung endurance', 'example', 'Running or cycling.'),
  jsonb_build_object('term', 'Strength training', 'translation', 'Exercise that builds muscle by working against resistance', 'example', 'Lifting weights.'),
  jsonb_build_object('term', 'Flexibility', 'translation', 'The range of motion available at a joint, improved through stretching'),
  jsonb_build_object('term', 'Rep', 'translation', 'One complete movement of an exercise, such as one push-up'),
  jsonb_build_object('term', 'Set', 'translation', 'A group of reps performed in a row before resting'),
  jsonb_build_object('term', 'Rest day', 'translation', 'A planned day without intense exercise, allowing the body to recover'),
  jsonb_build_object('term', 'Warm-up', 'translation', 'Light movement done before exercise to prepare the body and reduce injury risk')
)),
('spanish-basics', 'Spanish basics', 'Spanish basics', jsonb_build_array(
  jsonb_build_object('term', 'Hola', 'translation', 'Hello'),
  jsonb_build_object('term', 'Buenos días', 'translation', 'Good morning'),
  jsonb_build_object('term', 'Buenas tardes', 'translation', 'Good afternoon'),
  jsonb_build_object('term', 'Buenas noches', 'translation', 'Good evening / good night'),
  jsonb_build_object('term', '¿Cómo estás?', 'translation', 'How are you?'),
  jsonb_build_object('term', 'Estoy bien, gracias', 'translation', 'I am well, thank you', 'example', 'A common reply to "¿Cómo estás?".'),
  jsonb_build_object('term', 'Por favor', 'translation', 'Please'),
  jsonb_build_object('term', 'Adiós', 'translation', 'Goodbye')
)),
('writing-grammar-basics', 'Writing and grammar essentials', 'Writing & grammar basics', jsonb_build_array(
  jsonb_build_object('term', 'Noun', 'translation', 'A word that names a person, place, thing, or idea'),
  jsonb_build_object('term', 'Verb', 'translation', 'A word that describes an action or state of being'),
  jsonb_build_object('term', 'Adjective', 'translation', 'A word that describes a noun'),
  jsonb_build_object('term', 'Subject-verb agreement', 'translation', 'The rule that a subject and its verb must match in number', 'example', '"She runs," not "she run."'),
  jsonb_build_object('term', 'Active voice', 'translation', 'A sentence structure where the subject performs the action', 'example', '"The dog chased the ball."'),
  jsonb_build_object('term', 'Passive voice', 'translation', 'A sentence structure where the subject receives the action', 'example', '"The ball was chased by the dog."'),
  jsonb_build_object('term', 'Comma splice', 'translation', 'An error where two complete sentences are joined only by a comma')
)),
('critical-thinking-basics', 'Critical thinking fundamentals', 'Critical thinking basics', jsonb_build_array(
  jsonb_build_object('term', 'Argument', 'translation', 'A set of statements where some (premises) are meant to support another (the conclusion)'),
  jsonb_build_object('term', 'Premise', 'translation', 'A statement offered as a reason to support a conclusion'),
  jsonb_build_object('term', 'Logical fallacy', 'translation', 'A flaw in reasoning that makes an argument invalid or misleading'),
  jsonb_build_object('term', 'Correlation vs causation', 'translation', 'Two things changing together does not mean one causes the other'),
  jsonb_build_object('term', 'Confirmation bias', 'translation', 'The tendency to favor information that confirms what you already believe'),
  jsonb_build_object('term', 'Evidence', 'translation', 'Facts or information that support or challenge a claim'),
  jsonb_build_object('term', 'Assumption', 'translation', 'Something taken as true without being directly stated or proven')
)),
('entrepreneurship-basics', 'Entrepreneurship fundamentals', 'Entrepreneurship basics', jsonb_build_array(
  jsonb_build_object('term', 'Startup', 'translation', 'A new business, typically built around an untested idea, aiming to grow quickly'),
  jsonb_build_object('term', 'Minimum viable product', 'translation', 'The simplest version of a product that can be released to test an idea'),
  jsonb_build_object('term', 'Pitch', 'translation', 'A short presentation explaining a business idea to potential investors or customers'),
  jsonb_build_object('term', 'Market fit', 'translation', 'The point where a product satisfies strong demand in its market'),
  jsonb_build_object('term', 'Bootstrapping', 'translation', 'Building a business using personal savings and revenue instead of outside funding'),
  jsonb_build_object('term', 'Pivot', 'translation', 'Changing a business''s strategy or direction based on what has been learned'),
  jsonb_build_object('term', 'Equity', 'translation', 'Ownership stake in a company, often given to investors or early employees')
)),
('career-interview-basics', 'Career and interview skills', 'Career & interview skills', jsonb_build_array(
  jsonb_build_object('term', 'Resume', 'translation', 'A short document summarizing someone''s work history, skills, and education'),
  jsonb_build_object('term', 'Cover letter', 'translation', 'A short letter introducing yourself to an employer and explaining why you''re a fit'),
  jsonb_build_object('term', 'Elevator pitch', 'translation', 'A brief summary of who you are and what you offer, short enough to say during an elevator ride'),
  jsonb_build_object('term', 'Behavioral question', 'translation', 'An interview question asking how you handled a real past situation', 'example', '"Tell me about a time you solved a conflict."'),
  jsonb_build_object('term', 'STAR method', 'translation', 'A way to answer behavioral questions by describing the Situation, Task, Action, and Result'),
  jsonb_build_object('term', 'Networking', 'translation', 'Building and maintaining professional relationships that can lead to opportunities'),
  jsonb_build_object('term', 'Follow-up', 'translation', 'A message sent after an interview to thank the interviewer and reaffirm interest')
)),
('sustainability-basics', 'Sustainability fundamentals', 'Environmental sustainability basics', jsonb_build_array(
  jsonb_build_object('term', 'Sustainability', 'translation', 'Meeting present needs without compromising the ability of future generations to meet theirs'),
  jsonb_build_object('term', 'Carbon footprint', 'translation', 'The total amount of greenhouse gases produced by a person''s or organization''s activities'),
  jsonb_build_object('term', 'Renewable energy', 'translation', 'Energy from sources that naturally replenish', 'example', 'Solar or wind power.'),
  jsonb_build_object('term', 'Recycling', 'translation', 'Processing used materials so they can become new products instead of waste'),
  jsonb_build_object('term', 'Biodiversity', 'translation', 'The variety of living species in an ecosystem'),
  jsonb_build_object('term', 'Climate change', 'translation', 'A long-term shift in global temperatures and weather patterns'),
  jsonb_build_object('term', 'Circular economy', 'translation', 'An economic model focused on reusing and recycling materials rather than discarding them')
));
