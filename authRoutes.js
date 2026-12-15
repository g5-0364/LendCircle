

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const pool = require('./db');


router.post('/signup', async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are all required' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // check email isn't already taken
    const [existing] = await connection.query(
      `SELECT user_id FROM users WHERE email = ?`,
      [email]
    );
    if (existing.length > 0) {
      await connection.rollback();
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const [userResult] = await connection.query(
      `INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)`,
      [name, email, passwordHash]
    );
    const userId = userResult.insertId;

    await connection.query(
      `INSERT INTO wallets (user_id, balance) VALUES (?, ?)`,
      [userId, 1000.00]
    );

    await connection.commit();
    res.status(201).json({ user_id: userId, name, email });
  } catch (err) {
    await connection.rollback();
    console.error('Signup failed:', err);
    res.status(500).json({ error: 'Signup failed' });
  } finally {
    connection.release();
  }
});


router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const [rows] = await pool.query(
      `SELECT user_id, name, email, password_hash FROM users WHERE email = ?`,
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = rows[0];
    const match = await bcrypt.compare(password, user.password_hash);

    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    res.json({ user_id: user.user_id, name: user.name, email: user.email });
  } catch (err) {
    console.error('Login failed:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

module.exports = router;
