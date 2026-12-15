const express = require('express');
const router = express.Router();
const pool = require('./db');

router.get('/wallet/:userId', async (req, res) => {
  const { userId } = req.params;

  try {
    const [rows] = await pool.query(
      `SELECT user_id, balance FROM wallets WHERE user_id = ?`,
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Wallet not found for this user' });
    }

    res.json(rows[0]);
  } catch (err) {
    console.error('Fetching wallet failed:', err);
    res.status(500).json({ error: 'Could not fetch wallet' });
  }
});

module.exports = router;
