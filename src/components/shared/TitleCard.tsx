"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { motion, useMotionTemplate, useMotionValue, useSpring } from "framer-motion";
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
  badge?: string;
  priority?: boolean;
  className?: string;
}

const spring = { stiffness: 220, damping: 20, mass: 0.6 };

export default function TitleCard({ title, variant = "poster", rank, progress, caption, badge, priority, className }: Props) {
  const { has, toggle } = useMyList();
  const saved = has(title.id);
  const name = displayName(title);
  const [previewing, setPreviewing] = useState(false);
  const hoverTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Pointer-driven 3D tilt and a light sheen, like a glossy lobby card.
  const rx = useSpring(0, spring);
  const ry = useSpring(0, spring);
  const gx = useMotionValue(50);
  const gy = useMotionValue(50);
  const sheen = useMotionTemplate`radial-gradient(circle at ${gx}% ${gy}%, rgb(255 255 255 / 0.18), transparent 55%)`;

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    ry.set((px - 0.5) * 12);
    rx.set((0.5 - py) * 10);
    gx.set(px * 100);
    gy.set(py * 100);
  };
  const onEnter = () => {
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setPreviewing(true), 650);
  };
  const onLeave = () => {
    clearTimeout(hoverTimer.current);
    setPreviewing(false);
    rx.set(0);
    ry.set(0);
  };

  return (
    <div className={cn("group/card relative [perspective:900px]", rank !== undefined && "pl-12", className)}>
      {rank !== undefined && (
        <span
          aria-hidden
          className="pointer-events-none absolute -left-1 bottom-12 font-display text-[6.5rem] font-black leading-[0.75] text-ink [-webkit-text-stroke:2px_rgb(242_181_68/0.9)]"
        >
          {rank}
        </span>
      )}
      <motion.div
        style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}
        whileHover={{ scale: 1.04, y: -4 }}
        transition={{ type: "spring", stiffness: 300, damping: 24 }}
        onPointerMove={onMove}
        onPointerEnter={onEnter}
        onPointerLeave={onLeave}
        className="relative"
      >
        <Link
          href={`/title/${title.id}`}
          onFocus={onEnter}
          onBlur={onLeave}
          className="block rounded-md outline-none transition-transform focus-visible:scale-[1.06] focus-visible:ring-[3px] focus-visible:ring-gold focus-visible:ring-offset-4 focus-visible:ring-offset-ink"
          aria-label={name}
        >
          <div className="relative overflow-hidden rounded-md bg-surface-2 shadow-[0_10px_30px_-15px_rgb(0_0_0/0.8)] ring-1 ring-white/5 transition-[box-shadow] duration-300 group-hover/card:shadow-[0_28px_50px_-18px_rgb(0_0_0/0.95)] group-hover/card:ring-gold/50">
            {variant === "wide" ? (
              <Backdrop title={title} className="aspect-video" point={0.3} width={640} previewing={previewing} />
            ) : (
              <Poster title={title} priority={priority} previewing={previewing} />
            )}

            {variant === "wide" && (
              <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/90 via-black/20 to-transparent p-3">
                <p className="line-clamp-2 font-display text-xl font-extrabold uppercase leading-none text-shadow">{name}</p>
              </div>
            )}

            <motion.div aria-hidden className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/card:opacity-100" style={{ background: sheen }} />

            {/* Hover layer */}
            <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black via-black/50 to-transparent p-3 opacity-0 transition-opacity duration-300 group-hover/card:opacity-100 group-has-[:focus-visible]/card:opacity-100">
              <div className="translate-y-2 transition-transform duration-300 group-hover/card:translate-y-0">
                <div className="mb-2 flex items-center gap-2">
                  <span className="grid size-9 place-items-center rounded-full bg-cream text-ink shadow-lg">
                    <LuPlay className="ml-0.5 size-4 fill-current" />
                  </span>
                  <button
                    type="button"
                    tabIndex={-1}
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

            {badge && (
              <span className="absolute left-2 top-2 rounded bg-gold px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-ink shadow">
                {badge}
              </span>
            )}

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
      </motion.div>

      {(caption || variant === "poster") && (
        <div className="mt-2 px-0.5">
          {variant === "poster" && <p className="truncate text-sm font-semibold text-cream/90">{name}</p>}
          <p className="truncate text-xs text-faint">{caption ?? cardSubtitle(title)}</p>
        </div>
      )}
    </div>
  );
}
