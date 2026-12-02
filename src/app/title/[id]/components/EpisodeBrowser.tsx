"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { TitleDetailResponse } from "@/services/catalog.service";
import type { TmdbEpisode } from "@/types/catalog";
import EpisodeRow from "./EpisodeRow";
import DownloadMenu from "./DownloadMenu";
import { useWatchHistory } from "@/hooks/useWatchHistory";
import { cn } from "@/utils/cn";

export default function EpisodeBrowser({ detail, episodes }: { detail: TitleDetailResponse; episodes?: Record<string, TmdbEpisode> }) {
  const { lastFor } = useWatchHistory();
  const last = lastFor(detail.title.id);
  const lastSeason = last ? detail.seasons.findIndex((s) => s.files.some((f) => f.key === last.fileKey)) : -1;
  const [active, setActive] = useState(Math.max(lastSeason, 0));
  const season = detail.seasons[active] ?? detail.seasons[0];

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <h2 className="flex items-center gap-3 font-display text-3xl font-extrabold uppercase tracking-wide">
          <span aria-hidden className="h-6 w-1.5 rounded-sm bg-gold" />
          Episodes
        </h2>
        <div className="flex items-center gap-3">
          <p className="text-sm text-faint">{season.files.length} episodes</p>
          <DownloadMenu files={season.files} name={`${detail.title.name} ${season.name}`} />
        </div>
      </div>

      {detail.seasons.length > 1 && (
        <div className="no-scrollbar mb-5 flex gap-1 overflow-x-auto border-b border-line">
          {detail.seasons.map((s, i) => (
            <button
              key={s.name}
              onClick={() => setActive(i)}
              className={cn(
                "relative shrink-0 px-4 pb-3 pt-1 text-sm font-bold transition-colors",
                i === active ? "text-cream" : "text-cream/50 hover:text-cream/80",
              )}
            >
              {s.name}
              {i === active && <motion.span layoutId="season-tab" className="absolute inset-x-2 -bottom-px h-0.5 bg-gold" />}
            </button>
          ))}
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.ol
          key={season.name}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.25 }}
          className="divide-y divide-line overflow-hidden rounded-xl bg-surface/60 ring-1 ring-white/5"
        >
          {season.files.map((f, i) => (
            <EpisodeRow
              key={f.key}
              titleId={detail.title.id}
              file={f}
              index={i + 1}
              title={detail.title}
              info={episodes?.[`${f.season ?? season.number ?? 1}:${f.episode ?? i + 1}`]}
            />
          ))}
        </motion.ol>
      </AnimatePresence>
    </section>
  );
}
