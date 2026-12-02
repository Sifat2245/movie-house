"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LuCheck } from "react-icons/lu";
import { cn } from "@/utils/cn";

export default function PlayerMenu<T extends string | number>({
  label,
  icon,
  value,
  options,
  onChange,
}: {
  label: string;
  icon: ReactNode;
  value: T;
  options: { value: T; label: string; hint?: string }[];
  onChange: (v: T) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        title={label}
        aria-label={label}
        className={cn(
          "grid h-11 min-w-11 place-items-center rounded-full px-1 text-cream/90 transition-[background-color,transform] hover:scale-110 hover:bg-white/10",
          open && "bg-white/15",
        )}
      >
        {icon}
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.15 }}
            className="absolute bottom-14 right-0 min-w-40 overflow-hidden rounded-lg bg-surface/95 py-1 shadow-2xl ring-1 ring-white/10 backdrop-blur-xl"
          >
            <li className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-widest text-faint">{label.replace(/ \(.\)$/, "")}</li>
            {options.map((o) => (
              <li key={o.value}>
                <button
                  onClick={() => {
                    onChange(o.value);
                    setOpen(false);
                  }}
                  className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-white/8"
                >
                  <LuCheck className={cn("size-4 shrink-0 text-gold", o.value !== value && "invisible")} />
                  <span>
                    {o.label}
                    {o.hint && <span className="block text-xs text-faint">{o.hint}</span>}
                  </span>
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
