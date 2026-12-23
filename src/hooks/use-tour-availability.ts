"use client";

import { useEffect, useState } from "react";
import type { QuotaLimit } from "@/lib/tours/quota";

/** Dibagi antar komponen dan disimpan 30 detik, supaya kalender tidak meminta ulang tiap dibuka. */
const cache = new Map<string, { at: number; limits: QuotaLimit[] }>();
const FRESH_MS = 30_000;

/** Batas kuota paket wisata dari tab Kuota. null selama dimuat atau kalau gagal (server tetap memeriksa). */
export const useTourAvailability = (packageId: string | null) => {
  const cached = packageId ? cache.get(packageId) : undefined;
  const [limits, setLimits] = useState<{ packageId: string; limits: QuotaLimit[] } | null>(null);

  useEffect(() => {
    if (!packageId) return;
    const hit = cache.get(packageId);
    if (hit && Date.now() - hit.at < FRESH_MS) return;
    let active = true;
    fetch(`/api/tour/availability?packageId=${encodeURIComponent(packageId)}`, { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => {
        if (!data?.success) return;
        cache.set(packageId, { at: Date.now(), limits: data.limits });
        if (active) setLimits({ packageId, limits: data.limits });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [packageId]);

  if (!packageId) return null;
  if (limits?.packageId === packageId) return limits.limits;
  return cached?.limits ?? null;
};
