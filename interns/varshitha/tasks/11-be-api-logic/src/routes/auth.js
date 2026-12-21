const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { validateRegister, validateLogin } = require('../middleware/validate');
const router = express.Router();

function createToken(user) {
  return jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '1d' });
}

router.post('/register', validateRegister, async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    const passwordHash = await bcrypt.hash(password, 12);
    const result = await db.query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email, created_at',
      [name.trim(), email.toLowerCase().trim(), passwordHash]
    );
    const user = result.rows[0];
    res.status(201).json({ user, token: createToken(user) });
  } catch (error) { next(error); }
});

router.post('/login', validateLogin, async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const result = await db.query('SELECT id, name, email, password_hash, created_at FROM users WHERE email = $1', [email.toLowerCase().trim()]);
    const userRow = result.rows[0];
    if (!userRow || !(await bcrypt.compare(password, userRow.password_hash))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    const user = { id: userRow.id, name: userRow.name, email: userRow.email, created_at: userRow.created_at };
    res.json({ user, token: createToken(user) });
  } catch (error) { next(error); }
});

module.exports = router;
