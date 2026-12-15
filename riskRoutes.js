
const express = require('express');
const router = express.Router();
const pool = require('./db');

const WEIGHTS = { identity: 0.25, repayment: 0.30, ring: 0.25, behavior: 0.20 };

async function computeRiskScore(userId) {
  const [[userRow]] = await pool.query(
    `SELECT DATEDIFF(NOW(), created_at) AS age_days FROM users WHERE user_id = ?`,
    [userId]
  );
  if (!userRow) return null;
  const identityScore = Math.min((userRow.age_days / 30) * 100, 100);


  const [[repayRow]] = await pool.query(
    `SELECT
       SUM(CASE WHEN status = 'repaid' THEN 1 ELSE 0 END) AS repaid,
       COUNT(*) AS total
     FROM loans WHERE borrower_id = ?`,
    [userId]
  );
  const repaymentScore = repayRow.total > 0
    ? (repayRow.repaid / repayRow.total) * 100
    : 70; 


  const [[ringRow]] = await pool.query(
    `SELECT COUNT(*) AS cnt FROM fraud_alerts
     WHERE user_id = ? AND reason = 'circular_lending_ring'
       AND status IN ('open', 'confirmed')`, 
    [userId]
  );
  const ringScore = ringRow.cnt > 0 ? 0 : 100;

  const [[spikeRow]] = await pool.query(
    `SELECT COUNT(*) AS recent_loans FROM loans
     WHERE borrower_id = ? AND created_at >= NOW() - INTERVAL 7 DAY`,
    [userId]
  );
  const behaviorScore = Math.max(100 - spikeRow.recent_loans * 25, 0);

  const weighted =
    identityScore * WEIGHTS.identity +
    repaymentScore * WEIGHTS.repayment +
    ringScore * WEIGHTS.ring +
    behaviorScore * WEIGHTS.behavior;

  const compositeScore = Math.round(300 + (weighted / 100) * 550);

  let tier;
  if (compositeScore >= 800) tier = 'Prime';
  else if (compositeScore >= 650) tier = 'Standard';
  else tier = 'Review';

  return {
    user_id: userId,
    identity_score: Math.round(identityScore),
    repayment_score: Math.round(repaymentScore),
    ring_score: Math.round(ringScore),
    behavior_score: Math.round(behaviorScore),
    composite_score: compositeScore,
    tier,
  };
}

router.get('/risk-score/:userId', async (req, res) => {
  try {
    const result = await computeRiskScore(req.params.userId);
    if (!result) return res.status(404).json({ error: 'User not found' });
    res.json(result);
  } catch (err) {
    console.error('Risk score calculation failed:', err);
    res.status(500).json({ error: 'Could not calculate risk score' });
  }
});

module.exports = router;
