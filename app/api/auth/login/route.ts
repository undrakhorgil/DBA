import { NextRequest, NextResponse } from 'next/server';
import { verifyPassword, generateToken } from '@/lib/auth';
import { query } from '@/lib/db';
import { createOracleUser } from '@/lib/oracle';
import { encrypt } from '@/lib/crypto';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json();

    if (!username || !password) {
      return NextResponse.json(
        { error: 'Username and password are required' },
        { status: 400 }
      );
    }

    const result = await query(
      'SELECT id, username, email, password_hash, full_name FROM users WHERE username = ?',
      [username]
    );

    if (!result.rows?.length) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    const row = result.rows[0];
    const isValid = await verifyPassword(password, row.password_hash);
    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    // Ensure Oracle credentials exist for this user
    if (!row.oracle_username || !row.oracle_password_enc) {
      const oracleUsername = await createOracleUser(row.username, password);
      await query(
        'UPDATE users SET oracle_username = ?, oracle_password_enc = ? WHERE id = ?',
        [oracleUsername, encrypt(password), row.id]
      );
    } else {
      // Refresh stored oracle password to match current login password
      await query(
        'UPDATE users SET oracle_password_enc = ? WHERE id = ?',
        [encrypt(password), row.id]
      );
    }

    const user = {
      id: row.id,
      username: row.username,
      email: row.email,
      full_name: row.full_name,
    };
    const token = generateToken(user);
    const response = NextResponse.json({ user });
    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch (error: any) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Failed to login' },
      { status: 500 }
    );
  }
}
