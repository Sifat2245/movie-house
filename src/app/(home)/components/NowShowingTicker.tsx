"use client";

import Link from "next/link";
import type { TitleCard } from "@/types/catalog";
import { displayName } from "@/utils/format";

/** A slow ticker of the latest uploads, like the letters on a cinema marquee. */
export default function NowShowingTicker({ items }: { items: TitleCard[] }) {
  if (items.length < 4) return null;
  const list = [...items, ...items];
  return (
    <div className="group relative overflow-hidden border-y border-gold/20 bg-[linear-gradient(180deg,rgb(242_181_68/0.08),rgb(242_181_68/0.02))] py-3">
      <div className="flex w-max animate-[ticker_70s_linear_infinite] gap-10 whitespace-nowrap group-hover:[animation-play-state:paused]">
        {list.map((t, i) => (
          <Link key={`${t.id}-${i}`} href={`/title/${t.id}`} className="flex items-center gap-10 font-display text-lg font-extrabold uppercase tracking-wider text-cream/70 hover:text-gold">
            {displayName(t)}
            {t.year ? <span className="font-sans text-xs font-semibold text-cream/40">{t.year}</span> : null}
            <span aria-hidden className="size-1.5 rounded-full bg-gold/70" />
          </Link>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-ink to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-ink to-transparent" />
    </div>
  );
}
