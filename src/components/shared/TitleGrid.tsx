"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import type { TitleCard as TitleCardData } from "@/types/catalog";
import TitleCard from "./TitleCard";
import { GridSkeleton } from "@/components/common/Skeletons";

interface Props {
  items: TitleCardData[];
  loading?: boolean;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
}

export const GRID_CLASS =
  "grid grid-cols-2 gap-x-3 gap-y-6 min-[480px]:grid-cols-3 sm:gap-x-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7";

/** Poster grid that asks for the next page as the sentinel scrolls into view. */
export default function TitleGrid({ items, loading, hasMore, loadingMore, onLoadMore }: Props) {
  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasMore || !onLoadMore) return;
    const io = new IntersectionObserver((entries) => entries[0].isIntersecting && onLoadMore(), {
      rootMargin: "800px 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, onLoadMore, items.length]);

  return (
    <>
      <div className={GRID_CLASS}>
        {items.map((t, i) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: Math.min(i % 40, 14) * 0.025, ease: "easeOut" }}
          >
            <TitleCard title={t} priority={i < 12} />
          </motion.div>
        ))}
        {(loading || loadingMore) && <GridSkeleton count={loading ? 21 : 7} />}
      </div>
      <div ref={sentinel} aria-hidden className="h-px" />
    </>
  );
}
