"use client";

import { useRef, useState } from "react";
import { formatTime } from "@/utils/format";

export default function SeekBar({
  time,
  duration,
  buffered,
  onSeek,
}: {
  time: number;
  duration: number;
  buffered: number;
  onSeek: (t: number) => void;
}) {
  const bar = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);

  const at = (clientX: number) => {
    const rect = bar.current!.getBoundingClientRect();
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)) * (duration || 0);
  };

  const pct = (v: number) => (duration ? `${(v / duration) * 100}%` : "0%");

  return (
    <div
      ref={bar}
      role="slider"
      tabIndex={0}
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(time)}
      aria-valuetext={formatTime(time)}
      className="group/seek relative flex h-5 cursor-pointer items-center"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragging(true);
        onSeek(at(e.clientX));
      }}
      onPointerMove={(e) => {
        const t = at(e.clientX);
        setHover(t);
        if (dragging) onSeek(t);
      }}
      onPointerUp={() => setDragging(false)}
      onPointerLeave={() => !dragging && setHover(null)}
    >
      <div className="relative h-1 w-full overflow-hidden rounded-full bg-white/20 transition-[height] group-hover/seek:h-1.5">
        <div className="absolute inset-y-0 left-0 bg-white/30" style={{ width: pct(buffered) }} />
        {hover !== null && <div className="absolute inset-y-0 left-0 bg-white/25" style={{ width: pct(hover) }} />}
        <div className="absolute inset-y-0 left-0 bg-gold" style={{ width: pct(time) }} />
      </div>
      <div
        className="absolute size-3.5 -translate-x-1/2 scale-0 rounded-full bg-gold shadow transition-transform group-hover/seek:scale-100"
        style={{ left: pct(time), transform: dragging ? "translateX(-50%) scale(1.2)" : undefined }}
      />
      {hover !== null && duration > 0 && (
        <div
          className="pointer-events-none absolute bottom-6 -translate-x-1/2 rounded bg-black/80 px-2 py-1 text-xs font-semibold tabular-nums"
          style={{ left: pct(hover) }}
        >
          {formatTime(hover)}
        </div>
      )}
    </div>
  );
}
