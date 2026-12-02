"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { LuArrowUpRight } from "react-icons/lu";
import type { SectionSummary, ThemeSummary } from "@/types/catalog";
import FrameImage from "@/components/shared/FrameImage";
import { titleFrameUrl } from "@/services/catalog.service";
import { artworkFor } from "@/utils/artwork";

export default function CategoryTiles({ sections, themes }: { sections: SectionSummary[]; themes: ThemeSummary[] }) {
  const visible = sections.filter((s) => s.count > 0);
  return (
    <section className="space-y-6 px-4 sm:px-8 lg:px-14">
      <h2 className="flex items-center gap-3 font-display text-2xl font-extrabold uppercase tracking-wide sm:text-[1.7rem]">
        <span aria-hidden className="hidden h-5 w-1.5 rounded-sm bg-gold sm:block" />
        Pick a screen
      </h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-8">
        {visible.map((s, i) => {
          const art = artworkFor(s.label);
          return (
            <motion.div
              key={s.key}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.035, duration: 0.45 }}
            >
              <Link
                href={`/browse?section=${s.key}`}
                className="group relative flex h-32 flex-col justify-end overflow-hidden rounded-lg p-3 ring-1 ring-white/5 transition-[box-shadow,transform] hover:-translate-y-1 hover:ring-gold/60 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-gold"
                style={{ background: art.background }}
              >
                {s.sampleId && (
                  <FrameImage
                    src={titleFrameUrl(s.sampleId, 0.4, 320)}
                    className="absolute inset-0 size-full object-cover !opacity-45 grayscale transition-[filter,opacity,transform] duration-500 group-hover:scale-105 group-hover:!opacity-70 group-hover:grayscale-0"
                  />
                )}
                <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
                <span className="absolute left-3 top-3 font-display text-xs font-bold tracking-[0.3em] text-cream/50">
                  SCREEN {String(i + 1).padStart(2, "0")}
                </span>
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

      <div className="flex flex-wrap gap-2">
        <span className="mr-1 self-center text-xs font-bold uppercase tracking-[0.25em] text-faint">Tonight&apos;s programme</span>
        {themes.map((t) => (
          <Link
            key={t.key}
            href={`/browse?theme=${t.key}`}
            title={t.description}
            className="rounded-full border border-dashed border-gold/30 px-4 py-2 text-sm font-semibold text-cream/80 transition-colors hover:border-gold hover:bg-gold/10 hover:text-gold"
          >
            {t.label}
          </Link>
        ))}
      </div>
    </section>
  );
}
