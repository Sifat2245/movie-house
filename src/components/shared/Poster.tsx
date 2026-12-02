"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { TitleCard } from "@/types/catalog";
import FrameImage from "./FrameImage";
import { titleFrameUrl } from "@/services/catalog.service";
import { artworkFor } from "@/utils/artwork";
import { displayName } from "@/utils/format";
import { cn } from "@/utils/cn";

const PREVIEW_POINTS = [0.18, 0.52, 0.78];

/**
 * TMDB poster when we have one; otherwise a "one-sheet" built from a real
 * frame of the film with the title set over it, on top of generated colors
 * so there's never an empty box while the frame loads.
 */
export default function Poster({
  title,
  className,
  small = false,
  priority = false,
  previewing = false,
  sizes = "(max-width: 640px) 40vw, 200px",
}: {
  title: TitleCard;
  className?: string;
  small?: boolean;
  priority?: boolean;
  previewing?: boolean;
  sizes?: string;
}) {
  const [failed, setFailed] = useState(false);
  const src = title.meta?.poster;
  const hasPoster = Boolean(src && !failed);

  return (
    <div className={cn("relative aspect-[2/3] overflow-hidden bg-surface-2", className)}>
      {hasPoster ? (
        <Image src={src!} alt={displayName(title)} fill sizes={sizes} unoptimized priority={priority} onError={() => setFailed(true)} className="object-cover" />
      ) : (
        <OneSheet title={title} small={small} priority={priority} />
      )}
      {previewing && !small && <FramePreview id={title.id} />}
    </div>
  );
}

function OneSheet({ title, small, priority }: { title: TitleCard; small: boolean; priority: boolean }) {
  const art = artworkFor(title.name);
  const name = displayName(title);
  const [hasFrame, setHasFrame] = useState(false);

  return (
    <div className="absolute inset-0" style={{ background: art.background }}>
      <div className="absolute inset-0" style={{ background: art.glow }} />
      <FrameImage
        src={titleFrameUrl(title.id, 0.35, small ? 320 : 640)}
        priority={priority}
        onLoad={() => setHasFrame(true)}
        className="absolute inset-0 size-full scale-[1.02] object-cover [filter:saturate(1.05)_contrast(1.05)]"
      />
      {/* Tint the frame toward the title's palette so the grid feels designed, not random. */}
      {hasFrame && <div className="absolute inset-0 mix-blend-soft-light opacity-60" style={{ background: art.background }} />}
      {!small && (
        <>
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/35 to-black/10" />
          <div className="absolute inset-x-3 top-3 flex items-center justify-between text-[10px] font-bold tracking-[0.2em] text-white/60">
            <span>{title.kind === "series" ? "SERIES" : title.kind === "collection" ? "COLLECTION" : "FEATURE"}</span>
            {title.quality && <span>{title.quality}</span>}
          </div>
          <div className="absolute inset-x-3 bottom-3">
            <div className="mb-2 h-px w-8" style={{ background: art.accent }} />
            <p
              className={cn(
                "font-display font-black uppercase leading-[0.92] text-white drop-shadow-[0_2px_12px_rgb(0_0_0/0.8)] [overflow-wrap:anywhere]",
                name.length > 28 ? "text-lg" : name.length > 14 ? "text-2xl" : "text-3xl",
              )}
            >
              {name}
            </p>
            {title.year && <p className="mt-1.5 text-xs font-semibold text-white/65">{title.year}</p>}
          </div>
        </>
      )}
      {small && !hasFrame && (
        <p className="absolute inset-1 grid place-items-center text-center font-display text-sm font-black uppercase text-white/80">
          {name.slice(0, 2)}
        </p>
      )}
    </div>
  );
}

/** Flick through a few frames while hovered, like scrubbing a trailer. */
function FramePreview({ id, wide = false }: { id: string; wide?: boolean }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % PREVIEW_POINTS.length), 1300);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="absolute inset-0">
      <AnimatePresence>
        <motion.div
          key={i}
          className="absolute inset-0"
          initial={{ opacity: 0, scale: 1.06 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
        >
          <FrameImage src={titleFrameUrl(id, PREVIEW_POINTS[i], wide ? 640 : 640)} eager priority className="absolute inset-0 size-full object-cover" />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export function Backdrop({
  title,
  className,
  priority,
  previewing,
  point = 0.3,
  width = 1280,
}: {
  title: TitleCard;
  className?: string;
  priority?: boolean;
  previewing?: boolean;
  point?: number;
  width?: number;
}) {
  const [failed, setFailed] = useState(false);
  const src = title.meta?.backdrop;
  const art = artworkFor(title.name);
  return (
    <div className={cn("relative overflow-hidden", className)} style={src && !failed ? undefined : { background: art.background }}>
      {src && !failed ? (
        <Image src={src} alt="" fill sizes="100vw" unoptimized priority={priority} onError={() => setFailed(true)} className="object-cover" />
      ) : (
        <>
          <div className="absolute inset-0" style={{ background: art.glow }} />
          <p className="absolute -bottom-[0.12em] right-0 select-none whitespace-nowrap font-display text-[22vw] font-black uppercase leading-none text-white/[0.04]">
            {displayName(title)}
          </p>
          <FrameImage
            src={titleFrameUrl(title.id, point, width)}
            priority={priority}
            eager={priority}
            className="absolute inset-0 size-full object-cover"
          />
        </>
      )}
      {previewing && <FramePreview id={title.id} wide />}
    </div>
  );
}
