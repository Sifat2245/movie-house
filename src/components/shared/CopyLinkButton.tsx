"use client";

import { useState } from "react";
import { LuCheck, LuCopy } from "react-icons/lu";
import { cn } from "@/utils/cn";

export default function CopyLinkButton({ url, compact }: { url: string; compact?: boolean }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copy this link", url);
    }
  };
  return (
    <button
      onClick={copy}
      title="Copy the direct stream link"
      className={cn(
        "inline-flex items-center gap-2 rounded-md text-sm font-bold text-cream/80 transition-colors hover:bg-white/8 hover:text-cream",
        compact ? "size-9 justify-center" : "h-12 px-4",
      )}
    >
      {copied ? <LuCheck className="size-5 text-gold" /> : <LuCopy className="size-5" />}
      {!compact && (copied ? "Copied" : "Copy link")}
    </button>
  );
}
