"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import VideoPlayer from "./VideoPlayer";
import Toasts, { useToasts } from "./Toasts";
import { LinkButton } from "@/components/common/Button";
import EmptyState from "@/components/common/EmptyState";
import ReelLoader from "@/components/common/ReelLoader";
import { useProbe, useTitle } from "@/hooks/api/useCatalog";
import { useWatchHistory } from "@/hooks/useWatchHistory";
import { useWatchParty } from "@/hooks/useWatchParty";
import { partyService } from "@/services/party.service";
import { displayName } from "@/utils/format";

export default function WatchView({ id }: { id: string }) {
  const router = useRouter();
  const sp = useSearchParams();
  const partyCode = sp.get("party");
  const { data, isLoading, isError } = useTitle(id);
  const { lastFor } = useWatchHistory();
  const { toasts, notify } = useToasts();

  const playlist = useMemo(() => (data ? [...data.seasons.flatMap((s) => s.files), ...data.files] : []), [data]);

  const requested = sp.get("f");
  const last = lastFor(id);
  const current = playlist.find((f) => f.key === requested) ?? playlist.find((f) => f.key === last?.fileKey) ?? playlist[0];
  const index = current ? playlist.indexOf(current) : -1;
  const next = index >= 0 ? playlist[index + 1] : undefined;

  // Know the codecs before choosing direct play vs. server conversion (cached after the first look).
  const probe = useProbe(current?.url);
  const [probeGaveUp, setProbeGaveUp] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setProbeGaveUp(true), 6000);
    return () => clearTimeout(t);
  }, [current?.url]);

  const go = useCallback(
    (key: string, code: string | null = partyCode) =>
      router.replace(`/watch/${id}?f=${encodeURIComponent(key)}${code ? `&party=${code}` : ""}`, { scroll: false }),
    [router, id, partyCode],
  );

  const party = useWatchParty(partyCode, go, notify);

  useEffect(() => {
    if (data && current) {
      const ep = current.season ? ` S${current.season}E${current.episode ?? ""}` : "";
      document.title = `${displayName(data.title)}${ep} · Movie House`;
    }
  }, [data, current]);

  if (isLoading || (current && probe.isLoading && !probeGaveUp)) {
    return (
      <div className="grid h-dvh place-items-center bg-black">
        <ReelLoader label="Threading the projector…" />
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

  return (
    <>
      <VideoPlayer
        key={current.key}
        title={data.title}
        file={current}
        playlist={playlist}
        next={next}
        versions={data.versions}
        probe={probe.data}
        party={party}
        notify={notify}
        onSelect={(key) => go(key)}
        onStartParty={async (position) => {
          const { code } = await partyService.create({ titleId: id, fileKey: current.key, position, memberId: party.me });
          go(current.key, code);
          notify("Party started. Copy the link and send it to friends.");
        }}
        onLeaveParty={() => go(current.key, null)}
        onBack={() => (window.history.length > 1 ? router.back() : router.push(`/title/${id}`))}
      />
      <Toasts toasts={toasts} />
    </>
  );
}
