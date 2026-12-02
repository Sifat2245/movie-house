"use client";

import { useCallback } from "react";
import type { TitleCard } from "@/types/catalog";
import { createLocalStore } from "./useLocalStore";

const store = createLocalStore<TitleCard[]>("reelhouse:my-list", []);

export function useMyList() {
  const list = store.useValue();
  const has = useCallback((id: string) => list.some((t) => t.id === id), [list]);
  const toggle = useCallback((card: TitleCard) => {
    store.update((prev) =>
      prev.some((t) => t.id === card.id) ? prev.filter((t) => t.id !== card.id) : [card, ...prev].slice(0, 500),
    );
  }, []);
  return { list, has, toggle };
}
