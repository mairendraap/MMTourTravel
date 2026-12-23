import { NextResponse } from 'next/server';
import { denyUnlessAdmin } from '@/lib/admin-auth';
import { MAX_MEDIA_BYTES, saveMedia } from '@/lib/media';

/** Mode admin di landing: unggah foto alat atau tempat wisata. Isi permintaan adalah gambarnya langsung. */
export async function POST(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const tooBig = () => NextResponse.json({ success: false, error: 'Ukuran foto maksimal 6 MB.' }, { status: 413 });
  if (Number(request.headers.get('content-length')) > MAX_MEDIA_BYTES) return tooBig();
  const data = Buffer.from(await request.arrayBuffer());
  if (data.length > MAX_MEDIA_BYTES) return tooBig();

  try {
    const url = await saveMedia(data);
    if (!url) return NextResponse.json({ success: false, error: 'Kirim foto JPG, PNG, atau WebP.' }, { status: 400 });
    return NextResponse.json({ success: true, url });
  } catch (error) {
    console.error('Gagal menyimpan foto:', error);
    return NextResponse.json({ success: false, error: 'Foto belum tersimpan. Coba lagi.' }, { status: 500 });
  }
}
