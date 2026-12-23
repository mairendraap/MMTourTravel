import { NextResponse } from 'next/server';
import { denyUnlessAdmin } from '@/lib/admin-auth';

/** Tempat foto lama disimpan. Alamat lain ditolak supaya server tidak bisa disuruh membuka jaringan internal. */
const ALLOWED_HOSTS = ['i.ibb.co', 'ibb.co', 'drive.google.com', 'lh3.googleusercontent.com'];

/** Dashboard: mengambil foto dari luar supaya bisa ikut dicetak di nota. */
export async function GET(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const url = URL.parse(new URL(request.url).searchParams.get('url') ?? '');
  if (!url || url.protocol !== 'https:' || !ALLOWED_HOSTS.includes(url.hostname)) {
    return NextResponse.json({ error: 'Alamat gambar tidak diizinkan.' }, { status: 400 });
  }

  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    const contentType = response.headers.get('content-type') ?? '';
    // SVG ditolak karena bisa berisi skrip.
    if (!response.ok || !contentType.startsWith('image/') || contentType.includes('svg')) throw new Error(`Bukan gambar (${response.status})`);
    return new NextResponse(await response.arrayBuffer(), {
      headers: { 'Content-Type': contentType, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' },
    });
  } catch (error) {
    console.error('Proxy image error:', error);
    return NextResponse.json({ error: 'Gagal mengambil gambar.' }, { status: 502 });
  }
}
