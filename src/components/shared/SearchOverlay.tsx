"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LuArrowLeft, LuSearch } from "react-icons/lu";
import Poster from "./Poster";
import { useSearch } from "@/hooks/api/useCatalog";
import { useDebounce } from "@/hooks/useDebounce";
import { cardSubtitle, displayName, kindLabel } from "@/utils/format";
import { cn } from "@/utils/cn";

const SUGGESTIONS = ["Avengers", "Interstellar", "Breaking Bad", "Naruto", "Pathaan", "Squid Game"];

export default function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const debounced = useDebounce(q.trim(), 200);
  const { data, isFetching } = useSearch(debounced);
  const results = debounced ? (data?.items ?? []).slice(0, 8) : [];

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 50);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      clearTimeout(t);
      document.body.style.overflow = prev;
    };
  }, [open]);

  const close = () => {
    onClose();
    setQ("");
  };

  const go = (href: string) => {
    close();
    router.push(href);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") close();
    else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, results.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && q.trim()) {
      e.preventDefault();
      const hit = results[active];
      go(hit && active < results.length ? `/title/${hit.id}` : `/search?q=${encodeURIComponent(q.trim())}`);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex justify-center bg-ink/80 px-4 pt-[10vh] backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && close()}
        >
          <motion.div
            initial={{ y: -16, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -8, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            className="h-fit w-full max-w-2xl overflow-hidden rounded-xl bg-surface shadow-2xl ring-1 ring-white/10"
            onKeyDown={onKeyDown}
          >
            <div className="flex items-center gap-3 border-b border-line px-4">
              <button onClick={close} className="text-muted hover:text-cream sm:hidden" aria-label="Close search">
                <LuArrowLeft className="size-5" />
              </button>
              <LuSearch className={cn("size-5 shrink-0 text-muted", isFetching && "animate-pulse text-gold")} />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setActive(0);
                }}
                placeholder="Movies, series, anime, years…"
                className="h-14 w-full bg-transparent text-lg outline-none placeholder:text-faint"
                aria-label="Search the library"
              />
              <kbd className="hidden rounded bg-white/10 px-1.5 py-0.5 text-[11px] text-cream/60 sm:inline">Esc</kbd>
            </div>

            {!debounced && (
              <div className="p-4">
                <p className="mb-3 text-xs font-semibold text-faint">Try searching for</p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => {
                        setQ(s);
                        setActive(0);
                      }}
                      className="rounded-full bg-white/6 px-3 py-1.5 text-sm text-cream/80 ring-1 ring-inset ring-white/10 hover:bg-white/12"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {debounced && data?.didYouMean && (
              <p className="px-4 pt-3 text-sm text-muted">
                Showing results for <span className="font-semibold text-gold">{data.didYouMean}</span>
              </p>
            )}
            {debounced && (
              <ul className="max-h-[60vh] overflow-y-auto py-2">
                {(data?.people ?? []).slice(0, 3).map((p) => (
                  <li key={`p${p.id}`}>
                    <Link href={`/person/${p.id}`} onClick={close} className="flex items-center gap-3 px-4 py-2 hover:bg-white/6">
                      <span className="relative size-10 shrink-0 overflow-hidden rounded-full bg-surface-2">
                        {p.photo && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.photo} alt="" className="size-full object-cover" />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{p.name}</span>
                        <span className="block truncate text-sm text-muted">{p.knownFor ?? "Person"}{p.knownTitles.length ? ` · ${p.knownTitles.join(", ")}` : ""}</span>
                      </span>
                    </Link>
                  </li>
                ))}
                {results.map((t, i) => (
                  <li key={t.id}>
                    <Link
                      href={`/title/${t.id}`}
                      onClick={close}
                      onMouseEnter={() => setActive(i)}
                      className={cn("flex items-center gap-3 px-4 py-2", active === i && "bg-white/6")}
                    >
                      <Poster title={t} className="w-10 shrink-0 rounded" small />
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{displayName(t)}</p>
                        <p className="truncate text-sm text-muted">
                          {kindLabel(t.kind)} · {cardSubtitle(t)}
                          {t.quality && ` · ${t.quality}`}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
                {!isFetching && results.length === 0 && (
                  <li className="px-4 py-8 text-center text-muted">Nothing matches &ldquo;{debounced}&rdquo;.</li>
                )}
                <li>
                  <button
                    onClick={() => go(`/search?q=${encodeURIComponent(debounced)}`)}
                    onMouseEnter={() => setActive(results.length)}
                    className={cn(
                      "w-full px-4 py-3 text-left text-sm font-semibold text-gold",
                      active === results.length && "bg-white/6",
                    )}
                  >
                    See all results for &ldquo;{debounced}&rdquo;
                  </button>
                </li>
              </ul>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
