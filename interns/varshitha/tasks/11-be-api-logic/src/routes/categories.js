const express = require('express');
const db = require('../db');
const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const result = await db.query('SELECT id, name FROM categories ORDER BY name');
    res.json(result.rows);
  } catch (error) { next(error); }
});

router.get('/:id/posts', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ message: 'Invalid category id' });
    const category = await db.query('SELECT id, name FROM categories WHERE id = $1', [id]);
    if (!category.rowCount) return res.status(404).json({ message: 'Category not found' });
    const posts = await db.query(
      `SELECT p.id, p.title, p.body, p.created_at AS "createdAt",
              u.id AS author_id, u.name AS author_name, c.id AS category_id, c.name AS category_name,
              (SELECT COUNT(*)::int FROM comments cm WHERE cm.post_id = p.id) AS "commentsCount"
       FROM posts p JOIN users u ON u.id = p.user_id JOIN categories c ON c.id = p.category_id
       WHERE p.category_id = $1 ORDER BY p.created_at DESC`, [id]
    );
    res.json({ category: category.rows[0], posts: posts.rows.map(p => ({
      id: p.id, title: p.title, body: p.body, createdAt: p.createdAt,
      author: { id: p.author_id, name: p.author_name },
      category: { id: p.category_id, name: p.category_name }, commentsCount: p.commentsCount
    })) });
  } catch (error) { next(error); }
});

module.exports = router;
