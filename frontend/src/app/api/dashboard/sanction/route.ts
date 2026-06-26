import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAuth } from '@/lib/auth-helpers';

export async function GET(req: NextRequest) {
  const { error } = requireAuth(req, 'Admin', 'Sanction');
  if (error) return error;
  try {
    const loans = await prisma.loanApplication.findMany({
      where: { status: 'APPLIED' },
      include: { borrower: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
    const profiles = await prisma.borrowerProfile.findMany({
      where: { userId: { in: loans.map((l) => l.borrowerId) } },
    });
    const profileMap = new Map(profiles.map((p) => [p.userId, p]));
    const result = loans.map((loan) => ({ ...loan, borrowerProfile: profileMap.get(loan.borrowerId) || null }));
    return NextResponse.json({ loans: result });
  } catch {
    return NextResponse.json({ message: 'Server error' }, { status: 500 });
  }
}
