import { getDbForExecutor } from './db';

export interface ExecutionResult {
  success: boolean;
  executionTimeMs: number;
  rowCount?: number;
  rows?: any[];
  error?: string;
  queryPlan?: any;
}

export interface PerformanceMetrics {
  executionTimeMs: number;
  queryPlan: any;
  performanceScore: number;
  meetsThreshold: boolean;
}

function runStatements(db: any, sql: string): void {
  const statements = sql
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.startsWith('--'));
  for (const stmt of statements) {
    try {
      db.exec(stmt);
    } catch (e: any) {
      if (!e.message?.includes('already exists')) throw e;
    }
  }
}

export function executeSQL(sql: string, _timeoutMs: number = 5000, setupSchema?: string): ExecutionResult {
  const db = getDbForExecutor();
  const start = Date.now();
  try {
    db.exec('BEGIN');
    if (setupSchema) runStatements(db, setupSchema);
    const stmt = db.prepare(sql);
    const rows = stmt.all();
    db.exec('ROLLBACK');
    const executionTime = Date.now() - start;
    return {
      success: true,
      executionTimeMs: executionTime,
      rowCount: rows.length,
      rows: rows as any[],
    };
  } catch (error: any) {
    try { db.exec('ROLLBACK'); } catch {}
    const executionTime = Date.now() - start;
    return {
      success: false,
      executionTimeMs: executionTime,
      error: error.message || 'Unknown error',
    };
  }
}

export function getQueryPlan(sql: string): any {
  const db = getDbForExecutor();
  try {
    const rows = db.prepare(`EXPLAIN QUERY PLAN ${sql}`).all();
    return rows;
  } catch {
    return null;
  }
}

function splitStatements(sql: string): string[] {
  return sql
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.startsWith('--'));
}

export function executeWithMetrics(
  sql: string,
  thresholdMs: number,
  setupSchema?: string
): PerformanceMetrics {
  const db = getDbForExecutor();
  try {
    db.exec('BEGIN');
    if (setupSchema) runStatements(db, setupSchema);

    const statements = splitStatements(sql);
    const lastStmt = statements.length > 0 ? statements[statements.length - 1] : sql.trim();
    const isLastSelect = /^\s*SELECT/i.test(lastStmt);

    // Run all but last statement (e.g. CREATE INDEX)
    for (let i = 0; i < statements.length - 1; i++) {
      db.exec(statements[i] + ';');
    }

    const queryPlan = isLastSelect ? getQueryPlan(lastStmt) : null;
    const start = Date.now();
    if (statements.length > 0) {
      db.prepare(lastStmt).run();
    }
    const executionTimeMs = Date.now() - start;
    db.exec('ROLLBACK');

    let performanceScore = 100;
    if (executionTimeMs > thresholdMs) {
      performanceScore = 0;
    } else if (thresholdMs > 0) {
      const ratio = executionTimeMs / thresholdMs;
      performanceScore = Math.max(0, Math.round(100 * (1 - ratio * 0.5)));
    }

    return {
      executionTimeMs,
      queryPlan,
      performanceScore,
      meetsThreshold: executionTimeMs <= thresholdMs,
    };
  } catch (e: any) {
    try { db.exec('ROLLBACK'); } catch {}
    throw e;
  }
}

export function validateResults(actualRows: any[], expectedResult?: string): boolean {
  if (!expectedResult) return true;
  try {
    const expected = JSON.parse(expectedResult);
    if (Array.isArray(expected)) {
      return JSON.stringify(actualRows) === JSON.stringify(expected);
    }
    return true;
  } catch {
    return true;
  }
}
