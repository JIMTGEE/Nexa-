-- Nexa: Learn subjects. lessons had no way to group by topic -- everything was one
-- flat list. Add a subject column (existing French/Twi lessons default to
-- 'Languages') and seed two lessons each for three new subjects, reusing the
-- existing {term, translation, example?} flashcard shape -- term/translation
-- read naturally as concept/definition outside of language learning too.

alter table public.lessons
  add column subject text not null default 'Languages' check (char_length(subject) between 1 and 40);

insert into public.lessons (slug, title, subject, steps) values
('coding-key-terms', 'Coding key terms', 'Coding basics', jsonb_build_array(
  jsonb_build_object('term', 'Variable', 'translation', 'A named container that stores a value', 'example', 'let score = 10; stores 10 under the name score.'),
  jsonb_build_object('term', 'Function', 'translation', 'A reusable block of code you can call by name', 'example', 'greet() might print a hello message.'),
  jsonb_build_object('term', 'Loop', 'translation', 'Code that repeats while a condition holds', 'example', 'A loop can print the numbers 1 to 10.'),
  jsonb_build_object('term', 'Conditional', 'translation', 'Code that runs only if a condition is true', 'example', 'if (age >= 18) runs only for adults.'),
  jsonb_build_object('term', 'Array', 'translation', 'An ordered list of values stored under one name', 'example', '[1, 2, 3] holds three numbers in order.'),
  jsonb_build_object('term', 'Bug', 'translation', 'An error in code that causes wrong or unexpected behaviour'),
  jsonb_build_object('term', 'Syntax', 'translation', 'The exact rules for how code must be written', 'example', 'A missing closing bracket is a syntax error.'),
  jsonb_build_object('term', 'Debugging', 'translation', 'The process of finding and fixing bugs')
)),
('coding-control-flow', 'Control flow basics', 'Coding basics', jsonb_build_array(
  jsonb_build_object('term', 'Boolean', 'translation', 'A value that is either true or false'),
  jsonb_build_object('term', 'Comparison operator', 'translation', 'A symbol that compares two values', 'example', '== checks whether two values are equal.'),
  jsonb_build_object('term', 'AND / OR', 'translation', 'Ways to combine two conditions into one', 'example', 'age >= 18 AND hasId allows entry only when both are true.'),
  jsonb_build_object('term', 'While loop', 'translation', 'Repeats as long as a condition stays true', 'example', 'while (fuel > 0) keep driving.'),
  jsonb_build_object('term', 'For loop', 'translation', 'Repeats a set number of times', 'example', 'A loop from 1 to 5 runs exactly 5 times.'),
  jsonb_build_object('term', 'Return value', 'translation', 'The result a function sends back after running', 'example', 'add(2, 3) returns 5.'),
  jsonb_build_object('term', 'Comment', 'translation', 'A note left in code for humans, ignored by the computer')
)),
('math-numbers-operations', 'Numbers and operations', 'Math fundamentals', jsonb_build_array(
  jsonb_build_object('term', 'Integer', 'translation', 'A whole number, positive, negative, or zero', 'example', '-3, 0, and 42 are all integers.'),
  jsonb_build_object('term', 'Fraction', 'translation', 'A part of a whole, written as one number over another', 'example', '3/4 means 3 parts out of 4.'),
  jsonb_build_object('term', 'Decimal', 'translation', 'A number written with a point to show parts smaller than one', 'example', '0.5 is the same amount as 1/2.'),
  jsonb_build_object('term', 'Order of operations', 'translation', 'The agreed sequence for solving an expression: brackets, then powers, then multiply or divide, then add or subtract'),
  jsonb_build_object('term', 'Average (mean)', 'translation', 'The sum of a set of numbers divided by how many there are', 'example', 'The average of 2, 4, and 6 is 4.'),
  jsonb_build_object('term', 'Prime number', 'translation', 'A number greater than 1 that divides evenly only by 1 and itself', 'example', '7 is prime; 8 is not.'),
  jsonb_build_object('term', 'Negative number', 'translation', 'A number less than zero, used to show a decrease or an amount owed')
)),
('math-percentages-ratios', 'Percentages and ratios', 'Math fundamentals', jsonb_build_array(
  jsonb_build_object('term', 'Percentage', 'translation', 'A number expressed as a part of 100', 'example', '50% means 50 out of 100.'),
  jsonb_build_object('term', 'Ratio', 'translation', 'A way of comparing two quantities', 'example', 'A 2:1 ratio means twice as much of the first thing.'),
  jsonb_build_object('term', 'Discount', 'translation', 'A percentage taken off a price', 'example', '20% off $50 saves $10.'),
  jsonb_build_object('term', 'Interest', 'translation', 'Money earned or owed as a percentage of an amount over time'),
  jsonb_build_object('term', 'Proportion', 'translation', 'A statement that two ratios are equal', 'example', 'If 2 apples cost $1, then 4 apples cost $2.'),
  jsonb_build_object('term', 'Rounding', 'translation', 'Adjusting a number to a simpler, close value', 'example', '4.7 rounds up to 5.')
)),
('business-starting-out', 'Starting a business', 'Business & money basics', jsonb_build_array(
  jsonb_build_object('term', 'Revenue', 'translation', 'The total money a business brings in from sales, before any costs are taken out'),
  jsonb_build_object('term', 'Profit', 'translation', 'The amount left of revenue after all costs are paid', 'example', 'Revenue of $1000 minus costs of $700 leaves $300 profit.'),
  jsonb_build_object('term', 'Expense', 'translation', 'Money spent to run the business', 'example', 'Rent, supplies, and wages are expenses.'),
  jsonb_build_object('term', 'Customer', 'translation', 'The person who buys what a business sells'),
  jsonb_build_object('term', 'Invoice', 'translation', 'A document that requests payment for goods or services provided'),
  jsonb_build_object('term', 'Break-even point', 'translation', 'The point where revenue exactly covers costs, with no profit or loss yet')
)),
('money-everyday-basics', 'Everyday money basics', 'Business & money basics', jsonb_build_array(
  jsonb_build_object('term', 'Budget', 'translation', 'A plan for how much money will come in and go out over a period'),
  jsonb_build_object('term', 'Savings', 'translation', 'Money set aside and not spent right away'),
  jsonb_build_object('term', 'Income', 'translation', 'Money received, such as from a job or a sale'),
  jsonb_build_object('term', 'Debt', 'translation', 'Money owed to someone else that must be paid back'),
  jsonb_build_object('term', 'Interest rate', 'translation', 'The percentage charged or earned on borrowed or saved money over time'),
  jsonb_build_object('term', 'Emergency fund', 'translation', 'Money set aside specifically for unexpected costs')
));
