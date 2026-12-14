-- Nexa: final quiz for the first 11 courses, one per course (unique constraint on
-- quizzes.course_id enforces this). Each question tests a term defined in that
-- course's own lessons. Passing score 70% (6/8). No select policy exists on this
-- table -- see 0016 -- so correct_index never reaches the client directly.

insert into public.quizzes (course_id, title, passing_score, questions) values
((select id from courses where slug = 'languages'), 'Languages quiz', 70, '[
  {"prompt": "What does \"Medaase\" mean in Twi?", "options": ["Thank you", "Goodbye", "Welcome", "Good morning"], "correct_index": 0},
  {"prompt": "What does \"Bonjour\" mean in French?", "options": ["Goodbye", "Hello / good day", "Please", "Nice to meet you"], "correct_index": 1},
  {"prompt": "What does \"Auf Wiedersehen\" mean in German?", "options": ["How are you?", "Good evening", "Goodbye", "Thank you"], "correct_index": 2},
  {"prompt": "What does \"s''il vous plaît\" mean in French?", "options": ["Please", "I am well, thank you", "My name is...", "Nice to meet you"], "correct_index": 0},
  {"prompt": "What does \"Akwaaba\" mean in Twi?", "options": ["Welcome", "See you again", "I am fine", "Good afternoon"], "correct_index": 0},
  {"prompt": "What does \"Wie geht''s?\" mean in German?", "options": ["Good day", "How are you?", "Please", "Hello"], "correct_index": 1},
  {"prompt": "What does \"Enchanté(e)\" mean in French?", "options": ["Nice to meet you", "Goodbye", "Good evening", "My name is..."], "correct_index": 0},
  {"prompt": "What does \"Mema wo adwo\" mean in Twi?", "options": ["Good morning", "Good afternoon", "Good evening", "Thank you"], "correct_index": 2}
]'::jsonb),
((select id from courses where slug = 'coding-basics'), 'Coding basics quiz', 70, '[
  {"prompt": "What is a \"Variable\"?", "options": ["A named container that stores a value", "A reusable block of code you call by name", "Code that repeats while a condition holds", "An ordered list of values"], "correct_index": 0},
  {"prompt": "What is a \"Function\"?", "options": ["An error in code", "A reusable block of code you can call by name", "The exact rules for how code must be written", "A named input a function expects"], "correct_index": 1},
  {"prompt": "What is a \"Bug\"?", "options": ["An error in code that causes wrong or unexpected behaviour", "A note left in code for humans", "A value that is either true or false", "A whole number"], "correct_index": 0},
  {"prompt": "What is \"Recursion\"?", "options": ["A function that calls itself on a smaller version of a problem", "The part of the code where a variable can be seen", "A collection of named values", "Repeating code a set number of times"], "correct_index": 0},
  {"prompt": "What is a \"Parameter\"?", "options": ["The actual value passed into a function", "A named input a function expects when called", "A reusable UI piece", "A value representing \"nothing here\""], "correct_index": 1},
  {"prompt": "What does \"AND / OR\" let you do?", "options": ["Compare two values for equality", "Combine two conditions into one", "Repeat code a set number of times", "Store a result a function sends back"], "correct_index": 1},
  {"prompt": "What is \"Scope\"?", "options": ["The rules for how code must be written", "The part of the code where a variable can be seen and used", "An ordered list of values", "A reusable block of code"], "correct_index": 1},
  {"prompt": "What is a \"Comment\"?", "options": ["A note left in code for humans, ignored by the computer", "An error that needs debugging", "A value that is either true or false", "A named container for a value"], "correct_index": 0}
]'::jsonb),
((select id from courses where slug = 'math-fundamentals'), 'Math fundamentals quiz', 70, '[
  {"prompt": "What is an \"Integer\"?", "options": ["A whole number, positive, negative, or zero", "A part of a whole", "A number with a point", "A statement two expressions are equal"], "correct_index": 0},
  {"prompt": "What is a \"Percentage\"?", "options": ["A number expressed as a part of 100", "A comparison of two quantities", "Money owed as interest", "A number greater than 1 dividing evenly by 1 and itself"], "correct_index": 0},
  {"prompt": "What is an \"Equation\"?", "options": ["A combination of numbers with no equals sign", "A statement that two expressions are equal", "The number multiplying a variable", "A statement one expression is greater than another"], "correct_index": 1},
  {"prompt": "What does \"Order of operations\" describe?", "options": ["The agreed sequence for solving an expression", "Comparing two ratios", "Rounding a number to a simpler value", "Finding the value of a variable"], "correct_index": 0},
  {"prompt": "What is a \"Coefficient\"?", "options": ["The number multiplying a variable", "An unknown or changeable number", "A whole number", "A percentage taken off a price"], "correct_index": 0},
  {"prompt": "What is a \"Prime number\"?", "options": ["A number greater than 1 that divides evenly only by 1 and itself", "A whole number including negatives", "A part of a whole", "A number less than zero"], "correct_index": 0},
  {"prompt": "What is an \"Exponent\"?", "options": ["A small number showing how many times to multiply a value by itself", "A statement that two ratios are equal", "The result of rounding", "An amount earned as interest"], "correct_index": 0},
  {"prompt": "What is a \"Ratio\"?", "options": ["A way of comparing two quantities", "A whole number", "Interest earned over time", "The agreed sequence for solving an expression"], "correct_index": 0}
]'::jsonb),
((select id from courses where slug = 'business-money-basics'), 'Business & money basics quiz', 70, '[
  {"prompt": "What is \"Revenue\"?", "options": ["The total money a business brings in from sales, before costs", "The amount left after costs are paid", "Money spent to run the business", "Money owed to someone else"], "correct_index": 0},
  {"prompt": "What is \"Profit\"?", "options": ["Total money brought in before costs", "The amount left of revenue after all costs are paid", "A document requesting payment", "Money set aside for emergencies"], "correct_index": 1},
  {"prompt": "What is a \"Budget\"?", "options": ["A plan for how much money will come in and go out", "Money received from a job or sale", "Money owed that must be repaid", "The rate charged on borrowed money"], "correct_index": 0},
  {"prompt": "What is \"Cash flow\"?", "options": ["The movement of money in and out of a business over time", "The stock of goods a business holds", "Ongoing costs not tied to one product", "A legal agreement between two parties"], "correct_index": 0},
  {"prompt": "What is an \"Emergency fund\"?", "options": ["Money set aside specifically for unexpected costs", "The total money a business brings in", "A plan for income and spending", "Interest charged on a loan"], "correct_index": 0},
  {"prompt": "What is \"Overhead\"?", "options": ["The ongoing costs of running a business not tied to one product", "The point where revenue exactly covers costs", "A document requesting payment", "Money set aside and not spent right away"], "correct_index": 0},
  {"prompt": "What is a \"Stakeholder\"?", "options": ["Anyone with an interest in how a business performs", "The person who buys what a business sells", "A legal agreement setting out obligations", "The stock of goods held for sale"], "correct_index": 0},
  {"prompt": "What is the \"Break-even point\"?", "options": ["Where revenue exactly covers costs, with no profit or loss yet", "The total money brought in before costs", "Money owed that must be repaid", "A plan for income and spending"], "correct_index": 0}
]'::jsonb),
((select id from courses where slug = 'web-development'), 'Web development basics quiz', 70, '[
  {"prompt": "What is \"HTML\"?", "options": ["The markup language that structures content on a web page", "The language that controls how a page looks", "The language that adds interactivity", "A set of rules for software to talk to each other"], "correct_index": 0},
  {"prompt": "What is an \"API\"?", "options": ["A set of rules that lets one piece of software talk to another", "The structure of a web page", "A reusable UI piece", "The server-side part of a website"], "correct_index": 0},
  {"prompt": "What is \"State\" in a component?", "options": ["Data a component keeps track of internally that can change over time", "Data passed into a component from its parent", "A function that runs on a click", "The browser''s structure representation"], "correct_index": 0},
  {"prompt": "What is the \"DOM\"?", "options": ["The browser''s in-memory representation of a page''s structure", "A reusable self-contained UI piece", "Showing different content based on URL", "Combining code files into fewer files"], "correct_index": 0},
  {"prompt": "What is a \"CDN\"?", "options": ["A network of servers delivering files from the location nearest the visitor", "The process of publishing a new site version", "Storing a copy of data for faster future requests", "An automated page-quality score"], "correct_index": 0},
  {"prompt": "What is \"Caching\"?", "options": ["Storing a copy of data or files so future requests are faster", "Combining code files into fewer files", "A network of servers near visitors", "The process that converts source code into optimized files"], "correct_index": 0},
  {"prompt": "What is \"Props\"?", "options": ["Data passed into a component from its parent", "Data a component tracks internally", "A function responding to an action", "The page''s URL-based routing"], "correct_index": 0},
  {"prompt": "What is \"Uptime\"?", "options": ["The percentage of time a website or service is available and working", "An automated speed and accessibility score", "The process of publishing a new version", "A network of file-delivering servers"], "correct_index": 0}
]'::jsonb),
((select id from courses where slug = 'sql-databases'), 'SQL & databases basics quiz', 70, '[
  {"prompt": "What is a \"Table\"?", "options": ["A set of rows and columns that holds one kind of data", "A request to read or change data", "A structure that speeds up finding rows", "A rule enforced on a column"], "correct_index": 0},
  {"prompt": "What is a \"Primary key\"?", "options": ["A column that uniquely identifies each row", "A column linking to another table", "A request to filter rows", "The overall structure of a database"], "correct_index": 0},
  {"prompt": "What does a \"WHERE clause\" do?", "options": ["Filters rows to only those matching a condition", "Groups rows sharing a value", "Sorts query results", "Restricts the number of rows returned"], "correct_index": 0},
  {"prompt": "What is an \"Aggregate function\"?", "options": ["A function that summarizes many rows into one value", "A nested query inside another query", "A rule enforced on a table", "A column linking two tables"], "correct_index": 0},
  {"prompt": "What is \"Normalization\"?", "options": ["Organizing data to reduce repetition and keep it consistent", "Combining rows from two tables", "A recorded, repeatable structural change", "A group of operations that succeed or fail together"], "correct_index": 0},
  {"prompt": "What is a \"Transaction\" in a database?", "options": ["A group of operations that either all succeed or all fail together", "A column uniquely identifying a row", "The structure of a database", "A request to filter data"], "correct_index": 0},
  {"prompt": "What is a \"Join\"?", "options": ["Combining rows from two tables based on a related column", "A structure that speeds up finding rows", "Sorting results by a column", "A rule requiring a value be unique"], "correct_index": 0},
  {"prompt": "What is a \"Migration\" in a database?", "options": ["A recorded, repeatable change to a database''s structure over time", "A function summarizing many rows", "An index speeding up lookups", "A pattern linking rows across tables"], "correct_index": 0}
]'::jsonb),
((select id from courses where slug = 'cybersecurity'), 'Cybersecurity basics quiz', 70, '[
  {"prompt": "What is \"Phishing\"?", "options": ["A fake message designed to trick someone into giving up sensitive information", "Software designed to damage a device", "A system filtering network traffic", "Scrambling data so only the right key can read it"], "correct_index": 0},
  {"prompt": "What is \"Encryption\"?", "options": ["Scrambling data so only someone with the right key can read it", "A fake trick message", "A second proof of identity", "An incident where data is accessed without authorization"], "correct_index": 0},
  {"prompt": "What is a \"VPN\"?", "options": ["A service that routes internet traffic through an encrypted tunnel", "A numeric address identifying a device", "A device directing data between a network and the internet", "A security flaw exploited before a fix exists"], "correct_index": 0},
  {"prompt": "What is a \"Zero-day\"?", "options": ["A security flaw that is exploited before a fix is available", "A flood of traffic that knocks a service offline", "A record of actions taken on a system", "Rules on who can access a resource"], "correct_index": 0},
  {"prompt": "What is \"Two-factor authentication\"?", "options": ["Requiring a second proof of identity beyond just a password", "A tool that stores strong passwords", "A secure version of the web protocol", "A rule limiting who sees your information"], "correct_index": 0},
  {"prompt": "What is a \"Password manager\"?", "options": ["A tool that generates and stores strong, unique passwords", "A second proof of identity", "A network of encrypted servers", "A device directing network traffic"], "correct_index": 0},
  {"prompt": "What is \"Social engineering\"?", "options": ["Manipulating a person, rather than a system, into giving up access", "Flooding a service with traffic", "A record of system activity", "A rule enforced on who can log in"], "correct_index": 0},
  {"prompt": "What is an \"Audit log\"?", "options": ["A record of actions taken on a system, used to review activity later", "A tool generating strong passwords", "An encrypted tunnel for traffic", "A fake message tricking someone"], "correct_index": 0}
]'::jsonb),
((select id from courses where slug = 'artificial-intelligence'), 'Artificial intelligence basics quiz', 70, '[
  {"prompt": "What is \"Machine learning\"?", "options": ["A way of building AI where a system learns patterns from data", "Software performing tasks requiring human intelligence", "The instruction given to an AI system", "A model loosely inspired by the brain"], "correct_index": 0},
  {"prompt": "What is \"Overfitting\"?", "options": ["When a model learns its training data too closely and performs poorly on new data", "Using a trained model to predict on new input", "Further training a model on a smaller dataset", "An internal value a model adjusts during training"], "correct_index": 0},
  {"prompt": "What is a \"Hallucination\" in AI?", "options": ["When a model confidently produces false or made-up information", "Marking data with the correct answer", "A dataset used to train a model", "An internal adjustable value"], "correct_index": 0},
  {"prompt": "What is \"Human in the loop\"?", "options": ["Keeping a person involved in reviewing or approving an AI system''s decisions", "Verifying AI output against a trustworthy source", "Being clear about when AI is used", "A rule built into a system to keep behavior safe"], "correct_index": 0},
  {"prompt": "What is a \"Guardrail\" in AI?", "options": ["A rule or limit built into a system to keep its behavior within safe bounds", "Giving credit to an original source", "A possibility that a task changes because a machine can do it", "Protecting personal information from misuse"], "correct_index": 0},
  {"prompt": "What is \"Fine-tuning\"?", "options": ["Further training an existing model on a smaller, specific dataset", "Marking data with correct answers before training", "Using a trained model to make a prediction", "Learning training data too closely"], "correct_index": 0},
  {"prompt": "What is \"Data privacy\"?", "options": ["Protecting personal information from being collected or used without consent", "Verifying AI output against a source", "Being transparent about AI use", "Keeping a person in the decision loop"], "correct_index": 0},
  {"prompt": "What is \"Labeling\"?", "options": ["Marking data with the correct answer so a model can learn from it", "Making a prediction on new input", "An internal value adjusted during training", "A collection of examples used for training"], "correct_index": 0}
]'::jsonb),
((select id from courses where slug = 'personal-finance-investing'), 'Personal finance & investing quiz', 70, '[
  {"prompt": "What is a \"Stock\"?", "options": ["A share of ownership in a company", "A loan an investor makes to a government", "Spreading money across investments", "Interest on both principal and prior interest"], "correct_index": 0},
  {"prompt": "What is \"Diversification\"?", "options": ["Spreading money across different investments to reduce risk", "A share of ownership in a company", "A general rise in prices over time", "The collection of investments someone holds"], "correct_index": 0},
  {"prompt": "What is \"Compound interest\"?", "options": ["Interest earned on both the original amount and on interest already earned", "A loan made to a company or government", "How much uncertainty someone is comfortable with", "A rise in prices reducing what money can buy"], "correct_index": 0},
  {"prompt": "What is a \"Fixed expense\"?", "options": ["A cost that stays the same each period, like rent", "A cost that changes period to period", "Money set aside for unexpected costs", "The share of income that is saved"], "correct_index": 0},
  {"prompt": "What is \"Net worth\"?", "options": ["The value of everything owned minus everything owed", "The percentage of income saved", "A cost that varies month to month", "Tax taken from a paycheck in advance"], "correct_index": 0},
  {"prompt": "What is a \"Tax credit\"?", "options": ["An amount subtracted directly from the tax owed", "An amount subtracted from income before tax is calculated", "Tax withheld from a paycheck", "A range of income taxed at a rate"], "correct_index": 0},
  {"prompt": "What is \"Withholding\"?", "options": ["Tax taken out of a paycheck in advance by an employer", "An amount subtracted from tax owed", "Submitting paperwork reporting income", "Money returned after overpaying tax"], "correct_index": 0},
  {"prompt": "What is \"Taxable income\"?", "options": ["The portion of income tax is actually calculated on, after deductions", "The tax rate applied to a range of income", "Money returned after overpaying", "Tax taken from a paycheck in advance"], "correct_index": 0}
]'::jsonb),
((select id from courses where slug = 'public-speaking'), 'Public speaking basics quiz', 70, '[
  {"prompt": "What is a \"Hook\"?", "options": ["An opening line designed to grab the audience''s attention", "A direct request for the audience to do something", "A moment of silence used for emphasis", "The speed and rhythm of speech"], "correct_index": 0},
  {"prompt": "What is \"Bridging\"?", "options": ["Redirecting a tough or off-topic question back to your point", "Practicing a talk in advance", "Nervousness felt before speaking", "A backup plan for a technical failure"], "correct_index": 0},
  {"prompt": "What is \"Ethos\"?", "options": ["Persuading by establishing credibility and trustworthiness", "Persuading through logic and evidence", "Persuading by appealing to emotion", "Grouping ideas in threes"], "correct_index": 0},
  {"prompt": "What is \"Pathos\"?", "options": ["Persuading by appealing to the audience''s emotions", "Persuading through credibility", "Persuading through facts and evidence", "A question asked to make a point"], "correct_index": 0},
  {"prompt": "What is a \"Rhetorical question\"?", "options": ["A question asked to make a point rather than get an answer", "A question used to test audience understanding", "A tough question redirected back to your point", "An opening line to grab attention"], "correct_index": 0},
  {"prompt": "What is \"Stage fright\"?", "options": ["Nervousness or fear felt before or during speaking in front of others", "A backup plan for a technical failure", "Paying attention to audience reactions", "Practicing a talk out loud"], "correct_index": 0},
  {"prompt": "What does \"Rehearsal\" mean?", "options": ["Practicing a talk in advance, ideally out loud and more than once", "Redirecting a question back to your point", "A grounding technique to calm nerves", "Reading the audience''s reactions"], "correct_index": 0},
  {"prompt": "What is \"Logos\"?", "options": ["Persuading through logic, facts, and evidence", "Persuading through credibility", "Persuading through emotion", "Using a narrative to make a point memorable"], "correct_index": 0}
]'::jsonb),
((select id from courses where slug = 'time-management'), 'Time management basics quiz', 70, '[
  {"prompt": "What is \"Procrastination\"?", "options": ["Delaying a task despite knowing it should be done", "Setting aside time for one task", "A point by which something must be finished", "Assigning a task to someone else"], "correct_index": 0},
  {"prompt": "What is the \"Pomodoro technique\"?", "options": ["Working in focused intervals separated by short breaks", "A written list of tasks to complete", "Deciding which tasks matter most", "A fixed period set aside for one task"], "correct_index": 0},
  {"prompt": "What is a \"SMART goal\"?", "options": ["A goal that is Specific, Measurable, Achievable, Relevant, and Time-bound", "A meaningful checkpoint toward a goal", "A goal reached over months or years", "Taking ownership of progress on a goal"], "correct_index": 0},
  {"prompt": "What is \"Habit stacking\"?", "options": ["Attaching a new habit to an existing one so it triggers the new habit", "The cue that prompts a habit to start", "How much effort it takes to start a behavior", "A count of consecutive days a habit is kept"], "correct_index": 0},
  {"prompt": "What is \"Delegation\"?", "options": ["Assigning a task to someone else instead of doing it yourself", "Deciding which tasks matter most", "A written list of tasks", "A planned period of focused work"], "correct_index": 0},
  {"prompt": "What is a \"Milestone\"?", "options": ["A meaningful checkpoint marking progress toward a larger goal", "A goal reached within days or weeks", "Taking ownership of a goal''s progress", "A regular scheduled check-in"], "correct_index": 0},
  {"prompt": "What is \"Friction\" in habit-building?", "options": ["How much effort it takes to start a behavior", "The cue that triggers a habit", "A temporary lapse into an old behavior", "The cycle of cue, routine, and reward"], "correct_index": 0},
  {"prompt": "What is a \"Time block\"?", "options": ["Setting aside a fixed period of time for one specific task", "A written list of tasks to complete", "A point in time by which something must be finished", "Assigning a task to someone else"], "correct_index": 0}
]'::jsonb);
