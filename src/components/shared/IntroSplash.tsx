"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

/**
 * Opening title card: "MOVIE HOUSE" in big condensed letters, each fanned
 * out in 3D, popping in one after another with a long gold shadow that
 * sweeps out and back. Plays once per browser tab; any key or click skips.
 */
const KEY = "moviehouse:intro-played";
const WORDS = [
  { text: "MOVIE", gold: false },
  { text: "HOUSE", gold: true },
];
const DURATION = 2300;

// 22-step diagonal "long shadow".
// Offsets are in em so the shadow scales with the letters on any screen.
const LONG_SHADOW = Array.from(
  { length: 22 },
  (_, i) =>
    `${((i + 1) * 0.0058).toFixed(4)}em ${((i + 1) * 0.0088).toFixed(4)}em var(--intro-shadow)`,
).join(", ");

export default function IntroSplash() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    // Development aid: /?intro=hold replays the intro and keeps it on screen.
    const hold =
      process.env.NODE_ENV !== "production" &&
      new URLSearchParams(location.search).get("intro") === "hold";
    if (
      !hold &&
      (sessionStorage.getItem(KEY) ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    )
      return;
    if (location.pathname.startsWith("/watch")) return;
    sessionStorage.setItem(KEY, "1");
    const start = setTimeout(() => setShow(true), 0);
    const end = hold ? undefined : setTimeout(() => setShow(false), DURATION);
    const skip = () => setShow(false);
    window.addEventListener("keydown", skip, { once: true });
    window.addEventListener("pointerdown", skip, { once: true });
    return () => {
      clearTimeout(start);
      clearTimeout(end);
      window.removeEventListener("keydown", skip);
      window.removeEventListener("pointerdown", skip);
    };
  }, []);

  // Global letter index drives the stagger and the 3D fan across both words.
  const total = WORDS.reduce((n, w) => n + w.text.length, 0);
  const center = (total - 1) / 2;
  let index = 0;
  const words = WORDS.map((w) => ({
    ...w,
    letters: w.text.split("").map((ch) => ({ ch, i: index++ })),
  }));

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="intro"
          aria-hidden
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_45%,#1d1912_0%,#0b0a0c_55%,#040405_100%)] shadow-[inset_0_0_300px_40px_rgb(0_0_0/0.85)]"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            transition: { duration: 0.55, ease: [0.4, 0, 0.2, 1] },
          }}
        >
          <motion.div
            className="intro-word flex flex-col items-center font-display font-black uppercase leading-[0.9] text-[23vw] sm:flex-row sm:gap-[0.28em] sm:text-[min(12.5vw,12rem)]"
            style={{ perspective: 600, letterSpacing: "0.04em" }}
            exit={{
              scale: 1.25,
              filter: "blur(10px)",
              opacity: 0,
              transition: { duration: 0.55 },
            }}
          >
            {words.map((w) => (
              <span key={w.text} className="flex">
                {w.letters.map(({ ch, i }) => (
                  <span
                    key={i}
                    className="intro-letter inline-block [transform-style:preserve-3d]"
                    style={{ animationDelay: `${i * 0.055}s` }}
                  >
                    <span
                      className="intro-char inline-block"
                      style={{
                        // Fan the letters: outer ones turn toward the middle.
                        transform: `rotateY(${(center - i) * 4.5}deg) scale(${1 + Math.abs(center - i) * 0.012})`,
                        animationDelay: `${i * 0.055}s`,
                        ["--intro-fill" as string]: w.gold
                          ? "#f2b544"
                          : "#f3efe6",
                        ["--intro-shadow" as string]: w.gold
                          ? "#4a3510"
                          : "#2c2a2f",
                        ["--intro-long" as string]: LONG_SHADOW,
                      }}
                    >
                      {ch}
                    </span>
                  </span>
                ))}
              </span>
            ))}
          </motion.div>

          <motion.p
            className="mt-10 text-xs font-bold uppercase tracking-[0.6em] text-cream/50 sm:text-sm"
            initial={{ opacity: 0, y: 8 }}
            animate={{
              opacity: 1,
              y: 0,
              transition: { delay: 0.9, duration: 0.6 },
            }}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
          >
            Your ISP&apos;s cinema
          </motion.p>

          <motion.span
            className="absolute bottom-0 left-0 h-0.5 bg-gold/80"
            initial={{ width: "0%" }}
            animate={{
              width: "100%",
              transition: { duration: DURATION / 1000, ease: "linear" },
            }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
