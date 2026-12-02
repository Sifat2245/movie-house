"use client";

import { LuBookmark } from "react-icons/lu";
import TitleGrid from "@/components/shared/TitleGrid";
import ContentRow from "@/components/shared/ContentRow";
import EmptyState from "@/components/common/EmptyState";
import { LinkButton } from "@/components/common/Button";
import { useMyList } from "@/hooks/useMyList";
import { progressOf, useWatchHistory } from "@/hooks/useWatchHistory";
import ClearHistoryButton from "./ClearHistoryButton";

export default function MyListView() {
  const { list } = useMyList();
  const { history } = useWatchHistory();
  const byId = new Map(history.map((e) => [e.id, e]));

  return (
    <div className="pt-24 sm:pt-28">
      <header className="mb-8 px-4 sm:px-8 lg:px-14">
        <h1 className="font-display text-5xl font-black uppercase leading-none sm:text-6xl">My List</h1>
        <p className="mt-2 text-muted">Saved on this device. Hover any poster and press + to add it.</p>
      </header>

      {history.length > 0 && (
        <div className="mb-10">
          <ContentRow
            title="Watch history"
            variant="wide"
            items={history.map((e) => e.card)}
            extras={(t) => {
              const e = byId.get(t.id)!;
              return { progress: progressOf(e), caption: e.card.kind !== "movie" ? e.fileLabel : undefined };
            }}
            action={<ClearHistoryButton />}
          />
        </div>
      )}

      <div className="px-4 sm:px-8 lg:px-14">
        {list.length ? (
          <TitleGrid items={list} />
        ) : (
          <EmptyState
            icon={<LuBookmark />}
            title="Nothing saved yet"
            body="Build a watchlist as you browse. It stays in this browser, no account needed."
            action={<LinkButton href="/browse">Browse the library</LinkButton>}
          />
        )}
      </div>
    </div>
  );
}
