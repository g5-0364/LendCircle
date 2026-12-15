-- ============================================
-- Demo data seed script
-- Adds realistic demo users + loans on top of your
-- existing schema, so you have a rich dataset to show
-- during your presentation.
--
-- Every user below can log in through the actual app
-- with the SAME password: demo1234
-- (the hash below is a real bcrypt hash of that password)
-- ============================================

USE p2p_lending;

-- Extra demo users (in addition to Alice-Frank from the original seed)
INSERT INTO users (name, email, password_hash) VALUES
('Priya Sharma', 'priya@demo.com', '$2b$10$0H3f1RlgvaLYR70PVa6CLOgnQVQmXqR3.m1nbAgLYaTgrA00TjO8O'),
('Rohan Mehta', 'rohan@demo.com', '$2b$10$0H3f1RlgvaLYR70PVa6CLOgnQVQmXqR3.m1nbAgLYaTgrA00TjO8O'),
('Ananya Iyer', 'ananya@demo.com', '$2b$10$0H3f1RlgvaLYR70PVa6CLOgnQVQmXqR3.m1nbAgLYaTgrA00TjO8O'),
('Karan Verma', 'karan@demo.com', '$2b$10$0H3f1RlgvaLYR70PVa6CLOgnQVQmXqR3.m1nbAgLYaTgrA00TjO8O');

-- Give each a starting wallet balance
INSERT INTO wallets (user_id, balance)
SELECT user_id, 1500.00 FROM users WHERE email IN
  ('priya@demo.com','rohan@demo.com','ananya@demo.com','karan@demo.com');

-- A few normal, healthy-looking loans between the new demo users
-- (these should NOT be flagged by the fraud scan)
INSERT INTO loans (lender_id, borrower_id, amount, status, due_date)
SELECT
  (SELECT user_id FROM users WHERE email = 'priya@demo.com'),
  (SELECT user_id FROM users WHERE email = 'rohan@demo.com'),
  500.00, 'active', DATE_ADD(CURRENT_DATE, INTERVAL 25 DAY);

INSERT INTO loans (lender_id, borrower_id, amount, status, due_date)
SELECT
  (SELECT user_id FROM users WHERE email = 'ananya@demo.com'),
  (SELECT user_id FROM users WHERE email = 'karan@demo.com'),
  250.00, 'repaid', DATE_SUB(CURRENT_DATE, INTERVAL 10 DAY);

INSERT INTO loans (lender_id, borrower_id, amount, status, due_date)
SELECT
  (SELECT user_id FROM users WHERE email = 'rohan@demo.com'),
  (SELECT user_id FROM users WHERE email = 'ananya@demo.com'),
  300.00, 'active', DATE_ADD(CURRENT_DATE, INTERVAL 15 DAY);

-- A SECOND deliberate fraud ring using the new demo users, so your
-- presentation has more than just one hardcoded example:
-- Priya -> Karan -> Rohan -> Priya
INSERT INTO loans (lender_id, borrower_id, amount, status, due_date)
SELECT
  (SELECT user_id FROM users WHERE email = 'priya@demo.com'),
  (SELECT user_id FROM users WHERE email = 'karan@demo.com'),
  400.00, 'active', DATE_ADD(CURRENT_DATE, INTERVAL 18 DAY);

INSERT INTO loans (lender_id, borrower_id, amount, status, due_date)
SELECT
  (SELECT user_id FROM users WHERE email = 'karan@demo.com'),
  (SELECT user_id FROM users WHERE email = 'rohan@demo.com'),
  400.00, 'active', DATE_ADD(CURRENT_DATE, INTERVAL 18 DAY);

INSERT INTO loans (lender_id, borrower_id, amount, status, due_date)
SELECT
  (SELECT user_id FROM users WHERE email = 'rohan@demo.com'),
  (SELECT user_id FROM users WHERE email = 'priya@demo.com'),
  400.00, 'active', DATE_ADD(CURRENT_DATE, INTERVAL 18 DAY);
