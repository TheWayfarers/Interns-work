const express = require('express');
const db = require('../db');
const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const result = await db.query('SELECT id, name FROM tags ORDER BY name');
    res.json(result.rows);
  } catch (error) { next(error); }
});

module.exports = router;
