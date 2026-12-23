import { readMedia } from '@/lib/media';

/** Foto alat dan tempat wisata untuk landing. Terbuka untuk umum. */
export async function GET(_request: Request, { params }: { params: Promise<{ filename: string }> }) {
  const media = await readMedia((await params).filename);
  if (!media) return new Response('Tidak ditemukan', { status: 404 });
  return new Response(new Uint8Array(media.data), {
    // Nama file acak dan isinya tidak pernah diganti, jadi boleh disimpan lama di browser.
    headers: { 'Content-Type': media.type, 'Cache-Control': 'public, max-age=31536000, immutable' },
  });
}
