-- ============================================================
-- Upgrade: fraud ENFORCEMENT (run this ONCE, in MySQL Workbench)
--
-- Adds:
--   1. users.account_status     active | under_review | frozen
--   2. fraud_alerts.status      open | confirmed | dismissed
--   3. audit_log table          permanent record of every enforcement event
--   4. Trigger: a new fraud alert automatically puts the user under review
--   5. Trigger: every account_status change is written to audit_log
--
-- Running it twice will fail on the ALTER TABLE lines (columns
-- already exist). That's expected - if you need a clean re-run,
-- use demo_reset.sql instead.
-- ============================================================

USE p2p_lending;

-- ---------- 1 & 2: new columns ----------
ALTER TABLE users
  ADD COLUMN account_status VARCHAR(20) NOT NULL DEFAULT 'active',
  ADD CONSTRAINT chk_account_status
    CHECK (account_status IN ('active', 'under_review', 'frozen'));

ALTER TABLE fraud_alerts
  ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'open',
  ADD COLUMN reviewed_at TIMESTAMP NULL,
  ADD CONSTRAINT chk_alert_status
    CHECK (status IN ('open', 'confirmed', 'dismissed'));

-- ---------- 3: audit log ----------
CREATE TABLE IF NOT EXISTS audit_log (
    log_id      INT AUTO_INCREMENT PRIMARY KEY,
    user_id     INT NULL,
    action      VARCHAR(40) NOT NULL,
    details     VARCHAR(255),
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

-- ---------- 4 & 5: triggers ----------
DROP TRIGGER IF EXISTS trg_fraud_alert_penalty;
DROP TRIGGER IF EXISTS trg_user_status_audit;

DELIMITER $$

-- When the fraud scan inserts a new alert, the penalty is applied by the
-- DATABASE itself - application code cannot forget or skip it.
CREATE TRIGGER trg_fraud_alert_penalty
AFTER INSERT ON fraud_alerts
FOR EACH ROW
BEGIN
    UPDATE users
    SET account_status = 'under_review'
    WHERE user_id = NEW.user_id
      AND account_status = 'active';
END$$

-- Any change to account_status (by the trigger above, or by an admin
-- freezing / clearing an account) leaves a permanent audit record.
CREATE TRIGGER trg_user_status_audit
AFTER UPDATE ON users
FOR EACH ROW
BEGIN
    IF OLD.account_status <> NEW.account_status THEN
        INSERT INTO audit_log (user_id, action, details)
        VALUES (NEW.user_id, 'STATUS_CHANGED',
                CONCAT(OLD.account_status, ' -> ', NEW.account_status));
    END IF;
END$$

DELIMITER ;

-- ---------- Backfill ----------
-- Users who were flagged BEFORE this upgrade (by your earlier scans) get
-- put under review now, so the data is consistent with the new rules.
UPDATE users
SET account_status = 'under_review'
WHERE user_id IN (SELECT user_id FROM fraud_alerts WHERE status = 'open');
