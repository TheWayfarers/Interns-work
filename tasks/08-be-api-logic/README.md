# Task 08 — Nested Associations, Auth & API Logic

**Track:** Full-stack (Backend)  
**Goal:** Build a multi-table Postgres API with **nested associations** (users, categories, posts, comments, tags), **JWT auth**, validation, ownership rules, and nested JSON responses.

**Branch:** `intern/<your-name>/task-08-be-api-logic`  
**Folder:** `interns/<your-name>/tasks/08-be-api-logic/`

Finish [Task 07](../07-be-postgres-posts/) in this track first (Postgres + FK basics).

**Assumed skills:** Express, parameterized SQL, foreign keys.

---

## Learn

- Multi-level table design and associations
- One-to-many and **many-to-many** (link table)
- Nested reads (`JOIN` / multiple queries → nested JSON)
- Nested writes (comments under a post; tags on a post)
- `bcrypt` password hashing + **JWT** auth
- Middleware: validation, auth guard, central error handler
- Ownership checks (403 when not the author)
- Pagination and search

---

## Schema (required)

```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE categories (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE posts (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE comments (
  id SERIAL PRIMARY KEY,
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE tags (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE post_tags (
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, tag_id)
);
```

**Associations:**

| Link | Type |
|------|------|
| User → Posts | one-to-many |
| Category → Posts | one-to-many |
| Post → Comments | one-to-many (nested) |
| User → Comments | one-to-many |
| Posts ↔ Tags | many-to-many via `post_tags` |

Seed: at least 2 users (via register or seed with hashed passwords), 3 categories, 2 tags, 4+ posts with tags, a few comments.

---

## Build

```bash
npm install express cors pg dotenv bcrypt jsonwebtoken
npm install --save-dev nodemon
```

### Suggested structure

```
08-be-api-logic/
├── package.json
├── .gitignore
├── .env.example
├── schema.sql
├── seed.sql
└── src/
    ├── server.js
    ├── db.js
    ├── middleware/
    │   ├── auth.js
    │   ├── validate.js
    │   └── errorHandler.js
    └── routes/
        ├── auth.js
        ├── posts.js
        ├── categories.js
        ├── comments.js
        └── tags.js
```

`.env.example`:

```
PORT=3001
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/posts_app
JWT_SECRET=change-me-to-a-long-random-string
```

---

## API contract

Base URL: `http://localhost:3001`

### Auth

| Method | Path | Body | Response |
|--------|------|------|----------|
| `POST` | `/auth/register` | `{ name, email, password }` | `201` + `{ user, token }` |
| `POST` | `/auth/login` | `{ email, password }` | `200` + `{ user, token }` |

- Hash passwords with bcrypt; never return `password_hash`
- Send token as `Authorization: Bearer <token>` on protected routes

### Categories & tags

| Method | Path | Auth |
|--------|------|------|
| `GET` | `/categories` | no |
| `GET` | `/categories/:id/posts` | no |
| `GET` | `/tags` | no |

### Posts

| Method | Path | Auth | Notes |
|--------|------|------|--------|
| `GET` | `/posts` | no | `?page=&limit=&q=&categoryId=` |
| `GET` | `/posts/:id` | no | **Full nested** payload |
| `POST` | `/posts` | yes | `{ title, body, categoryId, tagIds?: number[] }` |
| `PUT` | `/posts/:id` | yes | Owner only |
| `DELETE` | `/posts/:id` | yes | Owner only |

Duplicate `title` for the same user → `409`.

### Nested comments & tags

| Method | Path | Auth |
|--------|------|------|
| `POST` | `/posts/:id/comments` | yes | Body `{ body }` |
| `DELETE` | `/comments/:id` | yes | Comment author only |
| `POST` | `/posts/:id/tags` | yes | Body `{ tagId }` or `{ tagIds }` — post owner |
| `DELETE` | `/posts/:id/tags/:tagId` | yes | Post owner |

### Nested detail shape (`GET /posts/:id`)

```json
{
  "id": 1,
  "title": "...",
  "body": "...",
  "createdAt": "...",
  "updatedAt": "...",
  "author": { "id": 1, "name": "Alex", "email": "alex@email.com" },
  "category": { "id": 2, "name": "News" },
  "tags": [{ "id": 1, "name": "postgres" }],
  "comments": [
    {
      "id": 10,
      "body": "Nice post",
      "createdAt": "...",
      "author": { "id": 2, "name": "Sam" }
    }
  ],
  "commentsCount": 1
}
```

List items may return a lighter shape (author name, category, tags, `commentsCount`) without full comment bodies.

### Required middleware behavior

- Validation: required fields, email format, min password length, non-empty title/body
- Auth guard: missing/invalid token → `401`
- Ownership failure → `403`
- Central error handler (no raw stack traces to clients in production mode)

---

## Checklist (before PR)

- [ ] Full schema with FKs and `post_tags` composite PK
- [ ] Register + login return JWT
- [ ] Create/update/delete post requires auth + ownership
- [ ] `GET /posts/:id` returns author, category, tags, nested comments
- [ ] Create comment under a post; delete own comment only
- [ ] Attach/remove tags via link table
- [ ] Pagination + search + category filter on list
- [ ] Duplicate title per user → `409`
- [ ] No `password_hash` in any response
- [ ] `.env` gitignored; `.env.example` committed
- [ ] Only my folder was changed

---

## Stretch (optional)

- Soft-delete comments
- `GET /users/:id/posts`
- Rate-limit login attempts
- Transactions when setting tags (delete + insert in one transaction)

---

## Submit

- **Folder:** `interns/<your-name>/tasks/08-be-api-logic/`
- **Include:** source, schema, seed, `package.json`, `.env.example`, `.gitignore`
- **Daily log:** curl examples for register, create post with tags, add comment, nested GET
- **PR:** into `master` → review → merge after approval

---

## Reference

- [JWT introduction](https://jwt.io/introduction)
- [bcrypt](https://www.npmjs.com/package/bcrypt)
- [PostgreSQL JOIN](https://www.postgresql.org/docs/current/tutorial-join.html)
- Example schema ideas: [`interns/_example/tasks/07-be-postgres-posts/schema.sql`](../../interns/_example/tasks/07-be-postgres-posts/schema.sql)

**Previous:** [Task 07](../07-be-postgres-posts/) · **Next:** [Task 09 — Full-stack](../09-fullstack-posts/)
