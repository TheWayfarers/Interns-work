const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const router = express.Router();

router.get('/', async (_req, res) => {
  try {
    const result = await db.query('SELECT id,name FROM categories ORDER BY name');
    res.json(result.rows);
  } catch (err) { console.error(err); res.status(500).json({ message: 'Could not load categories' }); }
});

router.post('/', requireAuth, async (req, res) => {
  try {
    const name = req.body.name?.trim();
    if (!name) return res.status(400).json({ message: 'Category name is required' });
    const result = await db.query('INSERT INTO categories(name) VALUES($1) ON CONFLICT(name) DO UPDATE SET name=EXCLUDED.name RETURNING id,name', [name]);
    res.status(201).json(result.rows[0]);
  } catch (err) { console.error(err); res.status(500).json({ message: 'Could not create category' }); }
});

module.exports = router;
