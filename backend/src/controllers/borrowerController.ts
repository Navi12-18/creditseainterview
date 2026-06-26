import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import prisma from '../config/db';
import { runBRE } from '../services/bre';
import { calculateLoan } from '../utils/loanCalculator';
import { EmploymentMode } from '@prisma/client';

export async function savePersonalDetails(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { fullName, pan, dob, monthlySalary, employmentMode } = req.body;
    if (!fullName || !pan || !dob || !monthlySalary || !employmentMode) {
      res.status(400).json({ message: 'All fields are required' });
      return;
    }

    const dobDate = new Date(dob);
    const breResult = runBRE({
      pan: pan.toUpperCase(),
      dob: dobDate,
      monthlySalary: Number(monthlySalary),
      employmentMode,
    });

    const modeMap: Record<string, EmploymentMode> = {
      Salaried: 'Salaried',
      'Self-Employed': 'SelfEmployed',
      Unemployed: 'Unemployed',
    };
    const prismaMode = modeMap[employmentMode] as EmploymentMode;
    if (!prismaMode) {
      res.status(400).json({ message: 'Invalid employment mode' });
      return;
    }

    const profile = await prisma.borrowerProfile.upsert({
      where: { userId: req.user!.id },
      create: {
        userId: req.user!.id,
        fullName,
        pan: pan.toUpperCase(),
        dob: dobDate,
        monthlySalary: Number(monthlySalary),
        employmentMode: prismaMode,
        breApproved: breResult.approved,
        breRejectionReasons: breResult.reasons,
      },
      update: {
        fullName,
        pan: pan.toUpperCase(),
        dob: dobDate,
        monthlySalary: Number(monthlySalary),
        employmentMode: prismaMode,
        breApproved: breResult.approved,
        breRejectionReasons: breResult.reasons,
      },
    });

    if (!breResult.approved) {
      res.status(422).json({ message: 'BRE check failed', reasons: breResult.reasons, profile });
      return;
    }

    res.json({ message: 'Personal details saved', profile });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
}

export async function uploadSalarySlip(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.file) {
      res.status(400).json({ message: 'No file uploaded' });
      return;
    }
    const fileUrl = `/uploads/${req.file.filename}`;
    res.json({ message: 'File uploaded', fileUrl });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
}

export async function applyLoan(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { amount, tenure, salarySlipUrl } = req.body;

    const profile = await prisma.borrowerProfile.findUnique({ where: { userId: req.user!.id } });
    if (!profile || !profile.breApproved) {
      res.status(403).json({ message: 'Please complete and pass the eligibility check first' });
      return;
    }

    const existingActive = await prisma.loanApplication.findFirst({
      where: {
        borrowerId: req.user!.id,
        status: { in: ['APPLIED', 'SANCTIONED', 'DISBURSED'] },
      },
    });
    if (existingActive) {
      res.status(409).json({ message: 'You already have an active loan application' });
      return;
    }

    const loanAmount = Number(amount);
    const loanTenure = Number(tenure);

    if (loanAmount < 50000 || loanAmount > 500000) {
      res.status(400).json({ message: 'Loan amount must be between ₹50,000 and ₹5,00,000' });
      return;
    }
    if (loanTenure < 30 || loanTenure > 365) {
      res.status(400).json({ message: 'Tenure must be between 30 and 365 days' });
      return;
    }

    const { simpleInterest, totalRepayment } = calculateLoan(loanAmount, loanTenure);

    const loan = await prisma.loanApplication.create({
      data: {
        borrowerId: req.user!.id,
        amount: loanAmount,
        tenure: loanTenure,
        simpleInterest,
        totalRepayment,
        salarySlipUrl: salarySlipUrl || '',
        status: 'APPLIED',
      },
    });

    res.status(201).json({ message: 'Loan application submitted', loan });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
}

export async function getMyLoans(req: AuthRequest, res: Response): Promise<void> {
  try {
    const loans = await prisma.loanApplication.findMany({
      where: { borrowerId: req.user!.id },
      orderBy: { createdAt: 'desc' },
    });
    const profile = await prisma.borrowerProfile.findUnique({ where: { userId: req.user!.id } });
    res.json({ loans, profile });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
}

export async function getMyProfile(req: AuthRequest, res: Response): Promise<void> {
  try {
    const profile = await prisma.borrowerProfile.findUnique({ where: { userId: req.user!.id } });
    res.json({ profile });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
}
