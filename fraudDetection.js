const pool = require('./db');
const CYCLE_DETECTION_QUERY = `
  WITH RECURSIVE lending_chain AS (
    SELECT lender_id AS start_user, borrower_id AS current_borrower,
           CAST(lender_id AS CHAR(255)) AS path, 1 AS depth
    FROM loans

    UNION ALL

    SELECT lc.start_user, l.borrower_id,
           CONCAT(lc.path, ',', l.lender_id), lc.depth + 1
    FROM lending_chain lc
    JOIN loans l ON l.lender_id = lc.current_borrower
    WHERE lc.depth < 6
      AND FIND_IN_SET(l.lender_id, lc.path) = 0
  )
  SELECT DISTINCT start_user, current_borrower, depth
  FROM lending_chain
  WHERE current_borrower = start_user;
`;

async function getLoanIdsForUser(userId) {
  const [rows] = await pool.query(
    `SELECT loan_id FROM loans WHERE lender_id = ? OR borrower_id = ?`,
    [userId, userId]
  );
  return rows.map((r) => r.loan_id).join(',');
}

async function detectFraudRings() {
  const [rows] = await pool.query(CYCLE_DETECTION_QUERY);

  const flaggedUsers = [];

  for (const row of rows) {
    const userId = row.start_user;

    const [existing] = await pool.query(
      `SELECT alert_id FROM fraud_alerts WHERE user_id = ? AND reason = ?`,
      [userId, 'circular_lending_ring']
    );

    if (existing.length === 0) {
      const relatedLoanIds = await getLoanIdsForUser(userId);

      const [insertResult] = await pool.query(
        `INSERT INTO fraud_alerts (user_id, reason, related_loan_ids)
         VALUES (?, ?, ?)`,
        [userId, 'circular_lending_ring', relatedLoanIds]
      );

   
      const [newAlert] = await pool.query(
        `SELECT alert_id, user_id, reason, related_loan_ids, detected_at
         FROM fraud_alerts WHERE alert_id = ?`,
        [insertResult.insertId]
      );

      flaggedUsers.push(newAlert[0]);
    }
  }

  return flaggedUsers;
}

async function getAllFraudAlerts() {
  const [rows] = await pool.query(
    `SELECT fa.alert_id, fa.user_id, u.name, fa.reason,
            fa.related_loan_ids, fa.detected_at,
            fa.status AS alert_status, u.account_status
     FROM fraud_alerts fa
     JOIN users u ON u.user_id = fa.user_id
     ORDER BY fa.alert_id DESC`
  );
  return rows;
}
async function confirmAlert(alertId) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT alert_id, user_id FROM fraud_alerts WHERE alert_id = ? FOR UPDATE`,
      [alertId]
    );
    if (rows.length === 0) {
      await connection.rollback();
      return null;
    }
    const userId = rows[0].user_id;

    await connection.query(
      `UPDATE fraud_alerts SET status = 'confirmed', reviewed_at = NOW() WHERE alert_id = ?`,
      [alertId]
    );
    await connection.query(
      `UPDATE users SET account_status = 'frozen' WHERE user_id = ?`,
      [userId]
    );
    await connection.query(
      `INSERT INTO audit_log (user_id, action, details) VALUES (?, 'ALERT_CONFIRMED', ?)`,
      [userId, `Alert #${alertId} confirmed by admin - account frozen`]
    );

    await connection.commit();
    return { alert_id: Number(alertId), user_id: userId, alert_status: 'confirmed', account_status: 'frozen' };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function dismissAlert(alertId) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT alert_id, user_id FROM fraud_alerts WHERE alert_id = ? FOR UPDATE`,
      [alertId]
    );
    if (rows.length === 0) {
      await connection.rollback();
      return null;
    }
    const userId = rows[0].user_id;

    await connection.query(
      `UPDATE fraud_alerts SET status = 'dismissed', reviewed_at = NOW() WHERE alert_id = ?`,
      [alertId]
    );

    const [[remaining]] = await connection.query(
      `SELECT COUNT(*) AS cnt FROM fraud_alerts
       WHERE user_id = ? AND status IN ('open', 'confirmed')`,
      [userId]
    );

    let accountStatus = 'unchanged';
    if (Number(remaining.cnt) === 0) {
      await connection.query(
        `UPDATE users SET account_status = 'active' WHERE user_id = ?`,
        [userId]
      );
      accountStatus = 'active';
    }

    await connection.query(
      `INSERT INTO audit_log (user_id, action, details) VALUES (?, 'ALERT_DISMISSED', ?)`,
      [userId, `Alert #${alertId} dismissed by admin`]
    );

    await connection.commit();
    return { alert_id: Number(alertId), user_id: userId, alert_status: 'dismissed', account_status: accountStatus };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function getAuditLog(limit = 30) {
  const [rows] = await pool.query(
    `SELECT a.log_id, a.user_id, u.name, a.action, a.details, a.created_at
     FROM audit_log a
     LEFT JOIN users u ON u.user_id = a.user_id
     ORDER BY a.log_id DESC
     LIMIT ?`,
    [Number(limit)]
  );
  return rows;
}

module.exports = { detectFraudRings, getAllFraudAlerts, confirmAlert, dismissAlert, getAuditLog };
