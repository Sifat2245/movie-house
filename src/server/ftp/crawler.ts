import { createHash } from "node:crypto";
import { SECTIONS } from "@/config/sections";
import type { Catalog, DirEntry, SectionConfig, Title } from "@/types/catalog";
import { bucketYear, isVideoFile, parseName } from "@/utils/parse-name";
import { listDirectory, mapLimit } from "./list-directory";

export const titleId = (url: string) =>
  createHash("sha1").update(url).digest("base64url").slice(0, 12);

function toTitle(entry: DirEntry, section: SectionConfig, bucket?: string): Title | null {
  if (!entry.isDir && !isVideoFile(entry.name)) return null;

  const parsed = parseName(entry.name, { ranked: section.ranked });
  let name = parsed.name;
  if (section.kind === "collection") {
    name = name.replace(/\s*(movies?\s*)?(series\s*)?collection$/i, "").trim() || name;
  }
  const rank = section.ranked ? Number(entry.name.match(/^(\d{1,3})/)?.[1]) || undefined : undefined;

  return {
    id: titleId(entry.url),
    name,
    year: parsed.year ?? (bucket ? bucketYear(bucket) : undefined),
    kind: section.kind,
    section: section.key,
    bucket,
    quality: parsed.quality,
    tags: parsed.tags,
    url: entry.url,
    isFile: !entry.isDir,
    updatedAt: entry.modified,
    size: entry.size,
    rank,
  };
}

export interface CrawlProgress {
  done: number;
  total: number;
  current?: string;
}

/** Walk every configured section and collect its titles. */
export async function crawlAll(onProgress?: (p: CrawlProgress) => void): Promise<Catalog> {
  const errors: string[] = [];
  const titles: Title[] = [];
  const counts = new Map<string, number>();

  // Pass 1: section roots. Depth-2 sections reveal their buckets here.
  type Job = { section: SectionConfig; url: string; bucket?: string };
  const jobs: Job[] = [];
  const progress: CrawlProgress = { done: 0, total: SECTIONS.length };
  onProgress?.(progress);

  await mapLimit(SECTIONS, 4, async (section) => {
    try {
      const entries = await listDirectory(section.url);
      if (section.depth === 1) {
        for (const e of entries) {
          const t = toTitle(e, section);
          if (t) titles.push(t);
        }
      } else {
        for (const e of entries) {
          if (e.isDir && !section.exclude?.includes(e.name)) {
            jobs.push({ section, url: e.url, bucket: e.name });
          } else if (!e.isDir) {
            const t = toTitle(e, section);
            if (t) titles.push(t);
          }
        }
      }
    } catch (err) {
      errors.push(`${section.label}: ${(err as Error).message}`);
    }
    progress.done++;
    progress.current = section.label;
    onProgress?.({ ...progress });
  });

  // Pass 2: bucket folders (years / languages) of depth-2 sections.
  progress.total += jobs.length;
  await mapLimit(jobs, 6, async ({ section, url, bucket }) => {
    try {
      const entries = await listDirectory(url);
      for (const e of entries) {
        const t = toTitle(e, section, bucket);
        if (t) titles.push(t);
      }
    } catch (err) {
      errors.push(`${section.label} / ${bucket}: ${(err as Error).message}`);
    }
    progress.done++;
    progress.current = `${section.label} · ${bucket}`;
    onProgress?.({ ...progress });
  });

  for (const t of titles) counts.set(t.section, (counts.get(t.section) ?? 0) + 1);

  return {
    generatedAt: new Date().toISOString(),
    sections: SECTIONS.map((s) => ({
      key: s.key,
      label: s.label,
      kind: s.kind,
      description: s.description,
      count: counts.get(s.key) ?? 0,
    })),
    titles,
    errors,
  };
}
