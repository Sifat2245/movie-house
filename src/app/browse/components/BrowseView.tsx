"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import BrowseHeader from "./BrowseHeader";
import FilterBar from "./FilterBar";
import SectionChips from "./SectionChips";
import TitleGrid from "@/components/shared/TitleGrid";
import EmptyState from "@/components/common/EmptyState";
import { useInfiniteTitles } from "@/hooks/api/useCatalog";
import type { BrowseParams } from "@/services/catalog.service";

export const FILTER_KEYS = ["section", "kind", "year", "decade", "genre", "quality", "bucket", "tag", "theme", "sort"] as const;

export default function BrowseView() {
  const sp = useSearchParams();
  const params = useMemo(() => {
    const p: BrowseParams = {};
    for (const k of FILTER_KEYS) {
      const v = sp.get(k);
      if (v) p[k] = v;
    }
    return p;
  }, [sp]);

  const { data, isLoading, isError, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteTitles(params);
  const items = useMemo(() => data?.pages.flatMap((p) => p.items) ?? [], [data]);
  const total = data?.pages[0]?.total;

  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return (
    <div className="px-4 pt-24 sm:px-8 sm:pt-28 lg:px-14">
      <BrowseHeader params={params} total={total} />
      <SectionChips params={params} />
      <FilterBar params={params} />

      <div className="mt-6">
        {isError ? (
          <EmptyState title="Couldn't load titles" body="The FTP server didn't answer. Try again in a moment." />
        ) : !isLoading && items.length === 0 ? (
          <EmptyState title="Nothing here" body="No titles match these filters. Try removing one." />
        ) : (
          <TitleGrid
            items={items}
            loading={isLoading}
            hasMore={hasNextPage}
            loadingMore={isFetchingNextPage}
            onLoadMore={loadMore}
          />
        )}
      </div>
    </div>
  );
}
