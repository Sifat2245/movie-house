"use client";

import ContentRow from "@/components/shared/ContentRow";
import { progressOf, useWatchHistory } from "@/hooks/useWatchHistory";
import { formatTime } from "@/utils/format";

export default function ContinueWatchingRow() {
  const { continueWatching } = useWatchHistory();
  if (!continueWatching.length) return null;

  const byId = new Map(continueWatching.map((e) => [e.id, e]));

  return (
    <ContentRow
      title="Continue Watching"
      variant="wide"
      items={continueWatching.map((e) => e.card)}
      extras={(t) => {
        const e = byId.get(t.id)!;
        const left = Math.max(e.duration - e.position, 0);
        return {
          progress: progressOf(e),
          caption: `${e.card.kind !== "movie" ? `${e.fileLabel} · ` : ""}${formatTime(left)} left`,
        };
      }}
    />
  );
}
