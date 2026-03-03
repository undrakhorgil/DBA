import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { verifyToken } from '@/lib/auth';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const difficulty = searchParams.get('difficulty');
    const category = searchParams.get('category');
    const dbType = searchParams.get('db_type');
    const id = searchParams.get('id');

    if (id) {
      const result = await query(
      'SELECT id, title, slug, description, difficulty, category, db_type, plan_requirements, schema_setup, performance_threshold_ms, hints, solution_explanation, expected_result FROM problems WHERE id = ?',
        [id]
      );
      if (!result.rows?.length) {
        return NextResponse.json(
          { error: 'Problem not found' },
          { status: 404 }
        );
      }
      const problem = result.rows[0];
      if (problem.hints && typeof problem.hints === 'string') {
        try {
          problem.hints = JSON.parse(problem.hints);
        } catch {
          problem.hints = [];
        }
      }
      return NextResponse.json(problem);
    }

    let sql = 'SELECT id, title, slug, description, difficulty, category, db_type, plan_requirements, performance_threshold_ms FROM problems WHERE 1=1';
    const params: any[] = [];
    if (difficulty) {
      params.push(difficulty);
      sql += ' AND difficulty = ?';
    }
    if (category) {
      params.push(category);
      sql += ' AND category = ?';
    }
    if (dbType) {
      params.push(dbType);
      sql += ' AND db_type = ?';
    }
    sql += ' ORDER BY id ASC';
    const result = await query(sql, params);
    return NextResponse.json(result.rows || []);
  } catch (error: any) {
    console.error('Error fetching problems:', error);
    return NextResponse.json(
      { error: 'Failed to fetch problems' },
      { status: 500 }
    );
  }
}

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

    const body = await request.json();
    const {
      title,
      slug,
      description,
      difficulty,
      category,
      db_type = 'oracle',
      plan_requirements = null,
      schema_setup,
      performance_threshold_ms,
      hints,
      solution_explanation,
      expected_result,
    } = body;

    if (!title || !slug || !description || !difficulty || !category || !db_type || !schema_setup || performance_threshold_ms == null) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }
    if (!['easy', 'medium', 'hard'].includes(difficulty)) {
      return NextResponse.json(
        { error: 'Invalid difficulty' },
        { status: 400 }
      );
    }

    if (!['oracle', 'postgres', 'mysql', 'sqlite'].includes(db_type)) {
      return NextResponse.json(
        { error: 'Invalid db_type' },
        { status: 400 }
      );
    }

    await query(
      `INSERT INTO problems (title, slug, description, difficulty, category, db_type, plan_requirements, schema_setup, performance_threshold_ms, hints, solution_explanation, expected_result)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title,
        slug,
        description,
        difficulty,
        category,
        db_type,
        plan_requirements ? JSON.stringify(plan_requirements) : null,
        schema_setup,
        performance_threshold_ms,
        hints ? JSON.stringify(hints) : null,
        solution_explanation || null,
        expected_result || null,
      ]
    );

    const created = await query('SELECT id, title, slug FROM problems WHERE slug = ?', [slug]);
    return NextResponse.json(
      { success: true, problem: created.rows![0] },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Error creating problem:', error);
    if (error.message?.includes('UNIQUE') || error.message?.includes('unique')) {
      return NextResponse.json(
        { error: 'A problem with this slug already exists' },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to create problem', details: error.message },
      { status: 500 }
    );
  }
}
