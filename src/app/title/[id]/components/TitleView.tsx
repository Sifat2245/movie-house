"use client";

import { useEffect } from "react";
import TitleHero from "./TitleHero";
import EpisodeBrowser from "./EpisodeBrowser";
import FileList from "./FileList";
import Versions from "./Versions";
import ScreenshotStrip from "./ScreenshotStrip";
import FrameImage from "@/components/shared/FrameImage";
import { titleFrameUrl } from "@/services/catalog.service";
import TitleSkeleton from "./TitleSkeleton";
import ContentRow from "@/components/shared/ContentRow";
import EmptyState from "@/components/common/EmptyState";
import { LinkButton } from "@/components/common/Button";
import { useTitle, useTitleExtras } from "@/hooks/api/useCatalog";
import CastRow from "./CastRow";
import { displayName } from "@/utils/format";

export default function TitleView({ id }: { id: string }) {
  const { data, isLoading, isError } = useTitle(id);
  const { data: extras } = useTitleExtras(id);

  useEffect(() => {
    if (data) document.title = `${displayName(data.title)} · Movie House`;
  }, [data]);

  if (isLoading) return <TitleSkeleton />;
  if (isError || !data) {
    return (
      <div className="px-4 pt-32">
        <EmptyState
          title="Title not found"
          body="It may have been moved on the server since the last index. Try searching for it."
          action={<LinkButton href="/browse">Browse the library</LinkButton>}
        />
      </div>
    );
  }

  const hasSeasons = data.seasons.length > 0;
  const feature =
    data.title.kind === "movie"
      ? [...data.files].sort((a, b) => (b.size ?? 0) - (a.size ?? 0))[0]
      : (data.seasons[0]?.files[0] ?? data.files[0]);

  return (
    <div className="relative">
      {/* Ambient light spilling from the screen onto the page */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[55vh] h-[90vh] overflow-hidden opacity-40 blur-[90px] saturate-150">
        <FrameImage src={titleFrameUrl(data.title.id, 0.3, 320)} className="size-full scale-125 object-cover" />
      </div>
      <TitleHero detail={data} extras={extras?.details} />
      <div className="relative z-10 space-y-12 px-4 sm:px-8 lg:px-14">
        {data.versions.length > 0 && <Versions versions={data.versions} />}
        {extras?.details?.cast.length ? <CastRow cast={extras.details.cast} /> : null}
        {feature && <ScreenshotStrip file={feature} heading={data.title.kind === "movie" ? "Screenshots" : "From the first episode"} />}
        {hasSeasons && <EpisodeBrowser detail={data} episodes={extras?.episodes} />}
        {data.files.length > (hasSeasons ? 0 : 1) && (
          <FileList detail={data} heading={hasSeasons ? "Extras" : data.title.kind === "collection" ? "In this collection" : "Files"} />
        )}
        {!hasSeasons && data.files.length === 0 && (
          <p className="rounded-lg bg-surface p-6 text-muted">This folder has no playable video files yet.</p>
        )}
      </div>
      {data.related.length > 0 && (
        <div className="mt-14">
          <ContentRow title="More like this" items={data.related} />
        </div>
      )}
    </div>
  );
}
