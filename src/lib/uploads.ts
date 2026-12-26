import { randomUUID } from 'crypto';
import fs from 'fs';
import path from 'path';

/**
 * Foto KTP, wajah, bukti transfer, dan tanda tangan pelanggan.
 * Sengaja di luar public/ supaya tidak ikut disajikan sebagai file statis.
 * wa-server.js (pembersih berkala) dan docker-compose.yml memakai folder yang sama.
 */
const UPLOADS_DIR = path.join(process.cwd(), 'uploads');

/** Lokasi file unggahan, atau null kalau namanya mencoba keluar dari folder. */
export function resolveUpload(filename: string) {
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(filename)) return null;
  return path.join(UPLOADS_DIR, filename);
}

/** Simpan gambar base64 (boleh berupa data URL) dan kembalikan alamatnya, yang hanya bisa dibuka admin. */
export function saveUpload(filename: string, base64Data: string) {
  // Nama file memuat orderId/sessionId kiriman klien, jadi karakter selain nama file biasa dibuang.
  const safeName = filename.replace(/[^A-Za-z0-9._-]/g, '_');
  const filePath = resolveUpload(safeName);
  if (!filePath) throw new Error('Nama file tidak valid');

  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  fs.writeFileSync(filePath, Buffer.from(base64Data.split(',')[1] || base64Data, 'base64'));
  return `/uploads/${safeName}`;
}

/** Hanya tautan yang boleh dicatat di Sheets. Isi foto (base64) melewati batas 50.000 karakter per sel. */
export function sheetLink(value: unknown) {
  return typeof value === 'string' && /^(\/uploads\/|https?:\/\/)/.test(value) ? value : '';
}

/**
 * Bukti transfer kiriman dashboard: foto disimpan, tautan lama (termasuk ImgBB) dipakai apa adanya.
 * Satu pesanan bisa dibayar beberapa kali, jadi nama filenya selalu baru supaya bukti sebelumnya tidak tertimpa.
 */
export function saveProof(name: string, photo: unknown) {
  if (typeof photo !== 'string' || !photo.startsWith('data:')) return sheetLink(photo);
  try {
    return saveUpload(`${name}_${randomUUID().slice(0, 8)}.jpg`, photo);
  } catch (error) {
    console.error('Bukti transfer gagal disimpan:', error);
    return 'Gagal Upload';
  }
}
