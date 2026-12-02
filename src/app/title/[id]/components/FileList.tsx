"use client";

import type { TitleDetailResponse } from "@/services/catalog.service";
import EpisodeRow from "./EpisodeRow";

export default function FileList({ detail, heading }: { detail: TitleDetailResponse; heading: string }) {
  return (
    <section>
      <h2 className="mb-5 font-display text-3xl font-extrabold uppercase tracking-wide">{heading}</h2>
      <ol className="divide-y divide-line overflow-hidden rounded-xl bg-surface/60 ring-1 ring-white/5">
        {detail.files.map((f, i) => (
          <EpisodeRow key={f.key} titleId={detail.title.id} file={f} index={i + 1} title={detail.title} />
        ))}
      </ol>
    </section>
  );
}
