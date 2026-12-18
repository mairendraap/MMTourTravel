import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const base =
  "inline-flex min-h-13 items-center justify-center rounded-full px-7 text-center font-display text-base/none font-bold no-underline transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0 disabled:translate-y-0 disabled:bg-line";

const variants = {
  primary: "bg-sunrise text-ink",
  whatsapp: "bg-whatsapp text-white",
  ocean: "bg-ocean text-white",
  dark: "bg-ink text-white",
  light: "bg-white text-ocean",
  outline: "text-ocean inset-ring-2 inset-ring-ocean",
  ghost: "px-2 text-ocean",
  /** Tanpa warna, untuk tombol yang warnanya diatur dari luar */
  plain: "",
};

type Variant = keyof typeof variants;

export function Button({
  variant = "primary",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: Variant }) {
  return (
    <button type="button" className={cn(base, variants[variant], className)} {...props} />
  );
}

/** Tautan berbentuk tombol. Alamat luar otomatis dibuka di tab baru. */
export function ButtonLink({
  variant = "primary",
  className,
  href,
  ...props
}: Omit<ComponentProps<"a">, "href"> & { href: string; variant?: Variant }) {
  const classes = cn(base, variants[variant], className);

  if (href.startsWith("http"))
    return <a href={href} target="_blank" rel="noopener" className={classes} {...props} />;
  return (
    <Link
      href={href}
      transitionTypes={[href === "/" ? "nav-back" : "nav-forward"]}
      className={classes}
      {...props}
    />
  );
}
