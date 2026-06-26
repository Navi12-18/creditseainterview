import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAuth } from '@/lib/auth-helpers';
import { runBRE } from '@/lib/bre';
import { EmploymentMode } from '@prisma/client';

export async function POST(req: NextRequest) {
  const { user, error } = requireAuth(req, 'Borrower');
  if (error) return error;
  try {
    const { fullName, pan, dob, monthlySalary, employmentMode } = await req.json();
    if (!fullName || !pan || !dob || !monthlySalary || !employmentMode)
      return NextResponse.json({ message: 'All fields are required' }, { status: 400 });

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
    const prismaMode = modeMap[employmentMode];
    if (!prismaMode)
      return NextResponse.json({ message: 'Invalid employment mode' }, { status: 400 });

    const profile = await prisma.borrowerProfile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id, fullName, pan: pan.toUpperCase(), dob: dobDate,
        monthlySalary: Number(monthlySalary), employmentMode: prismaMode,
        breApproved: breResult.approved, breRejectionReasons: breResult.reasons,
      },
      update: {
        fullName, pan: pan.toUpperCase(), dob: dobDate,
        monthlySalary: Number(monthlySalary), employmentMode: prismaMode,
        breApproved: breResult.approved, breRejectionReasons: breResult.reasons,
      },
    });

    if (!breResult.approved)
      return NextResponse.json({ message: 'BRE check failed', reasons: breResult.reasons, profile }, { status: 422 });

    return NextResponse.json({ message: 'Personal details saved', profile });
  } catch {
    return NextResponse.json({ message: 'Server error' }, { status: 500 });
  }
}
