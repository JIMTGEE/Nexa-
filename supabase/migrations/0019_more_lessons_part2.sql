-- Nexa: bring the remaining 11 courses up to 3 lessons each. Purely additive
-- inserts; course_id is looked up by the course's slug, seeded in 0017. All content
-- below is original, plain-language glossary material, not sourced from any
-- particular text.

insert into public.lessons (slug, title, subject, course_id, order_index, steps) values
('marketing-social-media', 'Social media marketing basics', 'Digital marketing basics', (select id from courses where slug = 'digital-marketing'), 1, jsonb_build_array(
  jsonb_build_object('term', 'Organic reach', 'translation', 'The number of people who see a post without any paid promotion'),
  jsonb_build_object('term', 'Paid reach', 'translation', 'The number of people who see a post because money was spent to promote it'),
  jsonb_build_object('term', 'Hashtag', 'translation', 'A clickable tag used to group posts around a topic', 'example', '#travel groups travel-related posts together.'),
  jsonb_build_object('term', 'Influencer', 'translation', 'Someone with an engaged following who can promote a product to their audience'),
  jsonb_build_object('term', 'Content calendar', 'translation', 'A planned schedule of what to post and when'),
  jsonb_build_object('term', 'Impressions', 'translation', 'The total number of times a post is displayed, including repeat views by the same person'),
  jsonb_build_object('term', 'Community management', 'translation', 'Responding to and engaging with an audience''s comments and messages')
)),
('marketing-email-basics', 'Email marketing basics', 'Digital marketing basics', (select id from courses where slug = 'digital-marketing'), 2, jsonb_build_array(
  jsonb_build_object('term', 'Open rate', 'translation', 'The percentage of recipients who open an email'),
  jsonb_build_object('term', 'Click-through rate', 'translation', 'The percentage of recipients who click a link inside an email'),
  jsonb_build_object('term', 'Subject line', 'translation', 'The short preview text shown before an email is opened', 'example', 'A clear subject line raises the open rate.'),
  jsonb_build_object('term', 'Segmentation', 'translation', 'Dividing an email list into groups based on shared traits, so messages can be more relevant'),
  jsonb_build_object('term', 'Unsubscribe rate', 'translation', 'The percentage of recipients who opt out of future emails'),
  jsonb_build_object('term', 'A/B test', 'translation', 'Sending two versions of an email to see which performs better'),
  jsonb_build_object('term', 'Drip campaign', 'translation', 'A series of emails sent automatically over time to guide someone toward an action')
)),
('design-layout-composition', 'Layout and composition', 'Graphic design basics', (select id from courses where slug = 'graphic-design'), 1, jsonb_build_array(
  jsonb_build_object('term', 'Grid', 'translation', 'An invisible structure of rows and columns used to align elements consistently'),
  jsonb_build_object('term', 'Balance', 'translation', 'Distributing visual weight so a design doesn''t feel lopsided'),
  jsonb_build_object('term', 'Proximity', 'translation', 'Placing related elements close together so they read as one group'),
  jsonb_build_object('term', 'Focal point', 'translation', 'The element in a design meant to draw the eye first'),
  jsonb_build_object('term', 'Rule of thirds (design)', 'translation', 'Dividing a composition into thirds to place key elements along the lines or intersections'),
  jsonb_build_object('term', 'Margin', 'translation', 'The space between content and the edge of a page or screen'),
  jsonb_build_object('term', 'Mockup', 'translation', 'A visual representation showing how a design will look in a real context')
)),
('design-branding-basics', 'Branding basics', 'Graphic design basics', (select id from courses where slug = 'graphic-design'), 2, jsonb_build_array(
  jsonb_build_object('term', 'Logo', 'translation', 'A symbol or wordmark that visually represents a brand'),
  jsonb_build_object('term', 'Brand voice', 'translation', 'The consistent tone and style a brand uses in its writing'),
  jsonb_build_object('term', 'Style guide', 'translation', 'A document defining a brand''s colors, fonts, logo use, and tone'),
  jsonb_build_object('term', 'Tagline', 'translation', 'A short, memorable phrase that sums up a brand''s promise'),
  jsonb_build_object('term', 'Brand identity', 'translation', 'The complete visual and verbal expression of a brand, including its logo, colors, and voice'),
  jsonb_build_object('term', 'Consistency (branding)', 'translation', 'Using the same look and tone everywhere so a brand feels recognizable'),
  jsonb_build_object('term', 'Rebrand', 'translation', 'An intentional, significant change to a brand''s identity')
)),
('photography-composition', 'Composition techniques', 'Photography basics', (select id from courses where slug = 'photography'), 1, jsonb_build_array(
  jsonb_build_object('term', 'Leading lines', 'translation', 'Lines within a photo that draw the eye toward the main subject'),
  jsonb_build_object('term', 'Framing (photo)', 'translation', 'Using elements in the scene to surround and draw attention to the subject'),
  jsonb_build_object('term', 'Symmetry', 'translation', 'Composing a photo so one half mirrors the other'),
  jsonb_build_object('term', 'Negative space (photo)', 'translation', 'Empty area around a subject that gives it room to breathe'),
  jsonb_build_object('term', 'Perspective', 'translation', 'The angle or position from which a photo is taken'),
  jsonb_build_object('term', 'Foreground / background', 'translation', 'The elements closest to and farthest from the camera, both shaping a photo''s depth'),
  jsonb_build_object('term', 'Cropping', 'translation', 'Removing parts of an image to improve its composition')
)),
('photography-editing-basics', 'Editing basics', 'Photography basics', (select id from courses where slug = 'photography'), 2, jsonb_build_array(
  jsonb_build_object('term', 'Exposure adjustment', 'translation', 'Changing a photo''s brightness after it is taken'),
  jsonb_build_object('term', 'Contrast (editing)', 'translation', 'Adjusting the difference between the light and dark areas of a photo'),
  jsonb_build_object('term', 'Saturation', 'translation', 'How vivid or muted the colors in a photo appear'),
  jsonb_build_object('term', 'Crop ratio', 'translation', 'The proportion, like 4:5 or 16:9, an image is trimmed to'),
  jsonb_build_object('term', 'RAW file', 'translation', 'An unprocessed image format that preserves the most detail for editing'),
  jsonb_build_object('term', 'Filter (photo)', 'translation', 'A preset adjustment applied to quickly change a photo''s look'),
  jsonb_build_object('term', 'Noise reduction', 'translation', 'Smoothing out the grainy speckling that appears in low-light photos')
)),
('nutrition-labels-basics', 'Reading nutrition labels', 'Nutrition basics', (select id from courses where slug = 'nutrition'), 1, jsonb_build_array(
  jsonb_build_object('term', 'Serving size', 'translation', 'The amount a nutrition label''s figures are based on'),
  jsonb_build_object('term', '% Daily Value', 'translation', 'How much a nutrient in one serving contributes to a general daily target'),
  jsonb_build_object('term', 'Added sugar', 'translation', 'Sugar put into a food during processing, separate from sugar naturally in the food'),
  jsonb_build_object('term', 'Sodium', 'translation', 'A mineral, found in salt, that a nutrition label tracks separately from other nutrients'),
  jsonb_build_object('term', 'Ingredient list order', 'translation', 'Ingredients are listed from most to least by weight'),
  jsonb_build_object('term', 'Trans fat', 'translation', 'A type of fat linked to health risks, now limited in many food products'),
  jsonb_build_object('term', 'Servings per container', 'translation', 'How many servings the whole package is divided into')
)),
('nutrition-meal-planning', 'Meal planning basics', 'Nutrition basics', (select id from courses where slug = 'nutrition'), 2, jsonb_build_array(
  jsonb_build_object('term', 'Meal prep', 'translation', 'Preparing meals or ingredients in advance to save time during the week'),
  jsonb_build_object('term', 'Portion control', 'translation', 'Managing how much food is eaten in one sitting'),
  jsonb_build_object('term', 'Food group', 'translation', 'A category of foods with similar nutritional makeup, like grains or vegetables'),
  jsonb_build_object('term', 'Leftover rotation', 'translation', 'Planning meals so cooked food gets reused before it spoils'),
  jsonb_build_object('term', 'Grocery list', 'translation', 'A planned list of items to buy, built around planned meals'),
  jsonb_build_object('term', 'Batch cooking', 'translation', 'Cooking a large quantity of one dish to portion out over several meals'),
  jsonb_build_object('term', 'Pantry staple', 'translation', 'A long-lasting ingredient kept on hand to build meals around')
)),
('fitness-workout-routine', 'Building a workout routine', 'Fitness basics', (select id from courses where slug = 'fitness'), 1, jsonb_build_array(
  jsonb_build_object('term', 'Training split', 'translation', 'How workouts are divided across the week by muscle group or activity'),
  jsonb_build_object('term', 'Progressive overload', 'translation', 'Gradually increasing difficulty over time to keep improving'),
  jsonb_build_object('term', 'Compound exercise', 'translation', 'A movement that works several muscle groups at once', 'example', 'A squat works the legs, hips, and core together.'),
  jsonb_build_object('term', 'Isolation exercise', 'translation', 'A movement that targets one specific muscle'),
  jsonb_build_object('term', 'Frequency (training)', 'translation', 'How often a particular workout or muscle group is trained each week'),
  jsonb_build_object('term', 'Intensity', 'translation', 'How hard a workout is, often measured by weight, speed, or effort level'),
  jsonb_build_object('term', 'Consistency (fitness)', 'translation', 'Sticking with a routine over time rather than training in bursts')
)),
('fitness-recovery-prevention', 'Recovery and injury prevention', 'Fitness basics', (select id from courses where slug = 'fitness'), 2, jsonb_build_array(
  jsonb_build_object('term', 'Delayed onset muscle soreness', 'translation', 'Muscle soreness that appears a day or two after unfamiliar exercise'),
  jsonb_build_object('term', 'Cooldown', 'translation', 'Light activity and stretching done after exercise to ease the body back to rest'),
  jsonb_build_object('term', 'Mobility', 'translation', 'The ability to move a joint through its full range of motion with control'),
  jsonb_build_object('term', 'Overtraining', 'translation', 'Training too much without enough recovery, leading to declining performance'),
  jsonb_build_object('term', 'Active recovery', 'translation', 'Light movement on a rest day that aids recovery without adding strain'),
  jsonb_build_object('term', 'RICE method', 'translation', 'Rest, Ice, Compression, Elevation: a common first response to a minor strain'),
  jsonb_build_object('term', 'Sleep and recovery', 'translation', 'The role sleep plays in repairing muscle and restoring energy')
)),
('spanish-numbers-time', 'Spanish numbers and time', 'Spanish basics', (select id from courses where slug = 'spanish'), 1, jsonb_build_array(
  jsonb_build_object('term', 'Uno, dos, tres', 'translation', 'One, two, three'),
  jsonb_build_object('term', 'Cuatro, cinco', 'translation', 'Four, five'),
  jsonb_build_object('term', '¿Qué hora es?', 'translation', 'What time is it?'),
  jsonb_build_object('term', 'Son las dos', 'translation', 'It is two o''clock', 'example', 'A common way to state the time.'),
  jsonb_build_object('term', 'Hoy', 'translation', 'Today'),
  jsonb_build_object('term', 'Mañana', 'translation', 'Tomorrow / morning'),
  jsonb_build_object('term', 'Ayer', 'translation', 'Yesterday')
)),
('spanish-everyday-phrases', 'Spanish everyday phrases', 'Spanish basics', (select id from courses where slug = 'spanish'), 2, jsonb_build_array(
  jsonb_build_object('term', '¿Dónde está...?', 'translation', 'Where is...?'),
  jsonb_build_object('term', 'No entiendo', 'translation', 'I don''t understand'),
  jsonb_build_object('term', '¿Puede ayudarme?', 'translation', 'Can you help me?'),
  jsonb_build_object('term', 'Lo siento', 'translation', 'I''m sorry'),
  jsonb_build_object('term', '¿Cuánto cuesta?', 'translation', 'How much does it cost?'),
  jsonb_build_object('term', 'Me gustaría...', 'translation', 'I would like...'),
  jsonb_build_object('term', 'Hasta luego', 'translation', 'See you later')
)),
('writing-punctuation-basics', 'Punctuation basics', 'Writing & grammar basics', (select id from courses where slug = 'writing-grammar'), 1, jsonb_build_array(
  jsonb_build_object('term', 'Apostrophe', 'translation', 'A mark showing possession or a contraction', 'example', '"Jim''s book" or "don''t."'),
  jsonb_build_object('term', 'Semicolon', 'translation', 'A mark joining two related complete sentences without a conjunction'),
  jsonb_build_object('term', 'Colon', 'translation', 'A mark introducing a list, explanation, or quotation'),
  jsonb_build_object('term', 'Em dash', 'translation', 'A long dash used to set off a phrase or mark a sudden break in a sentence'),
  jsonb_build_object('term', 'Quotation marks', 'translation', 'Marks enclosing someone''s exact spoken or written words'),
  jsonb_build_object('term', 'Oxford comma', 'translation', 'The comma placed before "and" or "or" in a list of three or more items'),
  jsonb_build_object('term', 'Run-on sentence', 'translation', 'Two or more complete sentences incorrectly joined without proper punctuation')
)),
('writing-clarity-basics', 'Clear and concise writing', 'Writing & grammar basics', (select id from courses where slug = 'writing-grammar'), 2, jsonb_build_array(
  jsonb_build_object('term', 'Redundancy (writing)', 'translation', 'Saying the same thing twice in different words', 'example', '"Free gift" repeats an idea already in "gift."'),
  jsonb_build_object('term', 'Filler phrase', 'translation', 'A phrase that adds length without adding meaning', 'example', '"In order to" can usually just be "to."'),
  jsonb_build_object('term', 'Topic sentence', 'translation', 'The sentence that introduces the main idea of a paragraph'),
  jsonb_build_object('term', 'Transition word', 'translation', 'A word that shows how one idea connects to the next, like "however" or "therefore"'),
  jsonb_build_object('term', 'Tone (writing)', 'translation', 'The attitude a piece of writing conveys, such as formal or casual'),
  jsonb_build_object('term', 'Audience (writing)', 'translation', 'The specific readers a piece of writing is created for'),
  jsonb_build_object('term', 'Editing pass', 'translation', 'A review of a draft focused on cutting unclear or unnecessary words')
)),
('critical-thinking-cognitive-biases', 'Common cognitive biases', 'Critical thinking basics', (select id from courses where slug = 'critical-thinking'), 1, jsonb_build_array(
  jsonb_build_object('term', 'Anchoring bias', 'translation', 'Relying too heavily on the first piece of information encountered'),
  jsonb_build_object('term', 'Availability bias', 'translation', 'Judging something as more likely because examples of it come easily to mind'),
  jsonb_build_object('term', 'Sunk cost fallacy', 'translation', 'Continuing something because of what has already been invested, rather than its future value'),
  jsonb_build_object('term', 'Halo effect', 'translation', 'Letting one positive trait influence the overall impression of someone or something'),
  jsonb_build_object('term', 'Bandwagon effect', 'translation', 'Adopting a belief or behavior because many other people have'),
  jsonb_build_object('term', 'Hindsight bias', 'translation', 'Believing, after an event, that it was predictable all along'),
  jsonb_build_object('term', 'Overconfidence bias', 'translation', 'Having more confidence in one''s own judgment than the evidence supports')
)),
('critical-thinking-evaluating-sources', 'Evaluating sources basics', 'Critical thinking basics', (select id from courses where slug = 'critical-thinking'), 2, jsonb_build_array(
  jsonb_build_object('term', 'Primary source', 'translation', 'A firsthand account or original piece of evidence'),
  jsonb_build_object('term', 'Secondary source', 'translation', 'A source that analyzes or comments on primary sources'),
  jsonb_build_object('term', 'Credibility', 'translation', 'How trustworthy and reliable a source is'),
  jsonb_build_object('term', 'Peer review', 'translation', 'A process where experts evaluate research before it is published'),
  jsonb_build_object('term', 'Conflict of interest', 'translation', 'A situation where a source stands to benefit from a particular conclusion'),
  jsonb_build_object('term', 'Sample size', 'translation', 'The number of cases or people a piece of research is based on'),
  jsonb_build_object('term', 'Cherry-picking', 'translation', 'Selecting only the data or examples that support a desired conclusion')
)),
('entrepreneurship-market-fit-basics', 'Finding product-market fit', 'Entrepreneurship basics', (select id from courses where slug = 'entrepreneurship'), 1, jsonb_build_array(
  jsonb_build_object('term', 'Target market', 'translation', 'The specific group of customers a product is designed for'),
  jsonb_build_object('term', 'Value proposition', 'translation', 'The clear benefit a product offers that makes someone want to buy it'),
  jsonb_build_object('term', 'Customer discovery', 'translation', 'Talking directly with potential customers to learn what they actually need'),
  jsonb_build_object('term', 'Competitive advantage', 'translation', 'Something that lets a business outperform its competitors'),
  jsonb_build_object('term', 'Churn', 'translation', 'The rate at which customers stop using a product over time'),
  jsonb_build_object('term', 'Traction', 'translation', 'Early evidence that a product is gaining real demand'),
  jsonb_build_object('term', 'Iteration', 'translation', 'Making repeated, small improvements to a product based on feedback')
)),
('entrepreneurship-funding-basics', 'Funding your startup basics', 'Entrepreneurship basics', (select id from courses where slug = 'entrepreneurship'), 2, jsonb_build_array(
  jsonb_build_object('term', 'Angel investor', 'translation', 'An individual who invests personal money into an early-stage startup'),
  jsonb_build_object('term', 'Venture capital', 'translation', 'Money invested by firms into startups with high growth potential, in exchange for equity'),
  jsonb_build_object('term', 'Seed round', 'translation', 'The first significant round of funding a startup raises'),
  jsonb_build_object('term', 'Valuation', 'translation', 'An estimate of what a company is worth'),
  jsonb_build_object('term', 'Cap table', 'translation', 'A record of who owns what percentage of a company'),
  jsonb_build_object('term', 'Runway', 'translation', 'How long a startup can operate before it runs out of money'),
  jsonb_build_object('term', 'Term sheet', 'translation', 'A document outlining the key terms of a proposed investment')
)),
('career-salary-negotiation', 'Salary negotiation basics', 'Career & interview skills', (select id from courses where slug = 'career-interview-skills'), 1, jsonb_build_array(
  jsonb_build_object('term', 'Market rate', 'translation', 'The typical pay for a role based on experience, location, and industry'),
  jsonb_build_object('term', 'Counteroffer', 'translation', 'A response proposing different terms than an initial offer'),
  jsonb_build_object('term', 'Total compensation', 'translation', 'Everything of value in an offer, including salary, bonus, and benefits'),
  jsonb_build_object('term', 'Leverage (negotiation)', 'translation', 'Any advantage, such as a competing offer, that strengthens a negotiating position'),
  jsonb_build_object('term', 'Walk-away point', 'translation', 'The minimum offer someone is willing to accept before declining'),
  jsonb_build_object('term', 'Benefits', 'translation', 'Non-salary parts of compensation, like health coverage or paid time off'),
  jsonb_build_object('term', 'Anchoring (negotiation)', 'translation', 'Stating a number first to influence the range of the rest of the discussion')
)),
('career-personal-brand', 'Building your personal brand', 'Career & interview skills', (select id from courses where slug = 'career-interview-skills'), 2, jsonb_build_array(
  jsonb_build_object('term', 'Personal brand', 'translation', 'The consistent reputation and impression someone builds professionally over time'),
  jsonb_build_object('term', 'Professional headline', 'translation', 'The short line under a name on a professional profile summarizing who you are'),
  jsonb_build_object('term', 'Portfolio', 'translation', 'A curated collection of work samples showing someone''s skills'),
  jsonb_build_object('term', 'Testimonial', 'translation', 'A statement from someone else vouching for your work or character'),
  jsonb_build_object('term', 'Thought leadership', 'translation', 'Sharing knowledge publicly to become known as knowledgeable in a field'),
  jsonb_build_object('term', 'Online presence', 'translation', 'How someone appears across the internet to others researching them'),
  jsonb_build_object('term', 'Reference', 'translation', 'Someone who can vouch for your work history when asked by an employer')
)),
('sustainability-living-basics', 'Sustainable living basics', 'Environmental sustainability basics', (select id from courses where slug = 'environmental-sustainability'), 1, jsonb_build_array(
  jsonb_build_object('term', 'Single-use plastic', 'translation', 'Plastic items designed to be used once and thrown away'),
  jsonb_build_object('term', 'Composting', 'translation', 'Turning food and plant waste into nutrient-rich soil instead of sending it to a landfill'),
  jsonb_build_object('term', 'Energy efficiency', 'translation', 'Using less energy to achieve the same result', 'example', 'An efficient appliance does the same job using less power.'),
  jsonb_build_object('term', 'Carbon offset', 'translation', 'Paying to fund a project that reduces emissions elsewhere, to balance out one''s own'),
  jsonb_build_object('term', 'Upcycling', 'translation', 'Turning waste material into something of equal or greater value, rather than discarding it'),
  jsonb_build_object('term', 'Water conservation', 'translation', 'Using water more carefully to reduce waste'),
  jsonb_build_object('term', 'Local sourcing', 'translation', 'Buying goods produced nearby to reduce the environmental impact of transportation')
)),
('sustainability-business-basics', 'Sustainable business basics', 'Environmental sustainability basics', (select id from courses where slug = 'environmental-sustainability'), 2, jsonb_build_array(
  jsonb_build_object('term', 'ESG', 'translation', 'Environmental, Social, and Governance: a framework for measuring a company''s non-financial impact'),
  jsonb_build_object('term', 'Supply chain sustainability', 'translation', 'Ensuring the sourcing and production behind a product meets environmental and ethical standards'),
  jsonb_build_object('term', 'Greenwashing', 'translation', 'Making a product or company appear more environmentally friendly than it actually is'),
  jsonb_build_object('term', 'Net zero', 'translation', 'A state where the greenhouse gases a company emits are balanced by the amount removed or offset'),
  jsonb_build_object('term', 'Life cycle assessment', 'translation', 'Measuring the environmental impact of a product from creation to disposal'),
  jsonb_build_object('term', 'Corporate social responsibility', 'translation', 'A company''s voluntary efforts to operate ethically and benefit society'),
  jsonb_build_object('term', 'Sustainable packaging', 'translation', 'Packaging designed to minimize waste and environmental harm')
))
on conflict (slug) do nothing;
