"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/utils/cn";

/**
 * Screenshots are made on demand and can take a second each. Browsers allow
 * only ~6 connections per host, so we let at most 3 frame requests run at
 * once and keep the rest of the app's API calls flowing.
 */
const MAX_ACTIVE = 3;
let active = 0;
const queue: { start: () => void; priority: boolean }[] = [];
const loaded = new Set<string>();
const failed = new Set<string>();

function pump() {
  while (active < MAX_ACTIVE && queue.length) {
    active++;
    queue.shift()!.start();
  }
}

function enqueue(start: () => void, priority: boolean) {
  const job = { start, priority };
  if (priority) queue.unshift(job);
  else queue.push(job);
  pump();
  return () => {
    const i = queue.indexOf(job);
    if (i >= 0) queue.splice(i, 1);
  };
}

function release() {
  active = Math.max(0, active - 1);
  pump();
}

interface Props {
  src: string;
  alt?: string;
  className?: string;
  /** Jump the queue (hero, hovered card, lightbox). */
  priority?: boolean;
  /** Start loading before it scrolls into view. */
  eager?: boolean;
  onLoad?: () => void;
  onError?: () => void;
}

export default function FrameImage({ src, alt = "", className, priority = false, eager = false, onLoad, onError }: Props) {
  const ref = useRef<HTMLImageElement>(null);
  const [current, setCurrent] = useState<string | null>(() => (loaded.has(src) ? src : null));
  const [ready, setReady] = useState(() => loaded.has(src));
  const [broken, setBroken] = useState(() => failed.has(src));
  const holding = useRef(false);

  useEffect(() => {
    if (loaded.has(src) || failed.has(src)) return;
    const img = ref.current;
    const el = img?.parentElement;
    // Unmounting mid-load: cancel the request so it stops holding a connection.
    const abortInFlight = () => {
      if (!holding.current) return;
      holding.current = false;
      if (img && !img.complete) img.removeAttribute("src");
      release();
    };
    let cancel: (() => void) | undefined;
    const go = () => {
      cancel = enqueue(() => {
        holding.current = true;
        setCurrent(src);
      }, priority);
    };
    if (eager || !el) {
      go();
      return () => {
        cancel?.();
        abortInFlight();
      };
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          io.disconnect();
          go();
        }
      },
      { rootMargin: "300px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancel?.();
      abortInFlight();
    };
  }, [src, priority, eager]);

  const done = (ok: boolean) => {
    if (holding.current) {
      holding.current = false;
      release();
    }
    if (ok) {
      loaded.add(src);
      setReady(true);
      onLoad?.();
    } else {
      failed.add(src);
      setBroken(true);
      onError?.();
    }
  };

  if (broken) return null;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      src={current ?? undefined}
      alt={alt}
      decoding="async"
      draggable={false}
      // The server answers "no frame" with a 1×1 placeholder.
      onLoad={(e) => done(e.currentTarget.naturalWidth > 1)}
      onError={() => current && done(false)}
      className={cn("transition-opacity duration-700 ease-out", ready ? "opacity-100" : "opacity-0", className)}
    />
  );
}
