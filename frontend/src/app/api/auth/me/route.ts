import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAuth } from '@/lib/auth-helpers';

export async function GET(req: NextRequest) {
  const { user, error } = requireAuth(req);
  if (error) return error;
  try {
    const found = await prisma.user.findUnique({
      where: { id: user.id },
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });
    if (!found) return NextResponse.json({ message: 'User not found' }, { status: 404 });
    return NextResponse.json(found);
  } catch {
    return NextResponse.json({ message: 'Server error' }, { status: 500 });
  }
}
