import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

export default function Badge({ children, tone = "plain", className }: { children: ReactNode; tone?: "plain" | "gold" | "solid"; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-bold leading-none",
        tone === "plain" && "ring-1 ring-inset ring-white/25 text-cream/85",
        tone === "gold" && "bg-gold text-ink",
        tone === "solid" && "bg-white/12 text-cream",
        className,
      )}
    >
      {children}
    </span>
  );
}
