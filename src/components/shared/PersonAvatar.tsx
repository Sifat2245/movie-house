import Image from "next/image";
import Link from "next/link";
import { cn } from "@/utils/cn";

/** A round headshot with name and role, linking to the person's page. */
export default function PersonAvatar({ id, name, photo, subtitle, className }: { id: number; name: string; photo?: string; subtitle?: string; className?: string }) {
  const initials = name.split(" ").map((w) => w[0]).slice(0, 2).join("");
  return (
    <Link href={`/person/${id}`} className={cn("group flex w-28 shrink-0 flex-col items-center text-center outline-none", className)}>
      <span className="relative size-24 overflow-hidden rounded-full bg-surface-2 ring-2 ring-white/10 transition-[box-shadow,transform] duration-300 group-hover:scale-105 group-hover:ring-gold group-focus-visible:ring-gold">
        {photo ? (
          <Image src={photo} alt={name} fill sizes="96px" unoptimized className="object-cover" />
        ) : (
          <span className="grid size-full place-items-center font-display text-2xl font-black text-cream/50">{initials}</span>
        )}
      </span>
      <span className="mt-2 line-clamp-2 text-sm font-semibold leading-tight group-hover:text-gold">{name}</span>
      {subtitle && <span className="mt-0.5 line-clamp-2 text-xs text-faint">{subtitle}</span>}
    </Link>
  );
}
