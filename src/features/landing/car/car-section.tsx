"use client";

import Image from "next/image";
import { useState } from "react";
import djawatanCart from "@/assets/images/sections/djawatan-cart.jpg";
import { CAR_LIMITS, type CarDestinationId, type CarHire } from "@/content/car";
import { useLang } from "@/hooks/use-lang";
import { loc } from "@/lib/localized";
import { RoadScene } from "./road-scene";
import { RoutePlanner } from "./route-planner";

const text = {
  alt: loc("Dokar di bawah pohon trembesi Djawatan", "A horse cart under the Djawatan rain trees"),
  title: loc(
    "Di Djawatan naik dokar. Sisanya naik mobil kami.",
    "Ride a horse cart in Djawatan. For the rest, take our car.",
  ),
};

/** Sewa mobil dengan driver: rute dipilih di kartu, mobilnya jalan di foto. */
export function CarSection() {
  const { t } = useLang();
  const [hire, setHire] = useState<CarHire>("day");
  const [stops, setStops] = useState<CarDestinationId[]>(["djawatan"]);

  const changeHire = (next: CarHire) => {
    setHire(next);
    // Sekali antar hanya punya satu tujuan.
    if (next === "transfer") setStops((current) => current.slice(-1));
  };

  const toggleStop = (id: CarDestinationId) =>
    setStops((current) => {
      if (current.includes(id)) return current.filter((stop) => stop !== id);
      if (hire === "transfer") return [id];
      return current.length < CAR_LIMITS.stops ? [...current, id] : current;
    });

  return (
    <section
      id="mobil"
      className="px-gutter relative isolate grid overflow-hidden bg-ink pb-14 [--road:84px] [--scene:540px] md:min-h-[clamp(720px,56vw,880px)] md:grid-cols-[minmax(0,440px)_minmax(0,1fr)] md:gap-x-[clamp(24px,4vw,64px)] md:pb-0 md:[--road:118px] md:[--scene:100%] lg:grid-cols-[minmax(0,500px)_minmax(0,1fr)]"
    >
      <div className="absolute inset-x-0 top-0 -z-1 h-(--scene)">
        <Image src={djawatanCart} alt={t(text.alt)} fill sizes="100vw" className="object-cover object-[64%_70%]" />
        <div className="absolute inset-0 bg-linear-to-b from-ink/75 via-ink/10 to-transparent to-60%" />
      </div>

      <div className="relative flex h-(--scene) flex-col max-md:-mx-(--gutter) md:order-2 md:-mr-(--gutter) md:h-full">
        <h2 className="pt-22 text-[min(9vw,40px)]/[1.02] font-extrabold tracking-[-.045em] text-white max-md:px-(--gutter) md:pt-[clamp(108px,9vw,132px)] md:pr-(--gutter) md:text-[clamp(38px,4.3vw,68px)]/[1.02]">
          {t(text.title)}
        </h2>
        <RoadScene stops={stops} />
      </div>

      <RoutePlanner
        hire={hire}
        stops={stops}
        onHireChange={changeHire}
        onToggleStop={toggleStop}
        className="relative z-2 max-md:-mt-3 md:order-1 md:my-[clamp(48px,5vw,72px)] md:self-end"
      />
    </section>
  );
}
