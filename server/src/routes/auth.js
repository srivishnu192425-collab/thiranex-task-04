import express from 'express';
import bcrypt from 'bcryptjs';
import { pickAvatarColor } from '../db/database.js';
import { requireAuth, signToken } from '../middleware/auth.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,30}$/;

function formatPublicUser(row) {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    bio: row.bio,
    avatar_color: row.avatar_color,
    created_at: row.created_at,
  };
}

export function createAuthRouter(db) {
  const router = express.Router();

  router.post('/register', (req, res) => {
    const username = String(req.body?.username || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const bio = String(req.body?.bio || '').trim().slice(0, 240);

    if (!USERNAME_REGEX.test(username)) {
      return res.status(400).json({
        error: 'Username must be 3-30 characters and contain only letters, numbers, or underscores.',
      });
    }
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const existing = db
      .prepare('SELECT id, username, email FROM users WHERE username = ? OR email = ?')
      .get(username, email);

    if (existing) {
      const field = existing.email.toLowerCase() === email ? 'email' : 'username';
      return res.status(409).json({
        error: `An account with that ${field} already exists.`,
      });
    }

    const passwordHash = bcrypt.hashSync(password, 10);
    const avatarColor = pickAvatarColor(username);

    const result = db
      .prepare(
        'INSERT INTO users (username, email, password_hash, bio, avatar_color) VALUES (?, ?, ?, ?, ?)'
      )
      .run(username, email, passwordHash, bio, avatarColor);

    const user = db
      .prepare('SELECT id, username, email, bio, avatar_color, created_at FROM users WHERE id = ?')
      .get(result.lastInsertRowid);

    const token = signToken(user);
    return res.status(201).json({
      token,
      user: formatPublicUser(user),
    });
  });

  router.post('/login', (req, res) => {
    const identifier = String(req.body?.identifier || req.body?.email || '').trim();
    const password = String(req.body?.password || '');

    if (!identifier || !password) {
      return res.status(400).json({ error: 'Email/username and password are required.' });
    }

    const user = db
      .prepare(
        'SELECT id, username, email, password_hash, bio, avatar_color, created_at FROM users WHERE email = ? OR username = ?'
      )
      .get(identifier.toLowerCase(), identifier);

    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid credentials. Please check and try again.' });
    }

    const token = signToken(user);
    return res.json({
      token,
      user: formatPublicUser(user),
    });
  });

  router.get('/me', requireAuth(db), (req, res) => {
    return res.json({ user: formatPublicUser(req.user) });
  });

  return router;
}
