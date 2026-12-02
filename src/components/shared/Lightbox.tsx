"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LuChevronLeft, LuChevronRight, LuX } from "react-icons/lu";
import FrameImage from "./FrameImage";

export interface LightboxItem {
  src: string;
  caption?: string;
}

export default function Lightbox({ items, index, onChange, onClose }: { items: LightboxItem[]; index: number | null; onChange: (i: number) => void; onClose: () => void }) {
  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") {
        e.preventDefault();
        onChange((index + 1) % items.length);
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        onChange((index - 1 + items.length) % items.length);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [index, items.length, onChange, onClose]);

  return (
    <AnimatePresence>
      {index !== null && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4 sm:p-12"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.figure
            key={index}
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
            className="relative w-full max-w-6xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-video overflow-hidden rounded-lg bg-surface ring-1 ring-white/10">
              <FrameImage src={items[index].src} eager priority className="absolute inset-0 size-full object-contain" />
            </div>
            <figcaption className="mt-3 flex justify-between text-sm text-cream/60">
              <span>{items[index].caption}</span>
              <span className="tabular-nums">
                {index + 1} / {items.length}
              </span>
            </figcaption>
          </motion.figure>
          <button onClick={onClose} className="absolute right-4 top-4 grid size-11 place-items-center rounded-full bg-white/10 hover:bg-white/20" aria-label="Close">
            <LuX className="size-5" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onChange((index - 1 + items.length) % items.length);
            }}
            className="absolute left-2 grid size-12 place-items-center rounded-full bg-white/10 hover:bg-white/20 sm:left-6"
            aria-label="Previous"
          >
            <LuChevronLeft className="size-6" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onChange((index + 1) % items.length);
            }}
            className="absolute right-2 grid size-12 place-items-center rounded-full bg-white/10 hover:bg-white/20 sm:right-6"
            aria-label="Next"
          >
            <LuChevronRight className="size-6" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
