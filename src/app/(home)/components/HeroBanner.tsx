"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LuInfo, LuPlay, LuStar } from "react-icons/lu";
import type { TitleCard } from "@/types/catalog";
import { Backdrop } from "@/components/shared/Poster";
import { LinkButton } from "@/components/common/Button";
import Badge from "@/components/common/Badge";
import { displayName, kindLabel, sectionLabel, timeAgo } from "@/utils/format";
import { cn } from "@/utils/cn";

const INTERVAL = 9000;

export default function HeroBanner({ items, loading }: { items: TitleCard[]; loading: boolean }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const current = items[index % Math.max(items.length, 1)];

  useEffect(() => {
    if (items.length < 2 || paused) return;
    const t = setTimeout(() => setIndex((i) => (i + 1) % items.length), INTERVAL);
    return () => clearTimeout(t);
  }, [index, items.length, paused]);

  if (loading || !current) {
    return (
      <div className="relative h-[max(82vh,600px)] w-full">
        <div className="skeleton absolute inset-0 opacity-40" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
      </div>
    );
  }

  const name = displayName(current);
  const meta = current.meta;

  return (
    <section
      className="relative min-h-[max(82vh,600px)] w-full overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <AnimatePresence mode="sync">
        <motion.div
          key={current.id}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.2, ease: "easeInOut" }}
        >
          <motion.div
            className="absolute inset-0"
            initial={{ scale: 1.12 }}
            animate={{ scale: 1 }}
            transition={{ duration: INTERVAL / 1000 + 2, ease: "linear" }}
          >
            <Backdrop title={current} className="absolute inset-0" priority />
          </motion.div>
        </motion.div>
      </AnimatePresence>

      {/* Scrims */}
      <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/60 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-ink via-ink/70 to-transparent" />

      <div className="relative flex min-h-[max(82vh,600px)] items-end px-4 pb-40 pt-28 sm:px-8 sm:pb-48 lg:px-14">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            className="max-w-2xl"
            initial="hidden"
            animate="show"
            exit="exit"
            variants={{
              hidden: {},
              show: { transition: { staggerChildren: 0.08, delayChildren: 0.2 } },
              exit: { opacity: 0, transition: { duration: 0.25 } },
            }}
          >
            <motion.p variants={item} className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.25em] text-gold">
              <span className="h-px w-6 bg-gold" />
              Fresh on the server · {timeAgo(current.updatedAt)}
            </motion.p>
            <motion.h1
              variants={item}
              className={cn(
                "font-display font-black uppercase leading-[0.88] text-shadow",
                name.length > 26 ? "text-5xl sm:text-6xl" : "text-6xl sm:text-8xl",
              )}
            >
              {name}
            </motion.h1>
            <motion.div variants={item} className="mt-4 flex flex-wrap items-center gap-2.5 text-sm text-cream/85">
              {meta?.rating ? (
                <span className="flex items-center gap-1 font-bold text-gold">
                  <LuStar className="size-4 fill-current" /> {meta.rating}
                </span>
              ) : null}
              {current.year && <span className="font-semibold">{current.year}</span>}
              <span>{kindLabel(current.kind)}</span>
              {current.quality && <Badge>{current.quality}</Badge>}
              {current.tags.includes("Dual Audio") && <Badge>Dual Audio</Badge>}
              {meta?.genres.length ? <span className="text-cream/60">{meta.genres.slice(0, 3).join(" · ")}</span> : null}
            </motion.div>
            <motion.p variants={item} className="mt-4 line-clamp-3 max-w-xl text-base leading-relaxed text-cream/75 text-shadow">
              {meta?.overview ?? `Now streaming in ${sectionLabel(current.section)}, straight from your ISP's server. No buffering through the internet.`}
            </motion.p>
            <motion.div variants={item} className="mt-7 flex flex-wrap gap-3">
              <LinkButton href={`/watch/${current.id}`} icon={<LuPlay className="size-5 fill-current" />} className="h-12 px-7 text-base">
                Play
              </LinkButton>
              <LinkButton href={`/title/${current.id}`} variant="glass" icon={<LuInfo className="size-5" />} className="h-12 px-6 text-base">
                More info
              </LinkButton>
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </div>

      {items.length > 1 && (
        <div className="absolute bottom-32 right-4 flex gap-1.5 sm:bottom-40 sm:right-8 lg:right-14">
          {items.map((t, i) => (
            <button
              key={t.id}
              onClick={() => setIndex(i)}
              aria-label={`Show ${displayName(t)}`}
              className="relative h-1 w-7 overflow-hidden rounded-full bg-white/25"
            >
              {i === index % items.length && (
                <motion.span
                  key={`${t.id}-${paused}`}
                  className="absolute inset-y-0 left-0 bg-gold"
                  initial={{ width: paused ? "100%" : "0%" }}
                  animate={{ width: "100%" }}
                  transition={{ duration: paused ? 0 : INTERVAL / 1000, ease: "linear" }}
                />
              )}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

const item = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const } },
};
