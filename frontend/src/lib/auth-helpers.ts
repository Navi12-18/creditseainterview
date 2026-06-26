import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';

export interface AuthUser {
  id: string;
  role: string;
}

export function getAuthUser(req: NextRequest): AuthUser | null {
  const header = req.headers.get('authorization');
  if (!header?.startsWith('Bearer ')) return null;
  try {
    return jwt.verify(header.split(' ')[1], process.env.JWT_SECRET!) as AuthUser;
  } catch {
    return null;
  }
}

export function unauthorized() {
  return NextResponse.json({ message: 'No token provided' }, { status: 401 });
}

export function forbidden() {
  return NextResponse.json({ message: 'Forbidden: insufficient permissions' }, { status: 403 });
}

export function requireAuth(req: NextRequest, ...roles: string[]): { user: AuthUser; error: null } | { user: null; error: NextResponse } {
  const user = getAuthUser(req);
  if (!user) return { user: null, error: unauthorized() };
  if (roles.length && !roles.includes(user.role)) return { user: null, error: forbidden() };
  return { user, error: null };
}

export function signToken(id: string, role: string) {
  return jwt.sign({ id, role }, process.env.JWT_SECRET!, {
    expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as '7d',
  });
}
