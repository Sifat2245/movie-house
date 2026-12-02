"use client";

import Link from "next/link";
import type { TitleCard } from "@/types/catalog";
import { sectionLabel } from "@/utils/format";

export default function Versions({ versions }: { versions: TitleCard[] }) {
  return (
    <section>
      <h2 className="mb-3 text-sm font-bold uppercase tracking-[0.2em] text-faint">Also on the server</h2>
      <div className="flex flex-wrap gap-2">
        {versions.map((v) => (
          <Link
            key={v.id}
            href={`/title/${v.id}`}
            className="rounded-lg bg-surface px-4 py-2.5 text-sm ring-1 ring-white/8 transition-colors hover:bg-surface-2 hover:ring-gold/50"
          >
            <span className="font-semibold">{sectionLabel(v.section)}</span>
            {(v.quality || v.tags.length > 0) && (
              <span className="ml-2 text-muted">{[v.quality, ...v.tags.filter((x) => x !== "WEB" && x !== "BluRay")].filter(Boolean).join(" · ")}</span>
            )}
          </Link>
        ))}
      </div>
    </section>
  );
}
