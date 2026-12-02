"use client";

import { useCallback } from "react";
import type { TitleCard } from "@/types/catalog";
import { createLocalStore } from "./useLocalStore";

export interface WatchEntry {
  id: string;
  card: TitleCard;
  fileKey: string;
  fileLabel: string;
  position: number;
  duration: number;
  updatedAt: number;
}

const store = createLocalStore<WatchEntry[]>("reelhouse:history", []);
/** Per-file positions so every episode resumes where you left it. */
const positions = createLocalStore<Record<string, { p: number; d: number }>>("reelhouse:positions", {});

export const progressOf = (e: Pick<WatchEntry, "position" | "duration">) =>
  e.duration > 0 ? Math.min(e.position / e.duration, 1) : 0;

export function useWatchHistory() {
  const history = store.useValue();
  const pos = positions.useValue();

  const continueWatching = history.filter((e) => progressOf(e) < 0.95 && e.position > 30);

  const record = useCallback((entry: Omit<WatchEntry, "updatedAt">) => {
    positions.update((prev) => ({ ...prev, [`${entry.id}|${entry.fileKey}`]: { p: entry.position, d: entry.duration } }));
    store.update((prev) => [{ ...entry, updatedAt: Date.now() }, ...prev.filter((e) => e.id !== entry.id)].slice(0, 60));
  }, []);

  const remove = useCallback((id: string) => store.update((prev) => prev.filter((e) => e.id !== id)), []);

  const positionOf = useCallback((id: string, fileKey: string) => pos[`${id}|${fileKey}`], [pos]);
  const lastFor = useCallback((id: string) => history.find((e) => e.id === id), [history]);

  return { history, continueWatching, record, remove, positionOf, lastFor };
}
