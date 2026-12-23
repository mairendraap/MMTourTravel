"use client";

import { useId, useState } from "react";
import { Collapse } from "@/components/ui/collapse";
import { EditButton } from "@/features/admin/edit-button";
import { useContent } from "@/hooks/use-content";
import { useLang } from "@/hooks/use-lang";
import { loc } from "@/lib/localized";
import type { Localized } from "@/types";

const text = { title: loc("Sebelum naik ke Ijen", "Before you climb Ijen") };

export function FaqSection() {
  const { t } = useLang();
  const { faq } = useContent();

  return (
    <section
      id="tanya"
      className="px-gutter grid items-start gap-[clamp(32px,6vw,96px)] py-[clamp(64px,8vw,112px)] md:grid-cols-2"
    >
      <h2 className="text-[clamp(34px,4.4vw,64px)]/[1.04] font-extrabold tracking-[-.035em] text-ocean">
        {t(text.title)}
      </h2>
      <div>
        {faq.map((item, index) => (
          <FaqItem key={item.question.id} {...item} index={index} />
        ))}
        <EditButton target={{ section: "faq" }} className="mt-6">
          Tambah pertanyaan
        </EditButton>
      </div>
    </section>
  );
}

function FaqItem({ question, answer, index }: { question: Localized; answer: Localized; index: number }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const id = useId();

  return (
    <div className="border-b border-[#bdb7a8]">
      <div className="flex items-center gap-4">
        <h3 className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls={id}
            className="flex w-full items-center justify-between gap-4 py-4.5 text-left text-xl/[1.4] font-bold transition-colors hover:text-ocean"
          >
            {t(question)}
            <span aria-hidden="true" className="relative size-4 flex-none text-ocean">
              <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-current" />
              <span
                className={`absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-current transition-[rotate] duration-400 ease-glide ${open ? "" : "rotate-90"}`}
              />
            </span>
          </button>
        </h3>
        <EditButton target={{ section: "faq", id: String(index) }}>Edit</EditButton>
      </div>
      <Collapse id={id} open={open}>
        <p className="max-w-[38em] pb-5.5 text-slate">{t(answer)}</p>
      </Collapse>
    </div>
  );
}
