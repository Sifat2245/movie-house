"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LuX } from "react-icons/lu";

/** YouTube trailer in a cinema-style overlay. Needs internet access (not the FTP). */
export default function TrailerModal({ videoKey, title, onClose }: { videoKey: string | null; title?: string; onClose: () => void }) {
  useEffect(() => {
    if (!videoKey) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [videoKey, onClose]);

  return (
    <AnimatePresence>
      {videoKey && (
        <motion.div
          role="dialog"
          aria-label={title ? `${title} trailer` : "Trailer"}
          className="fixed inset-0 z-[80] grid place-items-center bg-black/90 p-4 backdrop-blur-sm sm:p-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.97, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 26 }}
            className="relative aspect-video w-full max-w-6xl overflow-hidden rounded-xl bg-black shadow-[0_0_120px_rgb(242_181_68/0.15)] ring-1 ring-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${videoKey}?autoplay=1&rel=0&modestbranding=1`}
              title={title ?? "Trailer"}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              className="absolute inset-0 size-full"
            />
          </motion.div>
          <button onClick={onClose} className="absolute right-4 top-4 grid size-11 place-items-center rounded-full bg-white/10 hover:bg-white/20" aria-label="Close trailer">
            <LuX className="size-5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
