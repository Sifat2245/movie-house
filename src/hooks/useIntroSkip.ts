"use client";

import { useCallback } from "react";
import { createLocalStore } from "./useLocalStore";

interface IntroPrefs {
  auto: boolean;
  /** Learned end of the opening titles per show, in seconds. */
  ends: Record<string, number>;
}

const store = createLocalStore<IntroPrefs>("reelhouse:intro", { auto: false, ends: {} });

export const DEFAULT_INTRO_LENGTH = 85;

export function useIntroSkip(titleId: string) {
  const prefs = store.useValue();
  const learnedEnd = prefs.ends[titleId];
  const learn = useCallback(
    (end: number) => store.update((p) => ({ ...p, ends: { ...p.ends, [titleId]: Math.round(end) } })),
    [titleId],
  );
  const setAuto = useCallback((auto: boolean) => store.update((p) => ({ ...p, auto })), []);
  return { auto: prefs.auto, learnedEnd, learn, setAuto };
}
