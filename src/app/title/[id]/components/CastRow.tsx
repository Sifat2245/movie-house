"use client";

import type { TmdbCastMember } from "@/types/catalog";
import PersonAvatar from "@/components/shared/PersonAvatar";

export default function CastRow({ cast }: { cast: TmdbCastMember[] }) {
  return (
    <section>
      <h2 className="mb-5 flex items-center gap-3 font-display text-3xl font-extrabold uppercase tracking-wide">
        <span aria-hidden className="h-6 w-1.5 rounded-sm bg-gold" />
        Cast
      </h2>
      <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
        {cast.map((c) => (
          <PersonAvatar key={c.id} id={c.id} name={c.name} photo={c.photo} subtitle={c.character} />
        ))}
      </div>
    </section>
  );
}
