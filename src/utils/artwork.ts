/** Deterministic colors for titles that have no TMDB artwork. */
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const PALETTES: [number, number][] = [
  [8, 28], [18, 36], [32, 8], [200, 220], [168, 190], [350, 12],
  [140, 170], [220, 260], [280, 320], [40, 10], [190, 160], [0, 330],
];

export function artworkFor(seed: string) {
  const h = hash(seed);
  const [a, b] = PALETTES[h % PALETTES.length];
  const angle = 140 + (h % 80);
  return {
    background: `linear-gradient(${angle}deg, hsl(${a} 55% 22%) 0%, hsl(${b} 60% 9%) 70%, hsl(${b} 50% 5%) 100%)`,
    glow: `radial-gradient(120% 80% at ${20 + (h % 60)}% 0%, hsl(${a} 80% 55% / 0.35), transparent 60%)`,
    accent: `hsl(${a} 85% 70%)`,
  };
}
