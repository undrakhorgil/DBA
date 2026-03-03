import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from './db';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

export interface User {
  id: number;
  username: string;
  email: string;
  full_name?: string;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateToken(user: User): string {
  return jwt.sign(
    { id: user.id, username: user.username, email: user.email },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

export function verifyToken(token: string): User | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as User;
    return decoded;
  } catch {
    return null;
  }
}

export async function getUserByUsername(username: string): Promise<User | null> {
  const result = await query(
    'SELECT id, username, email, password_hash, full_name FROM users WHERE username = ?',
    [username]
  );
  if (!result.rows?.length) return null;
  const row = result.rows[0];
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    full_name: row.full_name,
  };
}

export async function getUserById(id: number): Promise<User | null> {
  const result = await query(
    'SELECT id, username, email, full_name FROM users WHERE id = ?',
    [id]
  );
  if (!result.rows?.length) return null;
  const row = result.rows[0];
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    full_name: row.full_name,
  };
}
