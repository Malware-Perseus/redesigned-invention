import { getDb } from '@/lib/db';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';

const SESSION_COOKIE_NAME = 'session_id';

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
  
  db.prepare('INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)').run(sessionId, userId, expiresAt);
  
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
  const session = db.prepare('SELECT * FROM sessions WHERE id = ? AND expires_at > ?').get(sessionId, Math.floor(Date.now() / 1000)) as { id: string, user_id: string } | undefined;
  
  if (!session) {
    return null;
  }
  
  return session;
}

export async function getUser() {
  const session = await getSession();
  if (!session) return null;
  
  const db = getDb();
  const user = db.prepare('SELECT id, email, created_at FROM users WHERE id = ?').get(session.user_id) as { id: string, email: string, created_at: number } | undefined;
  
  return user;
}

export async function signOut() {
  const sessionId = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (sessionId) {
    const db = getDb();
    db.prepare('DELETE FROM sessions WHERE id = ?').run(sessionId);
  }
  (await cookies()).delete(SESSION_COOKIE_NAME);
}
