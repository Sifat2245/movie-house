"use client";

import ContentRow from "@/components/shared/ContentRow";
import { useFollowCheck } from "@/hooks/api/useCatalog";
import { useFollows } from "@/hooks/useFollows";

/** Shows you follow, with new episodes first. */
export default function FollowingRow() {
  const { follows } = useFollows();
  const { data } = useFollowCheck(follows.map((f) => f.id));
  if (!follows.length) return null;

  const fresh = (id: string) => {
    const f = follows.find((x) => x.id === id);
    const now = data?.[id]?.count;
    return f?.knownCount != null && now != null ? Math.max(now - f.knownCount, 0) : 0;
  };
  const items = [...follows].sort((a, b) => fresh(b.id) - fresh(a.id)).map((f) => f.card);

  return (
    <ContentRow
      title="Shows You Follow"
      variant="wide"
      items={items}
      extras={(t) => {
        const n = fresh(t.id);
        return {
          badge: n ? `${n} new` : undefined,
          caption: data?.[t.id]?.latestLabel ? `Latest: ${data[t.id].latestLabel}` : undefined,
        };
      }}
    />
  );
}
