"use client";

import Image from "next/image";
import { useState } from "react";
import type { TitleCard } from "@/types/catalog";
import { artworkFor } from "@/utils/artwork";
import { displayName } from "@/utils/format";
import { cn } from "@/utils/cn";

/**
 * TMDB poster when we have one; otherwise a generated poster in the
 * title's own colors so the grid never looks broken.
 */
export default function Poster({
  title,
  className,
  small = false,
  priority = false,
  sizes = "(max-width: 640px) 40vw, 200px",
}: {
  title: TitleCard;
  className?: string;
  small?: boolean;
  priority?: boolean;
  sizes?: string;
}) {
  const [failed, setFailed] = useState(false);
  const src = title.meta?.poster;

  return (
    <div className={cn("relative aspect-[2/3] overflow-hidden bg-surface-2", className)}>
      {src && !failed ? (
        <Image
          src={src}
          alt={displayName(title)}
          fill
          sizes={sizes}
          unoptimized
          priority={priority}
          onError={() => setFailed(true)}
          className="object-cover"
        />
      ) : (
        <GeneratedPoster title={title} small={small} />
      )}
    </div>
  );
}

function GeneratedPoster({ title, small }: { title: TitleCard; small: boolean }) {
  const art = artworkFor(title.name);
  const name = displayName(title);
  return (
    <div className="absolute inset-0" style={{ background: art.background }}>
      <div className="absolute inset-0" style={{ background: art.glow }} />
      {!small && (
        <>
          <div className="absolute inset-x-3 top-3 flex items-center justify-between text-[10px] font-bold tracking-[0.2em] text-white/45">
            <span>{title.kind === "series" ? "SERIES" : title.kind === "collection" ? "COLLECTION" : "FEATURE"}</span>
            {title.quality && <span>{title.quality}</span>}
          </div>
          <div className="absolute inset-x-3 bottom-3">
            <div className="mb-2 h-px w-8" style={{ background: art.accent }} />
            <p
              className={cn(
                "font-display font-black uppercase leading-[0.92] text-white/95 [overflow-wrap:anywhere]",
                name.length > 28 ? "text-lg" : name.length > 14 ? "text-2xl" : "text-3xl",
              )}
            >
              {name}
            </p>
            {title.year && <p className="mt-1.5 text-xs font-semibold text-white/55">{title.year}</p>}
          </div>
        </>
      )}
      {small && (
        <p className="absolute inset-1 grid place-items-center text-center font-display text-sm font-black uppercase text-white/80">
          {name.slice(0, 2)}
        </p>
      )}
    </div>
  );
}

export function Backdrop({ title, className, priority }: { title: TitleCard; className?: string; priority?: boolean }) {
  const [failed, setFailed] = useState(false);
  const src = title.meta?.backdrop;
  const art = artworkFor(title.name);
  return (
    <div className={cn("relative overflow-hidden", className)} style={src && !failed ? undefined : { background: art.background }}>
      {src && !failed ? (
        <Image
          src={src}
          alt=""
          fill
          sizes="100vw"
          unoptimized
          priority={priority}
          onError={() => setFailed(true)}
          className="object-cover"
        />
      ) : (
        <>
          <div className="absolute inset-0" style={{ background: art.glow }} />
          <p className="absolute -bottom-[0.12em] right-0 select-none whitespace-nowrap font-display text-[22vw] font-black uppercase leading-none text-white/[0.04]">
            {displayName(title)}
          </p>
        </>
      )}
    </div>
  );
}
