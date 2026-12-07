import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'inkwell-dev-secret-change-in-production';
const JWT_EXPIRES_IN = '7d';

export function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      username: user.username,
      email: user.email,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

export function requireAuth(db) {
  return (req, res, next) => {
    const authHeader = req.headers.authorization || '';
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }

    try {
      const payload = jwt.verify(match[1], JWT_SECRET);
      const user = db
        .prepare('SELECT id, username, email, bio, avatar_color, created_at FROM users WHERE id = ?')
        .get(payload.sub);

      if (!user) {
        return res.status(401).json({ error: 'Session is no longer valid. Please sign in again.' });
      }

      req.user = user;
      return next();
    } catch {
      return res.status(401).json({ error: 'Invalid or expired token. Please sign in again.' });
    }
  };
}
