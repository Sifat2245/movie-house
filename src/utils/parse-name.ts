const VIDEO_EXT = /\.(mp4|mkv|avi|m4v|webm|mov|wmv|flv|ts|mpg|mpeg|3gp)$/i;
const BROWSER_PLAYABLE = /\.(mp4|m4v|webm|mov)$/i;
const SUBTITLE_EXT = /\.(srt|vtt)$/i;

export const isVideoFile = (name: string) => VIDEO_EXT.test(name);
export const isBrowserPlayable = (name: string) => BROWSER_PLAYABLE.test(name);
export const isSubtitleFile = (name: string) => SUBTITLE_EXT.test(name);

const QUALITY_PATTERNS: [RegExp, string][] = [
  [/\b(2160p|4k|uhd)\b/i, "4K"],
  [/\b1080p\b/i, "1080p"],
  [/\b720p\b/i, "720p"],
  [/\b480p\b/i, "480p"],
];

const TAG_PATTERNS: [RegExp, string][] = [
  [/dual[\s._-]*audio/i, "Dual Audio"],
  [/hindi[\s._-]*dubbed/i, "Hindi Dubbed"],
  [/bangla[\s._-]*dubbed/i, "Bangla Dubbed"],
  [/\b(blu-?ray|bdrip)\b/i, "BluRay"],
  [/\bweb[\s._-]*(dl|rip)\b/i, "WEB"],
  [/\b3d\b/i, "3D"],
  [/\bhdr\b/i, "HDR"],
];

/** Tokens that mark the end of a title and the start of release info. */
const NOISE =
  /[\s._\-[(]+(2160p|1080p|720p|480p|4k|uhd|blu-?ray|bdrip|web[\s._-]*(dl|rip)|hdrip|dvdrip|hdtv|x264|x265|hevc|dual[\s._-]*audio|hindi|english|bangla|tamil|telugu|\[|reencoded|esub|10bit|hdr).*$/i;

export interface ParsedName {
  name: string;
  year?: number;
  quality?: string;
  tags: string[];
  season?: number;
  episode?: number;
}

const tidy = (s: string) =>
  s
    .replace(/[._]+/g, " ")
    .replace(/(?<=\S)-(?=\S)/g, " ")
    .replace(/\s*-\s+|\s+-\s*/g, " ")
    .replace(/[([{]\s*[)\]}]/g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/^[\s\-–:]+|[\s\-–:(\[]+$/g, "")
    .trim();

/**
 * Turn a folder or file name like
 *   "Atlas-(2024)-2160p-(4K)-Hindi--English"
 *   "13th (TV Documentary 2016) 720p WEBRip"
 *   "1883-S01-E01-720p-BluRay_reencoded.mp4"
 * into a clean title, year, quality and tags.
 */
export function parseName(raw: string, opts: { ranked?: boolean } = {}): ParsedName {
  let s = raw.replace(VIDEO_EXT, "").replace(/_reencoded$/i, "");

  const quality = QUALITY_PATTERNS.find(([re]) => re.test(s))?.[1];
  const tags = TAG_PATTERNS.filter(([re]) => re.test(s)).map(([, t]) => t);

  if (opts.ranked) s = s.replace(/^\d{1,3}[\s._-]+/, "");
  s = s.replace(/\((?:TV|Video)\s+(?:Documentary|Series|Mini[\s-]?Series|Movie|Special|Short)\s*/gi, "(");

  let season: number | undefined;
  let episode: number | undefined;
  const ep = s.match(/[\s._-]S(\d{1,2})[\s._-]?E(\d{1,3})\b/i) ?? s.match(/[\s._-](\d{1,2})x(\d{2,3})\b/i);
  if (ep) {
    season = Number(ep[1]);
    episode = Number(ep[2]);
  } else {
    const epOnly = s.match(/[\s._-](?:E|EP|Episode)[\s._-]?(\d{1,4})\b/i);
    if (epOnly) episode = Number(epOnly[1]);
  }

  // Title, then a year (optionally a range or in brackets), then anything.
  // Numbers that can't be a release year ("Blade Runner 2049") stay in the title.
  const maxYear = new Date().getFullYear() + 1;
  const yearRe =
    /[\s._\-([]+\(?\s*((?:19|20)\d{2})\s*(?:[-–]\s*((?:19|20)\d{2})?\s*)?[)\]]?(?=[\s._\-([]|$)/g;
  let name = "";
  let year: number | undefined;
  for (const m of s.matchAll(yearRe)) {
    const y = Number(m[1]);
    const before = s.slice(0, m.index);
    if (y >= 1900 && y <= maxYear && tidy(before).length > 0) {
      name = before;
      year = y;
      break;
    }
    // "Blade-Runner-2049-2017": the first number is part of the title.
    const end = Number(m[2]);
    if (y > maxYear && end >= 1900 && end <= maxYear) {
      name = `${before} ${y}`;
      year = end;
      break;
    }
  }
  if (!year) name = s.replace(NOISE, "");

  if (ep) name = name.replace(/[\s._-]S\d{1,2}[\s._-]?E\d{1,3}.*$/i, "");
  name = tidy(name.replace(NOISE, "")) || tidy(s);

  return { name, year, quality, tags, season, episode };
}

/** "Season-1", "Season 02", "S3" → 1 / 2 / 3 */
export function parseSeasonNumber(folder: string): number | undefined {
  const m = folder.match(/(?:season|s)[\s._-]*(\d{1,2})\b/i);
  return m ? Number(m[1]) : undefined;
}

/** A bucket folder name like "2025", "(2019)" or "1995--Before" → a year, if any. */
export function bucketYear(bucket: string): number | undefined {
  const m = bucket.match(/^\(?((?:19|20)\d{2})\)?$/);
  return m ? Number(m[1]) : undefined;
}

/** "French-Language" → "French", "Hong-Kong" → "Hong Kong" */
export function prettyBucket(bucket: string): string {
  return tidy(bucket.replace(/[-\s]*(language|movies?)$/i, "").replace(/[()]/g, ""));
}
