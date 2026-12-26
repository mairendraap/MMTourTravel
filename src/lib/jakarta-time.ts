/** Tanggal (YYYY-MM-DD) dan jam (HH:MM:SS) WIB sekarang, apa pun zona waktu servernya. */
export function jakartaStamp() {
  // Locale sv-SE menulis tanggal sebagai "2026-12-26 19:21:52".
  const [date, time] = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta', dateStyle: 'short', timeStyle: 'medium' }).format(new Date()).split(' ');
  return { date, time };
}
