"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

/**
 * TV-remote / keyboard navigation: arrow keys move focus to the nearest
 * card or button in that direction, Enter opens it, Backspace goes back.
 * The player handles its own keys, so this is off on /watch.
 */
type Dir = "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight";
const FOCUSABLE = 'a[href], button:not([disabled]), select, [tabindex]:not([tabindex="-1"])';

function visible(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  if (r.width < 4 || r.height < 4) return false;
  const style = getComputedStyle(el);
  return style.visibility !== "hidden" && style.display !== "none" && el.closest("[inert],[aria-hidden='true']") === null;
}

function pick(from: DOMRect, dir: Dir, candidates: HTMLElement[]) {
  const cx = from.left + from.width / 2;
  const cy = from.top + from.height / 2;
  let best: HTMLElement | null = null;
  let bestScore = Infinity;
  for (const el of candidates) {
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const dx = x - cx;
    const dy = y - cy;
    const along = dir === "ArrowRight" ? dx : dir === "ArrowLeft" ? -dx : dir === "ArrowDown" ? dy : -dy;
    const across = dir === "ArrowRight" || dir === "ArrowLeft" ? Math.abs(dy) : Math.abs(dx);
    if (along <= 4) continue;
    // Stay in the same row/column when possible.
    const score = along + across * (dir === "ArrowUp" || dir === "ArrowDown" ? 0.6 : 2.5);
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }
  return best;
}

export default function SpatialNavProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (pathname.startsWith("/watch")) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const target = e.target as HTMLElement;
      const typing = target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
      if (e.key === "Backspace" && !typing) {
        e.preventDefault();
        router.back();
        return;
      }
      if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key) || typing) return;
      // Leave arrows alone inside open dialogs/menus that manage their own keys.
      if (target.closest("[role='dialog'],[role='listbox'],[role='slider']")) return;

      const scope = document.querySelector<HTMLElement>("[data-nav-scope]:not([hidden])") ?? document.body;
      const all = [...scope.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.tabIndex >= 0 && visible(el));
      const current = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;

      let next: HTMLElement | null;
      if (!current) {
        // First press: start on the first card on screen.
        next =
          all.find((el) => el.closest("main") && el.matches("a[href^='/title/'], a[href^='/watch/']") && el.getBoundingClientRect().top >= 0) ??
          all[0] ??
          null;
      } else {
        next = pick(current.getBoundingClientRect(), e.key as Dir, all.filter((el) => el !== current));
      }
      if (!next) return;
      e.preventDefault();
      document.documentElement.dataset.input = "remote";
      next.focus({ preventScroll: true });
      next.scrollIntoView({ block: "center", inline: "nearest", behavior: "smooth" });
    };
    const onPointer = () => delete document.documentElement.dataset.input;
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointermove", onPointer, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointermove", onPointer);
    };
  }, [pathname, router]);

  return children;
}
