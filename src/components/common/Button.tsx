import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/utils/cn";

type Variant = "primary" | "glass" | "ghost" | "gold";

const styles: Record<Variant, string> = {
  primary: "bg-cream text-ink hover:bg-white",
  gold: "bg-gold text-ink hover:bg-[#ffc657]",
  glass: "bg-white/12 text-cream backdrop-blur-md hover:bg-white/20 ring-1 ring-inset ring-white/10",
  ghost: "text-cream/80 hover:text-cream hover:bg-white/8",
};

const base =
  "inline-flex items-center justify-center gap-2 rounded-md px-5 h-11 text-sm font-bold transition-[background-color,transform,color] active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold";

interface Common {
  variant?: Variant;
  icon?: ReactNode;
  className?: string;
  children?: ReactNode;
}

export function Button({ variant = "primary", icon, className, children, ...rest }: Common & ComponentProps<"button">) {
  return (
    <button className={cn(base, styles[variant], className)} {...rest}>
      {icon}
      {children}
    </button>
  );
}

export function LinkButton({
  variant = "primary",
  icon,
  className,
  children,
  ...rest
}: Common & ComponentProps<typeof Link>) {
  return (
    <Link className={cn(base, styles[variant], className)} {...rest}>
      {icon}
      {children}
    </Link>
  );
}
