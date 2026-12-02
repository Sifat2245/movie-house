import type { PersonPage, TitleExtras, TmdbEpisode } from "@/types/catalog";
import { getDetails, getPerson, getSeason, getTrending } from "@/server/tmdb/details";
import { getMeta, peekMeta } from "@/server/tmdb/tmdb";
import { readContents } from "./detail";
import { getStore, normalizeText, toCards, type IndexedTitle } from "./store";

type Store = Awaited<ReturnType<typeof getStore>>;

/** "movie:157336" → the copies of that film on the server. Rebuilt as enrichment fills in. */
const g = globalThis as unknown as { __tmdbIndex?: { size: number; at: number; map: Map<string, IndexedTitle[]> } };

function tmdbIndex(store: Store) {
  const cur = g.__tmdbIndex;
  if (cur && Date.now() - cur.at < 60_000) return cur.map;
  const map = new Map<string, IndexedTitle[]>();
  for (const t of store.titles) {
    const m = peekMeta(t);
    if (!m) continue;
    const k = `${m.mediaType}:${m.tmdbId}`;
    const list = map.get(k);
    if (list) list.push(t);
    else map.set(k, [t]);
  }
  g.__tmdbIndex = { size: map.size, at: Date.now(), map };
  return map;
}

/** Find server titles for a TMDB credit: by TMDB id, else by name and year. */
function match(store: Store, idx: Map<string, IndexedTitle[]>, c: { tmdbId: number; mediaType: "movie" | "tv"; title: string; year?: number }) {
  const byId = idx.get(`${c.mediaType}:${c.tmdbId}`);
  if (byId?.length) return byId;
  const name = normalizeText(c.title);
  const wantSeries = c.mediaType === "tv";
  for (const y of c.year ? [c.year, c.year - 1, c.year + 1] : [undefined]) {
    const hits = (store.groups.get(`${name}|${y ?? ""}`) ?? []).filter((t) => (t.kind === "series") === wantSeries);
    if (hits.length) return hits;
  }
  return [];
}

const SECTION_PREF = ["english", "tv", "hindi", "south-indian", "foreign", "bangla", "animation", "anime", "hindi-tv", "bangla-web", "dual-audio", "4k", "imdb-top-250", "documentary", "3d"];
const preferred = (list: IndexedTitle[]) =>
  [...list].sort((a, b) => SECTION_PREF.indexOf(a.section) - SECTION_PREF.indexOf(b.section))[0];

export async function titleExtras(id: string): Promise<TitleExtras> {
  const store = await getStore();
  const t = store.byId.get(id);
  if (!t) return { details: null, episodes: {} };
  const meta = await getMeta(t);
  if (!meta) return { details: null, episodes: {} };
  const details = await getDetails(meta.mediaType, meta.tmdbId).catch(() => null);

  const episodes: Record<string, TmdbEpisode> = {};
  if (meta.mediaType === "tv") {
    const { seasons, files } = await readContents(t).catch(() => ({ seasons: [], files: [] }));
    const numbers = new Set<number>();
    for (const f of [...seasons.flatMap((s) => s.files), ...files]) if (f.season) numbers.add(f.season);
    for (const s of seasons) if (s.number) numbers.add(s.number);
    const list = await Promise.all([...numbers].slice(0, 15).map((n) => getSeason(meta.tmdbId, n).catch(() => [])));
    for (const eps of list) for (const e of eps) episodes[`${e.season}:${e.episode}`] = e;
  }
  return { details, episodes };
}

export async function personPage(personId: number): Promise<PersonPage | null> {
  const person = await getPerson(personId);
  if (!person) return null;
  const store = await getStore();
  const idx = tmdbIndex(store);
  const available: IndexedTitle[] = [];
  const roles = new Map<string, string | undefined>();
  const missing = [];
  for (const c of person.credits) {
    const hits = match(store, idx, c);
    if (hits.length) {
      const pick = preferred(hits);
      if (!available.some((a) => a.groupKey === pick.groupKey)) {
        available.push(pick);
        roles.set(pick.id, c.role);
      }
    } else if (c.poster) {
      missing.push(c);
    }
  }
  const cards = await toCards(available, 1500);
  return {
    person,
    available: cards.map((c) => ({ ...c, role: roles.get(c.id) })),
    missing: missing.slice(0, 18),
  };
}

/** TMDB's trending list, filtered to what's on the server. */
export async function trendingOnServer(limit = 20) {
  const trending = await getTrending().catch(() => []);
  if (!trending.length) return [];
  const store = await getStore();
  const idx = tmdbIndex(store);
  const out: IndexedTitle[] = [];
  for (const r of trending) {
    const hits = match(store, idx, { tmdbId: r.id, mediaType: r.mediaType, title: r.title, year: r.year });
    if (hits.length) {
      const pick = preferred(hits);
      if (!out.some((o) => o.groupKey === pick.groupKey)) out.push(pick);
    }
    if (out.length >= limit) break;
  }
  return out;
}
