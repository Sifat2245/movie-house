import { ALLOWED_HOST } from "@/config/sections";
import type { DirEntry } from "@/types/catalog";

const ROW =
  /<td class="fb-n"><a href="([^"]+)">([^<]*)<\/a><\/td><td class="fb-d">([^<]*)<\/td><td class="fb-s">([^<]*)<\/td>/g;

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&#039;": "'",
};

const decodeHtml = (s: string) =>
  s.replace(/&(amp|lt|gt|quot|#0?39);/g, (m) => ENTITIES[m] ?? m);

/** "2310903 KB" → bytes */
const parseSize = (s: string) => {
  const m = s.trim().match(/^([\d.]+)\s*(B|KB|MB|GB)$/i);
  if (!m) return undefined;
  const mult = { B: 1, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3 }[m[2].toUpperCase() as "B"];
  return Math.round(Number(m[1]) * mult);
};

/** "2025-08-02 14:23" (server time, Asia/Dhaka) → ISO string */
const parseDate = (s: string) => {
  const m = s.trim().match(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})$/);
  return m ? new Date(`${m[1]}T${m[2]}:00+06:00`).toISOString() : undefined;
};

export function assertAllowedUrl(url: string): URL {
  const u = new URL(url);
  if (u.protocol !== "https:" || !ALLOWED_HOST.test(u.hostname)) {
    throw new Error(`Refusing to fetch ${u.hostname}`);
  }
  return u;
}

/**
 * Read one folder of the h5ai index. h5ai renders a plain HTML table
 * ("fallback" mode) for non-JS clients, which is what we parse.
 */
export async function listDirectory(url: string, timeoutMs = 45_000): Promise<DirEntry[]> {
  const base = assertAllowedUrl(url);
  const res = await fetch(base, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: { "User-Agent": "MovieHouse-Indexer/1.0" },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  const html = await res.text();

  const entries: DirEntry[] = [];
  for (const [, href, name, date, size] of html.matchAll(ROW)) {
    if (href === ".." || name === "Parent Directory") continue;
    const abs = new URL(href, base).toString();
    entries.push({
      name: decodeHtml(name).trim(),
      url: abs,
      isDir: href.endsWith("/"),
      modified: parseDate(date),
      size: parseSize(size),
    });
  }
  return entries;
}

/** Run async jobs with a fixed number in flight. */
export async function mapLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}
