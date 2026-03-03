import { query } from './db';
import { hashPassword, generateToken } from './auth';
import { createOracleUser } from './oracle';
import { encrypt } from './crypto';

function normalizeUsername(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase().slice(0, 20) || 'user';
}

async function getUniqueUsername(base: string): Promise<string> {
  let username = base;
  let suffix = 0;
  while (true) {
    const result = await query('SELECT id FROM users WHERE username = ?', [username]);
    if (!result.rows?.length) return username;
    suffix += 1;
    username = `${base}${suffix}`;
  }
}

export async function findOrCreateUserByEmail(
  email: string,
  fullName?: string
): Promise<{ id: number; username: string; email: string; full_name?: string }> {
  const existing = await query('SELECT id, username, email, full_name FROM users WHERE email = ?', [email]);
  if (existing.rows?.length) return existing.rows[0];

  const base = normalizeUsername(email.split('@')[0] || 'user');
  const username = await getUniqueUsername(base);
  const randomPassword = Math.random().toString(36).slice(2) + Date.now().toString(36);
  const passwordHash = await hashPassword(randomPassword);
  const oracleUsername = await createOracleUser(username, randomPassword);

  await query(
    'INSERT INTO users (username, email, password_hash, full_name, oracle_username, oracle_password_enc) VALUES (?, ?, ?, ?, ?, ?)',
    [username, email, passwordHash, fullName || null, oracleUsername, encrypt(randomPassword)]
  );

  const userResult = await query('SELECT id, username, email, full_name FROM users WHERE username = ?', [username]);
  return userResult.rows![0];
}

export function createAuthResponse(user: { id: number; username: string; email: string; full_name?: string }) {
  const token = generateToken(user);
  return { token, user };
}
