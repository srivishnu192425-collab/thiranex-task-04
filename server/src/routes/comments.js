import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { formatCommentRow } from './posts.js';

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

export function createCommentsRouter(db) {
  const router = express.Router();
  const auth = requireAuth(db);

  router.put('/:id', auth, (req, res) => {
    const commentId = Number(req.params.id);
    if (!Number.isInteger(commentId) || commentId <= 0) {
      return res.status(400).json({ error: 'Invalid comment ID.' });
    }

    const existing = db.prepare('SELECT * FROM comments WHERE id = ?').get(commentId);
    if (!existing) {
      return res.status(404).json({ error: 'Comment not found.' });
    }
    if (existing.author_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only edit your own comments.' });
    }

    const content = String(req.body?.content || '').trim();
    if (!content) {
      return res.status(400).json({ error: 'Comment cannot be empty.' });
    }
    if (content.length > 2000) {
      return res.status(400).json({ error: 'Comment cannot exceed 2000 characters.' });
    }

    db.prepare(
      `UPDATE comments
       SET content = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
       WHERE id = ?`
    ).run(content, commentId);

    const updated = db.prepare(`${COMMENT_SELECT} WHERE c.id = ?`).get(commentId);
    return res.json({ comment: formatCommentRow(updated) });
  });

  router.delete('/:id', auth, (req, res) => {
    const commentId = Number(req.params.id);
    if (!Number.isInteger(commentId) || commentId <= 0) {
      return res.status(400).json({ error: 'Invalid comment ID.' });
    }

    const existing = db
      .prepare(
        `SELECT c.id, c.author_id, p.author_id AS post_author_id
         FROM comments c
         JOIN posts p ON p.id = c.post_id
         WHERE c.id = ?`
      )
      .get(commentId);

    if (!existing) {
      return res.status(404).json({ error: 'Comment not found.' });
    }
    if (existing.author_id !== req.user.id && existing.post_author_id !== req.user.id) {
      return res.status(403).json({
        error: 'Only the comment author or post author can delete this comment.',
      });
    }

    db.prepare('DELETE FROM comments WHERE id = ?').run(commentId);
    return res.json({ deleted: true, id: commentId });
  });

  return router;
}
