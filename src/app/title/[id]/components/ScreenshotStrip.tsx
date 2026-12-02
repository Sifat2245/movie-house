"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { LuExpand } from "react-icons/lu";
import type { MediaFile } from "@/types/catalog";
import FrameImage from "@/components/shared/FrameImage";
import Lightbox from "@/components/shared/Lightbox";
import { useProbe } from "@/hooks/api/useCatalog";
import { frameUrl } from "@/services/catalog.service";
import { formatTime } from "@/utils/format";

const POINTS = [0.08, 0.19, 0.31, 0.43, 0.55, 0.67, 0.79, 0.9];

/** Real screenshots from the file, on a strip of film. */
export default function ScreenshotStrip({ file, heading = "Screenshots" }: { file: MediaFile; heading?: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const { data: probe } = useProbe(file.url);
  const stamp = (p: number) => (probe?.duration ? formatTime(probe.duration * p) : `${Math.round(p * 100)}%`);

  const tech = probe?.video
    ? [
        `${probe.video.width}×${probe.video.height}`,
        probe.video.codec.toUpperCase() + (/10/.test(probe.video.profile ?? "") ? " 10-bit" : ""),
        probe.audio[0] ? `${probe.audio[0].codec.toUpperCase()} ${probe.audio[0].channels > 2 ? `${probe.audio[0].channels - 1}.1` : "stereo"}` : null,
        probe.audio[0]?.language,
        probe.duration ? `${Math.round(probe.duration / 60)} min` : null,
      ].filter(Boolean)
    : [];

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <h2 className="flex items-center gap-3 font-display text-3xl font-extrabold uppercase tracking-wide">
          <span aria-hidden className="h-6 w-1.5 rounded-sm bg-gold" />
          {heading}
        </h2>
        {tech.length > 0 && (
          <p className="flex flex-wrap gap-2 text-xs font-semibold text-muted">
            {tech.map((t) => (
              <span key={t} className="rounded bg-white/6 px-2 py-1 ring-1 ring-inset ring-white/10">
                {t}
              </span>
            ))}
          </p>
        )}
      </div>

      <div className="relative -mx-4 overflow-hidden bg-[#0b0a08] py-4 sm:mx-0 sm:rounded-lg">
        <div aria-hidden className="sprockets absolute inset-x-0 top-1.5 h-[7px]" />
        <div aria-hidden className="sprockets absolute inset-x-0 bottom-1.5 h-[7px]" />
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-3">
          {POINTS.map((p, i) => (
            <motion.button
              key={p}
              onClick={() => setOpen(i)}
              initial={{ opacity: 0, y: 8 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              className="group relative aspect-video w-64 shrink-0 overflow-hidden rounded-sm bg-surface-2 ring-1 ring-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold sm:w-80"
              aria-label={`Screenshot at ${stamp(p)}`}
            >
              <FrameImage src={frameUrl(file.url, p, 640)} className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-105" />
              <span className="absolute bottom-1.5 left-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-cream/80">
                {stamp(p)}
              </span>
              <LuExpand className="absolute right-2 top-2 size-4 text-white opacity-0 drop-shadow transition-opacity group-hover:opacity-100" />
            </motion.button>
          ))}
        </div>
      </div>

      <Lightbox
        items={POINTS.map((p) => ({ src: frameUrl(file.url, p, 1280), caption: `${file.label} · ${stamp(p)}` }))}
        index={open}
        onChange={setOpen}
        onClose={() => setOpen(null)}
      />
    </section>
  );
}
