import baluranPoster from "@/assets/images/packages/baluran-poster.webp";
import ijenPhoto from "@/assets/images/packages/ijen-photo.jpg";
import ijenPoster from "@/assets/images/packages/ijen-poster.webp";
import pulauMerahPoster from "@/assets/images/packages/pulau-merah-poster.webp";
import sunsetFront from "@/assets/images/hero/sunset-front.webp";
import tabuhanIsland from "@/assets/images/packages/tabuhan-island.webp";
import tabuhanSea from "@/assets/images/packages/tabuhan-sea.webp";
import baluranPhoto from "@/assets/images/destinations/baluran.jpg";
import djawatanPhoto from "@/assets/images/destinations/djawatan-jalan.jpg";
import pulauMerahPhoto from "@/assets/images/packages/pulau-merah-photo.jpg";
import tabuhanPhoto from "@/assets/images/destinations/tabuhan.jpg";
import { loc } from "@/lib/localized";
import type { TourPackage } from "@/types";

/**
 * Paket bawaan. Admin bisa mengubah, menyembunyikan, menghapus, dan menambah paket (tersimpan di tab Konten),
 * jadi komponen membaca paket lewat `useContent()`. Warna dan potongan gambar poster hanya diatur di sini.
 * Harga dan jadwalnya masih contoh.
 */
export const defaultPackages: TourPackage[] = [
  {
    id: "ijen",
    name: loc("Open Trip Ijen", "Ijen Open Trip"),
    destination: loc("Ijen", "Ijen"),
    farewell: loc("Ijen", "Ijen"),
    posterWord: loc("Ijen", "Ijen"),
    highlights: loc(
      "Blue fire dan sunrise di kawah",
      "Blue fire and crater sunrise",
    ),
    duration: loc("Semalam, pulang pagi", "Overnight, back by morning"),
    days: 1,
    pricePerPerson: 350_000,
    itinerary: [
      { time: "00.30", activity: loc("Dijemput di penginapan", "Pick-up at your stay") },
      { time: "02.00", activity: loc("Mulai mendaki dari Paltuding", "Start the climb from Paltuding") },
      { time: "03.30", activity: loc("Melihat blue fire, jika kondisi aman", "See the blue fire, if conditions are safe") },
      { time: "05.15", activity: loc("Sunrise di bibir kawah", "Sunrise on the crater rim") },
      { time: "09.00", activity: loc("Tiba kembali di penginapan", "Back at your stay") },
    ],
    included: loc(
      "antar-jemput, pemandu lokal, tiket masuk, masker gas, headlamp.",
      "transport, local guide, entrance ticket, gas mask, headlamp.",
    ),
    includedGear: ["headlamp", "gas-mask"],
    images: {
      poster: [ijenPoster],
      photo: ijenPhoto,
      alt: loc("Pendaki berdiri di bibir kawah Ijen", "A hiker on the Ijen crater rim"),
    },
    colors: {
      background: "var(--color-sunrise)",
      text: "var(--color-ink)",
      heading: "var(--color-ocean)",
      posterWord: "var(--color-ocean)",
    },
  },
  {
    id: "baluran",
    name: loc("Savana Baluran", "Baluran Savanna"),
    destination: loc("Baluran", "Baluran"),
    farewell: loc("Baluran", "Baluran"),
    posterWord: loc("Baluran", "Baluran"),
    highlights: loc("Savana Bekol dan Pantai Bama", "Bekol savanna and Bama beach"),
    duration: loc("Satu hari", "One day"),
    days: 1,
    pricePerPerson: 300_000,
    itinerary: [
      { time: "07.00", activity: loc("Dijemput di penginapan", "Pick-up at your stay") },
      { time: "09.00", activity: loc("Savana Bekol", "Bekol savanna") },
      { time: "12.00", activity: loc("Makan siang, biaya sendiri", "Lunch, at your own cost") },
      { time: "13.00", activity: loc("Pantai Bama dan hutan mangrove", "Bama beach and mangroves") },
      { time: "16.30", activity: loc("Tiba kembali di penginapan", "Back at your stay") },
    ],
    included: loc(
      "antar-jemput, driver, tiket masuk, air minum.",
      "transport, driver, entrance ticket, drinking water.",
    ),
    includedGear: [],
    images: {
      poster: [baluranPoster],
      photo: baluranPhoto,
      alt: loc("Savana Baluran dengan gunung di belakangnya", "Baluran savanna with the mountain behind it"),
    },
    colors: {
      background: "var(--color-sky)",
      text: "var(--color-ink)",
      heading: "var(--color-ocean)",
      posterWord: "var(--color-ocean)",
    },
  },
  {
    id: "pulau-merah",
    name: loc("Djawatan & Pulau Merah", "Djawatan & Red Island"),
    destination: loc("Pulau Merah", "Red Island"),
    farewell: loc("Pulau Merah", "Red Island"),
    posterWord: loc("Pulau\nMerah", "Red\nIsland"),
    highlights: loc(
      "Hutan trembesi lalu pantai senja",
      "Giant rain trees, then a sunset beach",
    ),
    duration: loc("Satu hari", "One day"),
    days: 1,
    pricePerPerson: 325_000,
    itinerary: [
      { time: "09.00", activity: loc("Dijemput di penginapan", "Pick-up at your stay") },
      { time: "10.30", activity: loc("Hutan trembesi Djawatan", "Djawatan rain-tree forest") },
      { time: "12.30", activity: loc("Makan siang, biaya sendiri", "Lunch, at your own cost") },
      { time: "15.00", activity: loc("Main di Pantai Pulau Merah", "Beach time at Red Island") },
      { time: "17.15", activity: loc("Senja, lalu pulang", "Sunset, then home") },
    ],
    included: loc(
      "antar-jemput, driver, tiket masuk, air minum.",
      "transport, driver, entrance tickets, drinking water.",
    ),
    includedGear: [],
    images: {
      poster: [pulauMerahPoster],
      photo: djawatanPhoto,
      alt: loc("Jalan setapak di hutan trembesi Djawatan", "A path through the Djawatan rain-tree forest"),
    },
    colors: {
      background: "var(--color-cream)",
      text: "var(--color-ink)",
      heading: "var(--color-ocean)",
      posterWord: "var(--color-danger)",
    },
  },
  {
    id: "dua-hari",
    name: loc("Dua Hari 1 Malam", "Two Days 1 Night"),
    destination: loc("tiga tempat", "three places"),
    farewell: loc("Banyuwangi", "Banyuwangi"),
    posterWord: loc("2D 1N", "2D 1N"),
    highlights: loc(
      "Pulau Tabuhan, Ijen, Baluran",
      "Tabuhan island, Ijen, Baluran",
    ),
    duration: loc("2 hari 1 malam", "2 days 1 night"),
    days: 2,
    pricePerPerson: 950_000,
    itinerary: [
      { time: "08.00", activity: loc("Hari 1: snorkeling di Pulau Tabuhan", "Day 1: snorkelling at Tabuhan island") },
      { time: "15.00", activity: loc("Istirahat di penginapan", "Rest at your stay") },
      { time: "00.30", activity: loc("Hari 2: berangkat ke Ijen", "Day 2: leave for Ijen") },
      { time: "11.00", activity: loc("Savana Baluran", "Baluran savanna") },
      { time: "16.30", activity: loc("Selesai, diantar ke stasiun", "Finish, drop-off at the station") },
    ],
    included: loc(
      "antar-jemput, satu malam penginapan, perahu, pemandu, semua tiket.",
      "transport, one night stay, boat, guide, all tickets.",
    ),
    includedGear: [],
    images: {
      poster: [tabuhanSea, tabuhanIsland],
      photo: tabuhanPhoto,
      alt: loc("Pulau berpasir putih dilihat dari udara", "A white-sand island seen from above"),
    },
    colors: {
      background: "var(--color-ocean)",
      text: "#ffffff",
      heading: "#ffffff",
      posterWord: "var(--color-sand)",
    },
  },
  {
    id: "tiga-hari",
    name: loc("Tiga Hari 2 Malam", "Three Days 2 Nights"),
    destination: loc("keliling Banyuwangi", "around Banyuwangi"),
    farewell: loc("Banyuwangi", "Banyuwangi"),
    posterWord: loc("3D 2N", "3D 2N"),
    highlights: loc(
      "Djawatan, Pulau Merah, Tabuhan, Ijen, Baluran",
      "Djawatan, Red Island, Tabuhan, Ijen, Baluran",
    ),
    duration: loc("3 hari 2 malam", "3 days 2 nights"),
    days: 3,
    pricePerPerson: 1_750_000,
    itinerary: [
      { time: "09.00", activity: loc("Hari 1: Djawatan dan Pantai Pulau Merah", "Day 1: Djawatan forest and Red Island") },
      { time: "08.00", activity: loc("Hari 2: snorkeling di Pulau Tabuhan", "Day 2: snorkelling at Tabuhan island") },
      { time: "00.30", activity: loc("Hari 3: blue fire dan sunrise Ijen", "Day 3: Ijen blue fire and sunrise") },
      { time: "11.00", activity: loc("Savana Baluran dan Pantai Bama", "Baluran savanna and Bama beach") },
      { time: "16.30", activity: loc("Finish trip", "Finish trip") },
    ],
    included: loc(
      "antar-jemput, dua malam penginapan, perahu, pemandu, masker gas, headlamp, semua tiket.",
      "transport, two nights stay, boat, guide, gas mask, headlamp, all tickets.",
    ),
    includedGear: ["headlamp", "gas-mask"],
    images: {
      poster: [sunsetFront],
      photo: pulauMerahPhoto,
      alt: loc("Senja di pantai Banyuwangi dengan siluet pulau", "Sunset on a Banyuwangi beach with an island silhouette"),
    },
    colors: {
      background: "var(--color-forest)",
      text: "#ffffff",
      heading: "#ffffff",
      posterWord: "var(--color-sand)",
    },
  },
];

/** Dasar untuk paket buatan admin. Isinya diganti dengan isian admin, warnanya tetap. */
export const blankPackage: Omit<TourPackage, "id"> = {
  name: loc("Paket wisata", "Tour package"),
  destination: loc("Banyuwangi", "Banyuwangi"),
  farewell: loc("Banyuwangi", "Banyuwangi"),
  posterWord: loc("Trip", "Trip"),
  highlights: loc("", ""),
  duration: loc("Satu hari", "One day"),
  days: 1,
  pricePerPerson: 0,
  itinerary: [{ time: "", activity: loc("", "") }],
  included: loc("", ""),
  includedGear: [],
  images: { poster: [], photo: tabuhanPhoto, alt: loc("Paket wisata Banyuwangi", "Banyuwangi tour package") },
  colors: { background: "var(--color-ocean)", text: "#ffffff", heading: "#ffffff", posterWord: "var(--color-sand)" },
};
