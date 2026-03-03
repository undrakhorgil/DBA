import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { verifyToken } from '@/lib/auth';

export const runtime = 'nodejs';

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Check authentication
    const token = request.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    const user = verifyToken(token);
    if (!user) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }
    
    const problemId = params.id;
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
    
    // Validate required fields
    if (!title || !slug || !description || !difficulty || !category || !db_type || !schema_setup || !performance_threshold_ms) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }
    
    // Validate difficulty
    if (!['easy', 'medium', 'hard'].includes(difficulty)) {
      return NextResponse.json(
        { error: 'Invalid difficulty. Must be easy, medium, or hard' },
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
      `UPDATE problems SET title = ?, slug = ?, description = ?, difficulty = ?, category = ?, db_type = ?, plan_requirements = ?, schema_setup = ?, performance_threshold_ms = ?, hints = ?, solution_explanation = ?, expected_result = ?, updated_at = datetime('now') WHERE id = ?`,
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
        problemId,
      ]
    );
    
    return NextResponse.json({
      success: true,
      message: 'Problem updated successfully',
    });
  } catch (error: any) {
    console.error('Error updating problem:', error);
    return NextResponse.json(
      { error: 'Failed to update problem', details: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Check authentication
    const token = request.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    const user = verifyToken(token);
    if (!user) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }
    
    const problemId = params.id;
    
    // Delete problem (cascade will handle submissions)
    await query('DELETE FROM problems WHERE id = ?', [problemId]);
    
    return NextResponse.json({
      success: true,
      message: 'Problem deleted successfully',
    });
  } catch (error: any) {
    console.error('Error deleting problem:', error);
    return NextResponse.json(
      { error: 'Failed to delete problem', details: error.message },
      { status: 500 }
    );
  }
}
