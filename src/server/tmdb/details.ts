import { readJson, saveJson } from "@/server/catalog/persist";
import type { TmdbDetails, TmdbEpisode, TmdbPerson, TmdbPersonSummary } from "@/types/catalog";
import { GENRES, IMG, tmdbEnabled, tmdbGet } from "./tmdb";

/**
 * Extra TMDB data fetched on demand for detail pages: cast, crew, trailer,
 * stills, episode guides and people. Cached on disk; refreshed after a week.
 */
const WEEK = 7 * 86_400_000;

function diskCache<T>(file: string) {
  const g = globalThis as unknown as Record<string, { map: Map<string, { at: number; v: T }>; loaded: Promise<void> | null; timer: NodeJS.Timeout | null }>;
  const key = `__tmdbcache_${file}`;
  const st = (g[key] ??= { map: new Map(), loaded: null, timer: null });
  const load = () =>
    (st.loaded ??= readJson<Record<string, { at: number; v: T }>>(file).then((d) => {
      if (d) for (const [k, v] of Object.entries(d)) st.map.set(k, v);
    }));
  const save = () => {
    if (st.timer) return;
    st.timer = setTimeout(() => {
      st.timer = null;
      void saveJson(file, Object.fromEntries(st.map)).catch(() => {});
    }, 4000);
  };
  const inflight = new Map<string, Promise<T>>();
  return async (k: string, fetcher: () => Promise<T>, ttl = WEEK): Promise<T> => {
    await load();
    const hit = st.map.get(k);
    if (hit && Date.now() - hit.at < ttl) return hit.v;
    let p = inflight.get(k);
    if (!p) {
      p = fetcher()
        .then((v) => {
          st.map.set(k, { at: Date.now(), v });
          save();
          return v;
        })
        .catch((err) => {
          if (hit) return hit.v;
          throw err;
        })
        .finally(() => inflight.delete(k));
      inflight.set(k, p);
    }
    return p;
  };
}

const detailsCache = diskCache<TmdbDetails>("tmdb-details.json");
const seasonCache = diskCache<TmdbEpisode[]>("tmdb-seasons.json");
const personCache = diskCache<TmdbPerson>("tmdb-people.json");
const searchCache = diskCache<TmdbPersonSummary[]>("tmdb-people-search.json");
const trendingCache = diskCache<{ id: number; mediaType: "movie" | "tv"; title: string; year?: number }[]>("tmdb-trending.json");

const img = (size: string, path?: string | null) => (path ? `${IMG}/${size}${path}` : undefined);

interface Video {
  key: string;
  site: string;
  type: string;
  name: string;
  official?: boolean;
  iso_639_1?: string;
}

function pickTrailer(videos: Video[] = []) {
  const yt = videos.filter((v) => v.site === "YouTube");
  return (
    yt.find((v) => v.type === "Trailer" && v.official && v.iso_639_1 === "en") ??
    yt.find((v) => v.type === "Trailer") ??
    yt.find((v) => v.type === "Teaser") ??
    yt[0]
  );
}

export async function getDetails(mediaType: "movie" | "tv", id: number): Promise<TmdbDetails | null> {
  if (!tmdbEnabled()) return null;
  return detailsCache(`${mediaType}:${id}`, async () => {
    const d = await tmdbGet(`/${mediaType}/${id}`, {
      append_to_response: mediaType === "tv" ? "aggregate_credits,videos,images,content_ratings" : "credits,videos,images,release_dates",
      include_image_language: "en,null",
    });
    const credits = mediaType === "tv" ? d.aggregate_credits : d.credits;
    const cast = (credits?.cast ?? []).slice(0, 18).map((c: { id: number; name: string; character?: string; roles?: { character: string }[]; profile_path?: string }) => ({
      id: c.id,
      name: c.name,
      character: c.character ?? c.roles?.[0]?.character ?? "",
      photo: img("w185", c.profile_path),
    }));
    const crew =
      mediaType === "tv"
        ? (d.created_by ?? []).map((c: { id: number; name: string }) => ({ id: c.id, name: c.name, job: "Creator" }))
        : (credits?.crew ?? [])
            .filter((c: { job: string }) => c.job === "Director" || c.job === "Screenplay" || c.job === "Writer")
            .slice(0, 4)
            .map((c: { id: number; name: string; job: string }) => ({ id: c.id, name: c.name, job: c.job }));
    const trailer = pickTrailer(d.videos?.results);
    let certification: string | undefined;
    if (mediaType === "movie") {
      const us = d.release_dates?.results?.find((r: { iso_3166_1: string }) => r.iso_3166_1 === "US");
      certification = us?.release_dates?.find((x: { certification: string }) => x.certification)?.certification;
    } else {
      certification = d.content_ratings?.results?.find((r: { iso_3166_1: string }) => r.iso_3166_1 === "US")?.rating;
    }
    return {
      tmdbId: id,
      mediaType,
      title: d.title ?? d.name,
      tagline: d.tagline || undefined,
      overview: d.overview || undefined,
      runtime: d.runtime ?? d.episode_run_time?.[0] ?? undefined,
      genres: (d.genres ?? []).map((g: { id: number; name: string }) => GENRES[g.id] ?? g.name),
      rating: d.vote_average ? Math.round(d.vote_average * 10) / 10 : undefined,
      votes: d.vote_count,
      certification,
      status: d.status,
      cast,
      crew,
      trailer: trailer ? { key: trailer.key, name: trailer.name } : undefined,
      stills: (d.images?.backdrops ?? []).slice(0, 12).map((b: { file_path: string }) => img("w1280", b.file_path)!),
      logo: img("w500", (d.images?.logos ?? []).find((l: { iso_639_1: string }) => l.iso_639_1 === "en")?.file_path),
      seasons: mediaType === "tv" ? (d.seasons ?? []).map((s: { season_number: number; name: string; episode_count: number }) => ({ number: s.season_number, name: s.name, episodes: s.episode_count })) : undefined,
    };
  });
}

export async function getSeason(tvId: number, season: number): Promise<TmdbEpisode[]> {
  if (!tmdbEnabled()) return [];
  return seasonCache(`${tvId}:${season}`, async () => {
    const d = await tmdbGet(`/tv/${tvId}/season/${season}`, {});
    return (d.episodes ?? []).map((e: { episode_number: number; name: string; overview?: string; still_path?: string; air_date?: string; runtime?: number; vote_average?: number }) => ({
      season,
      episode: e.episode_number,
      name: e.name,
      overview: e.overview || undefined,
      still: img("w300", e.still_path),
      airDate: e.air_date || undefined,
      runtime: e.runtime || undefined,
    }));
  }, 2 * 86_400_000);
}

export async function getPerson(id: number): Promise<TmdbPerson | null> {
  if (!tmdbEnabled()) return null;
  return personCache(String(id), async () => {
    const d = await tmdbGet(`/person/${id}`, { append_to_response: "combined_credits" });
    type Credit = { id: number; media_type: "movie" | "tv"; title?: string; name?: string; release_date?: string; first_air_date?: string; poster_path?: string; character?: string; job?: string; popularity?: number; vote_count?: number };
    const all: Credit[] = [...(d.combined_credits?.cast ?? []), ...(d.combined_credits?.crew ?? [])];
    const seen = new Set<string>();
    const credits = all
      .filter((c) => (c.media_type === "movie" || c.media_type === "tv") && !seen.has(`${c.media_type}:${c.id}`) && seen.add(`${c.media_type}:${c.id}`))
      .sort((a, b) => (b.vote_count ?? 0) - (a.vote_count ?? 0))
      .slice(0, 80)
      .map((c) => ({
        tmdbId: c.id,
        mediaType: c.media_type,
        title: c.title ?? c.name ?? "",
        year: Number((c.release_date ?? c.first_air_date ?? "").slice(0, 4)) || undefined,
        poster: img("w342", c.poster_path),
        role: c.character || c.job || undefined,
      }));
    return {
      id,
      name: d.name,
      photo: img("h632", d.profile_path),
      biography: d.biography || undefined,
      knownFor: d.known_for_department,
      birthday: d.birthday || undefined,
      placeOfBirth: d.place_of_birth || undefined,
      credits,
    };
  });
}

export async function searchPeople(query: string): Promise<TmdbPersonSummary[]> {
  if (!tmdbEnabled() || query.trim().length < 3) return [];
  return searchCache(query.toLowerCase().trim(), async () => {
    const d = await tmdbGet("/search/person", { query, include_adult: "false" });
    return (d.results ?? [])
      .filter((p: { popularity?: number; profile_path?: string }) => (p.popularity ?? 0) > 1.5 && p.profile_path)
      .slice(0, 8)
      .map((p: { id: number; name: string; profile_path?: string; known_for_department?: string; known_for?: { title?: string; name?: string }[] }) => ({
        id: p.id,
        name: p.name,
        photo: img("w185", p.profile_path),
        knownFor: p.known_for_department,
        knownTitles: (p.known_for ?? []).slice(0, 3).map((k) => k.title ?? k.name ?? "").filter(Boolean),
      }));
  }, 3 * 86_400_000);
}

/** This week's worldwide trending titles (to match against the server). */
export async function getTrending() {
  if (!tmdbEnabled()) return [];
  return trendingCache("week", async () => {
    const pages = await Promise.all([1, 2, 3].map((page) => tmdbGet("/trending/all/week", { page: String(page) })));
    return pages
      .flatMap((p) => p.results ?? [])
      .filter((r: { media_type: string }) => r.media_type === "movie" || r.media_type === "tv")
      .map((r: { id: number; media_type: "movie" | "tv"; title?: string; name?: string; release_date?: string; first_air_date?: string }) => ({
        id: r.id,
        mediaType: r.media_type,
        title: r.title ?? r.name ?? "",
        year: Number((r.release_date ?? r.first_air_date ?? "").slice(0, 4)) || undefined,
      }));
  }, 6 * 3_600_000);
}
