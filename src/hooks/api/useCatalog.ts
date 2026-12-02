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
