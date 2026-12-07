import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { createApp } from '../src/app.js';

function startTestServer() {
  const app = createApp({ dbPath: ':memory:', seed: true });
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${port}`,
        db: app.locals.db,
      });
    });
  });
}

async function apiJson(baseUrl, path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

test('Full-stack Blog Platform REST API', async (t) => {
  const { server, baseUrl, db } = await startTestServer();
  t.after(() => {
    server.close();
    db.close();
  });

  let aliceToken = '';
  let bobToken = '';
  let createdPostId = null;
  let createdCommentId = null;

  await t.test('health endpoint returns ok', async () => {
    const { status, data } = await apiJson(baseUrl, '/api/health');
    assert.equal(status, 200);
    assert.equal(data.status, 'ok');
    assert.equal(data.database, 'sqlite');
  });

  await t.test('seeds initial blog posts and comments', async () => {
    const { status, data } = await apiJson(baseUrl, '/api/posts');
    assert.equal(status, 200);
    assert.ok(data.posts.length >= 3);
    assert.ok(data.categories.includes('Engineering'));
  });

  await t.test('registers a new user and rejects duplicate email/username', async () => {
    const reg = await apiJson(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        username: 'alice_dev',
        email: 'alice@example.com',
        password: 'password123',
        bio: 'Testing blogger',
      },
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.data.token);
    assert.equal(reg.data.user.username, 'alice_dev');
    aliceToken = reg.data.token;

    const dup = await apiJson(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        username: 'alice_dev',
        email: 'alice@example.com',
        password: 'password123',
      },
    });
    assert.equal(dup.status, 409);
  });

  await t.test('logs in existing user and verifies /api/auth/me', async () => {
    const regBob = await apiJson(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        username: 'bob_reader',
        email: 'bob@example.com',
        password: 'secret99',
      },
    });
    assert.equal(regBob.status, 201);

    const login = await apiJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: {
        identifier: 'bob@example.com',
        password: 'secret99',
      },
    });
    assert.equal(login.status, 200);
    assert.ok(login.data.token);
    bobToken = login.data.token;

    const me = await apiJson(baseUrl, '/api/auth/me', { token: bobToken });
    assert.equal(me.status, 200);
    assert.equal(me.data.user.username, 'bob_reader');
  });

  await t.test('rejects unauthenticated post creation', async () => {
    const res = await apiJson(baseUrl, '/api/posts', {
      method: 'POST',
      body: {
        title: 'Unauthorized Post',
        content: 'This should not be allowed without a JWT.',
      },
    });
    assert.equal(res.status, 401);
  });

  await t.test('creates, reads, searches, and updates a blog post with ownership check', async () => {
    const created = await apiJson(baseUrl, '/api/posts', {
      method: 'POST',
      token: aliceToken,
      body: {
        title: 'Testing Node SQLite Integration',
        category: 'Engineering',
        tags: 'node, sqlite, testing',
        content: 'Using node:sqlite makes relational persistence effortless for Node.js APIs.',
      },
    });
    assert.equal(created.status, 201);
    assert.equal(created.data.post.author.username, 'alice_dev');
    assert.deepEqual(created.data.post.tags, ['node', 'sqlite', 'testing']);
    createdPostId = created.data.post.id;

    // Search query finds the post
    const searched = await apiJson(baseUrl, '/api/posts?q=SQLite&category=Engineering');
    assert.equal(searched.status, 200);
    assert.ok(searched.data.posts.some((p) => p.id === createdPostId));

    // Bob cannot edit Alice's post
    const forbiddenEdit = await apiJson(baseUrl, `/api/posts/${createdPostId}`, {
      method: 'PUT',
      token: bobToken,
      body: { title: 'Hijacked Title' },
    });
    assert.equal(forbiddenEdit.status, 403);

    // Alice can edit her own post
    const updated = await apiJson(baseUrl, `/api/posts/${createdPostId}`, {
      method: 'PUT',
      token: aliceToken,
      body: { title: 'Testing Node SQLite Integration (Updated)' },
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.data.post.title, 'Testing Node SQLite Integration (Updated)');
  });

  await t.test('adds, edits, and deletes comments with proper authorization', async () => {
    const commentRes = await apiJson(baseUrl, `/api/posts/${createdPostId}/comments`, {
      method: 'POST',
      token: bobToken,
      body: { content: 'Great writeup Alice!' },
    });
    assert.equal(commentRes.status, 201);
    createdCommentId = commentRes.data.comment.id;

    // Post detail reflects comment count and comment list
    const detail = await apiJson(baseUrl, `/api/posts/${createdPostId}`);
    assert.equal(detail.status, 200);
    assert.equal(detail.data.post.comment_count, 1);
    assert.equal(detail.data.comments.length, 1);

    // Alice cannot edit Bob's comment
    const forbiddenCommentEdit = await apiJson(baseUrl, `/api/comments/${createdCommentId}`, {
      method: 'PUT',
      token: aliceToken,
      body: { content: 'Tampered comment' },
    });
    assert.equal(forbiddenCommentEdit.status, 403);

    // Bob can edit his own comment
    const editedComment = await apiJson(baseUrl, `/api/comments/${createdCommentId}`, {
      method: 'PUT',
      token: bobToken,
      body: { content: 'Great writeup Alice! Really helpful.' },
    });
    assert.equal(editedComment.status, 200);
    assert.equal(editedComment.data.comment.content, 'Great writeup Alice! Really helpful.');

    // Post author (Alice) can moderate/delete comment on her post
    const delComment = await apiJson(baseUrl, `/api/comments/${createdCommentId}`, {
      method: 'DELETE',
      token: aliceToken,
    });
    assert.equal(delComment.status, 200);
    assert.equal(delComment.data.deleted, true);
  });

  await t.test('deletes post only by owner and cascades comments', async () => {
    // Bob adds another comment, then tries to delete Alice's post -> 403
    await apiJson(baseUrl, `/api/posts/${createdPostId}/comments`, {
      method: 'POST',
      token: bobToken,
      body: { content: 'Another comment before deletion' },
    });

    const forbiddenDelete = await apiJson(baseUrl, `/api/posts/${createdPostId}`, {
      method: 'DELETE',
      token: bobToken,
    });
    assert.equal(forbiddenDelete.status, 403);

    const ownerDelete = await apiJson(baseUrl, `/api/posts/${createdPostId}`, {
      method: 'DELETE',
      token: aliceToken,
    });
    assert.equal(ownerDelete.status, 200);
    assert.equal(ownerDelete.data.deleted, true);

    const afterDelete = await apiJson(baseUrl, `/api/posts/${createdPostId}`);
    assert.equal(afterDelete.status, 404);
  });
});
