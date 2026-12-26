/** Tugas yang macet tidak boleh menahan antrean selamanya. */
const MAX_WAIT_MS = 30_000;

// Disimpan di globalThis karena Next.js bisa memuat modul yang sama lebih dari sekali untuk route berbeda.
const store = globalThis as typeof globalThis & { __mmtQueues?: Map<string, Promise<unknown>> };
const queues = (store.__mmtQueues ??= new Map());

/**
 * Menjalankan tugas dengan nama yang sama satu per satu. Google Sheets tidak punya transaksi,
 * jadi tanpa ini dua pesanan yang masuk bersamaan bisa mendapat unit atau kuota yang sama.
 * Cukup untuk satu server (satu container). Jangan dipanggil bersarang dengan nama yang sama.
 */
export function inTurn<T>(name: string, task: () => Promise<T>): Promise<T> {
  const result = (queues.get(name) ?? Promise.resolve()).then(task);
  const timeout = new Promise((resolve) => setTimeout(resolve, MAX_WAIT_MS).unref?.());
  queues.set(name, Promise.race([result.catch(() => undefined), timeout]));
  return result;
}
