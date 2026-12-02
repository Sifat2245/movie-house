"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LuCaptions, LuMinus, LuPlus, LuUpload } from "react-icons/lu";
import { cn } from "@/utils/cn";

export interface SubtitleOption {
  label: string;
}

interface Props {
  subtitles: SubtitleOption[];
  active: number;
  onSelect: (i: number) => void;
  onLoadFile: (file: File) => void;
  offset: number;
  onOffset: (v: number) => void;
  size: number;
  onSize: (v: number) => void;
}

/** Subtitles: pick a track, load one from disk, fix timing, change size. */
export default function PlayerSettings({ subtitles, active, onSelect, onLoadFile, offset, onOffset, size, onSize }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        title="Subtitles (c)"
        aria-label="Subtitles"
        className={cn("grid size-11 place-items-center rounded-full transition-[background-color,transform] hover:scale-110 hover:bg-white/10", open && "bg-white/15")}
      >
        <LuCaptions className={cn("size-6", active >= 0 && "text-gold")} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.15 }}
            className="absolute bottom-14 right-0 w-72 overflow-hidden rounded-lg bg-surface/95 shadow-2xl ring-1 ring-white/10 backdrop-blur-xl"
          >
            <p className="px-4 pb-1 pt-3 text-[11px] font-bold uppercase tracking-widest text-faint">Subtitles</p>
            <div className="max-h-48 overflow-y-auto">
              {[{ label: "Off" }, ...subtitles].map((s, i) => (
                <button
                  key={`${s.label}-${i}`}
                  onClick={() => onSelect(i - 1)}
                  className={cn("flex w-full items-center justify-between px-4 py-2 text-left text-sm hover:bg-white/8", active === i - 1 && "text-gold")}
                >
                  {s.label}
                  {active === i - 1 && <span className="size-1.5 rounded-full bg-gold" />}
                </button>
              ))}
            </div>
            <button onClick={() => input.current?.click()} className="flex w-full items-center gap-2 border-t border-line px-4 py-2.5 text-left text-sm hover:bg-white/8">
              <LuUpload className="size-4" /> Load .srt / .vtt from this computer
            </button>
            <input
              ref={input}
              type="file"
              accept=".srt,.vtt,text/vtt"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onLoadFile(f);
                e.target.value = "";
              }}
            />
            <div className="space-y-3 border-t border-line px-4 py-3">
              <Stepper label="Timing" value={`${offset > 0 ? "+" : ""}${offset.toFixed(1)}s`} onDown={() => onOffset(offset - 0.5)} onUp={() => onOffset(offset + 0.5)} onReset={() => onOffset(0)} hint="Text early? Press +" />
              <Stepper label="Size" value={`${Math.round(size * 100)}%`} onDown={() => onSize(Math.max(0.8, size - 0.15))} onUp={() => onSize(Math.min(2.6, size + 0.15))} onReset={() => onSize(1.4)} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Stepper({ label, value, onDown, onUp, onReset, hint }: { label: string; value: string; onDown: () => void; onUp: () => void; onReset: () => void; hint?: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div>
        <p className="text-sm">{label}</p>
        {hint && <p className="text-[11px] text-faint">{hint}</p>}
      </div>
      <div className="flex items-center gap-1">
        <button onClick={onDown} className="grid size-7 place-items-center rounded bg-white/8 hover:bg-white/15" aria-label={`${label} down`}>
          <LuMinus className="size-3.5" />
        </button>
        <button onClick={onReset} className="w-14 text-center text-sm tabular-nums text-cream/80 hover:text-cream" title="Reset">
          {value}
        </button>
        <button onClick={onUp} className="grid size-7 place-items-center rounded bg-white/8 hover:bg-white/15" aria-label={`${label} up`}>
          <LuPlus className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
