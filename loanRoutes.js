

const express = require('express');
const router = express.Router();
const pool = require('./db');

async function logAudit(userId, action, details) {
  try {
    await pool.query(
      `INSERT INTO audit_log (user_id, action, details) VALUES (?, ?, ?)`,
      [userId, action, details]
    );
  } catch (err) {
    console.error('Audit log write failed:', err); 
  }
}


const RING_CHECK_QUERY = `
  WITH RECURSIVE reach AS (
    SELECT borrower_id AS node, CAST(lender_id AS CHAR(255)) AS path, 1 AS depth
    FROM loans
    WHERE lender_id = ? AND status = 'active'

    UNION ALL

    SELECT l.borrower_id, CONCAT(r.path, ',', l.lender_id), r.depth + 1
    FROM reach r
    JOIN loans l ON l.lender_id = r.node AND l.status = 'active'
    WHERE r.depth < 5
      AND FIND_IN_SET(l.lender_id, r.path) = 0
  )
  SELECT node FROM reach WHERE node = ? LIMIT 1
`;

router.get('/loans/:userId', async (req, res) => {
  const { userId } = req.params;

  try {
    const [rows] = await pool.query(
      `SELECT
         l.loan_id, l.lender_id, lu.name AS lender_name,
         l.borrower_id, bu.name AS borrower_name,
         l.amount, l.status, l.created_at, l.due_date
       FROM loans l
       JOIN users lu ON lu.user_id = l.lender_id
       JOIN users bu ON bu.user_id = l.borrower_id
       WHERE l.lender_id = ? OR l.borrower_id = ?
       ORDER BY l.created_at DESC`,
      [userId, userId]
    );
    res.json(rows);
  } catch (err) {
    console.error('Fetching loans failed:', err);
    res.status(500).json({ error: 'Could not fetch loans' });
  }
});


router.post('/loans', async (req, res) => {
  const { lender_id, borrower_id, amount, due_date } = req.body;
  const loanAmount = Number(amount);

  if (!lender_id || !borrower_id || !loanAmount || loanAmount <= 0) {
    return res.status(400).json({ error: 'lender_id, borrower_id, and a positive amount are required' });
  }
  if (lender_id == borrower_id) {
    return res.status(400).json({ error: 'You cannot lend money to yourself' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const firstId = Math.min(lender_id, borrower_id);
    const secondId = Math.max(lender_id, borrower_id);

    const [walletRows] = await connection.query(
      `SELECT user_id, balance FROM wallets WHERE user_id IN (?, ?) FOR UPDATE`,
      [firstId, secondId]
    );

    const lenderWallet = walletRows.find(w => w.user_id == lender_id);
    const borrowerWallet = walletRows.find(w => w.user_id == borrower_id);

    if (!lenderWallet || !borrowerWallet) {
      await connection.rollback();
      return res.status(404).json({ error: 'Lender or borrower wallet not found' });
    }

    const [accountRows] = await connection.query(
      `SELECT user_id, name, account_status FROM users WHERE user_id IN (?, ?) FOR SHARE`,
      [lender_id, borrower_id]
    );
    const restricted = accountRows.find(u => u.account_status !== 'active');
    if (restricted) {
      await connection.rollback();
      const statusLabel = restricted.account_status.replace('_', ' ');
      const who = restricted.user_id == lender_id ? 'Your account is' : `${restricted.name}'s account is`;
      await logAudit(
        lender_id,
        'LOAN_BLOCKED_ACCOUNT',
        `Loan of ${loanAmount} to user ${borrower_id} blocked: user ${restricted.user_id} is ${statusLabel}`
      );
      return res.status(403).json({ error: `Blocked: ${who} ${statusLabel}, so it cannot take part in new loans.` });
    }

    const [ringRows] = await connection.query(RING_CHECK_QUERY, [borrower_id, lender_id]);
    if (ringRows.length > 0) {
      await connection.rollback();
      await logAudit(
        lender_id,
        'LOAN_BLOCKED_RING',
        `Loan of ${loanAmount} to user ${borrower_id} blocked: it would close a circular lending ring`
      );
      return res.status(409).json({ error: 'Blocked: this loan would create a circular lending ring.' });
    }

    if (Number(lenderWallet.balance) < loanAmount) {
      await connection.rollback();
      return res.status(400).json({ error: 'Lender does not have sufficient balance' });
    }

    // Move the money
    await connection.query(
      `UPDATE wallets SET balance = balance - ? WHERE user_id = ?`,
      [loanAmount, lender_id]
    );
    await connection.query(
      `UPDATE wallets SET balance = balance + ? WHERE user_id = ?`,
      [loanAmount, borrower_id]
    );

    // Create the loan record
    const [loanResult] = await connection.query(
      `INSERT INTO loans (lender_id, borrower_id, amount, status, due_date)
       VALUES (?, ?, ?, 'active', ?)`,
      [lender_id, borrower_id, loanAmount, due_date || null]
    );
    const loanId = loanResult.insertId;

    // Log it in the audit trail
    await connection.query(
      `INSERT INTO transactions (loan_id, from_user, to_user, amount, txn_type)
       VALUES (?, ?, ?, ?, 'disbursement')`,
      [loanId, lender_id, borrower_id, loanAmount]
    );

    await connection.commit();
    res.status(201).json({ loan_id: loanId, message: 'Loan created and funds transferred' });
  } catch (err) {
    await connection.rollback();
    console.error('Loan creation failed:', err);
    res.status(500).json({ error: 'Loan creation failed' });
  } finally {
    connection.release();
  }
});

module.exports = router;
