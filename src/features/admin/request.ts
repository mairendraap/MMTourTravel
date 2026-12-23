import { useAdminStore } from "@/stores/admin-store";

/** Memanggil API admin. Kalau sesinya habis, jendela login dibuka dan isian di formulir tetap ada. */
export async function adminRequest<T = unknown>(url: string, method = "GET", body?: unknown): Promise<T> {
  const binary = body instanceof Blob;
  const response = await fetch(url, {
    method,
    cache: "no-store",
    headers: body && !binary ? { "Content-Type": "application/json" } : undefined,
    body: binary ? body : body ? JSON.stringify(body) : undefined,
  }).catch(() => {
    throw new Error("Tidak tersambung ke server. Periksa internet Anda.");
  });
  if (response.status === 401) {
    useAdminStore.setState({ loginOpen: true });
    throw new Error("Sesi login habis. Masuk lagi, lalu simpan.");
  }
  const data = await response.json().catch(() => null);
  if (!data?.success) throw new Error(data?.error ?? "Belum berhasil. Coba lagi.");
  return data as T;
}
