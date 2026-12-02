"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LuCheck, LuChevronDown, LuCopy, LuDownload, LuFileText, LuTerminal } from "react-icons/lu";
import type { MediaFile } from "@/types/catalog";
import { formatBytes } from "@/utils/format";

/** Grab a whole season/collection: copy links, a list for IDM/JDownloader, or an aria2 command. */
export default function DownloadMenu({ files, name }: { files: MediaFile[]; name: string }) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const total = files.reduce((n, f) => n + (f.size ?? 0), 0);
  const links = files.map((f) => f.url).join("\n");
  const safe = name.replace(/[^\w\- ]+/g, "").trim() || "download";

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [open]);

  const flash = (k: string) => {
    setDone(k);
    setTimeout(() => setDone(null), 1600);
  };
  const copy = async (text: string, k: string) => {
    await navigator.clipboard.writeText(text).catch(() => window.prompt("Copy", text));
    flash(k);
  };
  const saveTxt = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([links + "\n"], { type: "text/plain" }));
    a.download = `${safe} links.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    flash("txt");
  };
  const aria = `aria2c -x 8 -s 8 -j 2 -d "${safe}" -Z ${files.map((f) => `"${f.url}"`).join(" ")}`;

  const item = (k: string, icon: React.ReactNode, label: string, sub: string, onClick: () => void) => (
    <button onClick={onClick} className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-white/6">
      <span className="mt-0.5 text-cream/70">{done === k ? <LuCheck className="size-4 text-gold" /> : icon}</span>
      <span>
        <span className="block text-sm font-semibold">{done === k ? "Done" : label}</span>
        <span className="block text-xs text-faint">{sub}</span>
      </span>
    </button>
  );

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex h-9 items-center gap-2 rounded-full bg-white/6 px-4 text-sm font-semibold text-cream/80 ring-1 ring-inset ring-white/10 hover:bg-white/12"
      >
        <LuDownload className="size-4" /> Download all <span className="text-faint">{formatBytes(total)}</span>
        <LuChevronDown className="size-4 opacity-70" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="absolute right-0 top-11 z-20 w-80 overflow-hidden rounded-xl bg-surface/95 shadow-2xl ring-1 ring-white/10 backdrop-blur-xl"
          >
            {item("copy", <LuCopy className="size-4" />, `Copy ${files.length} links`, "Paste into IDM, JDownloader or your browser", () => copy(links, "copy"))}
            {item("txt", <LuFileText className="size-4" />, "Save links.txt", "Import the list into any download manager", saveTxt)}
            {item("aria", <LuTerminal className="size-4" />, "Copy aria2 command", "Fast parallel download from a terminal", () => copy(aria, "aria"))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
