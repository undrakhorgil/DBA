import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const result = await query(
      `SELECT u.id, u.username, u.full_name,
              COALESCE(us.problems_solved, 0) as problems_solved,
              COALESCE(us.best_performance_score, 0) as total_score,
              u.created_at as member_since
       FROM users u
       LEFT JOIN user_stats us ON u.id = us.user_id
       ORDER BY total_score DESC, problems_solved DESC, member_since ASC
       LIMIT 100`
    );
    return NextResponse.json(result.rows || []);
  } catch (error: any) {
    console.error('Error fetching leaderboard:', error);
    return NextResponse.json(
      { error: 'Failed to fetch leaderboard' },
      { status: 500 }
    );
  }
}
