import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function connectDB(): Promise<void> {
  await prisma.$connect();
  console.log('PostgreSQL (Supabase) connected');
}

export default prisma;
