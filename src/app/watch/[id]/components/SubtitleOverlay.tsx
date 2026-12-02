"use client";

import { cueAt, type Cue } from "@/utils/vtt";
import { cn } from "@/utils/cn";

/** Our own subtitle renderer: works the same in direct and converted playback, with offset and size. */
export default function SubtitleOverlay({ cues, time, offset, size, raised }: { cues: Cue[]; time: number; offset: number; size: number; raised: boolean }) {
  const cue = cueAt(cues, time - offset);
  if (!cue) return null;
  return (
    <div className={cn("pointer-events-none absolute inset-x-0 z-[5] flex justify-center px-6 transition-[bottom] duration-300", raised ? "bottom-32" : "bottom-12")}>
      <p
        className="max-w-[80%] whitespace-pre-line rounded bg-black/60 px-3 py-1 text-center font-semibold leading-snug text-white [text-shadow:0_2px_4px_rgb(0_0_0)]"
        style={{ fontSize: `${size}rem` }}
      >
        {cue.text}
      </p>
    </div>
  );
}
