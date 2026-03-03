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

    const statsResult = await query(
      'SELECT problems_solved, total_submissions, best_performance_score, average_execution_time_ms FROM user_stats WHERE user_id = ?',
      [user.id]
    );
    const stats = statsResult.rows?.[0] || {
      problems_solved: 0,
      total_submissions: 0,
      best_performance_score: 0,
      average_execution_time_ms: null,
    };

    return NextResponse.json({ user, stats });
  } catch (error: any) {
    console.error('Error fetching user stats:', error);
    return NextResponse.json(
      { error: 'Failed to fetch stats' },
      { status: 500 }
    );
  }
}
