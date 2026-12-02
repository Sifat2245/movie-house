"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LuClapperboard, LuFlame, LuPlay, LuStar } from "react-icons/lu";
import type { TitleCard } from "@/types/catalog";
import Poster, { Backdrop } from "@/components/shared/Poster";
import TrailerModal from "@/components/shared/TrailerModal";
import { useTitleExtras } from "@/hooks/api/useCatalog";
import { displayName, kindLabel } from "@/utils/format";
import { cn } from "@/utils/cn";

type Filter = "all" | "movie" | "series";

/**
 * "Trending This Week": the world's trending titles that are on the server.
 * #1 gets a large feature tile; the rest are clean ranked posters.
 */
export default function TrendingShowcase({ items }: { items: TitleCard[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const list = useMemo(() => items.filter((t) => filter === "all" || t.kind === filter).slice(0, 9), [items, filter]);
  const counts = { all: items.length, movie: items.filter((t) => t.kind === "movie").length, series: items.filter((t) => t.kind === "series").length };
  const [feature, ...rest] = list;

  return (
    <section className="px-4 sm:px-8 lg:px-14">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.25em] text-gold">
            <LuFlame className="size-3.5" /> This week, worldwide
          </p>
          <h2 className="font-display text-3xl font-extrabold uppercase tracking-wide sm:text-4xl">Trending Now</h2>
          <p className="mt-1 text-sm text-muted">What everyone&apos;s watching, and it&apos;s already on your server.</p>
        </div>
        <div className="flex rounded-full bg-white/[0.06] p-1 ring-1 ring-inset ring-white/10">
          {(["all", "movie", "series"] as const)
            .filter((f) => f === "all" || counts[f] > 0)
            .map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn("relative rounded-full px-4 py-1.5 text-sm font-semibold transition-colors", filter === f ? "text-ink" : "text-cream/70 hover:text-cream")}
              >
                {filter === f && <motion.span layoutId="trend-filter" className="absolute inset-0 rounded-full bg-cream" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                <span className="relative">{f === "all" ? "All" : f === "movie" ? "Movies" : "Series"}</span>
              </button>
            ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={filter}
          initial="hidden"
          whileInView="show"
          exit={{ opacity: 0, transition: { duration: 0.15 } }}
          viewport={{ once: true, margin: "-80px" }}
          variants={{ show: { transition: { staggerChildren: 0.05 } } }}
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-6"
        >
          {feature && <FeatureTile title={feature} />}
          {rest.map((t, i) => (
            <RankTile key={t.id} title={t} rank={i + 2} />
          ))}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}

const rise = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] as const } },
};

function Rating({ t }: { t: TitleCard }) {
  if (!t.meta?.rating) return null;
  return (
    <span className="flex items-center gap-1 font-bold text-gold">
      <LuStar className="size-3.5 fill-current" />
      {t.meta.rating.toFixed(1)}
    </span>
  );
}

function FeatureTile({ title }: { title: TitleCard }) {
  const { data: extras } = useTitleExtras(title.id);
  const [trailer, setTrailer] = useState<string | null>(null);
  const name = displayName(title);
  const details = extras?.details;

  return (
    <motion.article
      variants={rise}
      className="group relative col-span-2 overflow-hidden rounded-2xl bg-surface-2 ring-1 ring-white/10 sm:col-span-3 xl:col-span-2 xl:row-span-2"
    >
      <div className="relative aspect-[4/5] min-[480px]:aspect-[16/11] sm:aspect-[16/10] xl:aspect-auto xl:h-full">
        <Backdrop title={title} className="absolute inset-0 transition-transform duration-[1.2s] ease-out group-hover:scale-105" point={0.35} width={1280} />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-black/5" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/60 to-transparent" />

        <span className="absolute left-5 top-5 flex items-center gap-2 rounded-full bg-gold px-3 py-1 text-xs font-black uppercase tracking-wider text-ink shadow-lg">
          <LuFlame className="size-3.5" /> No. 1 this week
        </span>

        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
          {details?.logo ? (
            <div className="relative mb-3 h-20 w-full max-w-xs sm:h-24">
              <Image src={details.logo} alt={name} fill unoptimized sizes="320px" className="object-contain object-left-bottom drop-shadow-[0_4px_20px_rgb(0_0_0/0.8)]" />
            </div>
          ) : (
            <h3 className="mb-2 font-display text-4xl font-black uppercase leading-[0.9] sm:text-5xl">{name}</h3>
          )}
          <div className="flex flex-wrap items-center gap-2.5 text-sm text-cream/80">
            <Rating t={title} />
            {title.year && <span>{title.year}</span>}
            <span className="text-cream/40">•</span>
            <span>{kindLabel(title.kind)}</span>
            {title.meta?.genres.length ? <span className="text-cream/55">{title.meta.genres.slice(0, 2).join(" · ")}</span> : null}
          </div>
          {(details?.overview ?? title.meta?.overview) && (
            <p className="mt-2 line-clamp-2 max-w-xl text-sm leading-relaxed text-cream/70 xl:line-clamp-3">{details?.overview ?? title.meta?.overview}</p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={`/watch/${title.id}`} className="inline-flex h-10 items-center gap-2 rounded-full bg-cream px-5 text-sm font-bold text-ink transition hover:bg-white active:scale-95">
              <LuPlay className="size-4 fill-current" /> Play
            </Link>
            {details?.trailer && (
              <button
                onClick={() => setTrailer(details.trailer!.key)}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-white/12 px-5 text-sm font-bold ring-1 ring-inset ring-white/15 backdrop-blur-md transition hover:bg-white/20"
              >
                <LuClapperboard className="size-4" /> Trailer
              </button>
            )}
            <Link href={`/title/${title.id}`} className="inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold text-cream/80 transition hover:text-cream">
              Details
            </Link>
          </div>
        </div>
      </div>
      <TrailerModal videoKey={trailer} title={name} onClose={() => setTrailer(null)} />
    </motion.article>
  );
}

function RankTile({ title, rank }: { title: TitleCard; rank: number }) {
  const name = displayName(title);
  return (
    <motion.div variants={rise}>
      <Link
        href={`/title/${title.id}`}
        className="group relative block overflow-hidden rounded-xl bg-surface-2 ring-1 ring-white/10 outline-none transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-20px_rgb(0_0_0/0.9)] hover:ring-gold/60 focus-visible:ring-[3px] focus-visible:ring-gold"
      >
        <Poster title={title} className="transition-transform duration-700 group-hover:scale-[1.04]" />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />

        <span className="absolute left-2.5 top-2.5 grid size-9 place-items-center rounded-full bg-black/55 font-display text-xl font-black text-gold ring-1 ring-gold/50 backdrop-blur-md">
          {rank}
        </span>
        {title.kind === "series" && (
          <span className="absolute right-2.5 top-2.5 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cream/85 backdrop-blur-md">
            Series
          </span>
        )}

        <span className="absolute inset-0 grid place-items-center opacity-0 transition-opacity duration-300 group-hover:opacity-100">
          <span className="grid size-12 scale-90 place-items-center rounded-full bg-cream/95 text-ink shadow-xl transition-transform duration-300 group-hover:scale-100">
            <LuPlay className="ml-0.5 size-5 fill-current" />
          </span>
        </span>

        <div className="absolute inset-x-0 bottom-0 p-3">
          <p className="line-clamp-1 font-semibold leading-tight">{name}</p>
          <p className="mt-1 flex items-center gap-2 text-xs text-cream/65">
            <Rating t={title} />
            {title.year && <span>{title.year}</span>}
          </p>
        </div>
      </Link>
    </motion.div>
  );
}
