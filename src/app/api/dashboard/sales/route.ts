import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAuth } from '@/lib/auth-helpers';

export async function GET(req: NextRequest) {
  const { user, error } = requireAuth(req, 'Admin', 'Sales');
  if (error) return error;
  try {
    const borrowers = await prisma.user.findMany({
      where: { role: 'Borrower' },
      select: { id: true, name: true, email: true, createdAt: true, borrowerProfile: true },
      orderBy: { createdAt: 'desc' },
    });
    const appliedIds = await prisma.loanApplication.findMany({
      where: { borrowerId: { in: borrowers.map((b) => b.id) } },
      select: { borrowerId: true },
    });
    const appliedSet = new Set(appliedIds.map((l) => l.borrowerId));
    const leads = borrowers.filter((b) => !appliedSet.has(b.id));
    return NextResponse.json({ leads });
  } catch {
    return NextResponse.json({ message: 'Server error' }, { status: 500 });
  }
}
