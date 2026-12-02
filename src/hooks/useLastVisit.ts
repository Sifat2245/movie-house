"use client";

import { createLocalStore } from "./useLocalStore";

/** When the user last opened the "what's new" list (ms). */
export const lastVisitStore = createLocalStore<number>("reelhouse:last-new-visit", 0);
