import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAuth } from '@/lib/auth-helpers';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, error } = requireAuth(req, 'Admin', 'Collection');
  if (error) return error;
  try {
    const { utrNumber, amount, paymentDate } = await req.json();
    if (!utrNumber || !amount || !paymentDate)
      return NextResponse.json({ message: 'UTR number, amount and payment date are required' }, { status: 400 });

    const loan = await prisma.loanApplication.findUnique({ where: { id: params.id } });
    if (!loan) return NextResponse.json({ message: 'Loan not found' }, { status: 404 });
    if (loan.status !== 'DISBURSED')
      return NextResponse.json({ message: 'Loan is not in DISBURSED state' }, { status: 409 });

    const paymentAmount = Number(amount);
    const outstanding = loan.totalRepayment - loan.totalPaid;
    if (paymentAmount <= 0)
      return NextResponse.json({ message: 'Payment amount must be greater than 0' }, { status: 400 });
    if (paymentAmount > outstanding + 0.01)
      return NextResponse.json({ message: `Payment exceeds outstanding balance of ₹${outstanding.toFixed(2)}` }, { status: 400 });

    const existingUTR = await prisma.payment.findUnique({ where: { utrNumber } });
    if (existingUTR)
      return NextResponse.json({ message: 'UTR number already used' }, { status: 409 });

    const payment = await prisma.payment.create({
      data: { loanId: params.id, utrNumber, amount: paymentAmount, paymentDate: new Date(paymentDate), recordedById: user.id },
    });

    const newTotalPaid = loan.totalPaid + paymentAmount;
    const newStatus = newTotalPaid >= loan.totalRepayment - 0.01 ? 'CLOSED' : 'DISBURSED';
    const updatedLoan = await prisma.loanApplication.update({
      where: { id: params.id },
      data: { totalPaid: newTotalPaid, status: newStatus },
    });
    return NextResponse.json({ message: 'Payment recorded', payment, loan: updatedLoan }, { status: 201 });
  } catch (err: any) {
    if (err.code === 'P2002')
      return NextResponse.json({ message: 'UTR number already used' }, { status: 409 });
    return NextResponse.json({ message: 'Server error' }, { status: 500 });
  }
}
