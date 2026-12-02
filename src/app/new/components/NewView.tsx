"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import KindSwitch, { type NewKind } from "./KindSwitch";
import DayBlock from "./DayBlock";
import ReelLoader from "@/components/common/ReelLoader";
import EmptyState from "@/components/common/EmptyState";
import { useNewArrivals } from "@/hooks/api/useCatalog";
import { lastVisitStore } from "@/hooks/useLastVisit";
import type { TitleCard } from "@/types/catalog";

/** What landed on the server, laid out like a cinema's weekly schedule. */
export default function NewView() {
  const [kind, setKind] = useState<NewKind>("all");
  const { data = [], isLoading } = useNewArrivals(30, kind === "all" ? undefined : kind);

  // Visiting this page counts as reading the "new uploads" notification.
  useEffect(() => {
    lastVisitStore.write(Date.now());
  }, []);

  const days = useMemo(() => groupByDay(data), [data]);

  return (
    <div className="px-4 pt-24 sm:px-8 sm:pt-28 lg:px-14">
      <motion.header initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.3em] text-gold">The programme</p>
          <h1 className="font-display text-5xl font-black uppercase leading-none sm:text-7xl">New &amp; Hot</h1>
          <p className="mt-2 max-w-xl text-muted">Everything uploaded to the server in the last 30 days, day by day.</p>
        </div>
        <KindSwitch value={kind} onChange={setKind} />
      </motion.header>

      {isLoading ? (
        <ReelLoader className="py-24" label="Checking the projection booth…" />
      ) : days.length === 0 ? (
        <EmptyState title="Quiet month" body="Nothing new has landed on the server lately." />
      ) : (
        <div className="space-y-14">
          {days.map((d) => (
            <DayBlock key={d.key} date={d.date} label={d.label} items={d.items} />
          ))}
        </div>
      )}
    </div>
  );
}

function groupByDay(items: TitleCard[]) {
  const map = new Map<string, { key: string; date: Date; label: string; items: TitleCard[] }>();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (const t of items) {
    if (!t.updatedAt) continue;
    const d = new Date(t.updatedAt);
    d.setHours(0, 0, 0, 0);
    const key = d.toISOString();
    const diff = Math.round((today.getTime() - d.getTime()) / 86_400_000);
    const label = diff === 0 ? "Today" : diff === 1 ? "Yesterday" : d.toLocaleDateString(undefined, { weekday: "long" });
    if (!map.has(key)) map.set(key, { key, date: d, label, items: [] });
    map.get(key)!.items.push(t);
  }
  return [...map.values()].sort((a, b) => b.date.getTime() - a.date.getTime());
}
