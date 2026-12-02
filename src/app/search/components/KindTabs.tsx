"use client";

import { motion } from "framer-motion";
import { cn } from "@/utils/cn";

export type KindFilter = "all" | "movie" | "series" | "collection";

const TABS: { value: KindFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "movie", label: "Movies" },
  { value: "series", label: "Series" },
  { value: "collection", label: "Collections" },
];

export default function KindTabs({ value, onChange, counts }: { value: KindFilter; onChange: (v: KindFilter) => void; counts: Record<KindFilter, number> }) {
  return (
    <div className="mt-6 flex gap-1">
      {TABS.filter((t) => t.value === "all" || counts[t.value] > 0).map((t) => (
        <button
          key={t.value}
          onClick={() => onChange(t.value)}
          className={cn("relative rounded-full px-4 py-2 text-sm font-semibold", value === t.value ? "text-ink" : "text-cream/70 hover:text-cream")}
        >
          {value === t.value && <motion.span layoutId="kind-tab" className="absolute inset-0 rounded-full bg-cream" />}
          <span className="relative">
            {t.label} <span className="opacity-60">{counts[t.value]}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
