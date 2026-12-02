"use client";

import Image from "next/image";
import { useState } from "react";
import { motion } from "framer-motion";
import type { TmdbPerson } from "@/types/catalog";

export default function PersonHeader({ person, availableCount }: { person: TmdbPerson; availableCount: number }) {
  const [expanded, setExpanded] = useState(false);
  const [now] = useState(() => Date.now());
  const age = person.birthday ? Math.floor((now - new Date(person.birthday).getTime()) / 31_557_600_000) : undefined;

  return (
    <motion.header initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-8 sm:flex-row">
      <div className="relative aspect-[2/3] w-44 shrink-0 overflow-hidden rounded-lg bg-surface-2 shadow-2xl ring-1 ring-white/10 sm:w-56">
        {person.photo && <Image src={person.photo} alt={person.name} fill unoptimized priority sizes="224px" className="object-cover" />}
      </div>
      <div className="max-w-3xl">
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.3em] text-gold">{person.knownFor ?? "Film"}</p>
        <h1 className="font-display text-5xl font-black uppercase leading-none sm:text-7xl">{person.name}</h1>
        <p className="mt-3 text-sm text-muted">
          {[
            person.birthday && `Born ${new Date(person.birthday).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })}${age ? ` (${age})` : ""}`,
            person.placeOfBirth,
            `${availableCount} title${availableCount === 1 ? "" : "s"} on the server`,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {person.biography && (
          <div className="mt-5">
            <p className={expanded ? "whitespace-pre-line leading-relaxed text-cream/75" : "line-clamp-5 whitespace-pre-line leading-relaxed text-cream/75"}>{person.biography}</p>
            {person.biography.length > 420 && (
              <button onClick={() => setExpanded((e) => !e)} className="mt-2 text-sm font-semibold text-gold hover:underline">
                {expanded ? "Show less" : "Read more"}
              </button>
            )}
          </div>
        )}
      </div>
    </motion.header>
  );
}
