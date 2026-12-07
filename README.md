# Inkwell — Blog Platform with Comments

A full-stack blogging platform built with **React (Vite)**, **Node.js / Express**, **SQLite (`node:sqlite`)**, and **JWT authentication**.

## Key Features

- **User Registration, Login & Authentication**
  - Password hashing with `bcryptjs` and stateless JWT sessions (`7d` expiry)
  - Persistent sign-in state and protected API routes
  - Pre-seeded demo accounts (`arjun@inkwell.dev` / `demo1234` and `maya@inkwell.dev` / `demo1234`)
- **Blog Post Management (CRUD)**
  - Create, read, edit, and delete blog posts with categories, tags, excerpts, reading-time estimates, and live preview
  - Server-side ownership checks (`403` if another user attempts to edit/delete)
  - Search by title, content, tag, or author, plus category filtering and a "My Posts" view
- **Interactive Comment Section**
  - View comments per article with author badges and relative timestamps
  - Authenticated users can post, edit their own comments, and delete comments (allowed for comment authors or the post author)
- **RESTful API & Relational SQLite Database**
  - `users`, `posts`, and `comments` tables with foreign keys and `ON DELETE CASCADE`

## Project Structure

```text
TASK 04/
├── package.json
├── server/
│   ├── src/
│   │   ├── app.js
│   │   ├── index.js
│   │   ├── db/database.js
│   │   ├── middleware/auth.js
│   │   └── routes/
│   │       ├── auth.js
│   │       ├── posts.js
│   │       └── comments.js
│   └── tests/api.test.js
└── client/
    ├── index.html
    ├── vite.config.js
    └── src/
        ├── api/client.js
        ├── context/AuthContext.jsx
        ├── utils/format.js
        └── components/
```

## REST API Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server & database health check |
| `POST` | `/api/auth/register` | Public | Register a new user |
| `POST` | `/api/auth/login` | Public | Authenticate with email/username & password |
| `GET` | `/api/auth/me` | Bearer JWT | Get current authenticated user |
| `GET` | `/api/posts` | Public | List posts (`?q=`, `?category=`, `?authorId=`) |
| `GET` | `/api/posts/:id` | Public | Get single post and its comments |
| `POST` | `/api/posts` | Bearer JWT | Create a new blog post |
| `PUT` | `/api/posts/:id` | Bearer JWT | Update own blog post |
| `DELETE` | `/api/posts/:id` | Bearer JWT | Delete own blog post |
| `GET` | `/api/posts/:id/comments` | Public | List comments for a post |
| `POST` | `/api/posts/:id/comments` | Bearer JWT | Add a comment to a post |
| `PUT` | `/api/comments/:id` | Bearer JWT | Edit own comment |
| `DELETE` | `/api/comments/:id` | Bearer JWT | Delete own comment (or any comment on own post) |

## Running Locally

1. **Install dependencies** (already installed if running from this workspace):
   ```bash
   npm run install:all
   ```
2. **Run API tests**:
   ```bash
   npm test
   ```
3. **Build frontend & start full-stack server** (serves both API and React UI at `http://localhost:5000`):
   ```bash
   npm run build
   npm start
   ```
4. **Or run in development mode** (two terminals: API on `:5000`, Vite HMR on `:5173`):
   ```bash
   npm run dev:server
   npm run dev:client
   ```
