import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import prisma from '../config/db';

// SALES — borrowers who haven't applied yet
export async function getSalesLeads(_req: AuthRequest, res: Response): Promise<void> {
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
    res.json({ leads });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
}

// SANCTION — applied loans
export async function getSanctionQueue(_req: AuthRequest, res: Response): Promise<void> {
  try {
    const loans = await prisma.loanApplication.findMany({
      where: { status: 'APPLIED' },
      include: {
        borrower: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const borrowerIds = loans.map((l) => l.borrowerId);
    const profiles = await prisma.borrowerProfile.findMany({
      where: { userId: { in: borrowerIds } },
    });
    const profileMap = new Map(profiles.map((p) => [p.userId, p]));

    const result = loans.map((loan) => ({
      ...loan,
      borrowerProfile: profileMap.get(loan.borrowerId) || null,
    }));

    res.json({ loans: result });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
}

export async function sanctionDecision(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const { action, rejectionReason } = req.body;

    if (!['approve', 'reject'].includes(action)) {
      res.status(400).json({ message: 'Action must be approve or reject' });
      return;
    }

    const loan = await prisma.loanApplication.findUnique({ where: { id } });
    if (!loan) { res.status(404).json({ message: 'Loan not found' }); return; }
    if (loan.status !== 'APPLIED') {
      res.status(409).json({ message: 'Loan is not in APPLIED state' });
      return;
    }

    const updated = await prisma.loanApplication.update({
      where: { id },
      data:
        action === 'approve'
          ? { status: 'SANCTIONED', sanctionedById: req.user!.id }
          : { status: 'REJECTED', rejectionReason: rejectionReason || 'No reason provided' },
    });

    res.json({ message: `Loan ${action === 'approve' ? 'sanctioned' : 'rejected'}`, loan: updated });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
}

// DISBURSEMENT — sanctioned loans
export async function getDisbursementQueue(_req: AuthRequest, res: Response): Promise<void> {
  try {
    const loans = await prisma.loanApplication.findMany({
      where: { status: 'SANCTIONED' },
      include: { borrower: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ loans });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
}

export async function disburseLoan(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const loan = await prisma.loanApplication.findUnique({ where: { id } });
    if (!loan) { res.status(404).json({ message: 'Loan not found' }); return; }
    if (loan.status !== 'SANCTIONED') {
      res.status(409).json({ message: 'Loan is not in SANCTIONED state' });
      return;
    }
    const updated = await prisma.loanApplication.update({
      where: { id },
      data: { status: 'DISBURSED', disbursedById: req.user!.id },
    });
    res.json({ message: 'Loan disbursed', loan: updated });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
}

// COLLECTION — disbursed loans + payments
export async function getCollectionQueue(_req: AuthRequest, res: Response): Promise<void> {
  try {
    const loans = await prisma.loanApplication.findMany({
      where: { status: { in: ['DISBURSED', 'CLOSED'] } },
      include: {
        borrower: { select: { id: true, name: true, email: true } },
        payments: { orderBy: { paymentDate: 'desc' } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ loans });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
}

export async function recordPayment(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const { utrNumber, amount, paymentDate } = req.body;

    if (!utrNumber || !amount || !paymentDate) {
      res.status(400).json({ message: 'UTR number, amount and payment date are required' });
      return;
    }

    const loan = await prisma.loanApplication.findUnique({ where: { id } });
    if (!loan) { res.status(404).json({ message: 'Loan not found' }); return; }
    if (loan.status !== 'DISBURSED') {
      res.status(409).json({ message: 'Loan is not in DISBURSED state' });
      return;
    }

    const paymentAmount = Number(amount);
    const outstanding = loan.totalRepayment - loan.totalPaid;
    if (paymentAmount <= 0) {
      res.status(400).json({ message: 'Payment amount must be greater than 0' });
      return;
    }
    if (paymentAmount > outstanding + 0.01) {
      res.status(400).json({ message: `Payment exceeds outstanding balance of ₹${outstanding.toFixed(2)}` });
      return;
    }

    const existingUTR = await prisma.payment.findUnique({ where: { utrNumber } });
    if (existingUTR) {
      res.status(409).json({ message: 'UTR number already used' });
      return;
    }

    const payment = await prisma.payment.create({
      data: {
        loanId: id,
        utrNumber,
        amount: paymentAmount,
        paymentDate: new Date(paymentDate),
        recordedById: req.user!.id,
      },
    });

    const newTotalPaid = loan.totalPaid + paymentAmount;
    const newStatus = newTotalPaid >= loan.totalRepayment - 0.01 ? 'CLOSED' : 'DISBURSED';
    const updatedLoan = await prisma.loanApplication.update({
      where: { id },
      data: { totalPaid: newTotalPaid, status: newStatus },
    });

    res.status(201).json({ message: 'Payment recorded', payment, loan: updatedLoan });
  } catch (err: any) {
    if (err.code === 'P2002') {
      res.status(409).json({ message: 'UTR number already used' });
      return;
    }
    res.status(500).json({ message: 'Server error' });
  }
}

export async function getLoanPayments(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const payments = await prisma.payment.findMany({
      where: { loanId: id },
      orderBy: { paymentDate: 'desc' },
    });
    res.json({ payments });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
}
