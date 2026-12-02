"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LuInfo, LuPlay, LuStar } from "react-icons/lu";
import type { TitleCard } from "@/types/catalog";
import { Backdrop } from "@/components/shared/Poster";
import FrameImage from "@/components/shared/FrameImage";
import MarqueeSign from "@/components/shared/MarqueeSign";
import { LinkButton } from "@/components/common/Button";
import Badge from "@/components/common/Badge";
import { titleFrameUrl } from "@/services/catalog.service";
import { displayName, kindLabel, sectionLabel, timeAgo } from "@/utils/format";
import { cn } from "@/utils/cn";

const INTERVAL = 9000;

export default function HeroBanner({ items, loading }: { items: TitleCard[]; loading: boolean }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const section = useRef<HTMLElement>(null);
  const current = items[index % Math.max(items.length, 1)];

  useEffect(() => {
    if (items.length < 2 || paused) return;
    const t = setTimeout(() => setIndex((i) => (i + 1) % items.length), INTERVAL);
    return () => clearTimeout(t);
  }, [index, items.length, paused]);

  const onMove = (e: React.MouseEvent) => {
    const r = section.current!.getBoundingClientRect();
    section.current!.style.setProperty("--mx", `${((e.clientX - r.left) / r.width) * 100}%`);
    section.current!.style.setProperty("--my", `${((e.clientY - r.top) / r.height) * 100}%`);
  };

  if (loading || !current) {
    return (
      <div className="relative h-[max(86vh,620px)] w-full">
        <div className="skeleton absolute inset-0 opacity-40" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
      </div>
    );
  }

  const name = displayName(current);
  const meta = current.meta;

  return (
    <section
      ref={section}
      className="projector-light relative min-h-[max(86vh,620px)] w-full overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onMouseMove={onMove}
    >
      <AnimatePresence mode="sync">
        <motion.div
          key={current.id}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.4, ease: "easeInOut" }}
        >
          <motion.div
            className="absolute inset-0"
            initial={{ scale: 1.14, x: "1.5%" }}
            animate={{ scale: 1.02, x: "0%" }}
            transition={{ duration: INTERVAL / 1000 + 3, ease: "linear" }}
          >
            <Backdrop title={current} className="absolute inset-0" priority point={0.35} width={1280} />
          </motion.div>
        </motion.div>
      </AnimatePresence>

      {/* Grade + scrims */}
      <div className="absolute inset-0 bg-[linear-gradient(115deg,rgb(7_7_10)_0%,rgb(7_7_10/0.85)_30%,rgb(7_7_10/0.15)_65%,transparent_100%)]" />
      <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-ink via-ink/70 to-transparent" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_40%,transparent_40%,rgb(0_0_0/0.55)_100%)]" />
      <div className="pointer-events-none absolute inset-0" style={{ background: "inherit" }} />

      {/* Letterbox bars open on first paint */}
      <motion.div className="absolute inset-x-0 top-0 z-20 bg-black" initial={{ height: "14vh" }} animate={{ height: 0 }} transition={{ duration: 1.3, delay: 0.2, ease: [0.7, 0, 0.2, 1] }} />
      <motion.div className="absolute inset-x-0 bottom-0 z-20 bg-black" initial={{ height: "14vh" }} animate={{ height: 0 }} transition={{ duration: 1.3, delay: 0.2, ease: [0.7, 0, 0.2, 1] }} />

      <div className="relative flex min-h-[max(86vh,620px)] items-end px-4 pb-44 pt-28 sm:px-8 sm:pb-52 lg:px-14">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            className="max-w-2xl"
            initial="hidden"
            animate="show"
            exit="exit"
            variants={{
              hidden: {},
              show: { transition: { staggerChildren: 0.08, delayChildren: 0.25 } },
              exit: { opacity: 0, transition: { duration: 0.25 } },
            }}
          >
            <motion.div variants={item} className="mb-5">
              <MarqueeSign>Now showing</MarqueeSign>
            </motion.div>
            <motion.h1
              variants={item}
              className={cn(
                "font-display font-black uppercase leading-[0.86] tracking-tight text-shadow",
                name.length > 26 ? "text-5xl sm:text-7xl" : "text-6xl sm:text-8xl lg:text-[7.5rem]",
              )}
            >
              {name}
            </motion.h1>
            <motion.div variants={item} className="mt-5 flex flex-wrap items-center gap-2.5 text-sm text-cream/85">
              {meta?.rating ? (
                <span className="flex items-center gap-1 font-bold text-gold">
                  <LuStar className="size-4 fill-current" /> {meta.rating}
                </span>
              ) : null}
              {current.year && <span className="font-semibold">{current.year}</span>}
              <span className="text-cream/40">/</span>
              <span>{kindLabel(current.kind)}</span>
              <span className="text-cream/40">/</span>
              <span>{sectionLabel(current.section)}</span>
              {current.quality && <Badge>{current.quality}</Badge>}
              {current.tags.includes("Dual Audio") && <Badge>Dual Audio</Badge>}
              {meta?.genres.length ? <span className="text-cream/60">{meta.genres.slice(0, 3).join(" · ")}</span> : null}
            </motion.div>
            <motion.p variants={item} className="mt-4 line-clamp-3 max-w-xl text-base leading-relaxed text-cream/75 text-shadow">
              {meta?.overview ?? `Landed on the server ${timeAgo(current.updatedAt)}. Press play and it streams straight from your ISP, at full speed.`}
            </motion.p>
            <motion.div variants={item} className="mt-8 flex flex-wrap gap-3">
              <LinkButton href={`/watch/${current.id}`} icon={<LuPlay className="size-5 fill-current" />} className="h-12 px-8 text-base">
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
        <div className="absolute bottom-32 right-4 hidden gap-2 rounded-md bg-black/50 px-2 py-2.5 backdrop-blur-md md:flex sm:bottom-40 lg:right-14">
          <div aria-hidden className="sprockets absolute inset-x-2 top-0.5 h-[7px] opacity-60" />
          <div aria-hidden className="sprockets absolute inset-x-2 bottom-0.5 h-[7px] opacity-60" />
          {items.map((t, i) => {
            const active = i === index % items.length;
            return (
              <button
                key={t.id}
                onClick={() => setIndex(i)}
                aria-label={`Show ${displayName(t)}`}
                className={cn(
                  "relative my-1.5 aspect-video w-24 overflow-hidden rounded-sm bg-surface-2 transition-[opacity,transform] duration-300",
                  active ? "scale-105 opacity-100 ring-2 ring-gold" : "opacity-50 hover:opacity-90",
                )}
              >
                <FrameImage src={titleFrameUrl(t.id, 0.35, 320)} className="absolute inset-0 size-full object-cover" />
                {active && (
                  <motion.span
                    key={`${t.id}-${paused}`}
                    className="absolute bottom-0 left-0 h-0.5 bg-gold"
                    initial={{ width: paused ? "100%" : "0%" }}
                    animate={{ width: "100%" }}
                    transition={{ duration: paused ? 0 : INTERVAL / 1000, ease: "linear" }}
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

const item = {
  hidden: { opacity: 0, y: 22, filter: "blur(6px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] as const } },
};
