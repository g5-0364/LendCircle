const express = require('express');
const router = express.Router();
const pool = require('./db');

router.get('/users', async (req, res) => {
  try {
    const [rows] = await pool.query(`SELECT user_id, name FROM users ORDER BY name`);
    res.json(rows);
  } catch (err) {
    console.error('Fetching users failed:', err);
    res.status(500).json({ error: 'Could not fetch users' });
  }
});


router.get('/users/:userId/status', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT user_id, account_status FROM users WHERE user_id = ?`,
      [req.params.userId]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'User not found' });
    res.json(rows[0]);
  } catch (err) {
    console.error('Fetching account status failed:', err);
    res.status(500).json({ error: 'Could not fetch account status' });
  }
});

module.exports = router;
