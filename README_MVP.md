# SQL Practice Platform – MVP (Full Working)

This MVP runs **with no external database**. It uses **SQLite** (file-based) so everything works after install.

## Quick start (3 steps)

```bash
# 1. Install dependencies
npm install

# 2. Initialize the database (creates data/sqlpractice.db + seeds sample problems)
npm run db:init

# 3. Start the app
npm run dev
```

Then open **http://localhost:3000**

## What works

- **Home** – Landing page
- **Register / Login** – Create account and sign in
- **Problems** – List and filter problems (3 sample problems included)
- **Solve a problem** – Open a problem, write SQL in the editor, click “Run Query”
- **Leaderboard** – Rankings (after you submit solutions)
- **Admin** – When logged in: create, edit, delete problems

## Tech (MVP)

- **Database**: SQLite (`data/sqlpractice.db`)
- **No Docker or Oracle required**
- **SQL**: Runs in SQLite (syntax is SQLite, not Oracle)

## Reset database

To start with a fresh DB and seed data:

```bash
rm -rf data/
npm run db:init
```

Then run the app again with `npm run dev`.
