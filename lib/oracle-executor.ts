import oracledb from 'oracledb';
import { withOracleConnection, withOracleConnectionAsUser } from './oracle';

export interface OracleExecutionResult {
  success: boolean;
  executionTimeMs: number;
  rowCount?: number;
  rows?: any[];
  error?: string;
  queryPlan?: any;
}

export interface OraclePerformanceMetrics {
  executionTimeMs: number;
  queryPlan: any;
  performanceScore: number;
  meetsThreshold: boolean;
}

async function getQueryPlan(conn: oracledb.Connection, sql: string): Promise<any> {
  try {
    await conn.execute(`EXPLAIN PLAN FOR ${sql}`);
    const result = await conn.execute(
      `SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY())`,
      [],
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return result.rows || [];
  } catch {
    return null;
  }
}

function isOracleCompatibleSetup(setupSchema: string): boolean {
  const sqliteOnlyPatterns = [
    /IF\s+NOT\s+EXISTS/i,
    /AUTOINCREMENT/i,
    /\bINTEGER\s+PRIMARY\s+KEY\b/i,
    /\bTEXT\b/i,
    /\bREAL\b/i,
    /\bdate\(/i,
  ];
  return !sqliteOnlyPatterns.some((p) => p.test(setupSchema));
}

async function runSetup(conn: oracledb.Connection, setupSchema?: string): Promise<void> {
  if (!setupSchema) return;
  if (!isOracleCompatibleSetup(setupSchema)) return;
  const statements = setupSchema
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  for (const stmt of statements) {
    try {
      await conn.execute(stmt);
    } catch (e: any) {
      const msg = String(e?.message || '');
      if (msg.includes('ORA-00955') || msg.includes('ORA-01418')) {
        continue;
      }
      throw e;
    }
  }
}

export async function executeOracleSQL(sql: string): Promise<OracleExecutionResult> {
  const start = Date.now();
  try {
    const rows = await withOracleConnection(async (conn) => {
      const result = await conn.execute(sql, [], {
        outFormat: oracledb.OUT_FORMAT_OBJECT,
        maxRows: 1000,
      });
      return result.rows || [];
    });
    return {
      success: true,
      executionTimeMs: Date.now() - start,
      rowCount: rows.length,
      rows,
    };
  } catch (error: any) {
    return {
      success: false,
      executionTimeMs: Date.now() - start,
      error: error.message || 'Unknown error',
    };
  }
}

export async function executeOracleWithMetrics(
  sql: string,
  thresholdMs: number,
  setupSchema?: string
): Promise<OraclePerformanceMetrics> {
  return withOracleConnection(async (conn) => {
    await runSetup(conn, setupSchema);
    const queryPlan = await getQueryPlan(conn, sql);
    const start = Date.now();
    await conn.execute(sql, [], { outFormat: oracledb.OUT_FORMAT_OBJECT, maxRows: 1000, statementTimeout: 5000 });
    const executionTimeMs = Date.now() - start;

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
  });
}

export async function executeOracleSQLAsUser(
  sql: string,
  user: string,
  password: string,
  setupSchema?: string
): Promise<OracleExecutionResult> {
  const start = Date.now();
  try {
    const rows = await withOracleConnectionAsUser(user, password, async (conn) => {
      await runSetup(conn, setupSchema);
      const result = await conn.execute(sql, [], {
        outFormat: oracledb.OUT_FORMAT_OBJECT,
        maxRows: 1000,
        statementTimeout: 5000,
      });
      return result.rows || [];
    });
    return {
      success: true,
      executionTimeMs: Date.now() - start,
      rowCount: rows.length,
      rows,
    };
  } catch (error: any) {
    return {
      success: false,
      executionTimeMs: Date.now() - start,
      error: error.message || 'Unknown error',
    };
  }
}

export async function executeOracleWithMetricsAsUser(
  sql: string,
  thresholdMs: number,
  user: string,
  password: string,
  setupSchema?: string
): Promise<OraclePerformanceMetrics> {
  return withOracleConnectionAsUser(user, password, async (conn) => {
    await runSetup(conn, setupSchema);
    const queryPlan = await getQueryPlan(conn, sql);
    const start = Date.now();
    await conn.execute(sql, [], { outFormat: oracledb.OUT_FORMAT_OBJECT, maxRows: 1000, statementTimeout: 5000 });
    const executionTimeMs = Date.now() - start;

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
  });
}
