"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { LuArrowUpRight } from "react-icons/lu";
import type { SectionSummary } from "@/types/catalog";
import { artworkFor } from "@/utils/artwork";

export default function CategoryTiles({ sections }: { sections: SectionSummary[] }) {
  const visible = sections.filter((s) => s.count > 0);
  return (
    <section className="px-4 sm:px-8 lg:px-14">
      <h2 className="mb-4 font-display text-2xl font-extrabold uppercase tracking-wide sm:text-[1.7rem]">Explore the library</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-8">
        {visible.map((s, i) => {
          const art = artworkFor(s.label);
          return (
            <motion.div
              key={s.key}
              initial={{ opacity: 0, scale: 0.96 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.03, duration: 0.4 }}
            >
              <Link
                href={`/browse?section=${s.key}`}
                className="group relative flex h-28 flex-col justify-end overflow-hidden rounded-lg p-3 ring-1 ring-white/5 transition-[box-shadow] hover:ring-gold/60"
                style={{ background: art.background }}
              >
                <span className="absolute inset-0 opacity-70 transition-opacity group-hover:opacity-100" style={{ background: art.glow }} />
                <span className="relative font-display text-xl font-black uppercase leading-none">{s.label}</span>
                <span className="relative mt-1 text-xs text-cream/60">
                  {s.count.toLocaleString()} {s.kind === "series" ? "series" : s.kind === "collection" ? "collections" : "titles"}
                </span>
                <LuArrowUpRight className="absolute right-3 top-3 size-4 text-cream/0 transition-colors group-hover:text-cream" />
              </Link>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
