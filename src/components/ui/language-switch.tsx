"use client";

import { SegmentedControl } from "@/components/ui/segmented-control";
import { useLanguageStore } from "@/stores/language-store";
import type { Lang } from "@/types";

const languages: { value: Lang; label: string }[] = [
  { value: "id", label: "ID" },
  { value: "en", label: "EN" },
];

export function LanguageSwitch({ className = "bg-mist" }: { className?: string }) {
  const { lang, setLang } = useLanguageStore();

  return (
    <SegmentedControl
      size="sm"
      label="Bahasa / Language"
      options={languages}
      value={lang}
      onChange={setLang}
      className={className}
    />
  );
}
