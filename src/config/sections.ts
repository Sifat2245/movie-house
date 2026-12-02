import type { SectionConfig } from "@/types/catalog";

const S2 = "https://server2.ftpbd.net/FTP-2";
const S3 = "https://server3.ftpbd.net/FTP-3";
const S4 = "https://server4.ftpbd.net/FTP-4";
const S5 = "https://server5.ftpbd.net/FTP-5";

/**
 * Every video library on the ISP index server, and how deep its titles sit.
 * depth 2 = category / year-or-language bucket / title folder
 * depth 1 = category / title folder
 */
export const SECTIONS: SectionConfig[] = [
  {
    key: "english",
    label: "English Movies",
    kind: "movie",
    url: `${S2}/English%20Movies/`,
    depth: 2,
    description: "Hollywood and English-language films, by release year.",
    exclude: ["Dual-Audio", "English-Movies-4K", "IMDB-TOP-250", "Movie-Series-Collection"],
  },
  {
    key: "dual-audio",
    label: "Dual Audio",
    kind: "movie",
    url: `${S2}/English%20Movies/Dual-Audio/`,
    depth: 2,
    description: "English films with a second audio track.",
  },
  {
    key: "4k",
    label: "4K Ultra HD",
    kind: "movie",
    url: `${S2}/English%20Movies/English-Movies-4K/`,
    depth: 2,
    description: "2160p releases for big screens.",
  },
  {
    key: "imdb-top-250",
    label: "IMDb Top 250",
    kind: "movie",
    url: `${S2}/English%20Movies/IMDB-TOP-250/`,
    depth: 1,
    ranked: true,
    description: "The all-time greats, in rank order.",
  },
  {
    key: "collections",
    label: "Movie Collections",
    kind: "collection",
    url: `${S2}/English%20Movies/Movie-Series-Collection/`,
    depth: 1,
    description: "Whole franchises in one place, in watch order.",
  },
  {
    key: "hindi",
    label: "Hindi Movies",
    kind: "movie",
    url: `${S3}/Hindi%20Movies/`,
    depth: 2,
    description: "Bollywood, by release year.",
  },
  {
    key: "south-indian",
    label: "South Indian",
    kind: "movie",
    url: `${S3}/South%20Indian%20Movies/`,
    depth: 2,
    description: "Tamil, Telugu, Malayalam and Kannada films.",
  },
  {
    key: "bangla",
    label: "Bangla Movies",
    kind: "movie",
    url: `${S3}/Bangla%20Collection/BANGLA/Kolkata-Bangla-Movies/`,
    depth: 2,
    description: "Kolkata Bangla cinema.",
  },
  {
    key: "foreign",
    label: "World Cinema",
    kind: "movie",
    url: `${S3}/Foreign%20Language%20Movies/`,
    depth: 2,
    bucketIsLanguage: true,
    description: "Korean, French, Spanish, Japanese and more.",
  },
  {
    key: "animation",
    label: "Animation",
    kind: "movie",
    url: `${S5}/Animation%20Movies/`,
    depth: 2,
    description: "Animated features for every age.",
  },
  {
    key: "3d",
    label: "3D Movies",
    kind: "movie",
    url: `${S2}/3D%20Movies/`,
    depth: 2,
    description: "Side-by-side 3D releases.",
  },
  {
    key: "documentary",
    label: "Documentaries",
    kind: "movie",
    url: `${S5}/Documentary/`,
    depth: 1,
    description: "True stories, nature and history.",
  },
  {
    key: "tv",
    label: "English & Foreign TV",
    kind: "series",
    url: `${S4}/English-Foreign-TV-Series/`,
    depth: 1,
    description: "Drama, comedy, K-drama and everything binge-able.",
  },
  {
    key: "hindi-tv",
    label: "Hindi Series",
    kind: "series",
    url: `${S3}/Hindi%20TV%20Series/`,
    depth: 1,
    description: "Hindi web and TV series.",
  },
  {
    key: "bangla-web",
    label: "Bangla Web Series",
    kind: "series",
    url: `${S3}/Bangla%20Collection/BANGLA/Web-Series/`,
    depth: 1,
    description: "Bengali web series.",
  },
  {
    key: "anime",
    label: "Anime & Cartoons",
    kind: "series",
    url: `${S5}/Anime--Cartoon-TV-Series/`,
    depth: 1,
    description: "Anime and animated series.",
  },
];

export const SECTION_MAP = new Map(SECTIONS.map((s) => [s.key, s]));

/** Only these hosts are ever fetched by the server (guards the proxy routes). */
export const ALLOWED_HOST = /^server\d+\.ftpbd\.net$/;
