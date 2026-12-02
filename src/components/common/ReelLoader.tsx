import { cn } from "@/utils/cn";

/** A spinning film reel, used wherever we wait on the server. */
export default function ReelLoader({ className, label }: { className?: string; label?: string }) {
  return (
    <div className={cn("flex flex-col items-center gap-3", className)} role="status" aria-label={label ?? "Loading"}>
      <svg viewBox="0 0 64 64" className="size-14 animate-[spin_1.6s_linear_infinite] text-cream/80">
        <circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" strokeWidth="3" />
        <circle cx="32" cy="32" r="4" fill="currentColor" />
        {[0, 72, 144, 216, 288].map((a) => (
          <circle
            key={a}
            cx={32 + 15 * Math.cos((a * Math.PI) / 180)}
            cy={32 + 15 * Math.sin((a * Math.PI) / 180)}
            r="7"
            fill="none"
            stroke="var(--color-gold)"
            strokeWidth="3"
          />
        ))}
      </svg>
      {label && <p className="text-sm text-cream/60">{label}</p>}
    </div>
  );
}
