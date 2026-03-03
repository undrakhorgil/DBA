import initSqlJs from 'sql.js';
import path from 'path';
import fs from 'fs';

type Database = import('sql.js').Database;

const dbPath = process.env.SQLITE_DB_PATH || path.join(process.cwd(), 'data', 'sqlpractice.db');
let db: Database | null = null;
let initPromise: Promise<Database> | null = null;

function persistDb() {
  if (!db) return;
  try {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const data = db.export();
    fs.writeFileSync(dbPath, Buffer.from(data));
  } catch (e) {
    console.warn('Failed to persist database:', e);
  }
}

async function initDb(): Promise<Database> {
  if (db) return db;
  if (initPromise) return initPromise;
  initPromise = (async () => {
    const SQL = await initSqlJs();
    let database: Database;
    const dir = path.dirname(dbPath);
    if (fs.existsSync(dbPath)) {
      try {
        const buf = fs.readFileSync(dbPath);
        database = new SQL.Database(new Uint8Array(buf));
        const ensuredDbType = ensureProblemDbTypeColumn(database);
        const ensuredPlanReq = ensureProblemPlanRequirementsColumn(database);
        const ensuredUserCols = ensureUserOracleColumns(database);
        const ensuredGuest = ensureGuestUser(database);
        const inserted = ensureNewProblemsExist(database);
        db = database;
        if (ensuredDbType || ensuredPlanReq || ensuredUserCols || ensuredGuest || inserted) persistDb();
      } catch {
        database = new SQL.Database();
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        runSchemaIfEmpty(database);
        ensureProblemDbTypeColumn(database);
        ensureProblemPlanRequirementsColumn(database);
        ensureUserOracleColumns(database);
        ensureGuestUser(database);
        db = database;
      }
    } else {
      database = new SQL.Database();
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      runSchemaIfEmpty(database);
      ensureProblemDbTypeColumn(database);
      ensureProblemPlanRequirementsColumn(database);
      ensureUserOracleColumns(database);
      ensureGuestUser(database);
      db = database;
    }
    return db!;
  })();
  return initPromise;
}

function getDbSync(): Database {
  if (!db) throw new Error('Database not initialized. Call initDb() first.');
  return db;
}

export async function ensureDb(): Promise<Database> {
  return initDb();
}

export interface QueryResult {
  rows?: any[];
  rowCount?: number;
  metaData?: any[];
}

const NEW_PROBLEM_EMPLOYEES = [
  'Improve performance: SELECT * FROM hr.employees WHERE city=\'Chicago\'',
  'improve-performance-employees-city',
  'The query SELECT * FROM hr.employees WHERE city=\'Chicago\' is slow. In this workspace the table is named "employees" (no schema). There is initially no index on city.\n\nYour task: improve performance so the query meets the threshold. You may run multiple statements (e.g. create an index, then run the SELECT). Check the SQL Execution Plan tab to see that the query uses an index (SEARCH) instead of a full table scan (SCAN).',
  'easy',
  'indexing',
  'oracle',
  '{"required_keywords":["INDEX"]}',
  'CREATE TABLE IF NOT EXISTS employees (id INTEGER PRIMARY KEY, name TEXT, city TEXT, department TEXT);\nWITH RECURSIVE cte(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM cte WHERE n<500) INSERT OR IGNORE INTO employees SELECT n, \'name\'||n, CASE WHEN n%10=0 THEN \'Chicago\' ELSE \'Other\' END, \'dept\' FROM cte;',
  null,
  50,
  '["Add an index on the city column","Use CREATE INDEX ... ON employees(city)"]',
  'Create an index on city so the predicate WHERE city=\'Chicago\' can use a SEARCH instead of a full table SCAN:\nCREATE INDEX idx_employees_city ON employees(city);\nThen run: SELECT * FROM employees WHERE city=\'Chicago\';',
  null,
];

function ensureProblemDbTypeColumn(database: Database): boolean {
  try {
    const info = database.exec("PRAGMA table_info('problems')");
    const columns = info?.[0]?.values?.map((row: any[]) => row[1]) || [];
    if (columns.includes('db_type')) return false;
    database.run("ALTER TABLE problems ADD COLUMN db_type TEXT DEFAULT 'oracle'");
    database.run("UPDATE problems SET db_type = 'oracle' WHERE db_type IS NULL");
    return true;
  } catch {
    return false;
  }
}

function ensureProblemPlanRequirementsColumn(database: Database): boolean {
  try {
    const info = database.exec("PRAGMA table_info('problems')");
    const columns = info?.[0]?.values?.map((row: any[]) => row[1]) || [];
    if (columns.includes('plan_requirements')) return false;
    database.run("ALTER TABLE problems ADD COLUMN plan_requirements TEXT");
    return true;
  } catch {
    return false;
  }
}

function ensureUserOracleColumns(database: Database): boolean {
  try {
    const info = database.exec("PRAGMA table_info('users')");
    const columns = info?.[0]?.values?.map((row: any[]) => row[1]) || [];
    let changed = false;
    if (!columns.includes('oracle_username')) {
      database.run("ALTER TABLE users ADD COLUMN oracle_username TEXT");
      changed = true;
    }
    if (!columns.includes('oracle_password_enc')) {
      database.run("ALTER TABLE users ADD COLUMN oracle_password_enc TEXT");
      changed = true;
    }
    return changed;
  } catch {
    return false;
  }
}

function ensureGuestUser(database: Database): boolean {
  try {
    const r = database.exec("SELECT id FROM users WHERE username = 'guest' LIMIT 1");
    if (r.length > 0 && r[0].values.length > 0) return false;
    database.run(
      "INSERT INTO users (username, email, password_hash, full_name) VALUES ('guest','guest@example.com','guest','Guest User')"
    );
    return true;
  } catch {
    return false;
  }
}

function ensureNewProblemsExist(database: Database): boolean {
  try {
    const r = database.exec("SELECT 1 FROM problems WHERE slug = 'improve-performance-employees-city' LIMIT 1");
    if (r.length > 0 && r[0].values.length > 0) return false;
    database.run(
      'INSERT INTO problems (title, slug, description, difficulty, category, db_type, plan_requirements, schema_setup, expected_result, performance_threshold_ms, hints, solution_explanation) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
      NEW_PROBLEM_EMPLOYEES as any
    );
    return true;
  } catch {
    return false;
  }
}

function runSchemaIfEmpty(database: Database) {
  let hasProblems = false;
  try {
    const r = database.exec("SELECT COUNT(*) as c FROM sqlite_master WHERE type='table' AND name='problems'");
    hasProblems = r.length > 0 && r[0].values.length > 0 && (r[0].values[0][0] as number) > 0;
  } catch {}
  if (!hasProblems) {
    database.run(`
      CREATE TABLE users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        full_name TEXT,
        oracle_username TEXT,
        oracle_password_enc TEXT,
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now'))
      );
    `);
    database.run(`
      CREATE TABLE problems (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        slug TEXT UNIQUE NOT NULL,
        description TEXT NOT NULL,
        difficulty TEXT CHECK(difficulty IN ('easy', 'medium', 'hard')) NOT NULL,
        category TEXT NOT NULL,
        db_type TEXT DEFAULT 'oracle',
        plan_requirements TEXT,
        schema_setup TEXT NOT NULL,
        expected_result TEXT,
        performance_threshold_ms INTEGER NOT NULL,
        hints TEXT,
        solution_explanation TEXT,
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now'))
      );
    `);
    database.run(`
      CREATE TABLE submissions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id),
        problem_id INTEGER NOT NULL REFERENCES problems(id),
        sql_query TEXT NOT NULL,
        execution_time_ms INTEGER,
        is_correct INTEGER DEFAULT 0,
        error_message TEXT,
        query_plan TEXT,
        performance_score INTEGER,
        submitted_at TEXT DEFAULT (datetime('now'))
      );
    `);
    database.run(`
      CREATE TABLE user_stats (
        user_id INTEGER PRIMARY KEY REFERENCES users(id),
        problems_solved INTEGER DEFAULT 0,
        total_submissions INTEGER DEFAULT 0,
        average_execution_time_ms REAL,
        best_performance_score INTEGER DEFAULT 0,
        updated_at TEXT DEFAULT (datetime('now'))
      );
    `);
    const seed = [
      ['Optimize Slow Query on Large Table', 'optimize-slow-query-large-table', 'You have a table "orders". Optimize: SELECT customer_id, SUM(amount) FROM orders WHERE order_date >= ? AND status = ? GROUP BY customer_id ORDER BY SUM(amount) DESC LIMIT 100. Target: under 500ms.', 'medium', 'query-optimization', 'oracle', '{"required_keywords":["INDEX"]}', 'CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY, customer_id INTEGER, order_date TEXT, amount REAL, status TEXT); INSERT INTO orders SELECT 1, 1, date("now"), 100.5, "completed" UNION SELECT 2, 2, date("now"), 200, "pending";', null, 500, '["Add index on (status, order_date)","Consider index on customer_id"]', 'Create indexes on filter and group columns.', null],
      ['Design Index for Range Queries', 'design-index-range-queries', 'Design indexes for: WHERE price BETWEEN 100 AND 500, WHERE category = ?, ORDER BY created_at DESC.', 'easy', 'indexing', 'oracle', null, 'CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY, name TEXT, category TEXT, price REAL, created_at TEXT);', null, 100, '["Composite index (category, price)","Index on created_at DESC"]', 'CREATE INDEX idx_cat_price ON products(category, price);', null],
      ['Optimize JOIN Performance', 'optimize-join-performance', 'Optimize: SELECT u.id, u.name, COUNT(o.id), SUM(o.amount) FROM users u LEFT JOIN orders o ON u.id = o.user_id WHERE u.created_at >= ? GROUP BY u.id HAVING COUNT(o.id) > 5. Target: under 300ms.', 'hard', 'performance', 'oracle', null, 'CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT, email TEXT, created_at TEXT); CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY, user_id INTEGER, amount REAL);', null, 300, '["Index on user_id","Index on users(created_at)"]', 'Add indexes on join and filter columns.', null],
      ['Improve performance: SELECT * FROM hr.employees WHERE city=\'Chicago\'', 'improve-performance-employees-city', 'The query SELECT * FROM hr.employees WHERE city=\'Chicago\' is slow. In this workspace the table is named "employees" (no schema). There is initially no index on city.\n\nYour task: improve performance so the query meets the threshold. You may run multiple statements (e.g. create an index, then run the SELECT). Check the SQL Execution Plan tab to see that the query uses an index (SEARCH) instead of a full table scan (SCAN).', 'easy', 'indexing', 'oracle', '{"required_keywords":["INDEX"]}', 'CREATE TABLE IF NOT EXISTS employees (id INTEGER PRIMARY KEY, name TEXT, city TEXT, department TEXT);\nWITH RECURSIVE cte(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM cte WHERE n<500) INSERT OR IGNORE INTO employees SELECT n, \'name\'||n, CASE WHEN n%10=0 THEN \'Chicago\' ELSE \'Other\' END, \'dept\' FROM cte;', null, 50, '["Add an index on the city column","Use CREATE INDEX ... ON employees(city)"]', 'Create an index on city so the predicate WHERE city=\'Chicago\' can use a SEARCH instead of a full table SCAN:\nCREATE INDEX idx_employees_city ON employees(city);\nThen run: SELECT * FROM employees WHERE city=\'Chicago\';', null],
    ];
    for (const row of seed) {
      database.run(
        'INSERT INTO problems (title, slug, description, difficulty, category, db_type, plan_requirements, schema_setup, expected_result, performance_threshold_ms, hints, solution_explanation) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
        row as any
      );
    }
  }
}

export const query = async (text: string, params: any[] = []): Promise<QueryResult> => {
  await initDb();
  const database = getDbSync();
  const sql = text.replace(/\$(\d+)/g, '?').replace(/:(\d+)/g, '?');
  const isSelect = /^\s*SELECT/i.test(sql.trim());
  try {
    if (isSelect) {
      const stmt = database.prepare(sql);
      stmt.bind(params);
      const rows: any[] = [];
      while (stmt.step()) {
        rows.push(stmt.getAsObject());
      }
      stmt.free();
      return { rows, rowCount: rows.length };
    }
    database.run(sql, params);
    persistDb();
    return { rows: [], rowCount: 0 };
  } catch (error: any) {
    console.error('Database query error', error);
    throw error;
  }
};

export function getDbForExecutor(): Database {
  return getDbSync();
}

export default { query, getDb: getDbSync, getDbForExecutor, ensureDb, initDb };
