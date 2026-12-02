# Movie House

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

**Watching**
- Real screenshots taken from the video files with ffmpeg (no API key needed): frame-based
  posters, hero backdrops, episode thumbnails, a filmstrip gallery with lightbox, and a
  short frame "preview" when you hover a card. Cached in `data/frames/`.
- Plays straight from the FTP server when the browser can; otherwise the server converts
  on the fly (MKV/AVI, AC3/DTS audio, or a decode error) and seeking still works
- Audio track and version switching (4K / Dual Audio / other copies of the same title)
- Skip intro: learns where each show's intro ends after you skip it once; optional auto-skip
- Subtitles: server .srt files, or load your own from disk; timing offset and size controls
- Watch party: shared link (uses your LAN address), synced play/pause/seek, member list, chat
- Cast to TV (Chromecast, via the browser), picture-in-picture, resume, next-episode countdown
- Download a whole season or collection: copy links, links.txt for IDM/JDownloader, or aria2 command

**Finding things**
- New & Hot: everything uploaded in the last 30 days, laid out day by day
- Follow a series and get told about new episodes (bell in the navbar, optional desktop alerts)
- Top Picks for You and "Because you watched…", from this browser's history and My List
- Franchise-aware "More like this" (sequels, prequels, spin-offs)
- Themed shelves: Capes & Cowls, Things That Go Bump, Holiday Season, 90s Rewind, and more
- Typo-tolerant search ("intersteller" finds Interstellar) with "Showing results for…"
- Browse: 16 libraries, filter by language, decade, year, quality, audio, theme
- TV-remote mode: arrow keys move between cards, Enter opens, Backspace goes back

**Look and feel**
- Film-leader countdown on first open, "Now Showing" marquee with chasing bulbs,
  letterbox reveals, projector light in the hero, 3D tilt and sheen on cards,
  sprocket-hole filmstrips, a marquee ticker of new arrivals

**TMDB (enabled via `.env.local`)**: posters, logos, synopses, ratings, genres, cast and crew, actor pages, trailers, episode titles/stills, Trending This Week, Critically Acclaimed and Hidden Gems rows, and people in search. Without keys everything falls back to frames from the files.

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
