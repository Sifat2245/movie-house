"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { LuSearch, LuX } from "react-icons/lu";
import TitleGrid from "@/components/shared/TitleGrid";
import EmptyState from "@/components/common/EmptyState";
import { useSearch } from "@/hooks/api/useCatalog";
import { useDebounce } from "@/hooks/useDebounce";
import KindTabs, { type KindFilter } from "./KindTabs";
import PersonAvatar from "@/components/shared/PersonAvatar";

export default function SearchView() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [kind, setKind] = useState<KindFilter>("all");
  const debounced = useDebounce(q.trim(), 250);
  const { data: result, isFetching, isLoading } = useSearch(debounced);
  const data = result?.items ?? [];

  useEffect(() => {
    const qs = debounced ? `?q=${encodeURIComponent(debounced)}` : "";
    router.replace(`${pathname}${qs}`, { scroll: false });
  }, [debounced, pathname, router]);

  const items = kind === "all" ? data : data.filter((t) => t.kind === kind);
  const counts = {
    all: data.length,
    movie: data.filter((t) => t.kind === "movie").length,
    series: data.filter((t) => t.kind === "series").length,
    collection: data.filter((t) => t.kind === "collection").length,
  };

  return (
    <div className="px-4 pt-24 sm:px-8 sm:pt-28 lg:px-14">
      <div className="relative max-w-3xl">
        <LuSearch className="absolute left-0 top-1/2 size-7 -translate-y-1/2 text-faint" />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search movies, series, anime…"
          className="h-20 w-full border-b-2 border-line bg-transparent pl-11 pr-10 font-display text-4xl font-extrabold uppercase outline-none transition-colors placeholder:text-faint/60 focus:border-gold sm:text-5xl"
          aria-label="Search"
        />
        {q && (
          <button onClick={() => setQ("")} className="absolute right-0 top-1/2 -translate-y-1/2 text-faint hover:text-cream" aria-label="Clear">
            <LuX className="size-6" />
          </button>
        )}
        {isFetching && <span className="absolute -bottom-0.5 left-0 h-0.5 w-1/3 animate-pulse bg-gold" />}
      </div>

      {result?.didYouMean && (
        <p className="mt-4 text-muted">
          Showing results for <button onClick={() => setQ(result.didYouMean!)} className="font-semibold text-gold underline-offset-4 hover:underline">{result.didYouMean}</button>
        </p>
      )}
      {debounced && (result?.people?.length ?? 0) > 0 && (
        <section className="mt-8">
          <h2 className="mb-4 text-xs font-bold uppercase tracking-[0.25em] text-faint">People</h2>
          <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
            {result!.people!.map((p) => (
              <PersonAvatar key={p.id} id={p.id} name={p.name} photo={p.photo} subtitle={p.knownTitles.slice(0, 2).join(", ")} />
            ))}
          </div>
        </section>
      )}
      {debounced && data.length > 0 && <KindTabs value={kind} onChange={setKind} counts={counts} />}

      <div className="mt-8">
        {!debounced ? (
          <EmptyState title="Find anything" body="Search across every movie, series and collection on the server. Tip: add a year, like “dune 2021”." />
        ) : !isLoading && data.length === 0 ? (
          <EmptyState title="No matches" body={`Nothing on the server matches “${debounced}”. Try fewer words or a different spelling.`} />
        ) : (
          <TitleGrid items={items} loading={isLoading} />
        )}
      </div>
    </div>
  );
}
