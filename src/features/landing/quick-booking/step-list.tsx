import { cn } from "@/lib/cn";

interface Props {
  labels: string[];
  current: number;
  canOpen: (step: number) => boolean;
  onOpen: (step: number) => void;
}

export function StepList({ labels, current, canOpen, onOpen }: Props) {
  return (
    <ol className="relative mb-8 flex justify-between gap-2 border-b border-line pb-5 md:gap-3">
      {labels.map((label, index) => {
        const active = index === current;
        return (
          <li key={label} className="md:flex-1">
            <button
              type="button"
              onClick={() => onOpen(index)}
              disabled={!canOpen(index)}
              aria-current={active ? "step" : undefined}
              aria-label={label}
              className={cn(
                "flex min-h-12 w-full items-center gap-2.5 text-left font-bold transition-colors duration-300 md:text-sm lg:text-base",
                active ? "text-ocean" : "text-slate",
              )}
            >
              <span
                className={cn(
                  "grid size-8.5 flex-none place-items-center rounded-full transition-colors duration-400",
                  index <= current ? "bg-ocean text-white" : "bg-mist text-slate",
                )}
              >
                {index + 1}
              </span>
              <span className={cn(!active && "max-md:hidden")}>{label}</span>
            </button>
          </li>
        );
      })}
      <li
        aria-hidden="true"
        className="absolute -bottom-0.5 left-0 h-[3px] w-full origin-left rounded-full bg-ocean transition-transform duration-600 ease-glide"
        style={{ transform: `scaleX(${(current + 1) / labels.length})` }}
      />
    </ol>
  );
}
