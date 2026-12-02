import type { getStore } from "./store";

type Store = Awaited<ReturnType<typeof getStore>>;

/** Optimal string alignment distance with an early exit above `max`. */
function distance(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const prev2 = new Array(b.length + 1).fill(0);
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur[j] = v;
      rowMin = Math.min(rowMin, v);
    }
    if (rowMin > max) return max + 1;
    prev2.splice(0, prev2.length, ...prev);
    prev = cur;
  }
  return prev[b.length];
}

/**
 * Fix typos word by word against the catalog's own vocabulary:
 * "intersteller" → "interstellar", "avangers" → "avengers".
 * Returns null when nothing needed fixing.
 */
export function correctQuery(store: Store, query: string): string | null {
  const words = query.split(" ").filter(Boolean);
  let changed = false;
  const fixed = words.map((w) => {
    if (w.length < 4 || store.tokens.has(w) || /^\d+$/.test(w)) return w;
    const max = w.length >= 8 ? 2 : 1;
    let best: string | null = null;
    let bestScore = Infinity;
    for (const [token, list] of store.tokens) {
      if (Math.abs(token.length - w.length) > max || token[0] !== w[0] && token[1] !== w[1]) continue;
      const d = distance(w, token, max);
      if (d > max) continue;
      // Prefer closer words, then more common ones.
      const score = d * 1000 - Math.min(list.length, 999);
      if (score < bestScore) {
        bestScore = score;
        best = token;
      }
    }
    if (best) {
      changed = true;
      return best;
    }
    return w;
  });
  return changed ? fixed.join(" ") : null;
}
