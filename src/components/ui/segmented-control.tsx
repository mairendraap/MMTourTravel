import { cn } from "@/lib/cn";

interface Props<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  size?: "sm" | "md";
  className?: string;
}

/** Pilihan berdampingan. Penanda birunya bergeser ke pilihan yang aktif. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
  size = "md",
  className,
}: Props<T>) {
  const activeIndex = options.findIndex((option) => option.value === value);

  return (
    <div role="group" aria-label={label} className={cn("inline-flex rounded-full bg-white p-1", className)}>
      <div className="relative grid flex-1 auto-cols-fr grid-flow-col">
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 rounded-full bg-ocean transition-transform duration-450 ease-glide"
          style={{ width: `${100 / options.length}%`, transform: `translateX(${activeIndex * 100}%)` }}
        />
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={option.value === value}
            className={cn(
              "relative rounded-full font-bold whitespace-nowrap transition-colors duration-300",
              size === "md" ? "min-h-11 px-4 text-[15px] xs:px-5" : "min-h-9 min-w-10 px-2.5 text-sm",
              option.value === value ? "text-white" : "text-ocean",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
