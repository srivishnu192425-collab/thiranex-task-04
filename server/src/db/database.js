import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import bcrypt from 'bcryptjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DB_PATH = path.resolve(__dirname, '../../data/blog.sqlite');

const AVATAR_COLORS = [
  '#2563eb',
  '#7c3aed',
  '#db2777',
  '#059669',
  '#d97706',
  '#dc2626',
  '#0891b2',
];

export function pickAvatarColor(seedText = '') {
  let hash = 0;
  for (let i = 0; i < seedText.length; i += 1) {
    hash = (hash * 31 + seedText.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export function createDatabase(dbPath = process.env.DB_PATH || DEFAULT_DB_PATH, { seed = true } = {}) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  if (dbPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      bio TEXT NOT NULL DEFAULT '',
      avatar_color TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
    );

    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      excerpt TEXT NOT NULL,
      content TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'General',
      tags TEXT NOT NULL DEFAULT '',
      author_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
      FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id INTEGER NOT NULL,
      author_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
      FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_posts_author_id ON posts(author_id);
    CREATE INDEX IF NOT EXISTS idx_posts_category ON posts(category);
    CREATE INDEX IF NOT EXISTS idx_comments_post_id ON comments(post_id);
    CREATE INDEX IF NOT EXISTS idx_comments_author_id ON comments(author_id);
  `);

  if (seed) {
    seedInitialData(db);
  }

  return db;
}

function seedInitialData(db) {
  const { count } = db.prepare('SELECT COUNT(*) AS count FROM users').get();
  if (count > 0) return;

  const demoHash = bcrypt.hashSync('demo1234', 10);

  const insertUser = db.prepare(`
    INSERT INTO users (username, email, password_hash, bio, avatar_color)
    VALUES (?, ?, ?, ?, ?)
  `);

  const arjun = insertUser.run(
    'arjun_mehta',
    'arjun@inkwell.dev',
    demoHash,
    'Full-stack engineer writing about API design, databases, and thoughtful developer tools.',
    '#2563eb'
  );
  const maya = insertUser.run(
    'maya_lin',
    'maya@inkwell.dev',
    demoHash,
    'Product designer & frontend builder exploring typography, UI craft, and web performance.',
    '#7c3aed'
  );

  const insertPost = db.prepare(`
    INSERT INTO posts (title, excerpt, content, category, tags, author_id)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const post1 = insertPost.run(
    'Designing Clean RESTful APIs That Scale With Your Product',
    'Practical conventions for resource modeling, predictable status codes, and stateless authentication in modern web backends.',
    `Great APIs feel obvious the first time you read them. When designing a blogging platform or any content-driven web app, consistent resource URLs and predictable error shapes eliminate guesswork on the frontend.

Start by modeling nouns, not actions. Endpoints like GET /api/posts, POST /api/posts, and PUT /api/posts/:id map cleanly to CRUD operations and HTTP semantics. Nested resources such as POST /api/posts/:id/comments express ownership and hierarchy without inventing custom RPC verbs.

Equally important is authorization enforcement at the data boundary. Always verify token identity in middleware and check resource ownership on the server before mutating or deleting records. Never trust client-supplied author IDs.

Finally, return clear validation messages with 400 or 422 status codes, use 401 when credentials are missing or invalid, and return 403 when an authenticated user attempts to edit someone else's work.`,
    'Engineering',
    'api, backend, rest, architecture',
    arjun.lastInsertRowid
  );

  const post2 = insertPost.run(
    'Why Editorial Typography Makes Long-Form Writing Joyful',
    'Small choices in line measure, vertical rhythm, and contrast transform a plain text box into a reading experience people finish.',
    `Most web apps treat long-form reading as an afterthought—stretching paragraphs across 1200 pixels in a tight sans-serif font. Yet readers stay longer and engage more deeply when a page respects how human eyes scan text.

Three rules go a long way:
1. Keep line length between 60 and 75 characters so the eye transitions smoothly from line to line.
2. Pair a distinctive serif for headlines with a crisp, readable body font and generous 1.7 line-height.
3. Give comments and interactive discussions clear visual separation from the article itself, so conversation feels invited without crowding the prose.

When design gets out of the way, ideas take center stage.`,
    'Design',
    'typography, ui, frontend, writing',
    maya.lastInsertRowid
  );

  const post3 = insertPost.run(
    'Relational Modeling for Blogs, Authors, and Threaded Feedback',
    'How foreign keys, cascade rules, and indexed queries keep your SQLite database fast and consistent as content grows.',
    `Even a compact application benefits tremendously from real relational constraints. With users, posts, and comments stored across normalized tables, SQLite enforces data integrity automatically.

Setting ON DELETE CASCADE on comments referencing posts ensures orphaned comments never linger after an author deletes an article. Indexing foreign keys like post_id and author_id keeps feed queries and comment lookups fast even as thousands of rows accumulate.

You get transactional safety, zero external database daemon overhead, and clean SQL queries that stay easy to reason about.`,
    'Database',
    'sqlite, sql, schema, fullstack',
    arjun.lastInsertRowid
  );

  const insertComment = db.prepare(`
    INSERT INTO comments (post_id, author_id, content)
    VALUES (?, ?, ?)
  `);

  insertComment.run(
    post1.lastInsertRowid,
    maya.lastInsertRowid,
    'Spot on about never trusting client-supplied author IDs. Deriving identity strictly from the verified JWT prevents so many subtle bugs.'
  );
  insertComment.run(
    post1.lastInsertRowid,
    arjun.lastInsertRowid,
    'Thanks Maya! Clear 401 vs 403 responses also make debugging frontend auth flows much faster.'
  );
  insertComment.run(
    post2.lastInsertRowid,
    arjun.lastInsertRowid,
    'Keeping line measure under 75 characters made an immediate difference in readability here.'
  );
}
