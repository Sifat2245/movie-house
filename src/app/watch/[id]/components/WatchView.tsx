"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo } from "react";
import VideoPlayer from "./VideoPlayer";
import { LinkButton } from "@/components/common/Button";
import EmptyState from "@/components/common/EmptyState";
import { useTitle } from "@/hooks/api/useCatalog";
import { useWatchHistory } from "@/hooks/useWatchHistory";
import { displayName } from "@/utils/format";

export default function WatchView({ id }: { id: string }) {
  const router = useRouter();
  const sp = useSearchParams();
  const { data, isLoading, isError } = useTitle(id);
  const { lastFor } = useWatchHistory();

  const playlist = useMemo(
    () => (data ? [...data.seasons.flatMap((s) => s.files), ...data.files] : []),
    [data],
  );

  const requested = sp.get("f");
  const last = lastFor(id);
  const current =
    playlist.find((f) => f.key === requested) ??
    playlist.find((f) => f.key === last?.fileKey) ??
    playlist[0];
  const index = current ? playlist.indexOf(current) : -1;
  const next = index >= 0 ? playlist[index + 1] : undefined;

  useEffect(() => {
    if (data && current) {
      const ep = current.season ? ` S${current.season}E${current.episode ?? ""}` : "";
      document.title = `${displayName(data.title)}${ep} · ReelHouse`;
    }
  }, [data, current]);

  if (isLoading) {
    return (
      <div className="grid h-dvh place-items-center bg-black">
        <span className="size-12 animate-spin rounded-full border-2 border-white/15 border-t-gold" />
      </div>
    );
  }

  if (isError || !data || !current) {
    return (
      <div className="grid h-dvh place-items-center bg-black px-4">
        <EmptyState
          title="Nothing to play"
          body="This title has no video files the server could list."
          action={<LinkButton href={`/title/${id}`}>Back to title</LinkButton>}
        />
      </div>
    );
  }

  const go = (key: string) => router.replace(`/watch/${id}?f=${encodeURIComponent(key)}`, { scroll: false });

  return (
    <VideoPlayer
      key={current.key}
      title={data.title}
      file={current}
      playlist={playlist}
      next={next}
      onSelect={go}
      onBack={() => (window.history.length > 1 ? router.back() : router.push(`/title/${id}`))}
    />
  );
}
