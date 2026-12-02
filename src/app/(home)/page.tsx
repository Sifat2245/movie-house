"use client";

import HeroBanner from "./components/HeroBanner";
import ContinueWatchingRow from "./components/ContinueWatchingRow";
import MyListRow from "./components/MyListRow";
import CategoryTiles from "./components/CategoryTiles";
import HomeError from "./components/HomeError";
import ForYouRows from "./components/ForYouRows";
import FollowingRow from "./components/FollowingRow";
import TrendingShowcase from "./components/TrendingShowcase";
import ContentRow from "@/components/shared/ContentRow";
import { RowSkeleton } from "@/components/common/Skeletons";
import { useHome } from "@/hooks/api/useCatalog";
import type { HomeRow } from "@/types/catalog";

/** Row data without its `key`, which React won't accept in a spread. */
const rowProps = ({ key: _key, ...row }: HomeRow) => {
  void _key;
  return row;
};

export default function HomePage() {
  const { data, isLoading, isError, refetch } = useHome();

  if (isError) return <HomeError onRetry={() => refetch()} />;

  const trending = data?.rows.find((r) => r.key === "trending");
  const [first, second, ...rest] = (data?.rows ?? []).filter((r) => r.key !== "trending");

  return (
    <div className="pb-8">
      <HeroBanner items={data?.hero ?? []} loading={isLoading} />

      <div className="relative z-10 -mt-24 space-y-8 sm:-mt-32 sm:space-y-10">
        <ContinueWatchingRow />
        {isLoading ? (
          <>
            <RowSkeleton />
            <RowSkeleton />
            <RowSkeleton wide />
          </>
        ) : (
          <>
            <FollowingRow />
            {trending && trending.items.length >= 5 && <TrendingShowcase items={trending.items} />}
            {first && <ContentRow {...rowProps(first)} />}
            <ForYouRows />
            {second && <ContentRow {...rowProps(second)} />}
            <MyListRow />
            {data && <CategoryTiles sections={data.sections} themes={data.themes} />}
            {rest.map((row) => (
              <ContentRow key={row.key} {...rowProps(row)} />
            ))}
          </>
        )}
      </div>
    </div>
  );
}
