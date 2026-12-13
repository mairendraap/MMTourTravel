import { ViewTransition, type ReactNode } from "react";

const direction = {
  "nav-forward": "nav-forward",
  "nav-back": "nav-back",
  default: "none",
};

/**
 * Geseran halus saat pindah halaman. Arahnya dari `transitionTypes` di <Link>
 * atau router.push: "nav-forward" untuk maju, "nav-back" untuk kembali.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter={direction} exit={direction} default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
