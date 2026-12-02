import type { Title, TmdbMeta } from "@/types/catalog";
import { mapLimit } from "@/server/ftp/list-directory";
import { readJson, saveJson } from "@/server/catalog/persist";

/**
 * Optional artwork and synopses from TMDB. Set TMDB_API_KEY (v3 key) or
 * TMDB_ACCESS_TOKEN (v4 read token) in .env.local to turn it on; without
 * either the UI falls back to generated posters.
 */
const API_KEY = process.env.TMDB_API_KEY?.trim();
const TOKEN = process.env.TMDB_ACCESS_TOKEN?.trim();
export const tmdbEnabled = () => Boolean(API_KEY || TOKEN);

const IMG = "https://image.tmdb.org/t/p";
const CACHE_FILE = "tmdb-cache.json";

const GENRES: Record<number, string> = {
  28: "Action", 12: "Adventure", 16: "Animation", 35: "Comedy", 80: "Crime",
  99: "Documentary", 18: "Drama", 10751: "Family", 14: "Fantasy", 36: "History",
  27: "Horror", 10402: "Music", 9648: "Mystery", 10749: "Romance", 878: "Sci-Fi",
  10770: "TV Movie", 53: "Thriller", 10752: "War", 37: "Western",
  10759: "Action", 10762: "Kids", 10763: "News", 10764: "Reality",
  10765: "Sci-Fi", 10766: "Soap", 10767: "Talk", 10768: "War",
};

type CacheEntry = TmdbMeta | null;

interface TmdbState {
  cache: Map<string, CacheEntry>;
  loaded: Promise<void> | null;
  inflight: Map<string, Promise<CacheEntry>>;
  dirty: boolean;
  saveTimer: NodeJS.Timeout | null;
  background: { done: number; total: number; running: boolean };
  disabledUntil: number;
}

const g = globalThis as unknown as { __tmdb?: TmdbState };
const state: TmdbState = (g.__tmdb ??= {
  cache: new Map(),
  loaded: null,
  inflight: new Map(),
  dirty: false,
  saveTimer: null,
  background: { done: 0, total: 0, running: false },
  disabledUntil: 0,
});

const ensureLoaded = () =>
  (state.loaded ??= readJson<Record<string, CacheEntry>>(CACHE_FILE).then((data) => {
    if (data) for (const [k, v] of Object.entries(data)) state.cache.set(k, v);
  }));

function scheduleSave() {
  state.dirty = true;
  if (state.saveTimer) return;
  state.saveTimer = setTimeout(async () => {
    state.saveTimer = null;
    if (!state.dirty) return;
    state.dirty = false;
    await saveJson(CACHE_FILE, Object.fromEntries(state.cache)).catch(() => {});
  }, 5_000);
}

const normalize = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

export const metaKey = (t: Pick<Title, "kind" | "name" | "year">) =>
  `${t.kind === "series" ? "tv" : "movie"}:${normalize(t.name)}:${t.year ?? ""}`;

async function tmdbGet(path: string, params: Record<string, string>) {
  const url = new URL(`https://api.themoviedb.org/3${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  if (API_KEY && !TOKEN) url.searchParams.set("api_key", API_KEY);
  const res = await fetch(url, {
    headers: TOKEN ? { Authorization: `Bearer ${TOKEN}`, accept: "application/json" } : {},
    signal: AbortSignal.timeout(10_000),
  });
  if (res.status === 429) {
    state.disabledUntil = Date.now() + 10_000;
    throw new Error("rate limited");
  }
  if (res.status === 401) {
    state.disabledUntil = Date.now() + 60 * 60_000;
    throw new Error("TMDB key rejected");
  }
  if (!res.ok) throw new Error(`TMDB ${res.status}`);
  return res.json();
}

interface TmdbResult {
  id: number;
  title?: string;
  name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  vote_average?: number;
  vote_count?: number;
  genre_ids?: number[];
  release_date?: string;
  first_air_date?: string;
  popularity?: number;
}

async function lookup(t: Pick<Title, "kind" | "name" | "year">): Promise<CacheEntry> {
  const isTv = t.kind === "series";
  const path = isTv ? "/search/tv" : "/search/movie";
  const params: Record<string, string> = { query: t.name, include_adult: "false" };
  if (t.year) params[isTv ? "first_air_date_year" : "primary_release_year"] = String(t.year);

  let data = await tmdbGet(path, params);
  // Year in folder names is sometimes the upload or dub year; retry without it.
  if (!data.results?.length && t.year) {
    delete params.primary_release_year;
    delete params.first_air_date_year;
    data = await tmdbGet(path, params);
  }
  const results: TmdbResult[] = data.results ?? [];
  if (!results.length) return null;

  const want = normalize(t.name);
  const best =
    results.find((r) => normalize(r.title ?? r.name ?? "") === want && (r.poster_path || r.backdrop_path)) ??
    results.find((r) => r.poster_path) ??
    results[0];

  return {
    tmdbId: best.id,
    mediaType: isTv ? "tv" : "movie",
    title: best.title ?? best.name ?? t.name,
    overview: best.overview || undefined,
    poster: best.poster_path ? `${IMG}/w342${best.poster_path}` : undefined,
    backdrop: best.backdrop_path ? `${IMG}/w1280${best.backdrop_path}` : undefined,
    rating: best.vote_average ? Math.round(best.vote_average * 10) / 10 : undefined,
    votes: best.vote_count,
    genres: [...new Set((best.genre_ids ?? []).map((id) => GENRES[id]).filter(Boolean))],
    releaseDate: best.release_date ?? best.first_air_date,
  };
}

/** Cached metadata only; never hits the network. */
export function peekMeta(t: Pick<Title, "kind" | "name" | "year">): TmdbMeta | null | undefined {
  return state.cache.get(metaKey(t));
}

export async function getMeta(t: Pick<Title, "kind" | "name" | "year">): Promise<CacheEntry> {
  if (!tmdbEnabled()) return null;
  await ensureLoaded();
  const key = metaKey(t);
  if (state.cache.has(key)) return state.cache.get(key)!;
  if (Date.now() < state.disabledUntil) return null;

  let p = state.inflight.get(key);
  if (!p) {
    p = lookup(t)
      .then((meta) => {
        state.cache.set(key, meta);
        scheduleSave();
        return meta;
      })
      .catch(() => null)
      .finally(() => state.inflight.delete(key));
    state.inflight.set(key, p);
  }
  return p;
}

/** Fetch metadata for a batch, giving up on stragglers after `budgetMs`. */
export async function getMetaMany(titles: Title[], budgetMs = 2500) {
  if (!tmdbEnabled()) return;
  await ensureLoaded();
  const work = mapLimit(titles, 8, (t) => getMeta(t));
  await Promise.race([work, new Promise((r) => setTimeout(r, budgetMs))]);
}

export async function loadMetaCache() {
  await ensureLoaded();
}

/** Slowly fill the cache for the whole library, newest titles first. */
export async function enrichInBackground(titles: Title[]) {
  if (!tmdbEnabled() || state.background.running) return;
  await ensureLoaded();
  const seen = new Set<string>();
  const todo = titles.filter((t) => {
    const k = metaKey(t);
    if (seen.has(k) || state.cache.has(k)) return false;
    seen.add(k);
    return true;
  });
  state.background = { done: 0, total: todo.length, running: true };
  try {
    await mapLimit(todo, 4, async (t) => {
      // A rejected key parks TMDB for an hour: stop rather than spin.
      if (state.disabledUntil - Date.now() > 60_000) return;
      while (Date.now() < state.disabledUntil) await new Promise((r) => setTimeout(r, 2000));
      await getMeta(t);
      state.background.done++;
    });
  } finally {
    state.background.running = false;
  }
}

export const enrichmentStatus = () => ({ ...state.background });
