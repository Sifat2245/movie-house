import type { Catalog, CatalogStatus, Title, TitleCard } from "@/types/catalog";
import { crawlAll, type CrawlProgress } from "@/server/ftp/crawler";
import { loadCatalog, saveCatalog } from "./persist";
import {
  enrichInBackground,
  enrichmentStatus,
  getMetaMany,
  loadMetaCache,
  peekMeta,
  tmdbEnabled,
} from "@/server/tmdb/tmdb";

/** Rebuild the index this often. A full crawl takes only a few seconds. */
const TTL_MS = Number(process.env.CATALOG_TTL_MINUTES ?? 30) * 60_000;

export interface IndexedTitle extends Title {
  search: string;
  groupKey: string;
}

interface StoreState {
  catalog: Catalog | null;
  titles: IndexedTitle[];
  byId: Map<string, IndexedTitle>;
  groups: Map<string, IndexedTitle[]>;
  /** word → indexes into `titles`, for franchise matching and typo correction */
  tokens: Map<string, number[]>;
  building: Promise<void> | null;
  progress: CrawlProgress;
  initialized: Promise<void> | null;
}

const g = globalThis as unknown as { __catalogStore?: StoreState; __lastEnrich?: number };
const state: StoreState = (g.__catalogStore ??= {
  catalog: null,
  titles: [],
  byId: new Map(),
  groups: new Map(),
  tokens: new Map(),
  building: null,
  progress: { done: 0, total: 0 },
  initialized: null,
});

export const normalizeText = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

function index(catalog: Catalog) {
  const titles: IndexedTitle[] = catalog.titles.map((t) => ({
    ...t,
    // Folders inside buckets such as "Movie-Series-Collection" are franchises.
    kind:
      t.kind === "movie" && t.bucket && /collection|film-series|pack/i.test(t.bucket) ? "collection" : t.kind,
    search: normalizeText(t.name),
    groupKey: `${normalizeText(t.name)}|${t.year ?? ""}`,
  }));
  const groups = new Map<string, IndexedTitle[]>();
  for (const t of titles) {
    const list = groups.get(t.groupKey);
    if (list) list.push(t);
    else groups.set(t.groupKey, [t]);
  }
  const tokens = new Map<string, number[]>();
  titles.forEach((t, i) => {
    for (const w of new Set(t.search.split(" "))) {
      if (!w) continue;
      const list = tokens.get(w);
      if (list) list.push(i);
      else tokens.set(w, [i]);
    }
  });
  state.tokens = tokens;
  state.catalog = catalog;
  state.titles = titles;
  state.byId = new Map(titles.map((t) => [t.id, t]));
  state.groups = groups;
}

function rebuild(): Promise<void> {
  state.building ??= (async () => {
    try {
      state.progress = { done: 0, total: 0 };
      const catalog = await crawlAll((p) => (state.progress = p));
      // Keep the previous index if the network hiccuped and we got nothing.
      if (catalog.titles.length === 0 && state.catalog?.titles.length) return;
      index(catalog);
      await saveCatalog(catalog);
      void enrichInBackground(newestFirst(state.titles));
    } finally {
      state.building = null;
    }
  })();
  return state.building;
}

const newestFirst = (titles: Title[]) =>
  [...titles].sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""));

async function init() {
  state.initialized ??= (async () => {
    await loadMetaCache();
    const saved = await loadCatalog();
    if (saved?.titles?.length) {
      index(saved);
      void enrichInBackground(newestFirst(state.titles));
    }
  })();
  return state.initialized;
}

/** The live index. Builds it on first use; refreshes it in the background when stale. */
export async function getStore() {
  await init();
  // After a code reload the old in-memory state may predate newer indexes.
  if (state.catalog && !state.tokens?.size) index(state.catalog);
  // Pick up TMDB being switched on (or new titles) without a restart.
  const now = Date.now();
  if (state.catalog && tmdbEnabled() && !enrichmentStatus().running && now - (g.__lastEnrich ?? 0) > 10 * 60_000) {
    g.__lastEnrich = now;
    void enrichInBackground(newestFirst(state.titles));
  }
  if (!state.catalog) {
    await rebuild();
  } else if (Date.now() - new Date(state.catalog.generatedAt).getTime() > TTL_MS) {
    void rebuild().catch(() => {});
  }
  return state;
}

export async function refreshCatalog() {
  await init();
  await rebuild();
}

export function catalogStatus(): CatalogStatus {
  return {
    ready: Boolean(state.catalog),
    building: Boolean(state.building),
    progress: state.progress,
    generatedAt: state.catalog?.generatedAt,
    totalTitles: state.titles.length,
    tmdbEnabled: tmdbEnabled(),
    enrichment: enrichmentStatus(),
    errors: state.catalog?.errors ?? [],
  };
}

/** Strip search-only fields and attach any cached TMDB metadata. */
export function toCard(t: IndexedTitle): TitleCard {
  const { search: _s, groupKey: _g, ...rest } = t;
  void _s;
  void _g;
  return { ...rest, meta: peekMeta(t) ?? null };
}

/** Make sure TMDB data is fetched (within a time budget), then build cards. */
export async function toCards(titles: IndexedTitle[], budgetMs?: number): Promise<TitleCard[]> {
  await getMetaMany(titles, budgetMs);
  return titles.map(toCard);
}
