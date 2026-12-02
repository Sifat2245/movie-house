"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LuBell, LuBellRing } from "react-icons/lu";
import FrameImage from "./FrameImage";
import { useFollowCheck, useNewArrivals } from "@/hooks/api/useCatalog";
import { useFollows } from "@/hooks/useFollows";
import { lastVisitStore } from "@/hooks/useLastVisit";
import { titleFrameUrl } from "@/services/catalog.service";
import { displayName } from "@/utils/format";
import { cn } from "@/utils/cn";

/**
 * New episodes of followed shows plus what landed on the server since you
 * last looked. Checks every 15 minutes; optional desktop notifications.
 */
export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { follows, acknowledge } = useFollows();
  const ids = useMemo(() => follows.map((f) => f.id), [follows]);
  const { data: counts } = useFollowCheck(ids);
  const { data: arrivals = [] } = useNewArrivals(3);
  const lastVisit = lastVisitStore.useValue();
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");

  useEffect(() => {
    // Read the browser's permission once on mount.
    const p = typeof Notification === "undefined" ? "unsupported" : Notification.permission;
    const t = setTimeout(() => setPermission(p), 0);
    return () => clearTimeout(t);
  }, []);

  // First check for a newly followed show just records the baseline.
  useEffect(() => {
    if (!counts) return;
    const baseline: Record<string, number> = {};
    for (const f of follows) if (f.knownCount === null && counts[f.id]) baseline[f.id] = counts[f.id].count;
    if (Object.keys(baseline).length) acknowledge(baseline);
  }, [counts, follows, acknowledge]);

  const episodeUpdates = follows
    .map((f) => ({ f, now: counts?.[f.id] }))
    .filter(({ f, now }) => now && f.knownCount !== null && now.count > f.knownCount)
    .map(({ f, now }) => ({ card: f.card, added: now!.count - f.knownCount!, latest: now!.latestLabel, latestKey: now!.latestKey }));

  const freshUploads = arrivals.filter((t) => new Date(t.updatedAt ?? 0).getTime() > lastVisit);
  const total = episodeUpdates.length + (lastVisit ? Math.min(freshUploads.length, 99) : 0);

  // Desktop notification when new episodes show up.
  const notified = useRef(new Set<string>());
  useEffect(() => {
    if (permission !== "granted") return;
    for (const u of episodeUpdates) {
      const key = `${u.card.id}:${u.latestKey}`;
      if (notified.current.has(key)) continue;
      notified.current.add(key);
      new Notification(`New episode: ${displayName(u.card)}`, { body: `${u.latest ?? "A new episode"} is on the server.`, tag: key });
    }
  }, [episodeUpdates, permission]);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [open]);

  const markRead = () => {
    acknowledge(Object.fromEntries(Object.entries(counts ?? {}).map(([id, c]) => [id, c.count])));
    lastVisitStore.write(Date.now());
  };

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative grid size-9 place-items-center rounded-full text-cream/80 transition-colors hover:bg-white/10 hover:text-cream"
        aria-label={`Notifications${total ? ` (${total} new)` : ""}`}
      >
        {total ? <LuBellRing className="size-5 origin-top animate-[ring_2.4s_ease-in-out_infinite]" /> : <LuBell className="size-5" />}
        {total > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid min-w-4 place-items-center rounded-full bg-gold px-1 text-[10px] font-black text-ink">
            {total > 9 ? "9+" : total}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="absolute right-0 top-12 w-[min(92vw,380px)] overflow-hidden rounded-xl bg-surface/95 shadow-2xl ring-1 ring-white/10 backdrop-blur-xl"
          >
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <p className="font-display text-lg font-extrabold uppercase tracking-wide">Tonight&apos;s bulletin</p>
              {total > 0 && (
                <button onClick={markRead} className="text-xs font-semibold text-gold hover:underline">
                  Mark all read
                </button>
              )}
            </div>
            <div className="max-h-[60vh] overflow-y-auto">
              {episodeUpdates.map((u) => (
                <Link
                  key={u.card.id}
                  href={`/title/${u.card.id}`}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-white/5"
                >
                  <span className="relative aspect-video w-20 shrink-0 overflow-hidden rounded bg-surface-2">
                    <FrameImage src={titleFrameUrl(u.card.id, 0.35, 320)} className="absolute inset-0 size-full object-cover" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{displayName(u.card)}</span>
                    <span className="block text-xs text-gold">
                      {u.added} new episode{u.added > 1 ? "s" : ""} · {u.latest}
                    </span>
                  </span>
                </Link>
              ))}
              <Link href="/new" onClick={() => setOpen(false)} className="block px-4 py-3 hover:bg-white/5">
                <span className="block text-sm font-semibold">
                  {lastVisit && freshUploads.length
                    ? `${freshUploads.length}${freshUploads.length >= 99 ? "+" : ""} titles added since your last look`
                    : `${arrivals.length} titles added in the last 3 days`}
                </span>
                <span className="block text-xs text-muted">Open New &amp; Hot</span>
              </Link>
              {follows.length === 0 && (
                <p className="px-4 pb-4 text-xs text-faint">Tip: press Follow on any series to get told about new episodes.</p>
              )}
            </div>
            {permission === "default" && follows.length > 0 && (
              <button
                onClick={async () => setPermission(await Notification.requestPermission())}
                className={cn("w-full border-t border-line px-4 py-3 text-left text-sm font-semibold text-gold hover:bg-white/5")}
              >
                Turn on desktop alerts for new episodes
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
