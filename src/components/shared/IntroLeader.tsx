"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

/**
 * A short film-leader countdown (3, 2, 1) the first time the site opens in a
 * session, then the "projector" reveals the page. Click or any key skips it.
 */
const KEY = "reelhouse:leader-played";
const STEP = 520;

export default function IntroLeader() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    if (sessionStorage.getItem(KEY) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (location.pathname.startsWith("/watch")) return;
    sessionStorage.setItem(KEY, "1");
    const timers: ReturnType<typeof setTimeout>[] = [];
    // Defer the first state change out of the effect body.
    timers.push(setTimeout(() => setCount(3), 0));
    timers.push(setTimeout(() => setCount(2), STEP));
    timers.push(setTimeout(() => setCount(1), STEP * 2));
    timers.push(setTimeout(() => setCount(null), STEP * 3));
    const skip = () => {
      timers.forEach(clearTimeout);
      setCount(null);
    };
    window.addEventListener("keydown", skip, { once: true });
    window.addEventListener("pointerdown", skip, { once: true });
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener("keydown", skip);
      window.removeEventListener("pointerdown", skip);
    };
  }, []);

  return (
    <AnimatePresence>
      {count !== null && (
        <motion.div
          key="leader"
          className="fixed inset-0 z-[100] grid place-items-center overflow-hidden bg-[#0d0c0a]"
          exit={{ clipPath: "circle(0% at 50% 50%)", transition: { duration: 0.7, ease: [0.7, 0, 0.3, 1] } }}
          initial={{ clipPath: "circle(150% at 50% 50%)" }}
          animate={{ clipPath: "circle(150% at 50% 50%)" }}
        >
          {/* Scratches and flicker */}
          <div className="leader-flicker pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgb(255_240_210/0.10),transparent_65%)]" />
          <div className="pointer-events-none absolute inset-y-0 left-[18%] w-px bg-white/10" />
          <div className="pointer-events-none absolute inset-y-0 left-[71%] w-px bg-white/5" />

          <div className="relative grid size-[min(70vw,420px)] place-items-center">
            <svg viewBox="0 0 200 200" className="absolute inset-0 size-full text-cream/70">
              <circle cx="100" cy="100" r="96" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <circle cx="100" cy="100" r="78" fill="none" stroke="currentColor" strokeWidth="1" />
              <line x1="0" y1="100" x2="200" y2="100" stroke="currentColor" strokeWidth="1" />
              <line x1="100" y1="0" x2="100" y2="200" stroke="currentColor" strokeWidth="1" />
            </svg>
            <motion.div
              key={count}
              className="absolute inset-[4%] rounded-full"
              style={{ background: "conic-gradient(from 0deg, rgb(242 181 68 / 0.35) 0deg, rgb(242 181 68 / 0.35) var(--sweep), transparent var(--sweep))" }}
              initial={{ ["--sweep" as string]: "0deg" }}
              animate={{ ["--sweep" as string]: "360deg" }}
              transition={{ duration: STEP / 1000, ease: "linear" }}
            />
            <motion.span
              key={`n${count}`}
              initial={{ scale: 1.25, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.18 }}
              className="relative font-display text-[min(40vw,240px)] font-black leading-none text-cream"
            >
              {count}
            </motion.span>
          </div>
          <p className="absolute bottom-10 font-display text-sm font-bold uppercase tracking-[0.5em] text-cream/40">
            Reelhouse presents
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
