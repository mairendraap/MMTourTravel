import { cn } from "@/lib/cn";

interface Props {
  href: string;
  active: boolean;
  children: string;
  className?: string;
}

/** Tautan menu. Matahari terbit di belakang bagian yang sedang dibaca. */
export function SectionLink({ href, active, children, className }: Props) {
  return (
    <a
      href={href}
      aria-current={active ? "location" : undefined}
      className={cn(
        "group/link relative isolate flex h-full items-center justify-center overflow-hidden font-semibold whitespace-nowrap",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-full left-1/2 -z-1 size-16 -translate-x-1/2 rounded-full bg-sunrise transition-transform duration-600 ease-glide",
          active ? "-translate-y-[62%]" : "group-hover/link:-translate-y-[22%]",
        )}
      />
      {children}
    </a>
  );
}
