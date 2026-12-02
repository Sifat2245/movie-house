import type { DirEntry, MediaFile, Season, TitleDetail } from "@/types/catalog";
import { listDirectory, mapLimit } from "@/server/ftp/list-directory";
import { getMeta } from "@/server/tmdb/tmdb";
import {
  isBrowserPlayable,
  isSubtitleFile,
  isVideoFile,
  parseName,
  parseSeasonNumber,
} from "@/utils/parse-name";
import { getStore, toCards, type IndexedTitle } from "./store";
import { versionsOf } from "./queries";

const DETAIL_TTL = 10 * 60_000;
const g = globalThis as unknown as { __detailCache?: Map<string, { at: number; value: Omit<TitleDetail, "title" | "related"> }> };
const cache = (g.__detailCache ??= new Map());

const stem = (name: string) => name.replace(/\.[^.]+$/, "").replace(/_reencoded$/i, "").toLowerCase();

function subtitleLabel(name: string) {
  const m = name.match(/[._-](en|eng|english|bn|ben|bangla|hi|hin|hindi|ar|es|fr)[._-]?(?:\d+)?\.(srt|vtt)$/i);
  return m ? m[1].replace(/^(en|eng)$/i, "English").replace(/^(bn|ben)$/i, "Bangla").replace(/^(hi|hin)$/i, "Hindi") : "Subtitles";
}

function buildFiles(entries: DirEntry[], baseUrl: string, extraSubs: DirEntry[] = []): MediaFile[] {
  const videos = entries.filter((e) => !e.isDir && isVideoFile(e.name));
  const subs = [...entries.filter((e) => !e.isDir && isSubtitleFile(e.name)), ...extraSubs];

  const files = videos.map((v): MediaFile => {
    const p = parseName(v.name);
    const s = stem(v.name);
    let matched = subs.filter((sub) => stem(sub.name).startsWith(s.slice(0, Math.max(8, s.length - 4))));
    if (!matched.length && videos.length === 1) matched = subs;
    return {
      name: v.name,
      // "1-Iron-Man-2008..." inside collections → "Iron Man"
      label: p.episode ? `Episode ${p.episode}` : videos.length > 1 ? p.name.replace(/^\d{1,3} (?=\D)/, "") : p.name,
      url: v.url,
      key: decodeURIComponent(v.url.slice(baseUrl.length)),
      size: v.size,
      season: p.season,
      episode: p.episode,
      playable: isBrowserPlayable(v.name),
      subtitles: matched.slice(0, 6).map((sub) => ({ label: subtitleLabel(sub.name), url: sub.url })),
    };
  });

  return files.sort(
    (a, b) =>
      (a.season ?? 0) - (b.season ?? 0) ||
      (a.episode ?? 0) - (b.episode ?? 0) ||
      a.name.localeCompare(b.name, undefined, { numeric: true }),
  );
}

const isSubsFolder = (e: DirEntry) => e.isDir && /^(subs?|subtitles?)$/i.test(e.name);

async function readContents(t: IndexedTitle) {
  const hit = cache.get(t.id);
  if (hit && Date.now() - hit.at < DETAIL_TTL) return hit.value;

  if (t.isFile) {
    const base = t.url.slice(0, t.url.lastIndexOf("/") + 1);
    const value = { seasons: [], files: buildFiles([{ name: decodeURIComponent(t.url.slice(base.length)), url: t.url, isDir: false, size: t.size }], base) };
    cache.set(t.id, { at: Date.now(), value });
    return value;
  }

  const base = t.url;
  const entries = await listDirectory(base);
  const subsDir = entries.find(isSubsFolder);
  const extraSubs = subsDir ? (await listDirectory(subsDir.url).catch(() => [])).filter((e) => isSubtitleFile(e.name)) : [];
  const files = buildFiles(entries, base, extraSubs);

  const dirs = entries.filter((e) => e.isDir && !isSubsFolder(e));
  const seasons: Season[] = (
    await mapLimit(dirs, 4, async (d): Promise<Season | null> => {
      const inner = await listDirectory(d.url).catch(() => [] as DirEntry[]);
      const innerSubsDir = inner.find(isSubsFolder);
      const innerSubs = innerSubsDir
        ? (await listDirectory(innerSubsDir.url).catch(() => [])).filter((e) => isSubtitleFile(e.name))
        : [];
      const seasonFiles = buildFiles(inner, base, innerSubs);
      if (!seasonFiles.length) return null;
      const number = parseSeasonNumber(d.name);
      return { name: number ? `Season ${number}` : d.name.replace(/[-_]+/g, " "), number, files: seasonFiles };
    })
  )
    .filter((s): s is Season => s !== null)
    .sort((a, b) => (a.number ?? 999) - (b.number ?? 999) || a.name.localeCompare(b.name, undefined, { numeric: true }));

  const value = { seasons, files };
  cache.set(t.id, { at: Date.now(), value });
  return value;
}

export async function getTitleDetail(id: string): Promise<(TitleDetail & { versions: Awaited<ReturnType<typeof toCards>> }) | null> {
  const store = await getStore();
  const t = store.byId.get(id);
  if (!t) return null;

  const [contents, , versions] = await Promise.all([readContents(t), getMeta(t), versionsOf(id)]);
  const [card] = await toCards([t], 0);

  // "More like this": same section, sharing a genre if we know genres, near in time.
  const genres = new Set(card.meta?.genres ?? []);
  const pool = store.titles.filter(
    (o) => o.section === t.section && o.id !== t.id && o.groupKey !== t.groupKey,
  );
  const scored = pool
    .map((o) => {
      let score = 0;
      if (t.bucket && o.bucket === t.bucket) score += 2;
      if (t.year && o.year) score += Math.max(0, 3 - Math.abs(t.year - o.year) / 2);
      return { o, score: score + Math.random() * 0.5 };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 40)
    .map((s) => s.o);
  let relatedCards = await toCards(scored, 1500);
  if (genres.size) {
    relatedCards = relatedCards
      .map((c) => ({ c, s: c.meta?.genres.filter((gn) => genres.has(gn)).length ?? 0 }))
      .sort((a, b) => b.s - a.s)
      .map((x) => x.c);
  }

  return {
    title: card,
    ...contents,
    related: relatedCards.slice(0, 18),
    versions: await toCards(versions, 0),
  };
}
