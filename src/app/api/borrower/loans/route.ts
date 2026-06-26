import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAuth } from '@/lib/auth-helpers';

export async function GET(req: NextRequest) {
  const { user, error } = requireAuth(req, 'Borrower');
  if (error) return error;
  try {
    const loans = await prisma.loanApplication.findMany({
      where: { borrowerId: user.id },
      orderBy: { createdAt: 'desc' },
    });
    const profile = await prisma.borrowerProfile.findUnique({ where: { userId: user.id } });
    return NextResponse.json({ loans, profile });
  } catch {
    return NextResponse.json({ message: 'Server error' }, { status: 500 });
  }
}
