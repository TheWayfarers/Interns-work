const express = require('express');
const db = require('../db');
const requireAuth = require('../middleware/auth');
const { validatePost } = require('../middleware/validate');
const router = express.Router();

async function setPostTags(client, postId, tagIds) {
  if (!Array.isArray(tagIds)) return;
  const ids = [...new Set(tagIds.map(Number))];
  if (ids.length) {
    const found = await client.query('SELECT id FROM tags WHERE id = ANY($1::int[])', [ids]);
    if (found.rowCount !== ids.length) {
      const error = new Error('One or more tagIds do not exist'); error.status = 400; throw error;
    }
  }
  await client.query('DELETE FROM post_tags WHERE post_id = $1', [postId]);
  for (const tagId of ids) await client.query('INSERT INTO post_tags (post_id, tag_id) VALUES ($1, $2)', [postId, tagId]);
}

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
    const offset = (page - 1) * limit;
    const q = (req.query.q || '').trim();
    const categoryId = req.query.categoryId ? Number(req.query.categoryId) : null;
    if (categoryId !== null && (!Number.isInteger(categoryId) || categoryId < 1)) return res.status(400).json({ message: 'Invalid categoryId' });

    const result = await db.query(
      `SELECT p.id, p.title, p.body, p.created_at AS "createdAt", p.updated_at AS "updatedAt",
              u.id AS author_id, u.name AS author_name, c.id AS category_id, c.name AS category_name,
              (SELECT COUNT(*)::int FROM comments cm WHERE cm.post_id = p.id) AS "commentsCount",
              COALESCE((SELECT json_agg(json_build_object('id', t.id, 'name', t.name) ORDER BY t.name)
                        FROM post_tags pt JOIN tags t ON t.id = pt.tag_id WHERE pt.post_id = p.id), '[]'::json) AS tags
       FROM posts p JOIN users u ON u.id = p.user_id JOIN categories c ON c.id = p.category_id
       WHERE ($1 = '' OR p.title ILIKE '%' || $1 || '%' OR p.body ILIKE '%' || $1 || '%')
         AND ($2::int IS NULL OR p.category_id = $2)
       ORDER BY p.created_at DESC LIMIT $3 OFFSET $4`, [q, categoryId, limit, offset]
    );
    const count = await db.query(
      `SELECT COUNT(*)::int AS total FROM posts p
       WHERE ($1 = '' OR p.title ILIKE '%' || $1 || '%' OR p.body ILIKE '%' || $1 || '%')
         AND ($2::int IS NULL OR p.category_id = $2)`, [q, categoryId]
    );
    res.json({ page, limit, total: count.rows[0].total, totalPages: Math.ceil(count.rows[0].total / limit), posts: result.rows.map(p => ({
      id: p.id, title: p.title, body: p.body, createdAt: p.createdAt, updatedAt: p.updatedAt,
      author: { id: p.author_id, name: p.author_name }, category: { id: p.category_id, name: p.category_name },
      tags: p.tags, commentsCount: p.commentsCount
    })) });
  } catch (error) { next(error); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ message: 'Invalid post id' });
    const postResult = await db.query(
      `SELECT p.id, p.title, p.body, p.created_at AS "createdAt", p.updated_at AS "updatedAt",
              u.id AS author_id, u.name AS author_name, u.email AS author_email,
              c.id AS category_id, c.name AS category_name
       FROM posts p JOIN users u ON u.id = p.user_id JOIN categories c ON c.id = p.category_id WHERE p.id = $1`, [id]
    );
    if (!postResult.rowCount) return res.status(404).json({ message: 'Post not found' });
    const p = postResult.rows[0];
    const [tags, comments] = await Promise.all([
      db.query('SELECT t.id, t.name FROM tags t JOIN post_tags pt ON pt.tag_id = t.id WHERE pt.post_id = $1 ORDER BY t.name', [id]),
      db.query(`SELECT cm.id, cm.body, cm.created_at AS "createdAt", u.id AS author_id, u.name AS author_name
                FROM comments cm JOIN users u ON u.id = cm.user_id WHERE cm.post_id = $1 ORDER BY cm.created_at`, [id])
    ]);
    res.json({
      id: p.id, title: p.title, body: p.body, createdAt: p.createdAt, updatedAt: p.updatedAt,
      author: { id: p.author_id, name: p.author_name, email: p.author_email },
      category: { id: p.category_id, name: p.category_name }, tags: tags.rows,
      comments: comments.rows.map(c => ({ id: c.id, body: c.body, createdAt: c.createdAt, author: { id: c.author_id, name: c.author_name } })),
      commentsCount: comments.rowCount
    });
  } catch (error) { next(error); }
});

router.post('/', requireAuth, validatePost, async (req, res, next) => {
  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    const { title, body, categoryId, tagIds = [] } = req.body;
    const inserted = await client.query(
      'INSERT INTO posts (user_id, category_id, title, body) VALUES ($1, $2, $3, $4) RETURNING id, title, body, created_at AS "createdAt", updated_at AS "updatedAt"',
      [req.user.id, Number(categoryId), title.trim(), body.trim()]
    );
    await setPostTags(client, inserted.rows[0].id, tagIds);
    await client.query('COMMIT');
    res.status(201).json({ ...inserted.rows[0], authorId: req.user.id, categoryId: Number(categoryId), tagIds: [...new Set(tagIds.map(Number))] });
  } catch (error) {
    await client.query('ROLLBACK');
    if (error.code === '23505') return res.status(409).json({ message: 'You already have a post with this title' });
    next(error);
  } finally { client.release(); }
});

router.put('/:id', requireAuth, validatePost, async (req, res, next) => {
  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) { await client.query('ROLLBACK'); return res.status(400).json({ message: 'Invalid post id' }); }
    const existing = await client.query('SELECT user_id FROM posts WHERE id = $1 FOR UPDATE', [id]);
    if (!existing.rowCount) { await client.query('ROLLBACK'); return res.status(404).json({ message: 'Post not found' }); }
    if (existing.rows[0].user_id !== req.user.id) { await client.query('ROLLBACK'); return res.status(403).json({ message: 'You can only update your own posts' }); }
    const { title, body, categoryId, tagIds } = req.body;
    const updated = await client.query(
      'UPDATE posts SET title = $1, body = $2, category_id = $3, updated_at = NOW() WHERE id = $4 RETURNING id, title, body, category_id AS "categoryId", updated_at AS "updatedAt"',
      [title.trim(), body.trim(), Number(categoryId), id]
    );
    if (tagIds !== undefined) await setPostTags(client, id, tagIds);
    await client.query('COMMIT');
    res.json(updated.rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    if (error.code === '23505') return res.status(409).json({ message: 'You already have a post with this title' });
    next(error);
  } finally { client.release(); }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ message: 'Invalid post id' });
    const result = await db.query('DELETE FROM posts WHERE id = $1 AND user_id = $2 RETURNING id', [id, req.user.id]);
    if (!result.rowCount) {
      const exists = await db.query('SELECT id FROM posts WHERE id = $1', [id]);
      return res.status(exists.rowCount ? 403 : 404).json({ message: exists.rowCount ? 'You can only delete your own posts' : 'Post not found' });
    }
    res.json({ message: 'Post deleted successfully' });
  } catch (error) { next(error); }
});

router.post('/:id/comments', requireAuth, async (req, res, next) => {
  try {
    const postId = Number(req.params.id);
    const body = req.body.body;
    if (!Number.isInteger(postId) || postId < 1) return res.status(400).json({ message: 'Invalid post id' });
    if (typeof body !== 'string' || !body.trim()) return res.status(400).json({ message: 'Comment body is required' });
    const result = await db.query(
      'INSERT INTO comments (post_id, user_id, body) VALUES ($1, $2, $3) RETURNING id, post_id AS "postId", body, created_at AS "createdAt"',
      [postId, req.user.id, body.trim()]
    );
    res.status(201).json({ ...result.rows[0], author: { id: req.user.id } });
  } catch (error) {
    if (error.code === '23503') return res.status(404).json({ message: 'Post not found' });
    next(error);
  }
});

router.post('/:id/tags', requireAuth, async (req, res, next) => {
  const client = await db.getClient();
  try {
    const postId = Number(req.params.id);
    const tagIds = req.body.tagIds !== undefined ? req.body.tagIds : [req.body.tagId];
    if (!Number.isInteger(postId) || postId < 1) return res.status(400).json({ message: 'Invalid post id' });
    if (!Array.isArray(tagIds) || !tagIds.length || tagIds.some(id => !Number.isInteger(Number(id)) || Number(id) < 1)) return res.status(400).json({ message: 'Provide tagId or a non-empty tagIds array' });
    await client.query('BEGIN');
    const post = await client.query('SELECT user_id FROM posts WHERE id = $1 FOR UPDATE', [postId]);
    if (!post.rowCount) { await client.query('ROLLBACK'); return res.status(404).json({ message: 'Post not found' }); }
    if (post.rows[0].user_id !== req.user.id) { await client.query('ROLLBACK'); return res.status(403).json({ message: 'Only the post owner can add tags' }); }
    const ids = [...new Set(tagIds.map(Number))];
    const found = await client.query('SELECT id FROM tags WHERE id = ANY($1::int[])', [ids]);
    if (found.rowCount !== ids.length) { await client.query('ROLLBACK'); return res.status(400).json({ message: 'One or more tags do not exist' }); }
    for (const tagId of ids) await client.query('INSERT INTO post_tags (post_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [postId, tagId]);
    await client.query('COMMIT');
    res.status(201).json({ message: 'Tags attached successfully', postId, tagIds: ids });
  } catch (error) { await client.query('ROLLBACK'); next(error); }
  finally { client.release(); }
});

router.delete('/:id/tags/:tagId', requireAuth, async (req, res, next) => {
  try {
    const postId = Number(req.params.id);
    const tagId = Number(req.params.tagId);
    if (![postId, tagId].every(n => Number.isInteger(n) && n > 0)) return res.status(400).json({ message: 'Invalid post or tag id' });
    const post = await db.query('SELECT user_id FROM posts WHERE id = $1', [postId]);
    if (!post.rowCount) return res.status(404).json({ message: 'Post not found' });
    if (post.rows[0].user_id !== req.user.id) return res.status(403).json({ message: 'Only the post owner can remove tags' });
    const result = await db.query('DELETE FROM post_tags WHERE post_id = $1 AND tag_id = $2 RETURNING post_id', [postId, tagId]);
    if (!result.rowCount) return res.status(404).json({ message: 'Tag is not attached to this post' });
    res.json({ message: 'Tag removed successfully' });
  } catch (error) { next(error); }
});

module.exports = router;
