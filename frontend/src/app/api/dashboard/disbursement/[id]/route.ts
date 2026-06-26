import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAuth } from '@/lib/auth-helpers';

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, error } = requireAuth(req, 'Admin', 'Disbursement');
  if (error) return error;
  try {
    const loan = await prisma.loanApplication.findUnique({ where: { id: params.id } });
    if (!loan) return NextResponse.json({ message: 'Loan not found' }, { status: 404 });
    if (loan.status !== 'SANCTIONED')
      return NextResponse.json({ message: 'Loan is not in SANCTIONED state' }, { status: 409 });

    const updated = await prisma.loanApplication.update({
      where: { id: params.id },
      data: { status: 'DISBURSED', disbursedById: user.id },
    });
    return NextResponse.json({ message: 'Loan disbursed', loan: updated });
  } catch {
    return NextResponse.json({ message: 'Server error' }, { status: 500 });
  }
}
