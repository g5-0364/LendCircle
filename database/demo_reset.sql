-- ============================================================
-- Demo reset: rewinds to "nobody has been flagged yet"
--
-- Run this right BEFORE your demo. Then, live in front of the
-- examiner, click "Run fraud scan" and watch the consequences
-- happen: accounts go under review, loans get blocked, and the
-- audit log fills up.
--
-- Your users, wallets and loans are NOT touched.
-- ============================================================

USE p2p_lending;

-- everyone back to normal (the WHERE keeps Workbench's safe-update mode happy)
UPDATE users SET account_status = 'active' WHERE user_id > 0;

-- clear alerts and the audit trail (order matters: reset users first,
-- because that UPDATE writes audit rows which we then wipe)
TRUNCATE TABLE audit_log;
TRUNCATE TABLE fraud_alerts;
