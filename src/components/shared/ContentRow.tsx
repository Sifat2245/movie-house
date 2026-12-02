"use client";

import Link from "next/link";
import { useRef, useState, useEffect, type ReactNode } from "react";
import { motion } from "framer-motion";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";
import type { TitleCard as TitleCardData } from "@/types/catalog";
import TitleCard from "./TitleCard";
import { cn } from "@/utils/cn";

interface Props {
  title: string;
  href?: string;
  items: TitleCardData[];
  variant?: "poster" | "wide" | "ranked";
  /** Optional per-item extras (progress bars, captions). */
  extras?: (t: TitleCardData) => { progress?: number; caption?: string; badge?: string; key?: string };
  action?: ReactNode;
}

export default function ContentRow({ title, href, items, variant = "poster", extras, action }: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const update = () => {
    const el = scroller.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 });
  };

  useEffect(update, [items.length]);

  const scroll = (dir: 1 | -1) => {
    const el = scroller.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: "smooth" });
  };

  if (!items.length) return null;

  const itemWidth =
    variant === "wide" ? "w-64 sm:w-80" : variant === "ranked" ? "w-48 sm:w-56" : "w-36 sm:w-44 lg:w-48";

  return (
    <motion.section
      className="group/row relative"
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="mb-3 flex items-end justify-between gap-4 px-4 sm:px-8 lg:px-14">
        <h2 className="flex items-center gap-3 font-display text-2xl font-extrabold uppercase tracking-wide sm:text-[1.7rem]">
          <span aria-hidden className="hidden h-5 w-1.5 rounded-sm bg-gold sm:block" />
          {href ? (
            <Link href={href} className="group/h inline-flex items-center gap-1 hover:text-gold">
              {title}
              <LuChevronRight className="size-5 -translate-x-1 opacity-0 transition-all group-hover/h:translate-x-0 group-hover/h:opacity-100" />
            </Link>
          ) : (
            title
          )}
        </h2>
        {action ??
          (href && (
            <Link href={href} className="shrink-0 text-sm font-semibold text-muted transition-colors hover:text-gold">
              See all
            </Link>
          ))}
      </div>

      <div className="relative">
        <div
          ref={scroller}
          onScroll={update}
          className="no-scrollbar flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto overflow-y-visible px-4 pb-4 pt-2 sm:scroll-px-8 sm:gap-4 sm:px-8 lg:scroll-px-14 lg:px-14"
        >
          {items.map((t, i) => {
            const extra = extras?.(t);
            return (
              <div key={extra?.key ?? t.id} className={cn("shrink-0 snap-start", itemWidth)}>
                <TitleCard
                  title={t}
                  variant={variant === "wide" ? "wide" : "poster"}
                  rank={variant === "ranked" ? i + 1 : undefined}
                  progress={extra?.progress}
                  caption={extra?.caption}
                  badge={extra?.badge}
                  priority={i < 6}
                />
              </div>
            );
          })}
        </div>

        <ArrowButton side="left" hidden={edges.start} onClick={() => scroll(-1)} />
        <ArrowButton side="right" hidden={edges.end} onClick={() => scroll(1)} />
      </div>
    </motion.section>
  );
}

function ArrowButton({ side, hidden, onClick }: { side: "left" | "right"; hidden: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label={side === "left" ? "Scroll left" : "Scroll right"}
      className={cn(
        "absolute top-2 bottom-4 z-10 hidden w-12 place-items-center text-cream opacity-0 transition-opacity duration-300 group-hover/row:opacity-100 sm:grid lg:w-14",
        side === "left" ? "left-0 bg-gradient-to-r from-ink via-ink/70 to-transparent" : "right-0 bg-gradient-to-l from-ink via-ink/70 to-transparent",
        hidden && "pointer-events-none !opacity-0",
      )}
    >
      {side === "left" ? <LuChevronLeft className="size-8" /> : <LuChevronRight className="size-8" />}
    </button>
  );
}
