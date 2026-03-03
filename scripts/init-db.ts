import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const dbPath = process.env.SQLITE_DB_PATH || path.join(process.cwd(), 'data', 'sqlpractice.db');

function init() {
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');

  // Schema
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS problems (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      description TEXT NOT NULL,
      difficulty TEXT CHECK(difficulty IN ('easy', 'medium', 'hard')) NOT NULL,
      category TEXT NOT NULL,
      schema_setup TEXT NOT NULL,
      expected_result TEXT,
      performance_threshold_ms INTEGER NOT NULL,
      hints TEXT,
      solution_explanation TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      problem_id INTEGER NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
      sql_query TEXT NOT NULL,
      execution_time_ms INTEGER,
      is_correct INTEGER DEFAULT 0,
      error_message TEXT,
      query_plan TEXT,
      performance_score INTEGER,
      submitted_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS user_stats (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      problems_solved INTEGER DEFAULT 0,
      total_submissions INTEGER DEFAULT 0,
      average_execution_time_ms REAL,
      best_performance_score INTEGER DEFAULT 0,
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_submissions_user_id ON submissions(user_id);
    CREATE INDEX IF NOT EXISTS idx_submissions_problem_id ON submissions(problem_id);
    CREATE INDEX IF NOT EXISTS idx_problems_difficulty ON problems(difficulty);
    CREATE INDEX IF NOT EXISTS idx_problems_category ON problems(category);
  `);

  // Seed problems if empty
  const count = db.prepare('SELECT COUNT(*) as c FROM problems').get() as { c: number };
  if (count.c === 0) {
    const seed = [
      ['Optimize Slow Query on Large Table', 'optimize-slow-query-large-table', 'You have a table "orders" with many rows. Optimize: SELECT customer_id, SUM(amount) FROM orders WHERE order_date >= ? AND status = ? GROUP BY customer_id ORDER BY SUM(amount) DESC LIMIT 100. Target: under 500ms.', 'medium', 'query-optimization', 'CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY, customer_id INTEGER, order_date TEXT, amount REAL, status TEXT); INSERT INTO orders SELECT 1, 1, date("now"), 100.5, "completed" UNION SELECT 2, 2, date("now"), 200, "pending";', null, 500, '["Add index on (status, order_date)", "Consider index on customer_id"]', 'Create indexes on filter and group columns.', null],
      ['Design Index for Range Queries', 'design-index-range-queries', 'Design indexes for: WHERE price BETWEEN 100 AND 500, WHERE category = ?, ORDER BY created_at DESC.', 'easy', 'indexing', 'CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY, name TEXT, category TEXT, price REAL, created_at TEXT);', null, 100, '["Composite index (category, price)", "Index on created_at DESC"]', 'CREATE INDEX idx_cat_price ON products(category, price); CREATE INDEX idx_created ON products(created_at);', null],
      ['Optimize JOIN Performance', 'optimize-join-performance', 'Optimize: SELECT u.id, u.name, COUNT(o.id), SUM(o.amount) FROM users u LEFT JOIN orders o ON u.id = o.user_id WHERE u.created_at >= ? GROUP BY u.id HAVING COUNT(o.id) > 5. Target: under 300ms.', 'hard', 'performance', 'CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT, email TEXT, created_at TEXT); CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY, user_id INTEGER, amount REAL);', null, 300, '["Index on user_id", "Index on users(created_at)"]', 'Add indexes on join and filter columns.', null],
    ];
    const insert = db.prepare(`
      INSERT INTO problems (title, slug, description, difficulty, category, schema_setup, expected_result, performance_threshold_ms, hints, solution_explanation)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const row of seed) {
      insert.run(...row);
    }
    console.log('Seeded', seed.length, 'sample problems');
  }

  db.close();
  console.log('SQLite database initialized at', dbPath);
}

init();
