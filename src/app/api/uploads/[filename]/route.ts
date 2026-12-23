import { NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs';
import { isAdmin } from '@/lib/admin-auth';
import { resolveUpload } from '@/lib/uploads';

const CONTENT_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf',
};

// Berisi foto identitas pelanggan: jangan disimpan di cache browser maupun proxy.
const HEADERS = {
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
};

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers: HEADERS });
}

export async function GET(_request: Request, { params }: { params: Promise<{ filename: string }> }) {
  if (!(await isAdmin())) return fail('Unauthorized', 401);

  const { filename } = await params;
  const filePath = resolveUpload(filename);
  if (!filePath) return fail('Invalid filename', 400);

  try {
    const file = await fs.promises.readFile(filePath);
    const contentType = CONTENT_TYPES[path.extname(filename).toLowerCase()] ?? 'application/octet-stream';
    return new NextResponse(new Uint8Array(file), { headers: { ...HEADERS, 'Content-Type': contentType } });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return fail('File not found', 404);
    console.error('Error serving file:', error);
    return fail('Internal Server Error', 500);
  }
}
