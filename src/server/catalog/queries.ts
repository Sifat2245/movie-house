import { SECTIONS, SECTION_MAP } from "@/config/sections";
import type { FacetData, HomeData, HomeRow, Paginated, TitleCard } from "@/types/catalog";
import { peekMeta } from "@/server/tmdb/tmdb";
import { getStore, normalizeText, toCards, type IndexedTitle } from "./store";

const SECTION_ORDER = new Map(SECTIONS.map((s, i) => [s.key, i]));

const byRecent = (a: IndexedTitle, b: IndexedTitle) =>
  (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "") || (b.year ?? 0) - (a.year ?? 0);
const byYear = (a: IndexedTitle, b: IndexedTitle) =>
  (b.year ?? 0) - (a.year ?? 0) || byRecent(a, b);
const byName = (a: IndexedTitle, b: IndexedTitle) => a.search.localeCompare(b.search);
const byRating = (a: IndexedTitle, b: IndexedTitle) =>
  (peekMeta(b)?.rating ?? 0) - (peekMeta(a)?.rating ?? 0) || byYear(a, b);
const byRank = (a: IndexedTitle, b: IndexedTitle) => (a.rank ?? 9999) - (b.rank ?? 9999);

/** One entry per movie/show when mixing sections (English vs Dual Audio vs 4K copies). */
function dedupe(list: IndexedTitle[]) {
  const best = new Map<string, IndexedTitle>();
  for (const t of list) {
    const cur = best.get(t.groupKey);
    if (!cur || (SECTION_ORDER.get(t.section) ?? 99) < (SECTION_ORDER.get(cur.section) ?? 99)) {
      best.set(t.groupKey, t);
    }
  }
  return list.filter((t) => best.get(t.groupKey) === t);
}

/* ----------------------------------------------------------------- home -- */

export async function getHome(): Promise<HomeData> {
  const store = await getStore();
  const all = store.titles;
  const section = (key: string) => all.filter((t) => t.section === key);
  const thisYear = new Date().getFullYear();
  const latestYear = Math.max(...all.filter((t) => t.kind === "movie" && t.year && t.year <= thisYear).map((t) => t.year!));

  const rows: (Omit<HomeRow, "items"> & { source: IndexedTitle[] })[] = [
    {
      key: "recent",
      title: "Recently Added",
      href: "/browse?sort=recent",
      source: dedupe(all.filter((t) => t.kind !== "collection")).sort(byRecent),
    },
    {
      key: "new-releases",
      title: `New in ${latestYear}`,
      href: `/browse?kind=movie&year=${latestYear}`,
      source: dedupe(all.filter((t) => t.kind === "movie" && t.year === latestYear)).sort(byRecent),
    },
    {
      key: "series",
      title: "Series With New Episodes",
      href: "/browse?kind=series&sort=recent",
      variant: "wide",
      source: dedupe(all.filter((t) => t.kind === "series")).sort(byRecent),
    },
    {
      key: "imdb",
      title: "IMDb Top 250",
      href: "/browse?section=imdb-top-250&sort=rank",
      variant: "ranked",
      source: section("imdb-top-250").sort(byRank),
    },
    { key: "hindi", title: "Bollywood", href: "/browse?section=hindi", source: section("hindi").sort(byYear) },
    { key: "south-indian", title: "South Indian Hits", href: "/browse?section=south-indian", source: section("south-indian").sort(byYear) },
    { key: "foreign", title: "World Cinema", href: "/browse?section=foreign", source: section("foreign").sort(byRecent) },
    { key: "collections", title: "Complete Collections", href: "/browse?section=collections", variant: "wide", source: section("collections").sort(byRecent) },
    { key: "bangla", title: "Bangla Movies", href: "/browse?section=bangla", source: section("bangla").sort(byYear) },
    { key: "bangla-web", title: "Bangla Web Series", href: "/browse?section=bangla-web", source: section("bangla-web").sort(byRecent) },
    { key: "hindi-tv", title: "Hindi Series", href: "/browse?section=hindi-tv", source: section("hindi-tv").sort(byRecent) },
    { key: "anime", title: "Anime & Cartoons", href: "/browse?section=anime", source: section("anime").sort(byRecent) },
    { key: "animation", title: "Animated Movies", href: "/browse?section=animation", source: section("animation").sort(byYear) },
    { key: "4k", title: "Made for 4K", href: "/browse?section=4k", variant: "wide", source: section("4k").sort(byYear) },
    { key: "documentary", title: "Documentaries", href: "/browse?section=documentary", source: section("documentary").sort(byRecent) },
  ];

  const sliced = rows.map((r) => ({ ...r, source: r.source.slice(0, 20) })).filter((r) => r.source.length);

  const heroPool = dedupe(
    all.filter((t) => (t.section === "english" || t.section === "tv") && (t.year ?? 0) >= latestYear - 1),
  )
    .sort(byRecent)
    .slice(0, 24);

  const [heroCards, ...rowCards] = await Promise.all([
    toCards(heroPool, 4000),
    ...sliced.map((r) => toCards(r.source)),
  ]);

  // Prefer hero picks that have backdrop art.
  const hero = [...heroCards].sort((a, b) => Number(!!b.meta?.backdrop) - Number(!!a.meta?.backdrop)).slice(0, 6);

  return {
    hero,
    rows: sliced.map(({ source: _s, ...r }, i) => {
      void _s;
      return { ...r, items: rowCards[i] };
    }),
    sections: store.catalog!.sections,
  };
}

/* --------------------------------------------------------------- browse -- */

export interface BrowseQuery {
  section?: string;
  kind?: string;
  year?: string;
  decade?: string;
  genre?: string;
  quality?: string;
  bucket?: string;
  tag?: string;
  sort?: string;
  page?: number;
  limit?: number;
}

export async function browse(q: BrowseQuery): Promise<Paginated<TitleCard>> {
  const store = await getStore();
  let list = store.titles as IndexedTitle[];

  if (q.section && SECTION_MAP.has(q.section)) list = list.filter((t) => t.section === q.section);
  if (q.kind) list = list.filter((t) => t.kind === q.kind);
  if (q.year) list = list.filter((t) => t.year === Number(q.year));
  if (q.decade) {
    const d = Number(q.decade);
    list = list.filter((t) => t.year && t.year >= d && t.year < d + 10);
  }
  if (q.quality) list = list.filter((t) => t.quality === q.quality);
  if (q.bucket) list = list.filter((t) => t.bucket === q.bucket);
  if (q.tag) list = list.filter((t) => t.tags.includes(q.tag!));
  if (q.genre) list = list.filter((t) => peekMeta(t)?.genres.includes(q.genre!));
  if (!q.section) list = dedupe(list);

  const sort =
    q.sort === "name" ? byName
    : q.sort === "year" ? byYear
    : q.sort === "rating" ? byRating
    : q.sort === "rank" ? byRank
    : q.sort === "recent" ? byRecent
    : q.section === "imdb-top-250" ? byRank
    : byYear;
  list = [...list].sort(sort);

  const limit = Math.min(Math.max(q.limit ?? 40, 1), 100);
  const page = Math.max(q.page ?? 1, 1);
  const slice = list.slice((page - 1) * limit, page * limit);

  return {
    items: await toCards(slice),
    page,
    total: list.length,
    hasMore: page * limit < list.length,
  };
}

export async function facets(section?: string, kind?: string): Promise<FacetData> {
  const store = await getStore();
  let list = store.titles as IndexedTitle[];
  if (section) list = list.filter((t) => t.section === section);
  if (kind) list = list.filter((t) => t.kind === kind);

  const years = new Set<number>();
  const qualities = new Set<string>();
  const genres = new Set<string>();
  const buckets = new Set<string>();
  for (const t of list) {
    if (t.year) years.add(t.year);
    if (t.quality) qualities.add(t.quality);
    if (section && t.bucket && !/^\(?\d{4}\)?$/.test(t.bucket)) buckets.add(t.bucket);
    peekMeta(t)?.genres.forEach((g) => genres.add(g));
  }
  return {
    years: [...years].sort((a, b) => b - a),
    qualities: ["4K", "1080p", "720p", "480p"].filter((q) => qualities.has(q)),
    genres: [...genres].sort(),
    buckets: [...buckets].sort(),
  };
}

/* --------------------------------------------------------------- search -- */

export async function search(query: string, limit = 60): Promise<TitleCard[]> {
  const q = normalizeText(query);
  if (!q) return [];
  const store = await getStore();

  const yearMatch = q.match(/\b(19|20)\d{2}\b/);
  const year = yearMatch ? Number(yearMatch[0]) : undefined;
  const text = year ? q.replace(yearMatch![0], "").trim() : q;
  const tokens = text.split(" ").filter(Boolean);

  const scored: { t: IndexedTitle; score: number }[] = [];
  for (const t of store.titles) {
    const metaTitle = peekMeta(t)?.title;
    const hay = metaTitle ? `${t.search} ${normalizeText(metaTitle)}` : t.search;
    let score = 0;
    if (!text) score = 10;
    else if (t.search === text) score = 100;
    else if (t.search.startsWith(text)) score = 80;
    else if (hay.includes(` ${text}`) || hay.startsWith(text)) score = 60;
    else if (hay.includes(text)) score = 40;
    else if (tokens.length > 1 && tokens.every((tok) => hay.includes(tok))) score = 30;
    if (!score) continue;
    if (year) {
      if (t.year !== year) continue;
      score += 15;
    }
    score += Math.min((t.year ?? 1990) - 1990, 40) / 10;
    scored.push({ t, score });
  }
  scored.sort((a, b) => b.score - a.score);
  const top = dedupe(scored.map((s) => s.t)).slice(0, limit);
  return toCards(top, 2000);
}

/** Other copies of the same movie in other sections (4K, Dual Audio...). */
export async function versionsOf(id: string) {
  const store = await getStore();
  const t = store.byId.get(id);
  if (!t) return [];
  return (store.groups.get(t.groupKey) ?? []).filter((v) => v.id !== id);
}
