import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function si(principal: number, days: number) {
  const interest = (principal * 12 * days) / (365 * 100);
  return { simpleInterest: Math.round(interest * 100) / 100, totalRepayment: Math.round((principal + interest) * 100) / 100 };
}

async function upsertBorrower(name: string, email: string) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return existing;
  const hashed = await bcrypt.hash('Demo@1234', 10);
  return prisma.user.create({ data: { name, email, password: hashed, role: 'Borrower' } });
}

async function main() {
  await prisma.$connect();
  const sanctionExec = await prisma.user.findUnique({ where: { email: 'sanction@lms.com' } });
  const disburseExec = await prisma.user.findUnique({ where: { email: 'disbursement@lms.com' } });
  const collectExec  = await prisma.user.findUnique({ where: { email: 'collection@lms.com' } });
  if (!sanctionExec || !disburseExec || !collectExec) {
    console.error('Run `npm run seed` first.'); process.exit(1);
  }

  // Sales leads
  const lead1 = await upsertBorrower('Priya Sharma', 'priya.sharma@demo.com');
  await prisma.borrowerProfile.upsert({ where: { userId: lead1.id }, create: { userId: lead1.id, fullName: 'Priya Sharma', pan: 'ABCPS1234F', dob: new Date('1995-04-12'), monthlySalary: 55000, employmentMode: 'Salaried', breApproved: true, breRejectionReasons: [] }, update: {} });
  console.log('✓ Lead (BRE passed)  priya.sharma@demo.com');

  await upsertBorrower('Rohan Mehta', 'rohan.mehta@demo.com');
  console.log('✓ Lead (registered)  rohan.mehta@demo.com');

  // Sanction queue
  const app1 = await upsertBorrower('Vikram Nair', 'vikram.nair@demo.com');
  await prisma.borrowerProfile.upsert({ where: { userId: app1.id }, create: { userId: app1.id, fullName: 'Vikram Nair', pan: 'PQRVN2345G', dob: new Date('1988-01-30'), monthlySalary: 75000, employmentMode: 'Salaried', breApproved: true, breRejectionReasons: [] }, update: {} });
  if (!await prisma.loanApplication.findFirst({ where: { borrowerId: app1.id } })) {
    await prisma.loanApplication.create({ data: { borrowerId: app1.id, amount: 300000, tenure: 180, ...si(300000, 180), salarySlipUrl: '', status: 'APPLIED' } });
  }
  console.log('✓ Sanction queue     vikram.nair@demo.com  ₹3,00,000/180d');

  const app2 = await upsertBorrower('Sneha Kulkarni', 'sneha.kulkarni@demo.com');
  await prisma.borrowerProfile.upsert({ where: { userId: app2.id }, create: { userId: app2.id, fullName: 'Sneha Kulkarni', pan: 'LMNSK9012H', dob: new Date('1993-11-05'), monthlySalary: 60000, employmentMode: 'Salaried', breApproved: true, breRejectionReasons: [] }, update: {} });
  if (!await prisma.loanApplication.findFirst({ where: { borrowerId: app2.id } })) {
    await prisma.loanApplication.create({ data: { borrowerId: app2.id, amount: 150000, tenure: 90, ...si(150000, 90), salarySlipUrl: '', status: 'APPLIED' } });
  }
  console.log('✓ Sanction queue     sneha.kulkarni@demo.com  ₹1,50,000/90d');

  // Disbursement queue
  const dis1 = await upsertBorrower('Arjun Reddy', 'arjun.reddy@demo.com');
  await prisma.borrowerProfile.upsert({ where: { userId: dis1.id }, create: { userId: dis1.id, fullName: 'Arjun Reddy', pan: 'GHIAR3456J', dob: new Date('1985-06-18'), monthlySalary: 90000, employmentMode: 'Salaried', breApproved: true, breRejectionReasons: [] }, update: {} });
  if (!await prisma.loanApplication.findFirst({ where: { borrowerId: dis1.id } })) {
    await prisma.loanApplication.create({ data: { borrowerId: dis1.id, amount: 500000, tenure: 365, ...si(500000, 365), salarySlipUrl: '', status: 'SANCTIONED', sanctionedById: sanctionExec.id } });
  }
  console.log('✓ Disbursement queue arjun.reddy@demo.com  ₹5,00,000/365d');

  // Collection — partial payment
  const col1 = await upsertBorrower('Meera Iyer', 'meera.iyer@demo.com');
  await prisma.borrowerProfile.upsert({ where: { userId: col1.id }, create: { userId: col1.id, fullName: 'Meera Iyer', pan: 'BCPMI6789L', dob: new Date('1991-03-25'), monthlySalary: 48000, employmentMode: 'Salaried', breApproved: true, breRejectionReasons: [] }, update: {} });
  let colLoan = await prisma.loanApplication.findFirst({ where: { borrowerId: col1.id } });
  if (!colLoan) {
    const calc = si(200000, 120);
    colLoan = await prisma.loanApplication.create({ data: { borrowerId: col1.id, amount: 200000, tenure: 120, ...calc, salarySlipUrl: '', status: 'DISBURSED', sanctionedById: sanctionExec.id, disbursedById: disburseExec.id, totalPaid: 0 } });
    const partial = Math.round(calc.totalRepayment * 0.4 * 100) / 100;
    await prisma.payment.create({ data: { loanId: colLoan.id, utrNumber: 'UTR2024DEMO001', amount: partial, paymentDate: new Date('2024-12-01'), recordedById: collectExec.id } });
    await prisma.loanApplication.update({ where: { id: colLoan.id }, data: { totalPaid: partial } });
    console.log(`✓ Collection (40%)   meera.iyer@demo.com  ₹${partial} paid`);
  }

  // Closed loan
  const cl1 = await upsertBorrower('Karan Malhotra', 'karan.malhotra@demo.com');
  await prisma.borrowerProfile.upsert({ where: { userId: cl1.id }, create: { userId: cl1.id, fullName: 'Karan Malhotra', pan: 'STUKM4567M', dob: new Date('1987-09-14'), monthlySalary: 65000, employmentMode: 'Salaried', breApproved: true, breRejectionReasons: [] }, update: {} });
  if (!await prisma.loanApplication.findFirst({ where: { borrowerId: cl1.id } })) {
    const calc = si(100000, 60);
    const loan = await prisma.loanApplication.create({ data: { borrowerId: cl1.id, amount: 100000, tenure: 60, ...calc, salarySlipUrl: '', status: 'CLOSED', sanctionedById: sanctionExec.id, disbursedById: disburseExec.id, totalPaid: calc.totalRepayment } });
    await prisma.payment.create({ data: { loanId: loan.id, utrNumber: 'UTR2024DEMO002', amount: calc.totalRepayment, paymentDate: new Date('2024-11-15'), recordedById: collectExec.id } });
    console.log(`✓ Closed             karan.malhotra@demo.com  ₹${calc.totalRepayment} fully paid`);
  }

  console.log('\nDemo password for all borrowers: Demo@1234');
  await prisma.$disconnect();
}

main().catch((err) => { console.error(err); process.exit(1); });
