import { NextRequest, NextResponse } from 'next/server';
import { hashPassword, generateToken, getUserByUsername } from '@/lib/auth';
import { query } from '@/lib/db';
import { createOracleUser } from '@/lib/oracle';
import { encrypt } from '@/lib/crypto';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const { username, email, password, fullName } = await request.json();

    if (!username || !email || !password) {
      return NextResponse.json(
        { error: 'Username, email, and password are required' },
        { status: 400 }
      );
    }

    const existingUser = await getUserByUsername(username);
    const existingEmail = await query('SELECT id FROM users WHERE email = ?', [email]);
    if (existingUser || existingEmail.rows?.length) {
      return NextResponse.json(
        { error: 'Username or email already exists' },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(password);
    let oracleUsername: string;
    try {
      oracleUsername = await createOracleUser(username, password);
    } catch (e: any) {
      return NextResponse.json(
        { error: `Failed to create Oracle user: ${e.message || 'Unknown error'}` },
        { status: 500 }
      );
    }
    await query(
      'INSERT INTO users (username, email, password_hash, full_name, oracle_username, oracle_password_enc) VALUES (?, ?, ?, ?, ?, ?)',
      [username, email, passwordHash, fullName || null, oracleUsername, encrypt(password)]
    );

    const userResult = await query(
      'SELECT id, username, email, full_name FROM users WHERE username = ?',
      [username]
    );
    const user = userResult.rows![0];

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
    console.error('Registration error:', error);
    return NextResponse.json(
      { error: 'Failed to register user' },
      { status: 500 }
    );
  }
}
