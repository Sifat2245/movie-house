"use client";

import { motion } from "framer-motion";
import type { TitleCard as TitleCardData } from "@/types/catalog";
import TitleCard from "@/components/shared/TitleCard";

/** One day of uploads: a ticket-stub date on the left, the line-up on the right. */
export default function DayBlock({ date, label, items }: { date: Date; label: string; items: TitleCardData[] }) {
  const series = items.filter((t) => t.kind === "series").length;
  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.5 }}
      className="grid gap-6 md:grid-cols-[150px_1fr]"
    >
      <div className="md:sticky md:top-24 md:self-start">
        <div className="relative inline-flex w-full items-center gap-4 rounded-lg border border-dashed border-gold/40 bg-gold/[0.06] p-4 md:flex-col md:items-start md:gap-1">
          <span aria-hidden className="absolute -left-2 top-1/2 size-4 -translate-y-1/2 rounded-full bg-ink md:left-1/2 md:top-auto md:-bottom-2 md:-translate-x-1/2 md:translate-y-0" />
          <span className="font-display text-6xl font-black leading-none text-gold">{date.getDate()}</span>
          <div>
            <p className="font-display text-xl font-extrabold uppercase">{label}</p>
            <p className="text-xs text-muted">
              {date.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
            </p>
            <p className="mt-2 text-xs text-faint">
              {items.length} title{items.length > 1 ? "s" : ""}
              {series ? ` · ${series} series updated` : ""}
            </p>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-x-4 gap-y-6 min-[480px]:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {items.map((t) => (
          <TitleCard key={t.id} title={t} variant="wide" caption={[t.year, t.quality, t.kind === "series" ? "New episodes" : undefined].filter(Boolean).join(" · ")} />
        ))}
      </div>
    </motion.section>
  );
}
