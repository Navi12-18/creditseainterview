import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function si(principal: number, days: number) {
  const interest = (principal * 12 * days) / (365 * 100);
  return {
    simpleInterest: Math.round(interest * 100) / 100,
    totalRepayment: Math.round((principal + interest) * 100) / 100,
  };
}

async function upsertBorrower(name: string, email: string) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return existing;
  const hashed = await bcrypt.hash('Demo@1234', 10);
  return prisma.user.create({ data: { name, email, password: hashed, role: 'Borrower' } });
}

async function main() {
  await prisma.$connect();
  console.log('Connected\n');

  // Look up executive accounts (created by seed.ts)
  const sanctionExec  = await prisma.user.findUnique({ where: { email: 'sanction@lms.com' } });
  const disburseExec  = await prisma.user.findUnique({ where: { email: 'disbursement@lms.com' } });
  const collectExec   = await prisma.user.findUnique({ where: { email: 'collection@lms.com' } });

  if (!sanctionExec || !disburseExec || !collectExec) {
    console.error('Run `npm run seed` first to create executive accounts.');
    process.exit(1);
  }

  // ── 1. SALES LEADS (registered, no loan) ──────────────────────────────────
  const lead1 = await upsertBorrower('Priya Sharma', 'priya.sharma@demo.com');
  await prisma.borrowerProfile.upsert({
    where: { userId: lead1.id },
    create: {
      userId: lead1.id, fullName: 'Priya Sharma', pan: 'ABCPS1234F',
      dob: new Date('1995-04-12'), monthlySalary: 55000,
      employmentMode: 'Salaried', breApproved: true, breRejectionReasons: [],
    },
    update: {},
  });
  console.log('✓ Lead (BRE passed, no loan)   priya.sharma@demo.com');

  const lead2 = await upsertBorrower('Rohan Mehta', 'rohan.mehta@demo.com');
  // no profile — just registered
  console.log('✓ Lead (just registered)       rohan.mehta@demo.com');

  const lead3 = await upsertBorrower('Anita Joshi', 'anita.joshi@demo.com');
  await prisma.borrowerProfile.upsert({
    where: { userId: lead3.id },
    create: {
      userId: lead3.id, fullName: 'Anita Joshi', pan: 'XYZAJ5678K',
      dob: new Date('1990-08-22'), monthlySalary: 42000,
      employmentMode: 'SelfEmployed', breApproved: true, breRejectionReasons: [],
    },
    update: {},
  });
  console.log('✓ Lead (BRE passed, no loan)   anita.joshi@demo.com');

  // ── 2. SANCTION QUEUE (applied loans) ─────────────────────────────────────
  const app1 = await upsertBorrower('Vikram Nair', 'vikram.nair@demo.com');
  await prisma.borrowerProfile.upsert({
    where: { userId: app1.id },
    create: {
      userId: app1.id, fullName: 'Vikram Nair', pan: 'PQRVN2345G',
      dob: new Date('1988-01-30'), monthlySalary: 75000,
      employmentMode: 'Salaried', breApproved: true, breRejectionReasons: [],
    },
    update: {},
  });
  const existing1 = await prisma.loanApplication.findFirst({ where: { borrowerId: app1.id } });
  if (!existing1) {
    const calc1 = si(300000, 180);
    await prisma.loanApplication.create({
      data: {
        borrowerId: app1.id, amount: 300000, tenure: 180,
        ...calc1, salarySlipUrl: '/uploads/demo-slip.pdf', status: 'APPLIED',
      },
    });
  }
  console.log('✓ Sanction queue               vikram.nair@demo.com  (₹3,00,000 / 180 days)');

  const app2 = await upsertBorrower('Sneha Kulkarni', 'sneha.kulkarni@demo.com');
  await prisma.borrowerProfile.upsert({
    where: { userId: app2.id },
    create: {
      userId: app2.id, fullName: 'Sneha Kulkarni', pan: 'LMNSK9012H',
      dob: new Date('1993-11-05'), monthlySalary: 60000,
      employmentMode: 'Salaried', breApproved: true, breRejectionReasons: [],
    },
    update: {},
  });
  const existing2 = await prisma.loanApplication.findFirst({ where: { borrowerId: app2.id } });
  if (!existing2) {
    const calc2 = si(150000, 90);
    await prisma.loanApplication.create({
      data: {
        borrowerId: app2.id, amount: 150000, tenure: 90,
        ...calc2, salarySlipUrl: '/uploads/demo-slip.pdf', status: 'APPLIED',
      },
    });
  }
  console.log('✓ Sanction queue               sneha.kulkarni@demo.com  (₹1,50,000 / 90 days)');

  // ── 3. DISBURSEMENT QUEUE (sanctioned loans) ───────────────────────────────
  const dis1 = await upsertBorrower('Arjun Reddy', 'arjun.reddy@demo.com');
  await prisma.borrowerProfile.upsert({
    where: { userId: dis1.id },
    create: {
      userId: dis1.id, fullName: 'Arjun Reddy', pan: 'GHIAR3456J',
      dob: new Date('1985-06-18'), monthlySalary: 90000,
      employmentMode: 'Salaried', breApproved: true, breRejectionReasons: [],
    },
    update: {},
  });
  const existing3 = await prisma.loanApplication.findFirst({ where: { borrowerId: dis1.id } });
  if (!existing3) {
    const calc3 = si(500000, 365);
    await prisma.loanApplication.create({
      data: {
        borrowerId: dis1.id, amount: 500000, tenure: 365,
        ...calc3, salarySlipUrl: '/uploads/demo-slip.pdf',
        status: 'SANCTIONED', sanctionedById: sanctionExec.id,
      },
    });
  }
  console.log('✓ Disbursement queue           arjun.reddy@demo.com  (₹5,00,000 / 365 days)');

  // ── 4. COLLECTION (disbursed, partial payment) ────────────────────────────
  const col1 = await upsertBorrower('Meera Iyer', 'meera.iyer@demo.com');
  await prisma.borrowerProfile.upsert({
    where: { userId: col1.id },
    create: {
      userId: col1.id, fullName: 'Meera Iyer', pan: 'BCPMI6789L',
      dob: new Date('1991-03-25'), monthlySalary: 48000,
      employmentMode: 'Salaried', breApproved: true, breRejectionReasons: [],
    },
    update: {},
  });
  let colLoan = await prisma.loanApplication.findFirst({ where: { borrowerId: col1.id } });
  if (!colLoan) {
    const calc4 = si(200000, 120);
    colLoan = await prisma.loanApplication.create({
      data: {
        borrowerId: col1.id, amount: 200000, tenure: 120,
        ...calc4, salarySlipUrl: '/uploads/demo-slip.pdf',
        status: 'DISBURSED',
        sanctionedById: sanctionExec.id,
        disbursedById: disburseExec.id,
        totalPaid: 0,
      },
    });
    // Add one partial payment
    const payment1 = si(200000, 120);
    const partialAmt = Math.round(payment1.totalRepayment * 0.4 * 100) / 100;
    await prisma.payment.create({
      data: {
        loanId: colLoan.id,
        utrNumber: 'UTR2024DEMO001',
        amount: partialAmt,
        paymentDate: new Date('2024-12-01'),
        recordedById: collectExec.id,
      },
    });
    await prisma.loanApplication.update({
      where: { id: colLoan.id },
      data: { totalPaid: partialAmt },
    });
    console.log(`✓ Collection (40% paid)        meera.iyer@demo.com  (₹${partialAmt} of ₹${payment1.totalRepayment})`);
  } else {
    console.log('✓ Collection loan already exists for meera.iyer@demo.com');
  }

  // ── 5. CLOSED loan ────────────────────────────────────────────────────────
  const closed1 = await upsertBorrower('Karan Malhotra', 'karan.malhotra@demo.com');
  await prisma.borrowerProfile.upsert({
    where: { userId: closed1.id },
    create: {
      userId: closed1.id, fullName: 'Karan Malhotra', pan: 'STUKM4567M',
      dob: new Date('1987-09-14'), monthlySalary: 65000,
      employmentMode: 'Salaried', breApproved: true, breRejectionReasons: [],
    },
    update: {},
  });
  const existingClosed = await prisma.loanApplication.findFirst({ where: { borrowerId: closed1.id } });
  if (!existingClosed) {
    const calc5 = si(100000, 60);
    const closedLoan = await prisma.loanApplication.create({
      data: {
        borrowerId: closed1.id, amount: 100000, tenure: 60,
        ...calc5, salarySlipUrl: '/uploads/demo-slip.pdf',
        status: 'CLOSED',
        sanctionedById: sanctionExec.id,
        disbursedById: disburseExec.id,
        totalPaid: calc5.totalRepayment,
      },
    });
    await prisma.payment.create({
      data: {
        loanId: closedLoan.id,
        utrNumber: 'UTR2024DEMO002',
        amount: calc5.totalRepayment,
        paymentDate: new Date('2024-11-15'),
        recordedById: collectExec.id,
      },
    });
    console.log(`✓ Closed loan                  karan.malhotra@demo.com  (₹${calc5.totalRepayment} fully repaid)`);
  }

  console.log('\n─────────────────────────────────────────────────────');
  console.log('Demo borrower password for all above: Demo@1234');
  console.log('─────────────────────────────────────────────────────\n');

  await prisma.$disconnect();
  process.exit(0);
}

main().catch((err) => { console.error(err); process.exit(1); });
