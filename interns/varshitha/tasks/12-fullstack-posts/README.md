# Task 09 — Full-stack Posts

A React + Express + PostgreSQL application with JWT authentication and associated posts, categories, tags and comments.

## Requirements
- Node.js 18+
- PostgreSQL installed and running

## 1. Create the database
Open pgAdmin Query Tool or `psql` and run:

```sql
CREATE DATABASE fullstack_posts;
```

Then run the SQL in `api/schema.sql` against the `fullstack_posts` database.

## 2. Start the API
```bash
cd api
npm install
```
Copy `.env.example` to `.env` and update `DATABASE_URL` with your PostgreSQL username/password.

```bash
npm run dev
```
API: http://localhost:3001

## 3. Start React
Open another terminal:

```bash
cd web
npm install
```
Copy `.env.example` to `.env` if needed.

```bash
npm run dev
```
React: http://localhost:5173

## PostgreSQL connection example
`postgresql://postgres:YOUR_PASSWORD@localhost:5432/fullstack_posts`

Do not commit `.env` files.

## Notes
- Register two accounts to test ownership.
- The first registered user can create categories and tags through the API's seed data; the SQL file inserts starter categories and tags.
- API responses include nested author, category, tags and comments.
- The API enforces post and comment ownership. Hiding buttons in React is only a convenience; server-side checks are authoritative.
