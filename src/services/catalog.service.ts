import { api } from "@/lib/axios";
import type {
  CatalogStatus,
  FacetData,
  HomeData,
  Paginated,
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
  search: (q: string) =>
    api.get<{ query: string; items: TitleCard[] }>("/search", { params: { q } }).then((r) => r.data.items),
  title: (id: string) => api.get<TitleDetailResponse>(`/title/${id}`).then((r) => r.data),
  status: () => api.get<CatalogStatus>("/catalog/status").then((r) => r.data),
  refresh: () => api.post<CatalogStatus>("/catalog/refresh").then((r) => r.data),
};

export const subtitleUrl = (url: string) => `/api/subtitle?url=${encodeURIComponent(url)}`;
export const playlistUrl = (id: string) => `/api/playlist/${id}`;
