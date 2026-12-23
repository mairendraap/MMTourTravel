const MAX_SIDE = 2000;

/** Mengecilkan foto ke sisi terpanjang 2000px. Latar transparan tetap transparan. */
export async function resizeImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("File ini bukan foto yang bisa dibaca. Pakai JPG, PNG, atau WebP.");
  });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const encode = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));
  // Safari lama tidak bisa membuat WebP. Foto JPG dikirim sebagai JPG supaya ukurannya tetap kecil.
  const webp = await encode("image/webp");
  const result = webp?.type === "image/webp" ? webp : await encode(file.type === "image/jpeg" ? "image/jpeg" : "image/png");
  if (!result) throw new Error("Foto belum bisa diproses. Coba foto lain.");
  return result;
}
