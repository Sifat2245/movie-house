"use client";

import { motion } from "framer-motion";
import { SECTIONS } from "@/config/sections";
import { THEMES } from "@/config/themes";
import type { BrowseParams } from "@/services/catalog.service";
import { useFilterNav } from "./useFilterNav";
import { cn } from "@/utils/cn";

export default function SectionChips({ params }: { params: BrowseParams }) {
  const nav = useFilterNav();
  const sections = SECTIONS.filter((s) =>
    params.kind === "movie" ? s.kind !== "series" : params.kind === "series" ? s.kind === "series" : true,
  );

  const chip = (key: string | undefined, label: string) => {
    const active = params.section === key;
    return (
      <button
        key={key ?? "all"}
        onClick={() => nav({ section: key, bucket: undefined, genre: undefined })}
        className={cn(
          "relative shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors",
          active ? "text-ink" : "bg-white/6 text-cream/75 ring-1 ring-inset ring-white/10 hover:bg-white/12 hover:text-cream",
        )}
      >
        {active && <motion.span layoutId="section-chip" className="absolute inset-0 rounded-full bg-cream" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
        <span className="relative">{label}</span>
      </button>
    );
  };

  return (
    <div className="space-y-3">
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {chip(undefined, "All")}
        {sections.map((s) => chip(s.key, s.label))}
      </div>
      <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
        <span className="shrink-0 text-xs font-bold uppercase tracking-[0.25em] text-faint">Themes</span>
        {THEMES.map((t) => {
          const active = params.theme === t.key;
          return (
            <button
              key={t.key}
              title={t.description}
              onClick={() => nav({ theme: active ? undefined : t.key })}
              className={cn(
                "shrink-0 rounded-full border border-dashed px-3 py-1.5 text-xs font-semibold transition-colors",
                active ? "border-gold bg-gold/15 text-gold" : "border-white/15 text-cream/65 hover:border-gold/60 hover:text-cream",
              )}
            >
              {t.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
