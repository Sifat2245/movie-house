# ReelHouse

A Netflix-style front end for the FTPBD (BDIX) media server. It crawls the
h5ai directory listings on `server2…server5.ftpbd.net`, turns ~33,000 folders
into a searchable catalog of movies, series and collections, and streams the
files straight from the ISP server in a custom player.

> The FTP server is only reachable from inside the ISP's network, so run this
> app on a machine connected through that ISP.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

On first start the server crawls the FTP index (about 10 seconds) and saves
it to `data/catalog.json`. It re-crawls in the background every 30 minutes
(`CATALOG_TTL_MINUTES`). To rebuild by hand: `npm run scrape`.

### Posters and synopses (optional)

Without a key every title gets a generated poster in its own colors. For real
artwork, ratings, synopses and the genre filter, copy `.env.example` to
`.env.local` and set a free TMDB key:

```bash
TMDB_API_KEY=your_v3_key
```

Artwork is fetched in the background (newest titles first) and cached in
`data/tmdb-cache.json`.

## Features

- Home: rotating hero, Continue Watching, Recently Added, New releases,
  IMDb Top 250 (ranked), per-language rows, category tiles
- Browse: 16 libraries, filter by language, decade, year, genre, quality,
  dual audio; sort by release, recently added, rating, A–Z; infinite scroll
- Instant search (`/` or `Ctrl+K` anywhere), with year matching ("dune 2021")
- Title pages: seasons and episodes, collections in watch order, other
  versions (4K, Dual Audio), "More like this"
- Player: resume where you left off, next-episode countdown, episode drawer,
  subtitles (SRT converted on the fly), speed, keyboard shortcuts
  (space/k, j/l, arrows, f, m, c, n)
- Files the browser can't decode (MKV, HEVC): one click to open in VLC via
  an `.m3u` playlist, download, or copy the direct link
- My List and watch history, stored in the browser

## Structure

Each route keeps its own `page.tsx` and a `components/` folder; shared code
sits beside `app/`, like the whistleworks frontend.

```
src/
├─ app/
│  ├─ (home)/page.tsx + components/      Home
│  ├─ browse/page.tsx + components/      Browse + filters
│  ├─ search/page.tsx + components/
│  ├─ title/[id]/page.tsx + components/  Detail, episodes
│  ├─ watch/[id]/page.tsx + components/  Video player
│  ├─ my-list/page.tsx + components/
│  └─ api/                               Route handlers (home, titles, search,
│                                        facets, title, subtitle, playlist, catalog)
├─ components/
│  ├─ shared/      Navbar, SearchOverlay, Poster, TitleCard, ContentRow, TitleGrid…
│  └─ common/      Button, Badge, Skeletons, EmptyState
├─ services/       catalog.service.ts (axios calls to /api)
├─ hooks/          useMyList, useWatchHistory, useDebounce, api/useCatalog (React Query)
├─ providers/      QueryProvider
├─ server/         Server-only: ftp/ (h5ai crawler), catalog/ (store, queries,
│                  detail), tmdb/
├─ config/         sections.ts (which FTP folders to index, and how deep)
├─ types/
└─ utils/          parse-name (folder name → title/year/quality), format, artwork
```

To add or remove a library, edit `src/config/sections.ts`.
