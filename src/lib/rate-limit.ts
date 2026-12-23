/**
 * Pembatas sederhana, disimpan di memori server. Cukup untuk menahan tebak-tebakan kode dan PIN.
 * Hilang saat server restart. Alamat IP dari x-forwarded-for hanya bisa dipercaya kalau pengunjung lewat Caddy.
 */
const hits = new Map<string, number[]>();
const LONGEST_WINDOW_MS = 15 * 60_000;

const keyFor = (bucket: string, request?: Request) => {
  if (!request) return bucket;
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'lokal';
  return `${bucket}:${ip}`;
};

const recent = (key: string, windowMs: number) => (hits.get(key) ?? []).filter((time) => Date.now() - time < windowMs);

/** Jumlah kejadian dalam jangka waktu terakhir. Tanpa `request`, dihitung untuk semua pengunjung. */
export const countHits = (bucket: string, windowMs: number, request?: Request) => recent(keyFor(bucket, request), windowMs).length;

/** Mencatat satu kejadian. Fungsi yang dikembalikan membatalkannya. */
export const recordHit = (bucket: string, request?: Request) => {
  // Buang yang sudah kedaluwarsa saja, supaya banjir alamat IP tidak menghapus hitungan yang masih berlaku.
  if (hits.size > 5000) for (const key of hits.keys()) if (recent(key, LONGEST_WINDOW_MS).length === 0) hits.delete(key);
  const key = keyFor(bucket, request);
  const time = Date.now();
  hits.set(key, [...recent(key, LONGEST_WINDOW_MS), time]);
  return () => {
    const times = hits.get(key) ?? [];
    const index = times.indexOf(time);
    if (index !== -1) hits.set(key, times.toSpliced(index, 1));
  };
};

export function rateLimited(request: Request, bucket: string, limit: number, windowMs: number) {
  recordHit(bucket, request);
  return countHits(bucket, windowMs, request) > limit;
}

const MISS = { bucket: 'kode-salah', limit: 15, windowMs: 10 * 60_000 };

/**
 * Kode booking adalah satu-satunya kunci tiket, jadi salah kode dihitung bersama di semua API yang menerimanya.
 * Pelanggan dengan kode yang benar tidak menambah hitungan ini.
 */
export const recordCodeMiss = (request: Request) => recordHit(MISS.bucket, request);
export const tooManyCodeMisses = (request: Request) => countHits(MISS.bucket, MISS.windowMs, request) >= MISS.limit;

export const TOO_MANY = 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.';
