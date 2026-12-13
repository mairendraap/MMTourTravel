import type { StaticImageData } from "next/image";
import blueFireFront from "@/assets/images/hero/blue-fire-front.webp";
import blueFire from "@/assets/images/hero/blue-fire.jpg";
import nightFront from "@/assets/images/hero/night-front.webp";
import night from "@/assets/images/hero/night.jpg";
import savannaFront from "@/assets/images/hero/savanna-front.webp";
import savanna from "@/assets/images/hero/savanna.jpg";
import sunriseFront from "@/assets/images/hero/sunrise-front.webp";
import sunrise from "@/assets/images/hero/sunrise.jpg";
import sunsetFront from "@/assets/images/hero/sunset-front.webp";
import sunset from "@/assets/images/hero/sunset.jpg";
import { loc } from "@/lib/localized";
import type { Localized } from "@/types";

export interface HeroScene {
  id: string;
  label: Localized;
  place: Localized;
  caption: Localized;
  /** Menit sejak tengah malam */
  minutes: number;
  /** Letak matahari di gambar, dalam persen */
  sun: { x: number; y: number; visible: boolean; color: string };
  colors: {
    panel: string;
    panelText: string;
    nav: string;
    word: string;
    cta: string;
    ctaText: string;
  };
  /** `front` adalah potongan depan yang menutupi sebagian tulisan. */
  images: { back: StaticImageData; front: StaticImageData; focus: string };
}

const white = "#ffffff";
const ink = "var(--color-ink)";
const ocean = "var(--color-ocean)";
const sand = "var(--color-sand)";
const sunriseColor = "var(--color-sunrise)";

export const heroScenes: HeroScene[] = [
  {
    id: "night",
    label: loc("Malam", "Night"),
    place: loc("Waktunya berangkat", "Time to go"),
    caption: loc("Headlamp nyala, kota masih tidur.", "Headlamp on, the town is still asleep."),
    minutes: 30,
    sun: { x: 47, y: 84, visible: false, color: sunriseColor },
    colors: { panel: ink, panelText: white, nav: white, word: sand, cta: sunriseColor, ctaText: ink },
    images: { back: night, front: nightFront, focus: "46% 35%" },
  },
  {
    id: "blue-fire",
    label: loc("Blue fire", "Blue fire"),
    place: loc("Blue fire, Kawah Ijen", "Blue fire, Ijen crater"),
    caption: loc("Api birunya muncul saat gelap.", "Blue flames, only in the dark."),
    minutes: 180,
    sun: { x: 47, y: 80, visible: false, color: sunriseColor },
    colors: { panel: "#2a1c4f", panelText: white, nav: white, word: sand, cta: sunriseColor, ctaText: ink },
    images: { back: blueFire, front: blueFireFront, focus: "50% 50%" },
  },
  {
    id: "sunrise",
    label: loc("Fajar", "Sunrise"),
    place: loc("Bibir Kawah Ijen", "Ijen crater rim"),
    caption: loc("Langit merah muda, kabut di bawah.", "Pink sky, mist below."),
    minutes: 315,
    sun: { x: 46, y: 39, visible: true, color: sunriseColor },
    colors: { panel: ocean, panelText: white, nav: ink, word: ocean, cta: sunriseColor, ctaText: ink },
    images: { back: sunrise, front: sunriseFront, focus: "47% 74%" },
  },
  {
    id: "savanna",
    label: loc("Savana", "Savanna"),
    place: loc("Savana Baluran", "Baluran savanna"),
    caption: loc("Satu pohon, satu langit, tanpa antre.", "One tree, one sky, no queue."),
    minutes: 660,
    sun: { x: 60, y: 22, visible: true, color: sand },
    colors: { panel: "var(--color-ijen)", panelText: ink, nav: ink, word: ocean, cta: ink, ctaText: white },
    images: { back: savanna, front: savannaFront, focus: "84% 50%" },
  },
  {
    id: "sunset",
    label: loc("Senja", "Sunset"),
    place: loc("Pantai Pulau Merah", "Red Island beach"),
    caption: loc("Air surut, pasirnya jadi cermin.", "Low tide turns the sand into a mirror."),
    minutes: 1035,
    sun: { x: 41, y: 43, visible: true, color: "var(--color-cream)" },
    colors: { panel: sunriseColor, panelText: ink, nav: ink, word: sand, cta: ink, ctaText: white },
    images: { back: sunset, front: sunsetFront, focus: "56% 8%" },
  },
];

export const DEFAULT_SCENE = 2;
