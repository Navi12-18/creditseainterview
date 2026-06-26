import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAuth } from '@/lib/auth-helpers';

export async function GET(req: NextRequest) {
  const { error } = requireAuth(req, 'Admin', 'Collection');
  if (error) return error;
  try {
    const loans = await prisma.loanApplication.findMany({
      where: { status: { in: ['DISBURSED', 'CLOSED'] } },
      include: {
        borrower: { select: { id: true, name: true, email: true } },
        payments: { orderBy: { paymentDate: 'desc' } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ loans });
  } catch {
    return NextResponse.json({ message: 'Server error' }, { status: 500 });
  }
}
