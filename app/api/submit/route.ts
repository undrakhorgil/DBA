import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { query } from '@/lib/db';
import { executeWithMetrics, validateResults, executeSQL } from '@/lib/sql-executor';
import { executeOracleWithMetricsAsUser, executeOracleSQLAsUser } from '@/lib/oracle-executor';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const user = verifyToken(token);
    if (!user) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }
    const userId = user.id;

    const { problemId, sqlQuery, hintUsed, solutionUsed } = await request.json();
    if (!problemId || !sqlQuery) {
      return NextResponse.json(
        { error: 'Problem ID and SQL query are required' },
        { status: 400 }
      );
    }

    const problemResult = await query(
      'SELECT schema_setup, expected_result, performance_threshold_ms, db_type, plan_requirements FROM problems WHERE id = ?',
      [problemId]
    );
    if (!problemResult.rows?.length) {
      return NextResponse.json({ error: 'Problem not found' }, { status: 404 });
    }
    const problem = problemResult.rows[0];

    let executionResult: {
      executionTimeMs: number;
      queryPlan: any;
      performanceScore: number;
      meetsThreshold: boolean;
    };
    let isCorrect = false;
    let resultCorrect = true;
    let planCorrect = true;
    let errorMessage: string | null = null;
    let rows: any[] = [];
    let rowCount = 0;

    try {
      if (problem.db_type === 'oracle') {
        const userResult = await query(
          'SELECT oracle_username, oracle_password_enc FROM users WHERE id = ?',
          [userId]
        );
        if (!userResult.rows?.length) {
          throw new Error('User not found');
        }
        const oracleUsername = userResult.rows[0].oracle_username;
        const oraclePasswordEnc = userResult.rows[0].oracle_password_enc;
        if (!oracleUsername || !oraclePasswordEnc) {
          throw new Error('Oracle credentials not found for user');
        }
        const { decrypt } = await import('@/lib/crypto');
        const oraclePassword = decrypt(oraclePasswordEnc);

        executionResult = await executeOracleWithMetricsAsUser(
          sqlQuery,
          problem.performance_threshold_ms,
          oracleUsername,
          oraclePassword,
          problem.schema_setup
        );
        const rowResult = await executeOracleSQLAsUser(
          sqlQuery,
          oracleUsername,
          oraclePassword,
          problem.schema_setup
        );
        if (rowResult.success && rowResult.rows) {
          rows = rowResult.rows.slice(0, 100);
          rowCount = rowResult.rows.length;
        }
        if (problem.expected_result) {
          if (rowResult.success && rowResult.rows) {
            resultCorrect = validateResults(rowResult.rows, problem.expected_result);
          } else {
            resultCorrect = false;
          }
        }
      } else {
        executionResult = executeWithMetrics(
          sqlQuery,
          problem.performance_threshold_ms,
          problem.schema_setup
        );
        const rowResult = executeSQL(sqlQuery, 5000, problem.schema_setup);
        if (rowResult.success && rowResult.rows) {
          rows = rowResult.rows.slice(0, 100);
          rowCount = rowResult.rows.length;
        }
        if (problem.expected_result) {
          if (rowResult.success && rowResult.rows) {
            resultCorrect = validateResults(rowResult.rows, problem.expected_result);
          } else {
            resultCorrect = false;
          }
        }
      }

      // Plan check
      if (problem.plan_requirements) {
        let req: any = problem.plan_requirements;
        if (typeof req === 'string') {
          try { req = JSON.parse(req); } catch { req = null; }
        }
        const keywords: string[] = req?.required_keywords || [];
        if (keywords.length > 0) {
          const planText = Array.isArray(executionResult.queryPlan)
            ? executionResult.queryPlan
                .map((row: any) => row.PLAN_TABLE_OUTPUT || JSON.stringify(row))
                .join('\n')
                .toLowerCase()
            : JSON.stringify(executionResult.queryPlan || '').toLowerCase();
          planCorrect = keywords.every((k) => planText.includes(k.toLowerCase()));
        }
      }

      // Decide pass/fail based on criteria
      if (problem.expected_result) {
        isCorrect = resultCorrect && executionResult.meetsThreshold && planCorrect;
      } else {
        isCorrect = executionResult.meetsThreshold && planCorrect;
      }

      // Apply scoring penalties for hints/solution
      if (solutionUsed) {
        executionResult.performanceScore = 0;
        executionResult.meetsThreshold = false;
        isCorrect = false;
      } else if (hintUsed) {
        executionResult.performanceScore = Math.max(0, executionResult.performanceScore - 10);
      }
    } catch (error: any) {
      errorMessage = error.message;
      executionResult = {
        executionTimeMs: 0,
        queryPlan: null,
        performanceScore: 0,
        meetsThreshold: false,
      };
    }

    query(
      `INSERT INTO submissions (user_id, problem_id, sql_query, execution_time_ms, is_correct, error_message, query_plan, performance_score)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        problemId,
        sqlQuery,
        executionResult.executionTimeMs,
        isCorrect ? 1 : 0,
        errorMessage,
        JSON.stringify(executionResult.queryPlan),
        executionResult.performanceScore,
      ]
    );
    const lastIdResult = await query('SELECT last_insert_rowid() as id');
    const submissionId = (lastIdResult.rows![0] as { id: number }).id;

    const existing = await query('SELECT user_id FROM user_stats WHERE user_id = ?', [userId]);
    if (existing.rows?.length) {
      await query(
        `UPDATE user_stats SET total_submissions = total_submissions + 1, problems_solved = problems_solved + ?,
         best_performance_score = max(best_performance_score, ?), updated_at = datetime('now') WHERE user_id = ?`,
        [isCorrect ? 1 : 0, executionResult.performanceScore, userId]
      );
    } else {
      await query(
        `INSERT INTO user_stats (user_id, problems_solved, total_submissions, best_performance_score) VALUES (?, ?, 1, ?)`,
        [userId, isCorrect ? 1 : 0, executionResult.performanceScore]
      );
    }

    return NextResponse.json({
      success: isCorrect,
      executionTimeMs: executionResult.executionTimeMs,
      performanceScore: executionResult.performanceScore,
      meetsThreshold: executionResult.meetsThreshold,
      queryPlan: executionResult.queryPlan,
      rows,
      rowCount,
      resultCorrect,
      planCorrect,
      error: errorMessage,
      submissionId,
    });
  } catch (error: any) {
    console.error('Submission error:', error);
    return NextResponse.json(
      { error: 'Failed to process submission', details: error.message },
      { status: 500 }
    );
  }
}
