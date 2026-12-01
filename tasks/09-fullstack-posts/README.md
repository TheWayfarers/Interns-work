# Task 09 — Full-stack Posts (Nested UI + E2E)

**Track:** Full-stack  
**Goal:** Ship one runnable product — **React frontend** + **API with associations** + **PostgreSQL** — and prove real flows with a written test plan.

**Branch:** `intern/<your-name>/task-09-fullstack-posts`  
**Folder:** `interns/<your-name>/tasks/09-fullstack-posts/`

Finish [Task 08](../08-be-api-logic/) in this track first (API with users, posts, comments, tags, JWT).

You may keep the API in `08-be-api-logic` and put **only the React app** here, **or** include a `api/` and `web/` folder in this task. Document how to run both in your README.

---

## Learn

- Wiring a React app to a real authenticated API
- Storing and sending JWT (`Authorization: Bearer …`)
- Rendering **nested / associated** data (author, category, tags, comments)
- Forms for create/edit with related fields (category select, tags)
- End-to-end testing of a small web product

---

## Build

### Frontend (required)

Vite + React:

```bash
npm create vite@latest web -- --template react
cd web && npm install
```

**Suggested FE structure:**

```
09-fullstack-posts/
├── README.md                 ← how to run API + FE + Postgres
├── TEST.md                   ← completed E2E checklist
└── web/
    ├── package.json
    ├── .env.example          ← VITE_API_URL=http://localhost:3001
    └── src/
        ├── api/              ← fetch helpers + auth header
        ├── components/
        ├── pages/            ← Login, Register, PostList, PostDetail, PostForm
        └── App.jsx
```

### FE must have

- **Auth:** register, login, logout; store JWT (e.g. `localStorage`); attach token on protected requests
- **Posts list:** title, author name, category name, tag chips, comments count
- **Filters:** search text + category dropdown
- **Pagination:** page controls
- **Post detail:** full nested payload (category, tags, comments with authors)
- **Create / edit post:** pick category, attach one or more tags
- **Comments:** add comment on detail; delete **own** comment only
- **Ownership UI:** edit/delete post only for the logged-in author
- **States:** loading, error, empty
- **Config:** `VITE_API_URL` (default `http://localhost:3001`)

### Ports

| Service | Port |
|---------|------|
| API | `3001` |
| React (Vite) | `5173` |
| Postgres | `5432` |

---

## TEST.md (required)

Copy this checklist into `TEST.md`, run every item, and tick it off:

```markdown
# E2E test — Full-stack Posts

Date:
Tester:

- [ ] 1. Register two users (A and B); login as user A
- [ ] 2. Create/use a category; create a post with that category + 2 tags
- [ ] 3. Post detail shows author, category, and tags
- [ ] 4. Login as user B; add a comment; user A sees it nested on detail
- [ ] 5. User B cannot delete user A’s post (UI hidden and/or API 403)
- [ ] 6. User A can delete own comment; cannot delete user B’s comment
- [ ] 7. Filter by category and search by title both work
- [ ] 8. Restart API + Postgres; associations (category, tags, comments) still intact

Notes / screenshots:
```

---

## Checklist (before PR)

- [ ] FE runs with `npm run dev` against the API
- [ ] Auth flow works (register → login → logout)
- [ ] List shows association fields (author, category, tags, comments count)
- [ ] Detail shows nested comments
- [ ] Create/edit supports category + tags
- [ ] Ownership rules reflected in UI
- [ ] `TEST.md` completed with all boxes checked
- [ ] `.env` not committed; `.env.example` present
- [ ] `node_modules/` not committed
- [ ] Only my folder was changed

---

## Stretch (optional)

- Toast notifications for success/error
- Optimistic comment insert
- React Router for `/`, `/posts/:id`, `/login`
- Deploy API + FE (optional; not required)

---

## Submit

- **Folder:** `interns/<your-name>/tasks/09-fullstack-posts/`
- **Include:** FE source, run instructions, completed `TEST.md`, `.env.example`, `.gitignore`
- **Daily log:** short summary of E2E results + screenshots (list + detail with comments)
- **PR:** into `master` → review → merge after approval

---

## Reference

- [React docs](https://react.dev/learn)
- [Vite guide](https://vite.dev/guide/)
- API contract: [Task 08](../08-be-api-logic/)

**Previous in this track:** [Task 08](../08-be-api-logic/)
