export type ContentKind = "movie" | "series" | "collection";

/** One raw row of an h5ai / Apache directory listing. */
export interface DirEntry {
  name: string;
  url: string;
  isDir: boolean;
  modified?: string;
  size?: number;
}

/** A movie, series or collection discovered on the FTP server. */
export interface Title {
  id: string;
  name: string;
  year?: number;
  kind: ContentKind;
  section: string;
  bucket?: string;
  quality?: string;
  tags: string[];
  url: string;
  isFile: boolean;
  updatedAt?: string;
  size?: number;
  rank?: number;
}

export interface TmdbMeta {
  tmdbId: number;
  mediaType: "movie" | "tv";
  title: string;
  overview?: string;
  poster?: string;
  backdrop?: string;
  rating?: number;
  votes?: number;
  genres: string[];
  releaseDate?: string;
}

/** A title as sent to the browser: catalog data plus optional TMDB artwork. */
export interface TitleCard extends Title {
  meta?: TmdbMeta | null;
}

export interface SectionConfig {
  key: string;
  label: string;
  kind: ContentKind;
  url: string;
  /** How many folder levels below `url` the titles live. */
  depth: 1 | 2;
  description: string;
  /** Bucket folder names to skip (they are crawled as their own section). */
  exclude?: string[];
  /** Strip a leading "001-" style rank from names. */
  ranked?: boolean;
  /** Pin the section's year buckets so `bucket` reads like a language, not a year. */
  bucketIsLanguage?: boolean;
}

export interface SectionSummary {
  key: string;
  label: string;
  kind: ContentKind;
  description: string;
  count: number;
}

export interface Catalog {
  generatedAt: string;
  sections: SectionSummary[];
  titles: Title[];
  errors: string[];
}

export interface CatalogStatus {
  ready: boolean;
  building: boolean;
  progress: { done: number; total: number; current?: string };
  generatedAt?: string;
  totalTitles: number;
  tmdbEnabled: boolean;
  enrichment: { done: number; total: number; running: boolean };
  errors: string[];
}

export interface MediaFile {
  name: string;
  label: string;
  url: string;
  /** Path relative to the title folder, used in watch URLs. */
  key: string;
  size?: number;
  season?: number;
  episode?: number;
  playable: boolean;
  subtitles: { label: string; url: string }[];
}

export interface Season {
  name: string;
  number?: number;
  files: MediaFile[];
}

export interface TitleDetail {
  title: TitleCard;
  seasons: Season[];
  /** Files sitting directly in the title folder (movies, collections). */
  files: MediaFile[];
  related: TitleCard[];
}

export interface HomeRow {
  key: string;
  title: string;
  href?: string;
  variant?: "poster" | "wide" | "ranked";
  items: TitleCard[];
}

export interface HomeData {
  hero: TitleCard[];
  rows: HomeRow[];
  sections: SectionSummary[];
}

export interface Paginated<T> {
  items: T[];
  page: number;
  total: number;
  hasMore: boolean;
}

export interface FacetData {
  years: number[];
  qualities: string[];
  genres: string[];
  buckets: string[];
}
