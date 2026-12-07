import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import { createDatabase } from './db/database.js';
import { createAuthRouter } from './routes/auth.js';
import { createCommentsRouter } from './routes/comments.js';
import { createPostsRouter } from './routes/posts.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_DIST = path.resolve(__dirname, '../../client/dist');

export function createApp({ dbPath, seed = true } = {}) {
  const db = createDatabase(dbPath, { seed });
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', database: 'sqlite' });
  });

  app.use('/api/auth', createAuthRouter(db));
  app.use('/api/posts', createPostsRouter(db));
  app.use('/api/comments', createCommentsRouter(db));

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (fs.existsSync(CLIENT_DIST)) {
    app.use(express.static(CLIENT_DIST));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(CLIENT_DIST, 'index.html'));
    });
  }

  app.use((err, _req, res, _next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return res.status(400).json({ error: 'Malformed JSON request body.' });
    }
    console.error(err);
    return res.status(500).json({ error: 'Internal server error.' });
  });

  app.locals.db = db;
  return app;
}
