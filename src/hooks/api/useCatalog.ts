"use client";

import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { catalogService, type BrowseParams } from "@/services/catalog.service";

export const catalogKeys = {
  home: ["home"] as const,
  titles: (p: BrowseParams) => ["titles", p] as const,
  facets: (section?: string, kind?: string) => ["facets", section, kind] as const,
  search: (q: string) => ["search", q] as const,
  title: (id: string) => ["title", id] as const,
  status: ["catalog-status"] as const,
  newArrivals: (days: number, kind?: string) => ["new", days, kind] as const,
  forYou: (watched: string[], saved: string[]) => ["for-you", watched, saved] as const,
  follow: (ids: string[]) => ["follow-check", ids] as const,
  probe: (url: string) => ["probe", url] as const,
  extras: (id: string) => ["extras", id] as const,
  person: (id: number) => ["person", id] as const,
};

export const useHome = () =>
  useQuery({ queryKey: catalogKeys.home, queryFn: catalogService.home, staleTime: 5 * 60_000 });

export const useInfiniteTitles = (params: BrowseParams) =>
  useInfiniteQuery({
    queryKey: catalogKeys.titles(params),
    queryFn: ({ pageParam }) => catalogService.titles({ ...params, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    staleTime: 5 * 60_000,
  });

export const useFacets = (section?: string, kind?: string) =>
  useQuery({
    queryKey: catalogKeys.facets(section, kind),
    queryFn: () => catalogService.facets(section, kind),
    staleTime: 10 * 60_000,
  });

export const useSearch = (q: string) =>
  useQuery({
    queryKey: catalogKeys.search(q),
    queryFn: () => catalogService.search(q),
    enabled: q.trim().length > 0,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
  });

export const useTitle = (id: string) =>
  useQuery({ queryKey: catalogKeys.title(id), queryFn: () => catalogService.title(id), staleTime: 5 * 60_000 });

export const useCatalogStatus = (poll = false) =>
  useQuery({
    queryKey: catalogKeys.status,
    queryFn: catalogService.status,
    refetchInterval: poll ? 3000 : false,
  });

export const useRefreshCatalog = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: catalogService.refresh,
    onSuccess: () => qc.invalidateQueries(),
  });
};

export const useNewArrivals = (days = 14, kind?: string) =>
  useQuery({
    queryKey: catalogKeys.newArrivals(days, kind),
    queryFn: () => catalogService.newArrivals(days, kind),
    staleTime: 5 * 60_000,
  });

export const useForYou = (watched: string[], saved: string[]) =>
  useQuery({
    queryKey: catalogKeys.forYou(watched, saved),
    queryFn: () => catalogService.forYou(watched, saved),
    enabled: watched.length + saved.length > 0,
    staleTime: 10 * 60_000,
    placeholderData: keepPreviousData,
  });

export const useFollowCheck = (ids: string[]) =>
  useQuery({
    queryKey: catalogKeys.follow(ids),
    queryFn: () => catalogService.followCheck(ids),
    enabled: ids.length > 0,
    refetchInterval: 15 * 60_000,
    refetchIntervalInBackground: true,
    staleTime: 5 * 60_000,
  });

export const useProbe = (url?: string) =>
  useQuery({
    queryKey: catalogKeys.probe(url ?? ""),
    queryFn: () => catalogService.probe(url!),
    enabled: Boolean(url),
    staleTime: Infinity,
    retry: 0,
  });

export const useTitleExtras = (id?: string) =>
  useQuery({
    queryKey: catalogKeys.extras(id ?? ""),
    queryFn: () => catalogService.extras(id!),
    enabled: Boolean(id),
    staleTime: 60 * 60_000,
    retry: 0,
  });

export const usePerson = (id: number) =>
  useQuery({ queryKey: catalogKeys.person(id), queryFn: () => catalogService.person(id), staleTime: 60 * 60_000 });
