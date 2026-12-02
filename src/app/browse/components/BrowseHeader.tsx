"use client";

import { motion } from "framer-motion";
import { SECTION_MAP } from "@/config/sections";
import { THEME_MAP } from "@/config/themes";
import type { BrowseParams } from "@/services/catalog.service";

export default function BrowseHeader({ params, total }: { params: BrowseParams; total?: number }) {
  const section = params.section ? SECTION_MAP.get(params.section) : undefined;
  const theme = params.theme ? THEME_MAP.get(params.theme) : undefined;
  const heading = theme?.label ?? section?.label ?? (params.kind === "movie" ? "Movies" : params.kind === "series" ? "Series" : "Browse everything");
  const blurb =
    theme?.description ??
    section?.description ??
    (params.kind === "movie"
      ? "Every film on the server, from Hollywood to Bollywood to world cinema."
      : params.kind === "series"
        ? "TV, web series and anime. Pick a show and press play."
        : "The whole library in one place. Filter by category, year, quality or genre.");

  return (
    <motion.header
      key={heading}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="mb-6 flex flex-wrap items-end justify-between gap-4"
    >
      <div>
        <h1 className="font-display text-5xl font-black uppercase leading-none sm:text-6xl">{heading}</h1>
        <p className="mt-2 max-w-xl text-muted">{blurb}</p>
      </div>
      {total !== undefined && (
        <p className="text-sm text-faint">
          <span className="font-display text-2xl font-extrabold text-cream">{total.toLocaleString()}</span> titles
        </p>
      )}
    </motion.header>
  );
}
