'use server'

import { getDb } from '@/lib/db';
import { hashPassword, verifyPassword, createSession, signOut as signOutAuth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { randomUUID } from 'crypto';

export async function login(formData: FormData) {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  
  const db = getDb();
  const result = await db.execute({
    sql: 'SELECT * FROM users WHERE email = ?',
    args: [email]
  });
  const user = result.rows[0];
  
  if (!user || !(await verifyPassword(password, user.password_hash as string))) {
    return { error: 'Invalid email or password' };
  }
  
  await createSession(user.id as string);
  redirect('/dashboard');
}

export async function signup(formData: FormData) {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const fullName = formData.get('full_name') as string;
  
  const db = getDb();
  
  // Check if user exists
  const existingUserResult = await db.execute({
    sql: 'SELECT 1 FROM users WHERE email = ?',
    args: [email]
  });
  if (existingUserResult.rows.length > 0) {
    return { error: 'User already exists' };
  }
  
  const hashedPassword = await hashPassword(password);
  const userId = randomUUID();
  
  try {
    await db.batch([
        {
            sql: 'INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)',
            args: [userId, email, hashedPassword]
        },
        {
            sql: 'INSERT INTO profiles (id, email, full_name) VALUES (?, ?, ?)',
            args: [userId, email, fullName]
        },
        {
            sql: 'INSERT INTO settings (id, user_id) VALUES (?, ?)',
            args: [randomUUID(), userId]
        }
    ], "write");
    
    await createSession(userId);
  } catch (e) {
    console.error(e);
    return { error: 'Failed to create account' };
  }
  
  redirect('/dashboard');
}

export async function signOutAction() {
  await signOutAuth();
  redirect('/auth/login');
}