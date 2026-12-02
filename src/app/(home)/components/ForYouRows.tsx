"use client";

import { useMemo } from "react";
import ContentRow from "@/components/shared/ContentRow";
import { useForYou } from "@/hooks/api/useCatalog";
import { useMyList } from "@/hooks/useMyList";
import { useWatchHistory } from "@/hooks/useWatchHistory";

/** "Top Picks for You" and "Because you watched …", from this browser's history. */
export default function ForYouRows() {
  const { history } = useWatchHistory();
  const { list } = useMyList();
  const watched = useMemo(() => history.map((e) => e.id), [history]);
  const saved = useMemo(() => list.map((t) => t.id), [list]);
  const { data } = useForYou(watched, saved);
  if (!data) return null;

  return (
    <>
      {data.picks.length > 0 && <ContentRow title="Top Picks for You" items={data.picks} />}
      {data.because.map((b) => (
        <ContentRow key={b.sourceId} title={`Because you watched ${b.sourceName}`} href={`/title/${b.sourceId}`} items={b.items} />
      ))}
    </>
  );
}
