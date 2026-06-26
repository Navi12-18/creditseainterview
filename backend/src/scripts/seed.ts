import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient, Role } from '@prisma/client';

const prisma = new PrismaClient();

const seeds: { name: string; email: string; password: string; role: Role }[] = [
  { name: 'Admin User', email: 'admin@lms.com', password: 'Admin@123', role: 'Admin' },
  { name: 'Sales Executive', email: 'sales@lms.com', password: 'Sales@123', role: 'Sales' },
  { name: 'Sanction Executive', email: 'sanction@lms.com', password: 'Sanction@123', role: 'Sanction' },
  { name: 'Disbursement Executive', email: 'disbursement@lms.com', password: 'Disbursement@123', role: 'Disbursement' },
  { name: 'Collection Executive', email: 'collection@lms.com', password: 'Collection@123', role: 'Collection' },
  { name: 'Test Borrower', email: 'borrower@lms.com', password: 'Borrower@123', role: 'Borrower' },
];

async function seed() {
  await prisma.$connect();
  console.log('Connected to Supabase PostgreSQL\n');

  for (const s of seeds) {
    const existing = await prisma.user.findUnique({ where: { email: s.email } });
    if (existing) {
      console.log(`Skipping ${s.email} — already exists`);
      continue;
    }
    const hashed = await bcrypt.hash(s.password, 12);
    await prisma.user.create({ data: { name: s.name, email: s.email, password: hashed, role: s.role } });
    console.log(`Created [${s.role}] ${s.email}`);
  }

  console.log('\nLogin credentials:');
  seeds.forEach((s) => console.log(`  [${s.role.padEnd(12)}] ${s.email.padEnd(30)} : ${s.password}`));

  await prisma.$disconnect();
  process.exit(0);
}

seed().catch((err) => { console.error(err); process.exit(1); });
