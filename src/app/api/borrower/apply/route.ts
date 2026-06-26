import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAuth } from '@/lib/auth-helpers';
import { calculateLoan } from '@/lib/loanCalculator';

export async function POST(req: NextRequest) {
  const { user, error } = requireAuth(req, 'Borrower');
  if (error) return error;
  try {
    const { amount, tenure, salarySlipUrl } = await req.json();

    const profile = await prisma.borrowerProfile.findUnique({ where: { userId: user.id } });
    if (!profile?.breApproved)
      return NextResponse.json({ message: 'Please complete and pass the eligibility check first' }, { status: 403 });

    const existingActive = await prisma.loanApplication.findFirst({
      where: { borrowerId: user.id, status: { in: ['APPLIED', 'SANCTIONED', 'DISBURSED'] } },
    });
    if (existingActive)
      return NextResponse.json({ message: 'You already have an active loan application' }, { status: 409 });

    const loanAmount = Number(amount);
    const loanTenure = Number(tenure);

    if (loanAmount < 50000 || loanAmount > 500000)
      return NextResponse.json({ message: 'Loan amount must be between ₹50,000 and ₹5,00,000' }, { status: 400 });
    if (loanTenure < 30 || loanTenure > 365)
      return NextResponse.json({ message: 'Tenure must be between 30 and 365 days' }, { status: 400 });

    const { simpleInterest, totalRepayment } = calculateLoan(loanAmount, loanTenure);
    const loan = await prisma.loanApplication.create({
      data: {
        borrowerId: user.id, amount: loanAmount, tenure: loanTenure,
        simpleInterest, totalRepayment, salarySlipUrl: salarySlipUrl || '', status: 'APPLIED',
      },
    });
    return NextResponse.json({ message: 'Loan application submitted', loan }, { status: 201 });
  } catch {
    return NextResponse.json({ message: 'Server error' }, { status: 500 });
  }
}
