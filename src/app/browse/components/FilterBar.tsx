"use client";

import { LuChevronDown, LuSlidersHorizontal, LuX } from "react-icons/lu";
import { useFacets } from "@/hooks/api/useCatalog";
import type { BrowseParams } from "@/services/catalog.service";
import { prettyBucket } from "@/utils/parse-name";
import { useFilterNav } from "./useFilterNav";
import { cn } from "@/utils/cn";

const SORTS = [
  { value: "", label: "Newest releases" },
  { value: "recent", label: "Recently added" },
  { value: "rating", label: "Top rated" },
  { value: "name", label: "A to Z" },
];

export default function FilterBar({ params }: { params: BrowseParams }) {
  const nav = useFilterNav();
  const { data } = useFacets(params.section, params.kind);

  const decades = [...new Set((data?.years ?? []).map((y) => Math.floor(y / 10) * 10))];
  const years = (data?.years ?? []).filter((y) => !params.decade || (y >= Number(params.decade) && y < Number(params.decade) + 10));
  const sorts = params.section === "imdb-top-250" ? [{ value: "rank", label: "IMDb rank" }, ...SORTS] : SORTS;

  const active = (["year", "decade", "genre", "quality", "bucket", "tag", "theme"] as const).filter((k) => params[k]);

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <LuSlidersHorizontal className="mr-1 size-4 text-faint" />
      {data?.buckets.length ? (
        <Select
          label="Language / group"
          value={params.bucket}
          onChange={(v) => nav({ bucket: v })}
          options={data.buckets.map((b) => ({ value: b, label: prettyBucket(b) }))}
        />
      ) : null}
      <Select
        label="Decade"
        value={params.decade}
        onChange={(v) => nav({ decade: v, year: undefined })}
        options={decades.map((d) => ({ value: String(d), label: `${d}s` }))}
      />
      <Select label="Year" value={params.year} onChange={(v) => nav({ year: v })} options={years.map((y) => ({ value: String(y), label: String(y) }))} />
      {data?.genres.length ? (
        <Select label="Genre" value={params.genre} onChange={(v) => nav({ genre: v })} options={data.genres.map((g) => ({ value: g, label: g }))} />
      ) : null}
      <Select label="Quality" value={params.quality} onChange={(v) => nav({ quality: v })} options={(data?.qualities ?? []).map((q) => ({ value: q, label: q }))} />
      <Select
        label="Audio"
        value={params.tag}
        onChange={(v) => nav({ tag: v })}
        options={[
          { value: "Dual Audio", label: "Dual Audio" },
          { value: "Hindi Dubbed", label: "Hindi Dubbed" },
        ]}
      />

      {active.length > 0 && (
        <button
          onClick={() => nav(Object.fromEntries(active.map((k) => [k, undefined])))}
          className="flex h-9 items-center gap-1 rounded-full px-3 text-sm font-semibold text-gold hover:bg-gold/10"
        >
          <LuX className="size-4" /> Clear filters
        </button>
      )}

      <div className="ml-auto">
        <Select label="Sort" value={params.sort ?? ""} onChange={(v) => nav({ sort: v })} options={sorts} hideAll />
      </div>
    </div>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
  hideAll,
}: {
  label: string;
  value?: string;
  onChange: (v: string | undefined) => void;
  options: { value: string; label: string }[];
  hideAll?: boolean;
}) {
  const selected = Boolean(value) && !hideAll;
  return (
    <label
      className={cn(
        "relative flex h-9 items-center rounded-full pl-3.5 pr-8 text-sm font-semibold ring-1 ring-inset transition-colors",
        selected ? "bg-gold/15 text-gold ring-gold/50" : "bg-white/6 text-cream/80 ring-white/10 hover:bg-white/10",
      )}
    >
      <span className="sr-only">{label}</span>
      <select
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value || undefined)}
        className="cursor-pointer appearance-none bg-transparent outline-none [&>option]:bg-surface [&>option]:text-cream"
      >
        {!hideAll && <option value="">{label}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <LuChevronDown className="pointer-events-none absolute right-3 size-4 opacity-70" />
    </label>
  );
}
