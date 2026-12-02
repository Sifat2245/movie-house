"use client";

import { useEffect } from "react";
import PersonHeader from "./PersonHeader";
import MissingCredits from "./MissingCredits";
import TitleCard from "@/components/shared/TitleCard";
import { GRID_CLASS } from "@/components/shared/TitleGrid";
import ReelLoader from "@/components/common/ReelLoader";
import EmptyState from "@/components/common/EmptyState";
import { usePerson } from "@/hooks/api/useCatalog";

/** An actor or director, and everything of theirs that's on the server. */
export default function PersonView({ id }: { id: number }) {
  const { data, isLoading, isError } = usePerson(id);

  useEffect(() => {
    if (data) document.title = `${data.person.name} · Movie House`;
  }, [data]);

  if (isLoading) return <ReelLoader className="pt-40" label="Looking through the credits…" />;
  if (isError || !data) {
    return (
      <div className="pt-32">
        <EmptyState title="Person not found" body="TMDB didn't return anyone with that id." />
      </div>
    );
  }

  return (
    <div className="px-4 pt-24 sm:px-8 sm:pt-28 lg:px-14">
      <PersonHeader person={data.person} availableCount={data.available.length} />

      <section className="mt-12">
        <h2 className="mb-5 flex items-center gap-3 font-display text-3xl font-extrabold uppercase tracking-wide">
          <span aria-hidden className="h-6 w-1.5 rounded-sm bg-gold" />
          On Movie House
          <span className="font-sans text-base font-semibold normal-case tracking-normal text-faint">{data.available.length} titles</span>
        </h2>
        {data.available.length ? (
          <div className={GRID_CLASS}>
            {data.available.map((t) => (
              <TitleCard key={t.id} title={t} caption={[t.year, t.role].filter(Boolean).join(" · ")} />
            ))}
          </div>
        ) : (
          <p className="text-muted">Nothing of theirs has been matched on the server yet. Artwork is still being fetched in the background, so check back later.</p>
        )}
      </section>

      {data.missing.length > 0 && <MissingCredits credits={data.missing} />}
    </div>
  );
}
