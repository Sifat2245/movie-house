"use client";

import { useCallback } from "react";
import type { TitleCard } from "@/types/catalog";
import { createLocalStore } from "./useLocalStore";

export interface Follow {
  id: string;
  card: TitleCard;
  /** Episode count the user has already been told about. */
  knownCount: number | null;
  followedAt: number;
}

const store = createLocalStore<Follow[]>("reelhouse:follows", []);

export function useFollows() {
  const follows = store.useValue();
  const isFollowing = useCallback((id: string) => follows.some((f) => f.id === id), [follows]);
  const toggle = useCallback((card: TitleCard) => {
    store.update((prev) =>
      prev.some((f) => f.id === card.id)
        ? prev.filter((f) => f.id !== card.id)
        : [{ id: card.id, card, knownCount: null, followedAt: Date.now() }, ...prev].slice(0, 50),
    );
  }, []);
  /** Record the latest counts as "seen". */
  const acknowledge = useCallback((counts: Record<string, number>) => {
    store.update((prev) => prev.map((f) => (counts[f.id] !== undefined ? { ...f, knownCount: counts[f.id] } : f)));
  }, []);
  return { follows, isFollowing, toggle, acknowledge };
}
