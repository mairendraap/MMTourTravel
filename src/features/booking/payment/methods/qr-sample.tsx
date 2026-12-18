"use client";

import { useLang } from "@/hooks/use-lang";
import { loc } from "@/lib/localized";

const text = {
  label: loc("Contoh kode QRIS", "Sample QRIS code"),
  sample: loc("Contoh", "Sample"),
};

/** Pola contoh yang tidak bisa dipindai. 1 berarti kotak gelap. */
const pattern = [
  "11111110111111000101101111111",
  "10000010110000110000101000001",
  "10111010000111000100001011101",
  "10111010001011101101001011101",
  "10111010110111011010001011101",
  "10000010111001111100001000001",
  "11111110001100100011101111111",
  "00000000110111101110100000000",
  "11110110101001011111100011111",
  "01100010000011000100000001001",
  "00010100110000110101000001010",
  "01011000011001001010110011000",
  "10010110100000000000100001101",
  "00000101000000000000101010101",
  "10101111000000000000100000101",
  "00011100000000000000001100001",
  "11100011100000000000111010000",
  "00000000100110110011110101100",
  "10101000001000100100010100100",
  "10000000001100001110001000100",
  "01011110001101100010001110010",
  "00000000100101011101010111000",
  "11111110011101101010001010101",
  "10000010111100101100001000011",
  "10111010110010001111010110011",
  "10111010011100001101111111100",
  "10111010111000001000011011111",
  "10000010101100001100101110001",
  "11111110001001000011101110001",
];

/** TODO: ganti dengan gambar QRIS dari Doku / Midtrans. */
export function QrSample() {
  const { t } = useLang();
  const path = pattern
    .flatMap((row, y) => [...row].map((cell, x) => (cell === "1" ? `M${x} ${y}h1v1h-1z` : "")))
    .join("");

  return (
    <div className="relative mx-auto my-5.5 w-full max-w-68">
      <svg role="img" aria-label={t(text.label)} viewBox="0 0 29 29" shapeRendering="crispEdges" className="block w-full">
        <path d={path} fill="var(--color-ink)" />
      </svg>
      <b className="absolute top-1/2 left-1/2 -translate-1/2 font-display text-xl font-extrabold text-ocean">
        {t(text.sample)}
      </b>
    </div>
  );
}
