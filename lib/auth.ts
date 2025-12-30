import { getDb } from '@/lib/db';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';

const SESSION_COOKIE_NAME = 'session_id';

// Helper to ensure objects are "plain" for Next.js serialization
function plainify(obj: any) {
  if (!obj) return obj;
  return JSON.parse(JSON.stringify(obj));
}

export async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return await bcrypt.compare(password, hash);
}

export async function createSession(userId: string) {
  const db = getDb();
  const sessionId = crypto.randomUUID();
  // Expires in 7 days
  const expiresAt = Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60;
  
  await db.execute({
    sql: 'INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)',
    args: [sessionId, userId, expiresAt]
  });
  
  (await cookies()).set(SESSION_COOKIE_NAME, sessionId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 // 7 days
  });
  
  return sessionId;
}

export async function getSession() {
  const sessionId = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (!sessionId) return null;
  
  const db = getDb();
  const result = await db.execute({
    sql: 'SELECT * FROM sessions WHERE id = ? AND expires_at > ?',
    args: [sessionId, Math.floor(Date.now() / 1000)]
  });
  
  const session = result.rows[0];
  if (!session) {
    return null;
  }
  
  return plainify(session) as { id: string, user_id: string };
}

export async function getUser() {
  const session = await getSession();
  if (!session) return null;
  
  const db = getDb();
  const result = await db.execute({
    sql: 'SELECT id, email, created_at FROM users WHERE id = ?',
    args: [session.user_id]
  });
  
  const user = result.rows[0];
  return plainify(user) as { id: string, email: string, created_at: number } | undefined;
}

export async function signOut() {
  const sessionId = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (sessionId) {
    const db = getDb();
    await db.execute({
      sql: 'DELETE FROM sessions WHERE id = ?',
      args: [sessionId]
    });
  }
  (await cookies()).delete(SESSION_COOKIE_NAME);
}
