"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LuMenu, LuSearch, LuX } from "react-icons/lu";
import Logo from "./Logo";
import SearchOverlay from "./SearchOverlay";
import NotificationBell from "./NotificationBell";
import { cn } from "@/utils/cn";

const LINKS = [
  { href: "/", label: "Home", match: (p: string, q: URLSearchParams) => p === "/" && !q.size },
  { href: "/new", label: "New & Hot", match: (p: string) => p === "/new" },
  { href: "/browse?kind=movie", label: "Movies", match: (p: string, q: URLSearchParams) => p === "/browse" && q.get("kind") === "movie" },
  { href: "/browse?kind=series", label: "Series", match: (p: string, q: URLSearchParams) => p === "/browse" && q.get("kind") === "series" },
  { href: "/browse", label: "Browse", match: (p: string, q: URLSearchParams) => p === "/browse" && !q.get("kind") },
  { href: "/my-list", label: "My List", match: (p: string) => p === "/my-list" },
];

function NavLinks({ onNavigate, vertical }: { onNavigate?: () => void; vertical?: boolean }) {
  const pathname = usePathname();
  const params = useSearchParams();
  return (
    <ul className={cn("flex gap-1", vertical ? "flex-col" : "items-center")}>
      {LINKS.map((l) => {
        const active = l.match(pathname, params);
        return (
          <li key={l.href}>
            <Link
              href={l.href}
              onClick={onNavigate}
              className={cn(
                "relative block rounded px-3 py-2 text-sm font-semibold transition-colors",
                active ? "text-cream" : "text-cream/60 hover:text-cream",
                vertical && "text-lg",
              )}
            >
              {l.label}
              {active && !vertical && (
                <motion.span layoutId="nav-underline" className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded bg-gold" />
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const typing = target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
      if ((e.key === "/" && !typing) || (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey))) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (pathname.startsWith("/watch")) return null;

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-40 transition-[background-color,backdrop-filter,box-shadow] duration-500",
          scrolled
            ? "bg-ink/85 shadow-[0_1px_0_rgb(255_255_255/0.06)] backdrop-blur-xl"
            : "bg-gradient-to-b from-ink/90 via-ink/40 to-transparent",
        )}
      >
        <nav className="flex h-16 items-center gap-6 px-4 sm:px-8 lg:px-14">
          <Logo />
          <div className="hidden md:block">
            <Suspense>
              <NavLinks />
            </Suspense>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={() => setSearchOpen(true)}
              className="flex h-9 items-center gap-2 rounded-full bg-white/8 pl-3 pr-2 text-sm text-cream/70 ring-1 ring-inset ring-white/10 transition-colors hover:bg-white/14 hover:text-cream"
              aria-label="Search"
            >
              <LuSearch className="size-4" />
              <span className="hidden sm:inline">Search titles</span>
              <kbd className="hidden rounded bg-white/10 px-1.5 py-0.5 font-sans text-[11px] text-cream/60 sm:inline">/</kbd>
            </button>
            <NotificationBell />
            <button
              className="grid size-9 place-items-center rounded-full text-cream/80 hover:bg-white/10 md:hidden"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Menu"
            >
              {menuOpen ? <LuX className="size-5" /> : <LuMenu className="size-5" />}
            </button>
          </div>
        </nav>
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-line bg-ink/95 px-4 backdrop-blur-xl md:hidden"
            >
              <div className="py-3">
                <Suspense>
                  <NavLinks vertical onNavigate={() => setMenuOpen(false)} />
                </Suspense>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
