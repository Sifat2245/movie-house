"use client";

import { useCallback, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

export interface Toast {
  id: number;
  text: string;
}

let seq = 0;

export function useToasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const notify = useCallback((text: string) => {
    const id = ++seq;
    setToasts((t) => [...t.slice(-2), { id, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);
  return { toasts, notify };
}

export default function Toasts({ toasts }: { toasts: Toast[] }) {
  return (
    <div className="pointer-events-none fixed left-1/2 top-20 z-[70] flex -translate-x-1/2 flex-col items-center gap-2">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.p
            key={t.id}
            initial={{ opacity: 0, y: -10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6 }}
            className="max-w-[90vw] rounded-full bg-black/80 px-4 py-2 text-sm font-semibold text-cream shadow-xl ring-1 ring-white/10 backdrop-blur-md"
          >
            {t.text}
          </motion.p>
        ))}
      </AnimatePresence>
    </div>
  );
}
