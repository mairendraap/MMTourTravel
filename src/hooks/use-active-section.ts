"use client";

import { useEffect, useState } from "react";

/** Id section yang sedang berada di tengah layar, atau null. */
export const useActiveSection = (ids: string[]) => {
  const [active, setActive] = useState<string | null>(null);
  const key = ids.join(" ");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach(({ target, isIntersecting }) =>
          setActive((current) => {
            if (isIntersecting) return target.id;
            return current === target.id ? null : current;
          }),
        ),
      { rootMargin: "-45% 0px -54% 0px" },
    );
    key.split(" ").forEach((id) => {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    });
    return () => observer.disconnect();
  }, [key]);

  return active;
};
