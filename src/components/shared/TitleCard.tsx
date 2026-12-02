"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { LuCheck, LuPlay, LuPlus, LuStar } from "react-icons/lu";
import type { TitleCard as TitleCardData } from "@/types/catalog";
import Poster, { Backdrop } from "./Poster";
import Badge from "@/components/common/Badge";
import { useMyList } from "@/hooks/useMyList";
import { cardSubtitle, displayName, kindLabel } from "@/utils/format";
import { cn } from "@/utils/cn";

interface Props {
  title: TitleCardData;
  variant?: "poster" | "wide";
  rank?: number;
  progress?: number;
  caption?: string;
  priority?: boolean;
  className?: string;
}

export default function TitleCard({ title, variant = "poster", rank, progress, caption, priority, className }: Props) {
  const { has, toggle } = useMyList();
  const saved = has(title.id);
  const name = displayName(title);

  return (
    <motion.div
      className={cn("group/card relative", rank !== undefined && "pl-12", className)}
      whileHover={{ y: -6 }}
      transition={{ type: "spring", stiffness: 400, damping: 28 }}
    >
      <Link href={`/title/${title.id}`} className="block focus-visible:outline-none" aria-label={name}>
        <div
          className={cn(
            "relative overflow-hidden rounded-md bg-surface-2 ring-1 ring-white/5 transition-[box-shadow,ring-color] duration-300",
            "group-hover/card:shadow-[0_18px_40px_-12px_rgb(0_0_0/0.9)] group-hover/card:ring-gold/60 group-focus-visible/card:ring-2 group-focus-visible/card:ring-gold",
          )}
        >
          {variant === "wide" ? (
            <Backdrop title={title} className="aspect-video" />
          ) : (
            <Poster title={title} priority={priority} />
          )}

          {variant === "wide" && (
            <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/90 via-black/20 to-transparent p-3">
              <p className="line-clamp-2 font-display text-xl font-extrabold uppercase leading-none text-shadow">{name}</p>
            </div>
          )}

          {/* Hover layer */}
          <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black via-black/60 to-transparent p-3 opacity-0 transition-opacity duration-300 group-hover/card:opacity-100">
            <div className="translate-y-2 transition-transform duration-300 group-hover/card:translate-y-0">
              <div className="mb-2 flex items-center gap-2">
                <span className="grid size-9 place-items-center rounded-full bg-cream text-ink shadow-lg">
                  <LuPlay className="ml-0.5 size-4 fill-current" />
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    toggle(title);
                  }}
                  className="grid size-9 place-items-center rounded-full bg-black/40 ring-1 ring-white/40 backdrop-blur transition-colors hover:ring-cream"
                  aria-label={saved ? "Remove from My List" : "Add to My List"}
                >
                  {saved ? <LuCheck className="size-4 text-gold" /> : <LuPlus className="size-4" />}
                </button>
              </div>
              {variant === "poster" && <p className="line-clamp-2 text-sm font-bold leading-tight">{name}</p>}
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-cream/75">
                {title.meta?.rating ? (
                  <span className="flex items-center gap-0.5 font-bold text-gold">
                    <LuStar className="size-3 fill-current" />
                    {title.meta.rating}
                  </span>
                ) : null}
                <span>{kindLabel(title.kind)}</span>
                {title.year && <span>· {title.year}</span>}
                {title.quality && <Badge className="ml-auto">{title.quality}</Badge>}
              </div>
            </div>
          </div>

          {saved && (
            <span className="absolute right-2 top-2 grid size-5 place-items-center rounded-full bg-gold text-ink group-hover/card:opacity-0">
              <LuCheck className="size-3" />
            </span>
          )}

          {progress !== undefined && (
            <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
              <div className="h-full bg-gold" style={{ width: `${Math.max(progress * 100, 3)}%` }} />
            </div>
          )}
        </div>
      </Link>

      {rank !== undefined && (
        <span
          aria-hidden
          className="pointer-events-none absolute -left-1 bottom-12 font-display text-[6.5rem] font-black leading-[0.75] text-ink [-webkit-text-stroke:2px_rgb(242_181_68/0.9)]"
        >
          {rank}
        </span>
      )}

      {(caption || variant === "poster") && (
        <div className="mt-2 px-0.5">
          {variant === "poster" && <p className="truncate text-sm font-semibold text-cream/90">{name}</p>}
          <p className="truncate text-xs text-faint">{caption ?? cardSubtitle(title)}</p>
        </div>
      )}
    </motion.div>
  );
}
