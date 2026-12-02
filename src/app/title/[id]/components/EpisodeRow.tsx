"use client";

import Link from "next/link";
import { LuDownload, LuPlay } from "react-icons/lu";
import type { MediaFile, TitleCard } from "@/types/catalog";
import { useWatchHistory } from "@/hooks/useWatchHistory";
import { artworkFor } from "@/utils/artwork";
import { formatBytes } from "@/utils/format";
import CopyLinkButton from "@/components/shared/CopyLinkButton";

export default function EpisodeRow({ titleId, file, index, title }: { titleId: string; file: MediaFile; index: number; title: TitleCard }) {
  const { positionOf } = useWatchHistory();
  const pos = positionOf(titleId, file.key);
  const progress = pos && pos.d ? Math.min(pos.p / pos.d, 1) : 0;
  const art = artworkFor(`${title.name}${index}`);

  return (
    <li className="group relative flex items-center gap-4 p-3 transition-colors hover:bg-white/4 sm:p-4">
      <Link href={`/watch/${titleId}?f=${encodeURIComponent(file.key)}`} className="absolute inset-0" aria-label={`Play ${file.label}`} />
      <span className="w-7 shrink-0 text-center font-display text-2xl font-extrabold text-faint group-hover:text-cream">{file.episode ?? index}</span>
      <div className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-md sm:w-40" style={{ background: art.background }}>
        {title.meta?.backdrop && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={title.meta.backdrop.replace("/w1280/", "/w300/")} alt="" className="absolute inset-0 size-full object-cover opacity-60" loading="lazy" />
        )}
        <span className="absolute inset-0 grid place-items-center">
          <span className="grid size-9 place-items-center rounded-full bg-black/50 ring-1 ring-white/50 backdrop-blur transition-transform group-hover:scale-110 group-hover:bg-cream group-hover:text-ink">
            <LuPlay className="ml-0.5 size-4 fill-current" />
          </span>
        </span>
        {progress > 0 && (
          <span className="absolute inset-x-0 bottom-0 h-1 bg-white/25">
            <span className="block h-full bg-gold" style={{ width: `${progress * 100}%` }} />
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{file.label}</p>
        <p className="mt-0.5 truncate text-xs text-faint" title={file.name}>
          {file.name}
        </p>
        <p className="mt-1 text-xs text-muted">
          {formatBytes(file.size)}
          {!file.playable && <span className="ml-2 text-gold">Plays best in VLC</span>}
          {file.subtitles.length > 0 && <span className="ml-2">CC</span>}
        </p>
      </div>
      <div className="relative z-10 hidden shrink-0 items-center gap-1 sm:flex">
        <CopyLinkButton url={file.url} compact />
        <a href={file.url} download className="grid size-9 place-items-center rounded-md text-cream/70 hover:bg-white/8 hover:text-cream" title="Download">
          <LuDownload className="size-5" />
        </a>
      </div>
    </li>
  );
}
