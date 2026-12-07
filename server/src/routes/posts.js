import express from 'express';
import { requireAuth } from '../middleware/auth.js';

function buildExcerpt(content, providedExcerpt) {
  const cleanExcerpt = String(providedExcerpt || '').trim();
  if (cleanExcerpt) return cleanExcerpt.slice(0, 260);
  const plain = String(content || '').replace(/\s+/g, ' ').trim();
  return plain.length > 180 ? `${plain.slice(0, 177)}...` : plain;
}

function normalizeTags(rawTags) {
  if (Array.isArray(rawTags)) {
    return rawTags
      .map((t) => String(t).trim().toLowerCase())
      .filter(Boolean)
      .slice(0, 8)
      .join(', ');
  }
  return String(rawTags || '')
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 8)
    .join(', ');
}

function formatPostRow(row) {
  return {
    id: row.id,
    title: row.title,
    excerpt: row.excerpt,
    content: row.content,
    category: row.category,
    tags: row.tags
      ? row.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      : [],
    created_at: row.created_at,
    updated_at: row.updated_at,
    comment_count: Number(row.comment_count || 0),
    author: {
      id: row.author_id,
      username: row.author_username,
      bio: row.author_bio,
      avatar_color: row.author_avatar_color,
    },
  };
}

export function formatCommentRow(row) {
  return {
    id: row.id,
    post_id: row.post_id,
    content: row.content,
    created_at: row.created_at,
    updated_at: row.updated_at,
    author: {
      id: row.author_id,
      username: row.author_username,
      avatar_color: row.author_avatar_color,
    },
  };
}

const POST_SELECT = `
  SELECT
    p.id,
    p.title,
    p.excerpt,
    p.content,
    p.category,
    p.tags,
    p.author_id,
    p.created_at,
    p.updated_at,
    u.username AS author_username,
    u.bio AS author_bio,
    u.avatar_color AS author_avatar_color,
    (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comment_count
  FROM posts p
  JOIN users u ON u.id = p.author_id
`;

const COMMENT_SELECT = `
  SELECT
    c.id,
    c.post_id,
    c.author_id,
    c.content,
    c.created_at,
    c.updated_at,
    u.username AS author_username,
    u.avatar_color AS author_avatar_color
  FROM comments c
  JOIN users u ON u.id = c.author_id
`;

export function createPostsRouter(db) {
  const router = express.Router();
  const auth = requireAuth(db);

  router.get('/', (req, res) => {
    const search = String(req.query.q || '').trim().toLowerCase();
    const category = String(req.query.category || '').trim();
    const authorId = req.query.authorId ? Number(req.query.authorId) : null;

    const conditions = [];
    const params = [];

    if (search) {
      conditions.push(
        '(LOWER(p.title) LIKE ? OR LOWER(p.content) LIKE ? OR LOWER(p.tags) LIKE ? OR LOWER(u.username) LIKE ?)'
      );
      const pattern = `%${search}%`;
      params.push(pattern, pattern, pattern, pattern);
    }

    if (category && category.toLowerCase() !== 'all') {
      conditions.push('LOWER(p.category) = LOWER(?)');
      params.push(category);
    }

    if (authorId && Number.isInteger(authorId)) {
      conditions.push('p.author_id = ?');
      params.push(authorId);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = db
      .prepare(`${POST_SELECT} ${whereClause} ORDER BY p.created_at DESC, p.id DESC`)
      .all(...params);

    const categoryRows = db
      .prepare('SELECT DISTINCT category FROM posts ORDER BY category ASC')
      .all();

    return res.json({
      posts: rows.map(formatPostRow),
      categories: categoryRows.map((r) => r.category),
    });
  });

  router.get('/:id', (req, res) => {
    const postId = Number(req.params.id);
    if (!Number.isInteger(postId) || postId <= 0) {
      return res.status(400).json({ error: 'Invalid post ID.' });
    }

    const postRow = db.prepare(`${POST_SELECT} WHERE p.id = ?`).get(postId);
    if (!postRow) {
      return res.status(404).json({ error: 'Blog post not found.' });
    }

    const commentRows = db
      .prepare(`${COMMENT_SELECT} WHERE c.post_id = ? ORDER BY c.created_at ASC, c.id ASC`)
      .all(postId);

    return res.json({
      post: formatPostRow(postRow),
      comments: commentRows.map(formatCommentRow),
    });
  });

  router.post('/', auth, (req, res) => {
    const title = String(req.body?.title || '').trim();
    const content = String(req.body?.content || '').trim();
    const category = String(req.body?.category || 'General').trim() || 'General';
    const tags = normalizeTags(req.body?.tags);

    if (title.length < 3 || title.length > 180) {
      return res.status(400).json({ error: 'Title must be between 3 and 180 characters.' });
    }
    if (content.length < 10) {
      return res.status(400).json({ error: 'Content must be at least 10 characters long.' });
    }

    const excerpt = buildExcerpt(content, req.body?.excerpt);

    const result = db
      .prepare(
        `INSERT INTO posts (title, excerpt, content, category, tags, author_id)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(title, excerpt, content, category.slice(0, 40), tags, req.user.id);

    const created = db.prepare(`${POST_SELECT} WHERE p.id = ?`).get(result.lastInsertRowid);
    return res.status(201).json({ post: formatPostRow(created) });
  });

  router.put('/:id', auth, (req, res) => {
    const postId = Number(req.params.id);
    if (!Number.isInteger(postId) || postId <= 0) {
      return res.status(400).json({ error: 'Invalid post ID.' });
    }

    const existing = db.prepare('SELECT * FROM posts WHERE id = ?').get(postId);
    if (!existing) {
      return res.status(404).json({ error: 'Blog post not found.' });
    }
    if (existing.author_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only edit your own blog posts.' });
    }

    const title =
      req.body?.title !== undefined ? String(req.body.title).trim() : existing.title;
    const content =
      req.body?.content !== undefined ? String(req.body.content).trim() : existing.content;
    const category =
      req.body?.category !== undefined
        ? String(req.body.category).trim() || 'General'
        : existing.category;
    const tags =
      req.body?.tags !== undefined ? normalizeTags(req.body.tags) : existing.tags;

    if (title.length < 3 || title.length > 180) {
      return res.status(400).json({ error: 'Title must be between 3 and 180 characters.' });
    }
    if (content.length < 10) {
      return res.status(400).json({ error: 'Content must be at least 10 characters long.' });
    }

    const excerpt =
      req.body?.excerpt !== undefined || req.body?.content !== undefined
        ? buildExcerpt(content, req.body?.excerpt)
        : existing.excerpt;

    db.prepare(
      `UPDATE posts
       SET title = ?, excerpt = ?, content = ?, category = ?, tags = ?,
           updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
       WHERE id = ?`
    ).run(title, excerpt, content, category.slice(0, 40), tags, postId);

    const updated = db.prepare(`${POST_SELECT} WHERE p.id = ?`).get(postId);
    return res.json({ post: formatPostRow(updated) });
  });

  router.delete('/:id', auth, (req, res) => {
    const postId = Number(req.params.id);
    if (!Number.isInteger(postId) || postId <= 0) {
      return res.status(400).json({ error: 'Invalid post ID.' });
    }

    const existing = db.prepare('SELECT id, author_id FROM posts WHERE id = ?').get(postId);
    if (!existing) {
      return res.status(404).json({ error: 'Blog post not found.' });
    }
    if (existing.author_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only delete your own blog posts.' });
    }

    db.prepare('DELETE FROM posts WHERE id = ?').run(postId);
    return res.json({ deleted: true, id: postId });
  });

  router.get('/:id/comments', (req, res) => {
    const postId = Number(req.params.id);
    if (!Number.isInteger(postId) || postId <= 0) {
      return res.status(400).json({ error: 'Invalid post ID.' });
    }

    const postExists = db.prepare('SELECT id FROM posts WHERE id = ?').get(postId);
    if (!postExists) {
      return res.status(404).json({ error: 'Blog post not found.' });
    }

    const rows = db
      .prepare(`${COMMENT_SELECT} WHERE c.post_id = ? ORDER BY c.created_at ASC, c.id ASC`)
      .all(postId);

    return res.json({ comments: rows.map(formatCommentRow) });
  });

  router.post('/:id/comments', auth, (req, res) => {
    const postId = Number(req.params.id);
    if (!Number.isInteger(postId) || postId <= 0) {
      return res.status(400).json({ error: 'Invalid post ID.' });
    }

    const postExists = db.prepare('SELECT id FROM posts WHERE id = ?').get(postId);
    if (!postExists) {
      return res.status(404).json({ error: 'Blog post not found.' });
    }

    const content = String(req.body?.content || '').trim();
    if (!content) {
      return res.status(400).json({ error: 'Comment cannot be empty.' });
    }
    if (content.length > 2000) {
      return res.status(400).json({ error: 'Comment cannot exceed 2000 characters.' });
    }

    const result = db
      .prepare('INSERT INTO comments (post_id, author_id, content) VALUES (?, ?, ?)')
      .run(postId, req.user.id, content);

    const created = db.prepare(`${COMMENT_SELECT} WHERE c.id = ?`).get(result.lastInsertRowid);
    return res.status(201).json({ comment: formatCommentRow(created) });
  });

  return router;
}
