import type { Title } from "@/types/catalog";

/**
 * Curated shelves built from what we can read off the server alone
 * (names, years, sections, languages). TMDB genres can join these later.
 */
export interface ThemeConfig {
  key: string;
  label: string;
  description: string;
  match: (t: Title & { search: string }) => boolean;
  sort?: "year" | "recent" | "name";
}

const has = (re: RegExp) => (t: { search: string }) => re.test(t.search);

export const THEMES: ThemeConfig[] = [
  {
    key: "superheroes",
    label: "Capes & Cowls",
    description: "Superheroes, villains and the universes they live in.",
    match: (t) =>
      t.kind !== "series" &&
      has(/\b(avengers|spider ?man|batman|superman|iron man|thor|captain (america|marvel)|x men|wolverine|deadpool|justice league|wonder woman|aquaman|black panther|guardians of the galaxy|ant man|doctor strange|venom|shazam|the flash|hulk|fantastic four|eternals|black widow|the suicide squad|joker|thunderbolts)\b/)(t),
    sort: "year",
  },
  {
    key: "holidays",
    label: "Holiday Season",
    description: "Christmas, snow days and family gatherings.",
    match: has(/\b(christmas|xmas|santa|holiday|noel|grinch|elf|new year|nutcracker|snowman|mistletoe)\b/),
    sort: "year",
  },
  {
    key: "monsters",
    label: "Things That Go Bump",
    description: "Zombies, vampires, ghosts, sharks and giant beasts.",
    match: has(/\b(zombies?|vampires?|werewolf|ghosts?|haunt\w*|demons?|exorcis\w*|godzilla|kong|shark|monsters?|evil dead|conjuring|annabelle|insidious|paranormal|possession|the nun|alien|predator|dracula|frankenstein|witch\w*)\b/),
    sort: "year",
  },
  {
    key: "heists",
    label: "Heists & Cons",
    description: "Elaborate plans, inside men and one last job.",
    match: has(/\b(heist|robbery|thieves|thief|ocean s|money heist|italian job|bank job|now you see me|baby driver|inside man|the town|catch me|steal|stolen)\b/),
    sort: "year",
  },
  {
    key: "sequels",
    label: "Part Two (and Three)",
    description: "Sequels, returns and the next chapter.",
    match: (t) => t.kind === "movie" && /\b(2|3|4|5|ii|iii|iv|part \w+|chapter \w+|returns|reloaded|resurrection|rises|revenge)$/.test(t.search),
    sort: "year",
  },
  {
    key: "classics",
    label: "Golden Age Classics",
    description: "Films from before 1980, still worth the watch.",
    match: (t) => t.kind === "movie" && Boolean(t.year && t.year < 1980),
    sort: "year",
  },
  {
    key: "nineties",
    label: "90s Rewind",
    description: "VHS-era favourites from 1990 to 1999.",
    match: (t) => t.kind === "movie" && Boolean(t.year && t.year >= 1990 && t.year <= 1999),
    sort: "year",
  },
  {
    key: "k-wave",
    label: "The Korean Wave",
    description: "Korean films and K-dramas.",
    match: (t) => /korean/i.test(t.bucket ?? "") || /\bk ?drama\b/.test(t.search),
    sort: "recent",
  },
  {
    key: "bollywood-2000s",
    label: "Bollywood Throwback",
    description: "Hindi hits from 2000 to 2012.",
    match: (t) => t.section === "hindi" && Boolean(t.year && t.year >= 2000 && t.year <= 2012),
    sort: "year",
  },
  {
    key: "anime-films",
    label: "Anime on the Big Screen",
    description: "Feature-length anime: Ghibli, Shinkai, Conan and more.",
    match: (t) =>
      t.section === "animation" &&
      /\b(ghibli|totoro|spirited|howl|ponyo|naruto|one piece|dragon ball|conan|pokemon|your name|weathering|suzume|akira|evangelion|demon slayer|jujutsu|my hero|boruto|bleach|ghost in the shell|perfect blue|millennium actress|paprika|tokyo|cowboy bebop|mononoke|kiki|wolf children|a silent voice)\b/.test(t.search),
    sort: "year",
  },
];

export const THEME_MAP = new Map(THEMES.map((t) => [t.key, t]));
