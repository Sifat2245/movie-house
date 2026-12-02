import { getStore, type IndexedTitle } from "./store";

/**
 * "More like this" and "For you" without any outside metadata:
 * shared rare words in the title (franchises, sequels), the same library and
 * language, a similar era, and what you've watched before.
 */

const STOP = new Set([
  "the", "a", "an", "of", "and", "in", "on", "to", "for", "at", "by", "with", "from", "is", "it",
  "part", "movie", "film", "series", "season", "collection", "i", "ii", "iii", "2", "3", "4", "5",
  "my", "me", "you", "we", "be", "no", "s", "vs", "story", "love", "man", "day", "night", "life",
]);

type Store = Awaited<ReturnType<typeof getStore>>;

function idf(store: Store, word: string) {
  const n = store.tokens.get(word)?.length ?? 0;
  return n ? Math.log(store.titles.length / n) : 0;
}

/** Titles sharing distinctive words with `t`, scored by rarity of the words. */
export function franchiseMatches(store: Store, t: IndexedTitle, max = 60) {
  const scores = new Map<number, number>();
  for (const w of new Set(t.search.split(" "))) {
    if (w.length < 3 || STOP.has(w)) continue;
    const list = store.tokens.get(w);
    // Very common words (≥ 400 titles) say nothing about a franchise.
    if (!list || list.length > 400) continue;
    const weight = idf(store, w);
    for (const i of list) scores.set(i, (scores.get(i) ?? 0) + weight);
  }
  const selfWords = t.search.split(" ").filter((w) => w.length >= 3 && !STOP.has(w)).length || 1;
  // The title without "the" and sequel numbers: "iron man 2" → "iron man".
  const base = franchiseBase(t.search);
  // First two real words ("harry potter", "iron man") usually name the franchise.
  const leadWords = base.split(" ").filter((w) => !STOP.has(w));
  const lead = leadWords.length >= 2 && leadWords[0].length >= 3 ? leadWords.slice(0, 2).join(" ") : null;
  return [...scores.entries()]
    .map(([i, s]) => {
      const o = store.titles[i];
      const phrase =
        (base.length >= 4 && (` ${o.search} `.includes(` ${base} `) || ` ${base} `.includes(` ${franchiseBase(o.search)} `))) ||
        (lead !== null && ` ${o.search} `.includes(` ${lead} `));
      // Matching one word of a multi-word title is weak evidence ("Iron Man" vs "Iron Sky").
      const partial = selfWords > 1 && !phrase ? 0.45 : 1;
      return { t: o, score: (s / (selfWords * 6)) * partial + (phrase ? 1.2 : 0) };
    })
    .filter((x) => x.t.id !== t.id && x.t.groupKey !== t.groupKey && x.score > 0.25)
    .sort((a, b) => b.score - a.score)
    .slice(0, max);
}

export function franchiseBase(search: string) {
  return search
    .replace(/^the /, "")
    .replace(/\b(part|chapter|vol|volume)\b.*$/, "")
    .replace(/\s+(\d{1,2}|i{1,3}|iv|v)$/, "")
    .trim();
}

function eraScore(a?: number, b?: number) {
  if (!a || !b) return 0;
  return Math.max(0, 1 - Math.abs(a - b) / 12);
}

/** Related titles for a detail page. */
export function relatedTo(store: Store, t: IndexedTitle, limit = 24): IndexedTitle[] {
  const scored = new Map<string, { t: IndexedTitle; score: number }>();
  const add = (o: IndexedTitle, score: number) => {
    if (o.id === t.id || o.groupKey === t.groupKey) return;
    const cur = scored.get(o.groupKey);
    if (!cur || cur.score < score) scored.set(o.groupKey, { t: o, score });
  };

  for (const m of franchiseMatches(store, t)) add(m.t, 3 * Math.min(m.score, 1.5) + eraScore(t.year, m.t.year) * 0.5);

  for (const o of store.titles) {
    if (o.section !== t.section) continue;
    let s = 0;
    if (t.bucket && o.bucket === t.bucket) s += 1;
    s += eraScore(t.year, o.year) * 1.2;
    if (o.kind === t.kind) s += 0.3;
    if (s > 1.4) add(o, s + seeded(o.id, t.id) * 0.8);
  }

  return [...scored.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.t);
}

/** Stable pseudo-random 0–1 per pair, so rows don't reshuffle on every refresh. */
function seeded(a: string, b: string) {
  let h = 2166136261;
  for (const c of a + b + new Date().toDateString()) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

export interface Recommendations {
  picks: IndexedTitle[];
  because: { source: IndexedTitle; items: IndexedTitle[] }[];
}

/** Personal rows from watch history (most recent first) and My List. */
export function recommend(store: Store, watchedIds: string[], savedIds: string[]): Recommendations {
  const watched = watchedIds.map((id) => store.byId.get(id)).filter((t): t is IndexedTitle => Boolean(t));
  const saved = savedIds.map((id) => store.byId.get(id)).filter((t): t is IndexedTitle => Boolean(t));
  const seeds = [...watched.map((t, i) => ({ t, w: 1 / (1 + i * 0.2) })), ...saved.map((t, i) => ({ t, w: 0.6 / (1 + i * 0.3) }))];
  if (!seeds.length) return { picks: [], because: [] };

  const seen = new Set([...watched, ...saved].map((t) => t.groupKey));
  const sec = new Map<string, number>();
  const bucket = new Map<string, number>();
  const kind = new Map<string, number>();
  const years: { y: number; w: number }[] = [];
  for (const { t, w } of seeds) {
    sec.set(t.section, (sec.get(t.section) ?? 0) + w);
    if (t.bucket) bucket.set(t.bucket, (bucket.get(t.bucket) ?? 0) + w);
    kind.set(t.kind, (kind.get(t.kind) ?? 0) + w);
    if (t.year) years.push({ y: t.year, w });
  }
  const total = seeds.reduce((n, s) => n + s.w, 0);
  const avgYear = years.length ? years.reduce((n, x) => n + x.y * x.w, 0) / years.reduce((n, x) => n + x.w, 0) : undefined;

  const scores = new Map<string, { t: IndexedTitle; score: number }>();
  const bump = (o: IndexedTitle, s: number) => {
    if (seen.has(o.groupKey)) return;
    const cur = scores.get(o.groupKey);
    if (cur) cur.score += s;
    else scores.set(o.groupKey, { t: o, score: s });
  };

  for (const { t, w } of seeds.slice(0, 15)) {
    for (const m of franchiseMatches(store, t, 30)) bump(m.t, 2.5 * w * Math.min(m.score, 1.5));
  }
  for (const o of store.titles) {
    const s =
      (sec.get(o.section) ?? 0) / total * 1.6 +
      (o.bucket ? (bucket.get(o.bucket) ?? 0) / total : 0) * 1.2 +
      (kind.get(o.kind) ?? 0) / total * 0.6 +
      eraScore(avgYear, o.year) * 0.8;
    if (s > 1.2) bump(o, s + seeded(o.id, "picks") * 0.6);
  }

  const picks = [...scores.values()].sort((a, b) => b.score - a.score).slice(0, 24).map((x) => x.t);

  // "Because you watched …" for the two most recent distinct titles.
  const because = watched
    .filter((t, i, arr) => arr.findIndex((o) => o.groupKey === t.groupKey) === i)
    .slice(0, 2)
    .map((source) => ({ source, items: relatedTo(store, source, 20).filter((t) => !seen.has(t.groupKey)) }))
    .filter((r) => r.items.length >= 4);

  return { picks, because };
}
