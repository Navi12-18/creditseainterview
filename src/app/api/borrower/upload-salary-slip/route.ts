import { NextRequest, NextResponse } from 'next/server';
import { writeFile } from 'fs/promises';
import { join } from 'path';
import os from 'os';
import { requireAuth } from '@/lib/auth-helpers';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const { error } = requireAuth(req, 'Borrower');
  if (error) return error;
  try {
    const formData = await req.formData();
    const file = formData.get('salarySlip') as File | null;

    if (!file) return NextResponse.json({ message: 'No file uploaded' }, { status: 400 });

    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (!allowed.includes(file.type))
      return NextResponse.json({ message: 'Only PDF, JPG, and PNG files are allowed' }, { status: 400 });

    if (file.size > 5 * 1024 * 1024)
      return NextResponse.json({ message: 'File size must be under 5 MB' }, { status: 400 });

    const ext = file.name.split('.').pop();
    const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}.${ext}`;
    const bytes = await file.arrayBuffer();
    await writeFile(join(os.tmpdir(), filename), Buffer.from(bytes));

    return NextResponse.json({ message: 'File uploaded', fileUrl: `/api/uploads/${filename}` });
  } catch {
    return NextResponse.json({ message: 'Upload failed' }, { status: 500 });
  }
}
