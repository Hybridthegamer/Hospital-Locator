const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  try {
    const [rows] = await db.execute(
      'SELECT * FROM admins WHERE username = ?',
      [username]
    );

    if (!rows.length) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const admin = rows[0];
    const match = await bcrypt.compare(password, admin.password_hash);

    if (!match) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { admin_id: admin.admin_id, username: admin.username },
      process.env.JWT_SECRET || 'hospital_locator_secret_key',
      { expiresIn: '8h' }
    );

    res.json({ token, username: admin.username });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Authentication error' });
  }
});

// POST /api/auth/setup — first-time admin setup (blocked if any admin exists)
router.post('/setup', async (req, res) => {
  const { username, password, email } = req.body;
  if (!username || !password || !email) {
    return res.status(400).json({ error: 'username, password, and email are required' });
  }

  try {
    const [existing] = await db.execute('SELECT COUNT(*) AS count FROM admins');
    if (existing[0].count > 0) {
      return res.status(403).json({ error: 'Admin account already exists. Use login instead.' });
    }

    const hash = await bcrypt.hash(password, 12);
    await db.execute(
      'INSERT INTO admins (username, password_hash, email) VALUES (?, ?, ?)',
      [username, hash, email]
    );

    res.status(201).json({ message: 'Admin account created successfully. You can now log in.' });
  } catch (err) {
    console.error('Setup error:', err);
    res.status(500).json({ error: 'Setup error' });
  }
});

module.exports = router;
