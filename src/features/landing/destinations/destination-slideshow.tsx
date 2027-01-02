"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useContent } from "@/hooks/use-content";
import { useLang } from "@/hooks/use-lang";
import { useAdminStore, useEditing } from "@/stores/admin-store";
import { cn } from "@/lib/cn";
import { loc } from "@/lib/localized";
import { DestinationCard } from "./destination-card";
import { RoadScene } from "./road-scene";

const title = loc("Tempat ikonik di sekitar Banyuwangi", "Iconic places around Banyuwangi");

/** Slideshow tempat ikonik. Foto, papan nama, dan kartu berganti sendiri, jeep tetap melaju di depannya. */
export function DestinationSlideshow() {
  const { t } = useLang();
  const content = useContent();
  const editing = useEditing();
  const destinations = editing ? content.all.destination : content.destinations;
  const sectionRef = useRef<HTMLElement>(null);
  // `step` naik terus tiap ganti slide, supaya jalan dan papan selalu bergerak maju.
  const [current, setSlide] = useState({ step: 0, index: 0, previous: -1 });
  // Tempat yang sedang tampil bisa saja baru dihapus admin.
  const slide = current.index < destinations.length ? current : { ...current, index: 0, previous: -1 };
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(false);
  const editorOpen = useAdminStore((state) => state.target !== null);

  // Slideshow hanya jalan saat terlihat, jadi pengunjung mulai dari tempat pertama.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.35 });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  const show = (index: number) =>
    setSlide((current) =>
      current.index === index ? current : { step: current.step + 1, index, previous: current.index },
    );

  return (
    <section
      ref={sectionRef}
      id="destinasi"
      aria-labelledby="destinasi-judul"
      className="relative isolate overflow-hidden bg-ink [--road:62px] md:[--road:118px] lg:h-[clamp(720px,56vw,880px)]"
    >
      <h2 id="destinasi-judul" className="sr-only">
        {t(title)}
      </h2>

      <div className="relative h-76 sm:h-92 md:h-150 lg:absolute lg:inset-0 lg:h-auto">
        {destinations.map(({ id, photo, alt, focus }, index) => {
          const active = index === slide.index;
          return (
            <Image
              key={id}
              src={photo}
              alt={active ? t(alt) : ""}
              fill
              sizes="(max-width: 860px) 220vw, 100vw"
              // Foto lama tetap penuh di bawah foto baru, supaya pergantiannya tidak menggelap.
              className={cn(
                "object-cover",
                active && "z-1 opacity-100 transition-opacity duration-1100 ease-glide",
                !active && index !== slide.previous && "opacity-0",
              )}
              style={{ objectPosition: focus }}
            />
          );
        })}
        <RoadScene slide={slide} destinations={destinations} />
      </div>

      <div className="px-gutter relative z-3 -mt-3 pb-8 lg:absolute lg:bottom-8 lg:left-0 lg:mt-0 lg:pb-0">
        <DestinationCard
          slide={slide}
          destinations={destinations}
          paused={paused}
          playing={inView && !paused && !editorOpen}
          onShow={show}
          onPausedChange={setPaused}
          className="lg:w-150"
        />
      </div>
    </section>
  );
}
