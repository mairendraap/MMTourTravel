"use client";

import { heroScenes } from "@/content/hero";
import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";
import { loc } from "@/lib/localized";

const text = { label: loc("Jam", "Time of day") };

interface Props {
  /** 0 sampai jumlah adegan - 1, boleh pecahan */
  position: number;
  activeIndex: number;
  clock: string;
  knobColor: string;
  panelColor: string;
  onChange: (position: number) => void;
  className?: string;
}

export function TimeSlider({ position, activeIndex, clock, knobColor, panelColor, onChange, className }: Props) {
  const { t } = useLang();
  const last = heroScenes.length - 1;

  return (
    <div className={cn("relative", className)}>
      <div
        aria-hidden="true"
        className="relative mx-[10%] h-8.5"
        style={{
          background:
            "repeating-linear-gradient(90deg, currentColor 0 2px, transparent 2px 2.5%) left bottom / 100% 12px no-repeat",
        }}
      >
        <div
          className="absolute -bottom-1.5 -ml-3 size-6 rounded-full"
          style={{
            left: `${(position / last) * 100}%`,
            backgroundColor: knobColor,
            boxShadow: `0 0 0 4px ${panelColor}, 0 0 0 6px currentColor`,
          }}
        />
      </div>
      <input
        type="range"
        min={0}
        max={last}
        step={0.02}
        value={position}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-label={t(text.label)}
        aria-valuetext={clock}
        className="absolute -top-3 left-[7%] z-2 h-13 w-[86%] cursor-grab opacity-0"
      />
      <div className="grid grid-cols-5">
        {heroScenes.map((scene, index) => (
          <button
            key={scene.id}
            type="button"
            onClick={() => onChange(index)}
            aria-pressed={index === activeIndex}
            className={cn(
              "min-h-11 px-0.5 pt-2 font-sans text-sm/[1.3]",
              index === activeIndex ? "font-bold" : "font-medium",
            )}
          >
            {t(scene.label)}
          </button>
        ))}
      </div>
    </div>
  );
}
