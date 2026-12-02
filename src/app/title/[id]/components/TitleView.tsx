"use client";

import { useEffect } from "react";
import TitleHero from "./TitleHero";
import EpisodeBrowser from "./EpisodeBrowser";
import FileList from "./FileList";
import Versions from "./Versions";
import TitleSkeleton from "./TitleSkeleton";
import ContentRow from "@/components/shared/ContentRow";
import EmptyState from "@/components/common/EmptyState";
import { LinkButton } from "@/components/common/Button";
import { useTitle } from "@/hooks/api/useCatalog";
import { displayName } from "@/utils/format";

export default function TitleView({ id }: { id: string }) {
  const { data, isLoading, isError } = useTitle(id);

  useEffect(() => {
    if (data) document.title = `${displayName(data.title)} · ReelHouse`;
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

  return (
    <div>
      <TitleHero detail={data} />
      <div className="relative z-10 space-y-12 px-4 sm:px-8 lg:px-14">
        {data.versions.length > 0 && <Versions versions={data.versions} />}
        {hasSeasons && <EpisodeBrowser detail={data} />}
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
