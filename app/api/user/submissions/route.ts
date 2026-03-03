import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { query } from '@/lib/db';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const user = verifyToken(token);
    if (!user) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const limit = Math.min(parseInt(request.nextUrl.searchParams.get('limit') || '50'), 100);

    const result = await query(
      `SELECT s.id, s.problem_id, s.sql_query, s.execution_time_ms, s.is_correct, s.performance_score, s.submitted_at, p.title as problem_title, p.difficulty
       FROM submissions s
       JOIN problems p ON s.problem_id = p.id
       WHERE s.user_id = ?
       ORDER BY s.submitted_at DESC
       LIMIT ?`,
      [user.id, limit]
    );

    return NextResponse.json(result.rows || []);
  } catch (error: any) {
    console.error('Error fetching submissions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch submissions' },
      { status: 500 }
    );
  }
}
