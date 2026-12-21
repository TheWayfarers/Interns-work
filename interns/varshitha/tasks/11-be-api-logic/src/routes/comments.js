const express = require('express');
const db = require('../db');
const requireAuth = require('../middleware/auth');
const router = express.Router();

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ message: 'Invalid comment id' });
    const result = await db.query('DELETE FROM comments WHERE id = $1 AND user_id = $2 RETURNING id', [id, req.user.id]);
    if (!result.rowCount) {
      const exists = await db.query('SELECT id FROM comments WHERE id = $1', [id]);
      return res.status(exists.rowCount ? 403 : 404).json({ message: exists.rowCount ? 'You can only delete your own comments' : 'Comment not found' });
    }
    res.json({ message: 'Comment deleted successfully' });
  } catch (error) { next(error); }
});

module.exports = router;
