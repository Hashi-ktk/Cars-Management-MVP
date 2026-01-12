// Simple authentication for MVP
// In production, use proper auth like NextAuth.js

import type { User, Session } from './types';

// Fake users database
const USERS: User[] = [
  { username: 'admin', password: 'password' },
  { username: 'demo', password: 'demo123' },
];

// Validate credentials
export function validateCredentials(username: string, password: string): boolean {
  const user = USERS.find(
    (u) => u.username.toLowerCase() === username.toLowerCase() && u.password === password
  );
  return !!user;
}

// Create session token (simple base64 encoding for MVP)
export function createSessionToken(username: string): string {
  const session: Session = {
    username,
    isLoggedIn: true,
  };
  return Buffer.from(JSON.stringify(session)).toString('base64');
}

// Parse session token
export function parseSessionToken(token: string): Session | null {
  try {
    const decoded = Buffer.from(token, 'base64').toString('utf-8');
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}
