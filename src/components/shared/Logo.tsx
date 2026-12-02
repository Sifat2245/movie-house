import Link from "next/link";
import { cn } from "@/utils/cn";

export default function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("group flex items-center gap-2", className)} aria-label="Movie House home">
      <span className="relative grid size-7 place-items-center rounded-full border-2 border-gold transition-transform duration-700 group-hover:rotate-180">
        <span className="absolute top-0.5 size-1.5 rounded-full bg-gold" />
        <span className="absolute bottom-0.5 size-1.5 rounded-full bg-gold" />
        <span className="absolute left-0.5 size-1.5 rounded-full bg-gold" />
        <span className="absolute right-0.5 size-1.5 rounded-full bg-gold" />
      </span>
      <span className="font-display text-2xl font-black uppercase leading-none tracking-wide">
        Movie<span className="text-gold">House</span>
      </span>
    </Link>
  );
}
