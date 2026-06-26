import { NextRequest, NextResponse } from 'next/server';
import { readFile } from 'fs/promises';
import { join } from 'path';
import os from 'os';

export async function GET(_req: NextRequest, { params }: { params: { filename: string } }) {
  try {
    const file = await readFile(join(os.tmpdir(), params.filename));
    return new NextResponse(file);
  } catch {
    return NextResponse.json({ message: 'File not found' }, { status: 404 });
  }
}
