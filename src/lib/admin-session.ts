import { createHmac, timingSafeEqual } from 'crypto';

export const ADMIN_COOKIE = 'mmtourandtravel_auth';
/** Staf login ulang seminggu sekali. */
export const SESSION_SECONDS = 60 * 60 * 24 * 7;

/**
 * Kunci penanda tangan sesi. Diturunkan dari kunci akun layanan Google yang memang wajib ada di .env.local,
 * jadi tidak perlu pengaturan baru. Isi ADMIN_SESSION_SECRET kalau ingin kunci sendiri: menggantinya
 * langsung mengeluarkan semua perangkat yang sedang login.
 */
const signingKey = () => {
  const source = process.env.ADMIN_SESSION_SECRET?.trim() || process.env.GOOGLE_PRIVATE_KEY;
  if (!source) throw new Error('Isi ADMIN_SESSION_SECRET atau GOOGLE_PRIVATE_KEY di .env.local supaya admin bisa login.');
  return createHmac('sha256', source).update('mmt-admin-session-v1').digest();
};

const sign = (expires: string) => createHmac('sha256', signingKey()).update(expires).digest('base64url');

/** Membandingkan dua teks tanpa membocorkan lewat lamanya proses, di huruf mana keduanya berbeda. */
export const sameText = (a: string, b: string) => {
  const digest = (value: string) => createHmac('sha256', 'banding').update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
};

/** Isi cookie: waktu kedaluwarsa dan tanda tangannya. Tidak bisa dibuat tanpa kunci di server. */
export const createSession = () => {
  const expires = String(Date.now() + SESSION_SECONDS * 1000);
  return `${expires}.${sign(expires)}`;
};

export const isValidSession = (token: string | undefined) => {
  const [expires, signature, ...rest] = token?.split('.') ?? [];
  if (!expires || !signature || rest.length > 0 || !/^\d{13}$/.test(expires)) return false;
  if (Number(expires) < Date.now()) return false;
  try {
    return sameText(signature, sign(expires));
  } catch (error) {
    console.error('Sesi admin tidak bisa diperiksa:', error);
    return false;
  }
};
