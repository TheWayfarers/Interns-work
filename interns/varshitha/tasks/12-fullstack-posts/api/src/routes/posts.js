const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const router = express.Router();

async function postPayload(id) {
  const postResult = await db.query(`
    SELECT p.id,p.title,p.content,p.created_at,p.updated_at,
           u.id AS author_id,u.name AS author_name,
           c.id AS category_id,c.name AS category_name
    FROM posts p JOIN users u ON u.id=p.user_id
    LEFT JOIN categories c ON c.id=p.category_id
    WHERE p.id=$1`, [id]);
  if (!postResult.rows[0]) return null;
  const p = postResult.rows[0];
  const [tagResult, commentResult] = await Promise.all([
    db.query(`SELECT t.id,t.name FROM tags t JOIN post_tags pt ON pt.tag_id=t.id WHERE pt.post_id=$1 ORDER BY t.name`, [id]),
    db.query(`SELECT cm.id,cm.content,cm.created_at,u.id AS author_id,u.name AS author_name
              FROM comments cm JOIN users u ON u.id=cm.user_id WHERE cm.post_id=$1 ORDER BY cm.created_at`, [id])
  ]);
  return {
    id: p.id, title: p.title, content: p.content, createdAt: p.created_at, updatedAt: p.updated_at,
    author: { id: p.author_id, name: p.author_name },
    category: p.category_id ? { id: p.category_id, name: p.category_name } : null,
    tags: tagResult.rows,
    comments: commentResult.rows.map(c => ({ id: c.id, content: c.content, createdAt: c.created_at, author: { id: c.author_id, name: c.author_name } }))
  };
}

async function setPostTags(client, postId, tagIds) {
  await client.query('DELETE FROM post_tags WHERE post_id=$1', [postId]);
  for (const tagId of [...new Set((Array.isArray(tagIds) ? tagIds : []).map(Number).filter(Number.isInteger))]) {
    await client.query('INSERT INTO post_tags(post_id,tag_id) VALUES($1,$2) ON CONFLICT DO NOTHING', [postId, tagId]);
  }
}

router.get('/', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = 6;
    const offset = (page - 1) * limit;
    const values = [];
    let where = [];
    if (req.query.search) { values.push(`%${req.query.search}%`); where.push(`p.title ILIKE $${values.length}`); }
    if (req.query.categoryId) { values.push(Number(req.query.categoryId)); where.push(`p.category_id=$${values.length}`); }
    const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const count = await db.query(`SELECT COUNT(*) FROM posts p ${clause}`, values);
    const list = await db.query(`
      SELECT p.id,p.title,p.content,p.created_at,
        u.id AS author_id,u.name AS author_name,c.id AS category_id,c.name AS category_name,
        (SELECT COUNT(*) FROM comments cm WHERE cm.post_id=p.id)::int AS comments_count
      FROM posts p JOIN users u ON u.id=p.user_id
      LEFT JOIN categories c ON c.id=p.category_id
      ${clause} ORDER BY p.created_at DESC LIMIT ${limit} OFFSET ${offset}`, values);
    const ids = list.rows.map(r => r.id);
    let tags = [];
    if (ids.length) {
      const t = await db.query('SELECT pt.post_id,t.id,t.name FROM post_tags pt JOIN tags t ON t.id=pt.tag_id WHERE pt.post_id=ANY($1::int[]) ORDER BY t.name', [ids]);
      tags = t.rows;
    }
    const posts = list.rows.map(p => ({
      id: p.id, title: p.title, content: p.content, createdAt: p.created_at,
      author: { id: p.author_id, name: p.author_name },
      category: p.category_id ? { id: p.category_id, name: p.category_name } : null,
      tags: tags.filter(t => t.post_id === p.id).map(({ id, name }) => ({ id, name })),
      commentsCount: p.comments_count
    }));
    res.json({ posts, page, totalPages: Math.ceil(Number(count.rows[0].count) / limit), total: Number(count.rows[0].count) });
  } catch (err) { console.error(err); res.status(500).json({ message: 'Could not load posts' }); }
});

router.get('/:id', async (req, res) => {
  try {
    const post = await postPayload(Number(req.params.id));
    if (!post) return res.status(404).json({ message: 'Post not found' });
    res.json(post);
  } catch (err) { console.error(err); res.status(500).json({ message: 'Could not load post' }); }
});

router.post('/', requireAuth, async (req, res) => {
  const client = await db.connect();
  try {
    const { title, content, categoryId, tagIds } = req.body;
    if (!title?.trim() || !content?.trim()) return res.status(400).json({ message: 'Title and content are required' });
    await client.query('BEGIN');
    const inserted = await client.query(
      'INSERT INTO posts(title,content,user_id,category_id) VALUES($1,$2,$3,$4) RETURNING id',
      [title.trim(), content.trim(), req.user.id, categoryId || null]
    );
    await setPostTags(client, inserted.rows[0].id, tagIds);
    await client.query('COMMIT');
    res.status(201).json(await postPayload(inserted.rows[0].id));
  } catch (err) { await client.query('ROLLBACK'); console.error(err); res.status(500).json({ message: 'Could not create post; check category and tag IDs' }); }
  finally { client.release(); }
});

router.put('/:id', requireAuth, async (req, res) => {
  const client = await db.connect();
  try {
    const id = Number(req.params.id);
    const { title, content, categoryId, tagIds } = req.body;
    if (!title?.trim() || !content?.trim()) return res.status(400).json({ message: 'Title and content are required' });
    await client.query('BEGIN');
    const updated = await client.query(
      'UPDATE posts SET title=$1,content=$2,category_id=$3,updated_at=NOW() WHERE id=$4 AND user_id=$5 RETURNING id',
      [title.trim(), content.trim(), categoryId || null, id, req.user.id]
    );
    if (!updated.rowCount) { await client.query('ROLLBACK'); return res.status(404).json({ message: 'Post not found or you are not its author' }); }
    await setPostTags(client, id, tagIds);
    await client.query('COMMIT');
    res.json(await postPayload(id));
  } catch (err) { await client.query('ROLLBACK'); console.error(err); res.status(500).json({ message: 'Could not update post' }); }
  finally { client.release(); }
});

router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const result = await db.query('DELETE FROM posts WHERE id=$1 AND user_id=$2', [Number(req.params.id), req.user.id]);
    if (!result.rowCount) return res.status(404).json({ message: 'Post not found or you are not its author' });
    res.json({ message: 'Post deleted' });
  } catch (err) { console.error(err); res.status(500).json({ message: 'Could not delete post' }); }
});

router.post('/:id/comments', requireAuth, async (req, res) => {
  try {
    const content = req.body.content?.trim();
    if (!content) return res.status(400).json({ message: 'Comment cannot be empty' });
    const exists = await db.query('SELECT id FROM posts WHERE id=$1', [Number(req.params.id)]);
    if (!exists.rowCount) return res.status(404).json({ message: 'Post not found' });
    const result = await db.query('INSERT INTO comments(content,post_id,user_id) VALUES($1,$2,$3) RETURNING id,content,created_at', [content, Number(req.params.id), req.user.id]);
    res.status(201).json({ ...result.rows[0], author: { id: req.user.id, name: req.user.name } });
  } catch (err) { console.error(err); res.status(500).json({ message: 'Could not add comment' }); }
});

router.delete('/:postId/comments/:commentId', requireAuth, async (req, res) => {
  try {
    const result = await db.query('DELETE FROM comments WHERE id=$1 AND post_id=$2 AND user_id=$3', [Number(req.params.commentId), Number(req.params.postId), req.user.id]);
    if (!result.rowCount) return res.status(403).json({ message: 'You can delete only your own comment' });
    res.json({ message: 'Comment deleted' });
  } catch (err) { console.error(err); res.status(500).json({ message: 'Could not delete comment' }); }
});

module.exports = router;
