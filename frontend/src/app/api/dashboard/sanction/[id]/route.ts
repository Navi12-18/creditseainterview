import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAuth } from '@/lib/auth-helpers';

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, error } = requireAuth(req, 'Admin', 'Sanction');
  if (error) return error;
  try {
    const { action, rejectionReason } = await req.json();
    if (!['approve', 'reject'].includes(action))
      return NextResponse.json({ message: 'Action must be approve or reject' }, { status: 400 });

    const loan = await prisma.loanApplication.findUnique({ where: { id: params.id } });
    if (!loan) return NextResponse.json({ message: 'Loan not found' }, { status: 404 });
    if (loan.status !== 'APPLIED')
      return NextResponse.json({ message: 'Loan is not in APPLIED state' }, { status: 409 });

    const updated = await prisma.loanApplication.update({
      where: { id: params.id },
      data: action === 'approve'
        ? { status: 'SANCTIONED', sanctionedById: user.id }
        : { status: 'REJECTED', rejectionReason: rejectionReason || 'No reason provided' },
    });
    return NextResponse.json({ message: `Loan ${action === 'approve' ? 'sanctioned' : 'rejected'}`, loan: updated });
  } catch {
    return NextResponse.json({ message: 'Server error' }, { status: 500 });
  }
}
