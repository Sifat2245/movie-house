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
  sampleId?: string;
}

export interface ThemeSummary {
  key: string;
  label: string;
  description: string;
}

export interface SearchResult {
  items: TitleCard[];
  didYouMean?: string;
  people?: TmdbPersonSummary[];
}

export interface ForYouData {
  picks: TitleCard[];
  because: { sourceId: string; sourceName: string; items: TitleCard[] }[];
}

export interface FollowStatus {
  count: number;
  latestKey?: string;
  latestLabel?: string;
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
  themes: ThemeSummary[];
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

export interface ProbeInfo {
  duration: number;
  container: string;
  video?: { codec: string; profile?: string; width: number; height: number; pixFmt?: string };
  audio: { index: number; codec: string; channels: number; language?: string; title?: string }[];
  subtitles: { index: number; codec: string; language?: string; title?: string }[];
  /** True when the browser can play the file as-is; otherwise the server converts it. */
  browserSafe: boolean;
}

export interface TmdbCastMember {
  id: number;
  name: string;
  character: string;
  photo?: string;
}

export interface TmdbDetails {
  tmdbId: number;
  mediaType: "movie" | "tv";
  title: string;
  tagline?: string;
  overview?: string;
  runtime?: number;
  genres: string[];
  rating?: number;
  votes?: number;
  certification?: string;
  status?: string;
  cast: TmdbCastMember[];
  crew: { id: number; name: string; job: string }[];
  trailer?: { key: string; name: string };
  stills: string[];
  logo?: string;
  seasons?: { number: number; name: string; episodes: number }[];
}

export interface TmdbEpisode {
  season: number;
  episode: number;
  name: string;
  overview?: string;
  still?: string;
  airDate?: string;
  runtime?: number;
}

export interface TmdbPersonSummary {
  id: number;
  name: string;
  photo?: string;
  knownFor?: string;
  knownTitles: string[];
}

export interface TmdbPersonCredit {
  tmdbId: number;
  mediaType: "movie" | "tv";
  title: string;
  year?: number;
  poster?: string;
  role?: string;
}

export interface TmdbPerson {
  id: number;
  name: string;
  photo?: string;
  biography?: string;
  knownFor?: string;
  birthday?: string;
  placeOfBirth?: string;
  credits: TmdbPersonCredit[];
}

/** TMDB extras for a title page, fetched separately so the page never waits on TMDB. */
export interface TitleExtras {
  details: TmdbDetails | null;
  /** "season:episode" → TMDB episode info */
  episodes: Record<string, TmdbEpisode>;
}

export interface PersonPage {
  person: TmdbPerson;
  /** Credits we have on the server, as playable cards. */
  available: (TitleCard & { role?: string })[];
  /** Notable credits that aren't on the server. */
  missing: TmdbPersonCredit[];
}
