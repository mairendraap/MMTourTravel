/** Kode booking terakhir di browser ini, supaya pelanggan tidak perlu mengetik ulang. */
const KEY = "mmt-last-code";

export const saveLastCode = (code: string) => {
  try {
    localStorage.setItem(KEY, code);
  } catch {
    // Penyimpanan diblokir browser: pelanggan mengetik kodenya sendiri.
  }
};

export const readLastCode = () => {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
};
