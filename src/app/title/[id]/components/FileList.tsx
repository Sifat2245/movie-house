"use client";

import type { TitleDetailResponse } from "@/services/catalog.service";
import EpisodeRow from "./EpisodeRow";
import DownloadMenu from "./DownloadMenu";

export default function FileList({ detail, heading }: { detail: TitleDetailResponse; heading: string }) {
  return (
    <section>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <h2 className="flex items-center gap-3 font-display text-3xl font-extrabold uppercase tracking-wide">
          <span aria-hidden className="h-6 w-1.5 rounded-sm bg-gold" />
          {heading}
        </h2>
        {detail.files.length > 1 && <DownloadMenu files={detail.files} name={detail.title.name} />}
      </div>
      <ol className="divide-y divide-line overflow-hidden rounded-xl bg-surface/60 ring-1 ring-white/5">
        {detail.files.map((f, i) => (
          <EpisodeRow key={f.key} titleId={detail.title.id} file={f} index={i + 1} title={detail.title} />
        ))}
      </ol>
    </section>
  );
}
