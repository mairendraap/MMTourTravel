/**
 * Teks dari pengunjung sebelum masuk spreadsheet. Teks yang diawali = + - @ dibaca Google Sheets dan Excel
 * sebagai rumus, dan rumus seperti IMPORTXML bisa mengirim isi database ke luar. Awalan itu dibuang.
 */
export const cleanText = (value: unknown, maxLength: number) =>
  (typeof value === 'string' ? value : '')
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/^[\s=+\-@]+/, '')
    .trim()
    .slice(0, maxLength);

/** Nomor telepon: angka saja. */
export const cleanPhone = (value: unknown) =>
  (typeof value === 'string' || typeof value === 'number' ? String(value) : '').replace(/\D/g, '').slice(0, 15);

/**
 * Nomor telepon atau waktu untuk ditulis ke sheet dengan USER_ENTERED. Tanda petik membuatnya tersimpan sebagai teks,
 * jadi angka 0 di depan nomor dan jam di belakang tanggal tidak hilang.
 */
export const textCell = (value: unknown) => {
  const text = String(value ?? '').trim().replace(/^'/, '');
  return text && text !== '-' ? `'${text}` : text;
};
