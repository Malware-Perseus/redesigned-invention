'use server'

import { getDb } from '@/lib/db';
import { hashPassword, verifyPassword, createSession, signOut as signOutAuth } from '@/lib/auth';
import { redirect } from 'next/navigation';

export async function login(formData: FormData) {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  
  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as { id: string, password_hash: string } | undefined;
  
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    return { error: 'Invalid email or password' };
  }
  
  await createSession(user.id);
  redirect('/dashboard');
}

export async function signup(formData: FormData) {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const fullName = formData.get('full_name') as string;
  
  // Validate input...
  
  const db = getDb();
  
  // Check if user exists
  const existingUser = db.prepare('SELECT 1 FROM users WHERE email = ?').get(email);
  if (existingUser) {
    return { error: 'User already exists' };
  }
  
  const hashedPassword = await hashPassword(password);
  const userId = crypto.randomUUID();
  
  try {
    const transaction = db.transaction(() => {
        db.prepare('INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)').run(userId, email, hashedPassword);
        
        // Create profile
        db.prepare('INSERT INTO profiles (id, email, full_name) VALUES (?, ?, ?)').run(userId, email, fullName);
        
        // Create settings
        db.prepare('INSERT INTO settings (id, user_id) VALUES (?, ?)').run(crypto.randomUUID(), userId);
    });
    
    transaction();
    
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
