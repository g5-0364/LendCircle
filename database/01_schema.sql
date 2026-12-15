-- ============================================
-- P2P Lending Platform - Database Schema (MySQL version)
-- Simplified 1-week scope
-- Requires MySQL 8.0+ (needed for WITH RECURSIVE and CHECK constraints)
-- ============================================

CREATE DATABASE IF NOT EXISTS p2p_lending;
USE p2p_lending;

CREATE TABLE users (
    user_id         INT AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(100) NOT NULL,
    email           VARCHAR(150) UNIQUE NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE wallets (
    wallet_id       INT AUTO_INCREMENT PRIMARY KEY,
    user_id         INT UNIQUE NOT NULL,
    balance         DECIMAL(12,2) DEFAULT 1000.00 CHECK (balance >= 0),
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

CREATE TABLE loans (
    loan_id         INT AUTO_INCREMENT PRIMARY KEY,
    lender_id       INT NOT NULL,
    borrower_id     INT NOT NULL,
    amount          DECIMAL(12,2) NOT NULL CHECK (amount > 0),
    status          VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active','repaid','defaulted')),
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    due_date        DATE,
    FOREIGN KEY (lender_id) REFERENCES users(user_id),
    FOREIGN KEY (borrower_id) REFERENCES users(user_id),
    CHECK (lender_id <> borrower_id)
);

CREATE TABLE transactions (
    txn_id          INT AUTO_INCREMENT PRIMARY KEY,
    loan_id         INT,
    from_user       INT NOT NULL,
    to_user         INT NOT NULL,
    amount          DECIMAL(12,2) NOT NULL CHECK (amount > 0),
    txn_type        VARCHAR(20) NOT NULL CHECK (txn_type IN ('disbursement','repayment')),
    txn_time        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (loan_id) REFERENCES loans(loan_id),
    FOREIGN KEY (from_user) REFERENCES users(user_id),
    FOREIGN KEY (to_user) REFERENCES users(user_id)
);

CREATE TABLE fraud_alerts (
    alert_id           INT AUTO_INCREMENT PRIMARY KEY,
    user_id            INT NOT NULL,
    reason             VARCHAR(100) NOT NULL,
    related_loan_ids   VARCHAR(255),
    detected_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

-- ============================================
-- Sample seed data (includes a deliberate
-- lending cycle: Dave -> Eve -> Frank -> Dave)
-- ============================================

INSERT INTO users (name, email, password_hash) VALUES
('Alice', 'alice@test.com', 'hash1'),
('Bob', 'bob@test.com', 'hash2'),
('Charlie', 'charlie@test.com', 'hash3'),
('Dave', 'dave@test.com', 'hash4'),
('Eve', 'eve@test.com', 'hash5'),
('Frank', 'frank@test.com', 'hash6');

INSERT INTO wallets (user_id, balance)
SELECT user_id, 1000.00 FROM users;

-- Normal loans
INSERT INTO loans (lender_id, borrower_id, amount, status, due_date) VALUES
(1, 2, 200.00, 'active', DATE_ADD(CURRENT_DATE, INTERVAL 30 DAY)),
(2, 3, 150.00, 'repaid', DATE_SUB(CURRENT_DATE, INTERVAL 5 DAY));

-- Deliberate circular lending ring: Dave(4) -> Eve(5) -> Frank(6) -> Dave(4)
INSERT INTO loans (lender_id, borrower_id, amount, status, due_date) VALUES
(4, 5, 300.00, 'active', DATE_ADD(CURRENT_DATE, INTERVAL 20 DAY)),
(5, 6, 300.00, 'active', DATE_ADD(CURRENT_DATE, INTERVAL 20 DAY)),
(6, 4, 300.00, 'active', DATE_ADD(CURRENT_DATE, INTERVAL 20 DAY));

-- ============================================
-- Fraud detection: recursive CTE to find cycles
-- (MySQL has no array type, so the "path so far"
--  is tracked as a comma-separated string, checked
--  with FIND_IN_SET instead of Postgres's ALL())
-- ============================================

WITH RECURSIVE lending_chain AS (
    -- base case: start from every loan edge
    SELECT lender_id AS start_user, borrower_id AS current_borrower,
           CAST(lender_id AS CHAR(255)) AS path, 1 AS depth
    FROM loans

    UNION ALL

    -- recursive case: follow the chain of who-lent-to-whom
    SELECT lc.start_user, l.borrower_id,
           CONCAT(lc.path, ',', l.lender_id), lc.depth + 1
    FROM lending_chain lc
    JOIN loans l ON l.lender_id = lc.current_borrower
    WHERE lc.depth < 6
      AND FIND_IN_SET(l.lender_id, lc.path) = 0  -- avoid revisiting a node already in the path
)
SELECT DISTINCT start_user, current_borrower, depth
FROM lending_chain
WHERE current_borrower = start_user;   -- cycle found: loop closes back on itself
