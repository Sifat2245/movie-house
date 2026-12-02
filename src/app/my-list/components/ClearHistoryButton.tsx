"use client";

import { LuTrash2 } from "react-icons/lu";
import { useWatchHistory } from "@/hooks/useWatchHistory";

export default function ClearHistoryButton() {
  const { history, remove } = useWatchHistory();
  return (
    <button
      onClick={() => {
        if (window.confirm("Clear your watch history on this device?")) history.forEach((e) => remove(e.id));
      }}
      className="flex shrink-0 items-center gap-1.5 text-sm font-semibold text-muted hover:text-gold"
    >
      <LuTrash2 className="size-4" /> Clear
    </button>
  );
}
