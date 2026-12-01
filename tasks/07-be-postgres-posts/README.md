# Task 07 — PostgreSQL with Linked Tables

**Track:** Full-stack (Backend)  
**Goal:** Build an Express REST API backed by **PostgreSQL** using **two related tables** (`categories` + `posts`) and return **JOIN** data as nested JSON.

**Branch:** `intern/<your-name>/task-07-be-postgres-posts`  
**Folder:** `interns/<your-name>/tasks/07-be-postgres-posts/`

**Assumed skills:** Node.js, Express, basic HTTP (status codes, JSON). This task is self-contained.

---

## Learn

- Install and run PostgreSQL locally (or via Docker)
- Design a schema with a **foreign key** (1:N)
- Connect with `pg` Pool + `DATABASE_URL` in `.env`
- Write **parameterized** SQL (`$1`, `$2`) — never concatenate user input
- Use **JOIN** so list/detail responses include nested `category`
- Seed related tables and keep data after server restart
- CORS, status codes, health check that hits the DB

---

## Schema (required)

```sql
CREATE TABLE categories (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE posts (
  id SERIAL PRIMARY KEY,
  category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

- `ON DELETE RESTRICT` — cannot delete a category that still has posts
- Seed at least **3 categories** and **5 posts**

---

## Build

```bash
npm init -y
npm install express cors pg dotenv
npm install --save-dev nodemon
```

### Suggested structure

```
07-be-postgres-posts/
├── package.json
├── .gitignore              ← node_modules/, .env
├── .env.example            ← DATABASE_URL=...
├── schema.sql
├── seed.sql                ← or src/seed.js
└── src/
    ├── server.js
    ├── db.js               ← pg Pool
    └── routes/
        ├── posts.js
        └── categories.js
```

### Environment

`.env.example`:

```
PORT=3001
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/posts_db
```

Never commit real `.env` secrets.

### Optional Docker (Postgres only)

```bash
docker run --name posts-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=posts_db -p 5432:5432 -d postgres:16
```

---

## API contract

Base URL: `http://localhost:3001`

| Method | Path | Notes |
|--------|------|--------|
| `GET` | `/health` | `{ "ok": true }` after `SELECT 1` |
| `GET` | `/categories` | List all categories |
| `GET` | `/categories/:id/posts` | Posts in that category (with nested category) |
| `GET` | `/posts` | All posts; optional `?categoryId=` |
| `GET` | `/posts/:id` | One post + nested category |
| `POST` | `/posts` | Body: `{ "title", "body", "categoryId" }` → `201` |
| `PUT` | `/posts/:id` | Update title/body/categoryId |
| `DELETE` | `/posts/:id` | `204` or `404` |

**Nested response shape (list + detail):**

```json
{
  "id": 1,
  "title": "Hello Postgres",
  "body": "...",
  "createdAt": "2026-11-02T10:00:00.000Z",
  "category": { "id": 2, "name": "News" }
}
```

**Validation:**
- Missing/empty `title`, `body`, or `categoryId` → `400`
- Unknown `categoryId` → `400` (or `404` — pick one and document it)
- Unknown post id → `404`

Use SQL `JOIN categories ON posts.category_id = categories.id` for list/detail.

---

## Checklist (before PR)

- [ ] `schema.sql` creates both tables with FK + `ON DELETE RESTRICT`
- [ ] Seed loads categories and posts
- [ ] `GET /posts` returns nested `category`
- [ ] `GET /posts?categoryId=` filters correctly
- [ ] `GET /categories/:id/posts` works
- [ ] Invalid `categoryId` on create is rejected
- [ ] `GET /health` runs a DB query
- [ ] Data survives server restart
- [ ] `.env` is gitignored; `.env.example` is committed
- [ ] `node_modules/` not committed
- [ ] Only my folder was changed

---

## Stretch (optional)

- Soft-delete posts (`deleted_at`)
- `POST /categories` to create categories via API
- Pagination on `GET /posts`

---

## Submit

- **Folder:** `interns/<your-name>/tasks/07-be-postgres-posts/`
- **Include:** source, `schema.sql`, seed, `package.json`, `.env.example`, `.gitignore`
- **Daily log:** paste curl for list + create; note how you created the DB
- **PR:** into `master` → review → merge after approval

---

## Reference

- [node-postgres (`pg`)](https://node-postgres.com/)
- [PostgreSQL docs](https://www.postgresql.org/docs/current/)
- [Full Stack Open — relational databases](https://fullstackopen.com/en/part13)
- Example schema: [`interns/_example/tasks/07-be-postgres-posts/schema.sql`](../../interns/_example/tasks/07-be-postgres-posts/schema.sql)

**Next in this track:** [Task 08 — Nested associations + auth](../08-be-api-logic/)
