import { SECTION_MAP } from "@/config/sections";
import type { TitleCard } from "@/types/catalog";
import { prettyBucket } from "./parse-name";

export function formatBytes(bytes?: number) {
  if (!bytes) return "";
  const gb = bytes / 1024 ** 3;
  return gb >= 1 ? `${gb.toFixed(1)} GB` : `${Math.round(bytes / 1024 ** 2)} MB`;
}

export function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const mm = h ? String(m).padStart(2, "0") : String(m);
  return `${h ? `${h}:` : ""}${mm}:${String(s).padStart(2, "0")}`;
}

export function timeAgo(iso?: string) {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const day = 86_400_000;
  if (diff < day) return "today";
  if (diff < 2 * day) return "yesterday";
  if (diff < 30 * day) return `${Math.floor(diff / day)} days ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", year: "numeric" });
}

export const sectionLabel = (key: string) => SECTION_MAP.get(key)?.label ?? key;

export const kindLabel = (kind: TitleCard["kind"]) =>
  kind === "series" ? "Series" : kind === "collection" ? "Collection" : "Movie";

/** "World Cinema · Korean" style subtitle for a card. */
export function cardSubtitle(t: TitleCard) {
  const sec = SECTION_MAP.get(t.section);
  const lang = sec?.bucketIsLanguage && t.bucket ? prettyBucket(t.bucket) : undefined;
  return [t.year, lang ?? sec?.label].filter(Boolean).join(" · ");
}

export const displayName = (t: TitleCard) => t.meta?.title ?? t.name;
