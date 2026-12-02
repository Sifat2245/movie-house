"use client";

import Image from "next/image";
import type { TmdbPersonCredit } from "@/types/catalog";

/** Notable credits the server doesn't have — shown dimmed, not clickable. */
export default function MissingCredits({ credits }: { credits: TmdbPersonCredit[] }) {
  return (
    <section className="mt-14">
      <h2 className="mb-1 font-display text-2xl font-extrabold uppercase tracking-wide text-cream/70">Not on the server</h2>
      <p className="mb-5 text-sm text-faint">Known for these too, but they haven&apos;t been uploaded yet.</p>
      <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
        {credits.map((c) => (
          <div key={`${c.mediaType}-${c.tmdbId}`} className="w-28 shrink-0 opacity-55 grayscale transition hover:opacity-90 hover:grayscale-0" title={c.role}>
            <div className="relative aspect-[2/3] overflow-hidden rounded-md bg-surface-2">
              {c.poster && <Image src={c.poster} alt={c.title} fill unoptimized sizes="112px" className="object-cover" />}
            </div>
            <p className="mt-1.5 truncate text-xs font-semibold">{c.title}</p>
            <p className="text-[11px] text-faint">{c.year}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
