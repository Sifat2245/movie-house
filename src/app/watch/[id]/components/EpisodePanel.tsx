"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { LuPlay, LuX } from "react-icons/lu";
import type { MediaFile, TitleCard } from "@/types/catalog";
import { useWatchHistory } from "@/hooks/useWatchHistory";
import { formatBytes } from "@/utils/format";
import { cn } from "@/utils/cn";

export default function EpisodePanel({
  title,
  playlist,
  currentKey,
  onSelect,
  onClose,
}: {
  title: TitleCard;
  playlist: MediaFile[];
  currentKey: string;
  onSelect: (key: string) => void;
  onClose: () => void;
}) {
  const { positionOf } = useWatchHistory();
  const activeRef = useRef<HTMLLIElement>(null);
  useEffect(() => activeRef.current?.scrollIntoView({ block: "center" }), []);

  return (
    <motion.aside
      initial={{ x: "100%" }}
      animate={{ x: 0 }}
      exit={{ x: "100%" }}
      transition={{ type: "spring", stiffness: 320, damping: 34 }}
      className="absolute inset-y-0 right-0 z-20 flex w-full max-w-md flex-col bg-ink/95 shadow-2xl ring-1 ring-white/10 backdrop-blur-xl"
    >
      <div className="flex items-center justify-between border-b border-line p-5">
        <h2 className="font-display text-2xl font-extrabold uppercase">{title.kind === "series" ? "Episodes" : "Parts"}</h2>
        <button onClick={onClose} className="grid size-10 place-items-center rounded-full hover:bg-white/10" aria-label="Close">
          <LuX className="size-5" />
        </button>
      </div>
      <ol className="flex-1 overflow-y-auto p-2">
        {playlist.map((f, i) => {
          const header = f.season !== undefined && (i === 0 || playlist[i - 1].season !== f.season) ? f.season : undefined;
          const pos = positionOf(title.id, f.key);
          const pct = pos?.d ? Math.min(pos.p / pos.d, 1) : 0;
          const active = f.key === currentKey;
          return (
            <li key={f.key} ref={active ? activeRef : undefined}>
              {header !== undefined && <p className="px-3 pb-2 pt-4 text-xs font-bold uppercase tracking-widest text-gold">Season {header}</p>}
              <button
                onClick={() => onSelect(f.key)}
                className={cn("flex w-full items-center gap-3 rounded-lg p-3 text-left transition-colors hover:bg-white/6", active && "bg-white/10")}
              >
                <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", active ? "bg-gold text-ink" : "bg-white/8")}>
                  <LuPlay className="ml-0.5 size-3.5 fill-current" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{f.label}</span>
                  <span className="block text-xs text-faint">{formatBytes(f.size)}</span>
                  {pct > 0 && (
                    <span className="mt-1.5 block h-0.5 overflow-hidden rounded bg-white/15">
                      <span className="block h-full bg-gold" style={{ width: `${pct * 100}%` }} />
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </motion.aside>
  );
}
