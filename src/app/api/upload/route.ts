import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { denyUnlessAdmin } from '@/lib/admin-auth';
import { saveUpload } from '@/lib/uploads';

const EXTENSIONS: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

/** Dashboard: bukti transfer trip. Disimpan di folder uploads/, hanya bisa dibuka admin. */
export async function POST(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const file = (await request.formData().catch(() => null))?.get('file');
  const extension = file instanceof File ? EXTENSIONS[file.type] : undefined;
  if (!(file instanceof File) || !extension) {
    return NextResponse.json({ success: false, error: 'Kirim foto JPG, PNG, atau WebP.' }, { status: 400 });
  }
  if (file.size > 10 * 1024 * 1024) return NextResponse.json({ success: false, error: 'Ukuran foto maksimal 10 MB.' }, { status: 413 });

  const base64 = Buffer.from(await file.arrayBuffer()).toString('base64');
  return NextResponse.json({ success: true, url: saveUpload(`TRIP_${randomUUID()}.${extension}`, base64) });
}
