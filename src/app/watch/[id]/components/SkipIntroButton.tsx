"use client";

import { motion } from "framer-motion";
import { LuFastForward } from "react-icons/lu";

export default function SkipIntroButton({ onSkip, learned }: { onSkip: () => void; learned: boolean }) {
  return (
    <motion.button
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      onClick={onSkip}
      className="absolute bottom-32 right-4 z-10 flex h-12 items-center gap-2 rounded-md bg-cream/95 px-5 text-sm font-bold text-ink shadow-2xl transition-colors hover:bg-white sm:right-6"
      title={learned ? "Jumps to where you skipped to last time (s)" : "Skip ahead 85 seconds (s)"}
    >
      <LuFastForward className="size-5" /> Skip intro
    </motion.button>
  );
}
