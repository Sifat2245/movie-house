"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { LuClapperboard, LuInfo, LuPlay, LuStar } from "react-icons/lu";
import TrailerModal from "@/components/shared/TrailerModal";
import { Button } from "@/components/common/Button";
import { useTitleExtras } from "@/hooks/api/useCatalog";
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
  const section = useRef<HTMLElement>(null);
  const current = items[index % Math.max(items.length, 1)];
  const { data: extras } = useTitleExtras(current?.id);
  const [trailer, setTrailer] = useState<string | null>(null);

  useEffect(() => {
    if (items.length < 2 || paused || trailer) return;
    const t = setTimeout(() => setIndex((i) => (i + 1) % items.length), INTERVAL);
    return () => clearTimeout(t);
  }, [index, items.length, paused, trailer]);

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
      data-trailer-open={trailer ? "" : undefined}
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
            {extras?.details?.logo ? (
              <motion.h1 variants={item} className="relative h-32 w-full max-w-lg sm:h-44">
                <Image src={extras.details.logo} alt={name} fill unoptimized priority sizes="512px" className="object-contain object-left-bottom drop-shadow-[0_6px_30px_rgb(0_0_0/0.75)]" />
              </motion.h1>
            ) : (
            <motion.h1
              variants={item}
              className={cn(
                "font-display font-black uppercase leading-[0.86] tracking-tight text-shadow",
                name.length > 26 ? "text-5xl sm:text-7xl" : "text-6xl sm:text-8xl lg:text-[7.5rem]",
              )}
            >
              {name}
            </motion.h1>
            )}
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
              {extras?.details?.trailer && (
                <Button variant="glass" onClick={() => setTrailer(extras.details!.trailer!.key)} icon={<LuClapperboard className="size-5" />} className="h-12 px-6 text-base">
                  Trailer
                </Button>
              )}
              <LinkButton href={`/title/${current.id}`} variant="glass" icon={<LuInfo className="size-5" />} className="h-12 px-6 text-base">
                More info
              </LinkButton>
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </div>

      <TrailerModal videoKey={trailer} title={name} onClose={() => setTrailer(null)} />
    </section>
  );
}

const item = {
  hidden: { opacity: 0, y: 22, filter: "blur(6px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] as const } },
};
