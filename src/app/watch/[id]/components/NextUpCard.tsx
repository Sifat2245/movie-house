"use client";

import { motion } from "framer-motion";
import { LuPlay, LuX } from "react-icons/lu";
import type { MediaFile, TitleCard } from "@/types/catalog";

export default function NextUpCard({
  next,
  remaining,
  onPlay,
  onDismiss,
}: {
  title: TitleCard;
  next: MediaFile;
  remaining: number;
  onPlay: () => void;
  onDismiss: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 40 }}
      className="absolute bottom-28 right-4 z-10 w-72 overflow-hidden rounded-xl bg-surface/95 shadow-2xl ring-1 ring-white/10 backdrop-blur-xl sm:right-6"
    >
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-widest text-gold">Up next</p>
            <p className="mt-1 truncate font-semibold">{next.season ? `S${next.season} · ${next.label}` : next.label}</p>
          </div>
          <button onClick={onDismiss} className="text-cream/60 hover:text-cream" aria-label="Dismiss">
            <LuX className="size-4" />
          </button>
        </div>
        <button
          onClick={onPlay}
          className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-md bg-cream text-sm font-bold text-ink hover:bg-white"
        >
          <LuPlay className="size-4 fill-current" /> Play now
        </button>
      </div>
      <div className="h-1 bg-white/10">
        <div className="h-full bg-gold transition-[width] duration-300" style={{ width: `${Math.max(0, 100 - (remaining / 30) * 100)}%` }} />
      </div>
    </motion.div>
  );
}
