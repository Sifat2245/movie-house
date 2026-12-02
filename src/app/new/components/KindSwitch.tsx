"use client";

import { motion } from "framer-motion";
import { cn } from "@/utils/cn";

export type NewKind = "all" | "movie" | "series";

const OPTIONS: { value: NewKind; label: string }[] = [
  { value: "all", label: "Everything" },
  { value: "movie", label: "Movies" },
  { value: "series", label: "Series" },
];

export default function KindSwitch({ value, onChange }: { value: NewKind; onChange: (v: NewKind) => void }) {
  return (
    <div className="flex rounded-full bg-white/6 p-1 ring-1 ring-inset ring-white/10">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cn("relative rounded-full px-4 py-2 text-sm font-semibold", value === o.value ? "text-ink" : "text-cream/70 hover:text-cream")}
        >
          {value === o.value && <motion.span layoutId="new-kind" className="absolute inset-0 rounded-full bg-gold" />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}
