"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { LuCheck, LuClapperboard, LuDownload, LuListVideo, LuPlay, LuPlus, LuStar } from "react-icons/lu";
import TrailerModal from "@/components/shared/TrailerModal";
import type { TmdbDetails } from "@/types/catalog";
import Poster, { Backdrop } from "@/components/shared/Poster";
import Badge from "@/components/common/Badge";
import { Button, LinkButton } from "@/components/common/Button";
import { useMyList } from "@/hooks/useMyList";
import { progressOf, useWatchHistory } from "@/hooks/useWatchHistory";
import { playlistUrl, type TitleDetailResponse } from "@/services/catalog.service";
import { displayName, formatBytes, kindLabel, sectionLabel, timeAgo } from "@/utils/format";
import { prettyBucket } from "@/utils/parse-name";
import { cn } from "@/utils/cn";
import CopyLinkButton from "@/components/shared/CopyLinkButton";
import FollowButton from "./FollowButton";

const rise = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const } },
};

export default function TitleHero({ detail, extras }: { detail: TitleDetailResponse; extras?: TmdbDetails | null }) {
  const t = detail.title;
  const meta = t.meta;
  const [trailer, setTrailer] = useState<string | null>(null);
  const [logoFailed, setLogoFailed] = useState(false);
  const genres = extras?.genres.length ? extras.genres : (meta?.genres ?? []);
  const people = extras?.crew ?? [];
  const name = displayName(t);
  const { has, toggle } = useMyList();
  const { lastFor } = useWatchHistory();
  const last = lastFor(t.id);

  const allFiles = [...detail.files, ...detail.seasons.flatMap((s) => s.files)];
  const first = detail.seasons[0]?.files[0] ?? detail.files[0];
  const resume = last && progressOf(last) < 0.95 ? last : undefined;
  const playKey = resume?.fileKey ?? first?.key;
  const totalSize = allFiles.reduce((n, f) => n + (f.size ?? 0), 0);
  const episodeCount = detail.seasons.reduce((n, s) => n + s.files.length, 0);
  const bucketLabel = t.bucket && !/^\(?\d{4}\)?$/.test(t.bucket) ? prettyBucket(t.bucket) : undefined;

  return (
    <section className="relative min-h-[78vh] overflow-hidden">
      <motion.div className="absolute inset-0" initial={{ scale: 1.08, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1.6, ease: "easeOut" }}>
        <Backdrop title={t} className="absolute inset-0" priority />
      </motion.div>
      <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/75 to-ink/20" />
      <div className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-ink via-ink/80 to-transparent" />

      <motion.div
        className="relative flex min-h-[78vh] items-end gap-8 px-4 pb-12 pt-28 sm:px-8 lg:px-14"
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.07 } } }}
      >
        <motion.div variants={rise} className="hidden w-56 shrink-0 md:block lg:w-64">
          <Poster title={t} className="rounded-lg shadow-[0_30px_60px_-20px_rgb(0_0_0/0.9)] ring-1 ring-white/10" priority sizes="260px" />
        </motion.div>

        <div className="max-w-3xl">
          <motion.p variants={rise} className="mb-3 text-xs font-bold uppercase tracking-[0.25em] text-gold">
            {sectionLabel(t.section)}
            {bucketLabel && ` · ${bucketLabel}`}
          </motion.p>
          {extras?.logo && !logoFailed ? (
            <motion.h1 variants={rise} className="relative h-28 w-full max-w-md sm:h-36">
              <Image
                src={extras.logo}
                alt={name}
                fill
                unoptimized
                priority
                sizes="448px"
                onError={() => setLogoFailed(true)}
                className="object-contain object-left drop-shadow-[0_4px_24px_rgb(0_0_0/0.7)]"
              />
            </motion.h1>
          ) : (
            <motion.h1
              variants={rise}
              className={cn("font-display font-black uppercase leading-[0.88] text-shadow", name.length > 30 ? "text-5xl sm:text-6xl" : "text-6xl sm:text-7xl lg:text-8xl")}
            >
              {name}
            </motion.h1>
          )}
          {extras?.tagline && (
            <motion.p variants={rise} className="mt-3 font-display text-xl font-semibold uppercase tracking-wide text-cream/70">
              {extras.tagline}
            </motion.p>
          )}

          <motion.div variants={rise} className="mt-4 flex flex-wrap items-center gap-2.5 text-sm text-cream/85">
            {meta?.rating ? (
              <span className="flex items-center gap-1 font-bold text-gold">
                <LuStar className="size-4 fill-current" /> {meta.rating}
                {meta.votes ? <span className="font-normal text-cream/50">({meta.votes.toLocaleString()})</span> : null}
              </span>
            ) : null}
            {t.year && <span className="font-semibold">{t.year}</span>}
            {extras?.certification && <Badge tone="solid">{extras.certification}</Badge>}
            <span>{kindLabel(t.kind)}</span>
            {extras?.runtime && t.kind === "movie" && (
              <span>
                {Math.floor(extras.runtime / 60) ? `${Math.floor(extras.runtime / 60)}h ` : ""}
                {extras.runtime % 60}m
              </span>
            )}
            {detail.seasons.length > 0 && (
              <span>
                {detail.seasons.length} season{detail.seasons.length > 1 ? "s" : ""} · {episodeCount} episodes
              </span>
            )}
            {t.kind === "collection" && detail.files.length > 0 && <span>{detail.files.length} films</span>}
            {t.quality && <Badge>{t.quality}</Badge>}
            {t.tags.filter((x) => x !== "WEB" && x !== "BluRay").map((x) => (
              <Badge key={x}>{x}</Badge>
            ))}
            {totalSize > 0 && <span className="text-cream/50">{formatBytes(totalSize)}</span>}
          </motion.div>

          {genres.length ? (
            <motion.p variants={rise} className="mt-2 flex flex-wrap gap-x-1 text-sm text-cream/60">
              {genres.map((g, i) => (
                <span key={g}>
                  <Link href={`/browse?genre=${encodeURIComponent(g)}`} className="hover:text-gold">
                    {g}
                  </Link>
                  {i < genres.length - 1 && " ·"}
                </span>
              ))}
            </motion.p>
          ) : null}

          <motion.p variants={rise} className="mt-4 max-w-2xl text-base leading-relaxed text-cream/75">
            {extras?.overview ?? meta?.overview ?? `Added to the server ${timeAgo(t.updatedAt)}.`}
          </motion.p>

          {people.length > 0 && (
            <motion.p variants={rise} className="mt-3 text-sm text-cream/60">
              {people.map((p, i) => (
                <span key={`${p.id}-${p.job}`}>
                  <span className="text-cream/40">{p.job} </span>
                  <Link href={`/person/${p.id}`} className="font-semibold text-cream/85 hover:text-gold">
                    {p.name}
                  </Link>
                  {i < people.length - 1 && <span className="text-cream/30"> · </span>}
                </span>
              ))}
            </motion.p>
          )}

          <motion.div variants={rise} className="mt-7 flex flex-wrap items-center gap-3">
            {playKey ? (
              <LinkButton
                href={`/watch/${t.id}?f=${encodeURIComponent(playKey)}`}
                icon={<LuPlay className="size-5 fill-current" />}
                className="h-12 px-7 text-base"
              >
                {resume ? `Resume${t.kind !== "movie" ? ` ${resume.fileLabel}` : ""}` : "Play"}
              </LinkButton>
            ) : null}
            {extras?.trailer && (
              <Button variant="glass" onClick={() => setTrailer(extras.trailer!.key)} icon={<LuClapperboard className="size-5" />} className="h-12">
                Trailer
              </Button>
            )}
            <Button
              variant="glass"
              onClick={() => toggle(t)}
              icon={has(t.id) ? <LuCheck className="size-5 text-gold" /> : <LuPlus className="size-5" />}
              className="h-12"
            >
              My List
            </Button>
            {t.kind === "series" && <FollowButton title={t} />}
            {allFiles.length > 0 && (
              <>
                <a
                  href={playlistUrl(t.id)}
                  className="inline-flex h-12 items-center gap-2 rounded-md px-4 text-sm font-bold text-cream/80 transition-colors hover:bg-white/8 hover:text-cream"
                  title="Download an .m3u playlist that opens in VLC, MPV or MX Player"
                >
                  <LuListVideo className="size-5" /> Open in VLC
                </a>
                {allFiles.length === 1 && (
                  <>
                    <a
                      href={allFiles[0].url}
                      download
                      className="inline-flex h-12 items-center gap-2 rounded-md px-4 text-sm font-bold text-cream/80 transition-colors hover:bg-white/8 hover:text-cream"
                    >
                      <LuDownload className="size-5" /> Download
                    </a>
                    <CopyLinkButton url={allFiles[0].url} />
                  </>
                )}
              </>
            )}
          </motion.div>

          {resume && resume.duration > 0 && (
            <motion.div variants={rise} className="mt-5 flex max-w-sm items-center gap-3 text-xs text-cream/60">
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/15">
                <div className="h-full bg-gold" style={{ width: `${progressOf(resume) * 100}%` }} />
              </div>
              {Math.round((resume.duration - resume.position) / 60)} min left
            </motion.div>
          )}
        </div>
      </motion.div>
      <TrailerModal videoKey={trailer} title={name} onClose={() => setTrailer(null)} />
    </section>
  );
}
