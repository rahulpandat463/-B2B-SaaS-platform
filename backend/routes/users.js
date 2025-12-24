const express = require('express');
const db = require('../db');

const router = express.Router();

// Get user profile
router.get('/profile', async (req, res) => {
  try {
    const user = db.prepare('SELECT id, email, role, created_at FROM users WHERE id = ?').get(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Search users by email (for consumers to find owners)
router.get('/search', async (req, res) => {
  const { email } = req.query;
  if (!email) {
    return res.status(400).json({ error: 'Email query parameter required' });
  }

  try {
    const users = db.prepare('SELECT id, email FROM users WHERE email LIKE ? AND role = ?').all(`%${email}%`, 'owner');
    res.json(users);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
