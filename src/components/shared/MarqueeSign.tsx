import { cn } from "@/utils/cn";

/** A cinema-marquee label framed by chasing bulbs. */
export default function MarqueeSign({ children, className, bulbs = 14 }: { children: React.ReactNode; className?: string; bulbs?: number }) {
  const row = (side: "top" | "bottom") => (
    <div className={cn("absolute inset-x-1.5 flex justify-between", side === "top" ? "-top-[3px]" : "-bottom-[3px]")}>
      {Array.from({ length: bulbs }).map((_, i) => (
        <span key={i} className="bulb size-1.5 rounded-full" style={{ animationDelay: `${((i + (side === "bottom" ? 1 : 0)) % 3) * 0.35}s` }} />
      ))}
    </div>
  );
  return (
    <span className={cn("relative inline-flex items-center rounded-sm border border-gold/50 bg-black/40 px-4 py-1.5 backdrop-blur-sm", className)}>
      {row("top")}
      <span className="font-display text-sm font-black uppercase tracking-[0.3em] text-gold">{children}</span>
      {row("bottom")}
    </span>
  );
}
