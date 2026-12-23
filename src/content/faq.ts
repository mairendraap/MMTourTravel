import { loc } from "@/lib/localized";
import type { Localized } from "@/types";

export interface FaqEntry {
  question: Localized;
  answer: Localized;
}

/** Tanya jawab bawaan, dipakai sebelum admin mengubahnya dari landing. */
export const faq: FaqEntry[] = [
  {
    question: loc("Blue fire pasti kelihatan?", "Will I definitely see the blue fire?"),
    answer: loc(
      "Tidak ada yang bisa menjamin. Tergantung cuaca, arah asap, dan izin petugas malam itu. Kalau turun ke kawah dilarang, Anda tetap dapat sunrise dari bibir kawah.",
      "Nobody can promise it. It depends on weather, smoke and the rangers that night. If the crater descent is closed, you still get sunrise from the rim.",
    ),
  },
  {
    question: loc("Saya belum pernah mendaki. Kuat tidak?", "I have never hiked before. Can I do it?"),
    answer: loc(
      "Jalurnya sekitar 3 km dari Paltuding dan cukup menanjak. Banyak pemula sampai di atas dengan jalan pelan. Kalau punya asma atau sakit jantung, konsultasikan dulu ke dokter.",
      "The trail is about 3 km from Paltuding and fairly steep. Many beginners make it at a slow pace. If you have asthma or a heart condition, ask your doctor first.",
    ),
  },
  {
    question: loc("Perlu surat keterangan sehat?", "Do I need a health certificate?"),
    answer: loc(
      "Sebaiknya siapkan, karena pengelola bisa memintanya. Syarat terbaru kami kirim saat pesanan dikonfirmasi.",
      "It is best to have one, as the park may ask for it. We send the latest rules when we confirm your booking.",
    ),
  },
  {
    question: loc("Bisa sewa alat saja tanpa ikut tour?", "Can I rent gear without joining a tour?"),
    answer: loc(
      "Bisa. Pilih alatnya di bagian sewa, lalu kirim pesannya. Jadwal ambil dan kembali kita atur lewat WhatsApp.",
      "Yes. Choose your gear in the rental section and send the message. We arrange pick-up and return on WhatsApp.",
    ),
  },
];
