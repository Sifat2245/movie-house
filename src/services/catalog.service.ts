import { api } from "@/lib/axios";
import type {
  CatalogStatus,
  FacetData,
  FollowStatus,
  ForYouData,
  HomeData,
  Paginated,
  PersonPage,
  ProbeInfo,
  TitleExtras,
  SearchResult,
  TitleCard,
  TitleDetail,
} from "@/types/catalog";

export interface BrowseParams {
  section?: string;
  kind?: string;
  year?: string;
  decade?: string;
  genre?: string;
  quality?: string;
  bucket?: string;
  tag?: string;
  theme?: string;
  sort?: string;
  page?: number;
  limit?: number;
}

export type TitleDetailResponse = TitleDetail & { versions: TitleCard[] };

const clean = (p: object) =>
  Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined && v !== ""));

export const catalogService = {
  home: () => api.get<HomeData>("/home").then((r) => r.data),
  titles: (params: BrowseParams) =>
    api.get<Paginated<TitleCard>>("/titles", { params: clean(params) }).then((r) => r.data),
  facets: (section?: string, kind?: string) =>
    api.get<FacetData>("/facets", { params: clean({ section, kind }) }).then((r) => r.data),
  search: (q: string) => api.get<SearchResult>("/search", { params: { q } }).then((r) => r.data),
  title: (id: string) => api.get<TitleDetailResponse>(`/title/${id}`).then((r) => r.data),
  status: () => api.get<CatalogStatus>("/catalog/status").then((r) => r.data),
  refresh: () => api.post<CatalogStatus>("/catalog/refresh").then((r) => r.data),
  newArrivals: (days: number, kind?: string) =>
    api.get<TitleCard[]>("/new", { params: clean({ days, kind }) }).then((r) => r.data),
  forYou: (watched: string[], saved: string[]) =>
    api.post<ForYouData>("/for-you", { watched, saved }).then((r) => r.data),
  followCheck: (ids: string[]) =>
    api.post<Record<string, FollowStatus>>("/follow/check", { ids }).then((r) => r.data),
  extras: (id: string) => api.get<TitleExtras>(`/title/${id}/extras`).then((r) => r.data),
  person: (id: number) => api.get<PersonPage>(`/person/${id}`).then((r) => r.data),
  probe: (url: string) => api.get<ProbeInfo>("/probe", { params: { url }, timeout: 30_000 }).then((r) => r.data),
};

/** Screenshot from a video file at `p` (0–1) of its length. */
export const frameUrl = (url: string, p = 0.3, w = 640) =>
  `/api/frame?url=${encodeURIComponent(url)}&p=${p}&w=${w}`;
/** Screenshot that represents a whole title. */
export const titleFrameUrl = (id: string, p = 0.35, w = 640) => `/api/frame/title/${id}?p=${p}&w=${w}`;
/** Server-side converted stream starting at `t` seconds. */
export const streamUrl = (url: string, t = 0, audio = 0, encode = false) =>
  `/api/stream?url=${encodeURIComponent(url)}&t=${Math.floor(t)}&a=${audio}${encode ? "&enc=1" : ""}`;

export const subtitleUrl = (url: string) => `/api/subtitle?url=${encodeURIComponent(url)}`;
export const playlistUrl = (id: string) => `/api/playlist/${id}`;
