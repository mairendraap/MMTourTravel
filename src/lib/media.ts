import { randomUUID } from 'crypto';
import { mkdir, readFile, writeFile } from 'fs/promises';
import path from 'path';

/**
 * Foto alat dan tempat wisata yang diunggah admin. Terbuka untuk umum, jadi foldernya terpisah dari
 * foto pelanggan di uploads/. Tetap di dalam uploads/ supaya ikut tersimpan di volume Docker.
 */
const MEDIA_DIR = path.join(process.cwd(), 'uploads', 'site');

export const MAX_MEDIA_BYTES = 6 * 1024 * 1024;

const TYPES: Record<string, string> = { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png' };

/** Jenis gambar dilihat dari isinya, bukan dari nama atau tipe yang dikirim browser. */
const detect = (data: Buffer) => {
  if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';
  if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (data.subarray(0, 4).toString('latin1') === 'RIFF' && data.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp';
  return null;
};

/** Menyimpan foto dan mengembalikan alamatnya, atau null kalau isinya bukan gambar. */
export async function saveMedia(data: Buffer) {
  const extension = detect(data);
  if (!extension) return null;
  const name = `${randomUUID()}.${extension}`;
  await mkdir(MEDIA_DIR, { recursive: true });
  await writeFile(path.join(MEDIA_DIR, name), data);
  return `/api/media/${name}`;
}

export async function readMedia(filename: string) {
  const [, extension] = /^[a-f0-9-]+\.(webp|jpg|png)$/.exec(filename) ?? [];
  if (!extension) return null;
  try {
    return { data: await readFile(path.join(MEDIA_DIR, filename)), type: TYPES[extension] };
  } catch {
    return null;
  }
}
