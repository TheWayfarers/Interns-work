# Task 08 — Nested Associations, Auth & API Logic

## Setup
1. Create a PostgreSQL database named `posts_app`.
2. Run `schema.sql` against that database, then run `seed.sql`.
3. Copy `.env.example` to `.env` and replace `YOUR_POSTGRES_PASSWORD` with your PostgreSQL password. Set a long random `JWT_SECRET`.
4. Run `npm install` and `npm run dev`.
5. Open `http://localhost:3001/` and `http://localhost:3001/health`.

## API routes
- POST `/auth/register`, POST `/auth/login`
- GET `/categories`, GET `/categories/:id/posts`, GET `/tags`
- GET `/posts?page=1&limit=10&q=react&categoryId=1`
- GET `/posts/:id`
- POST `/posts`, PUT `/posts/:id`, DELETE `/posts/:id`
- POST `/posts/:id/comments`, DELETE `/comments/:id`
- POST `/posts/:id/tags`, DELETE `/posts/:id/tags/:tagId`

Protected routes require `Authorization: Bearer YOUR_TOKEN`.

Register at least two users, then create at least four posts (with tagIds) and several comments to satisfy the seed-data requirement. `seed.sql` inserts the three categories and three tags; users are created through register so passwords are securely hashed.
