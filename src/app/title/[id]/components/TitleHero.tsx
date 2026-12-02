"use client";

import { motion } from "framer-motion";
import { LuCheck, LuDownload, LuListVideo, LuPlay, LuPlus, LuStar } from "react-icons/lu";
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

export default function TitleHero({ detail }: { detail: TitleDetailResponse }) {
  const t = detail.title;
  const meta = t.meta;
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
          <motion.h1
            variants={rise}
            className={cn("font-display font-black uppercase leading-[0.88] text-shadow", name.length > 30 ? "text-5xl sm:text-6xl" : "text-6xl sm:text-7xl lg:text-8xl")}
          >
            {name}
          </motion.h1>

          <motion.div variants={rise} className="mt-4 flex flex-wrap items-center gap-2.5 text-sm text-cream/85">
            {meta?.rating ? (
              <span className="flex items-center gap-1 font-bold text-gold">
                <LuStar className="size-4 fill-current" /> {meta.rating}
                {meta.votes ? <span className="font-normal text-cream/50">({meta.votes.toLocaleString()})</span> : null}
              </span>
            ) : null}
            {t.year && <span className="font-semibold">{t.year}</span>}
            <span>{kindLabel(t.kind)}</span>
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

          {meta?.genres.length ? (
            <motion.p variants={rise} className="mt-2 text-sm text-cream/60">
              {meta.genres.join(" · ")}
            </motion.p>
          ) : null}

          <motion.p variants={rise} className="mt-4 max-w-2xl text-base leading-relaxed text-cream/75">
            {meta?.overview ?? `Added to the server ${timeAgo(t.updatedAt)}.`}
          </motion.p>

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
    </section>
  );
}
