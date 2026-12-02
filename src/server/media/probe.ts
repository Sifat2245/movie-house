import type { ProbeInfo } from "@/types/catalog";
import { readJson, saveJson } from "@/server/catalog/persist";
import { assertAllowedUrl } from "@/server/ftp/list-directory";
import { createLimiter, FFPROBE, runToBuffer } from "./ffmpeg";

const CACHE_FILE = "probe-cache-v2.json";
const limit = createLimiter(4);

interface ProbeState {
  cache: Map<string, ProbeInfo>;
  loaded: Promise<void> | null;
  inflight: Map<string, Promise<ProbeInfo>>;
  saveTimer: NodeJS.Timeout | null;
}
const g = globalThis as unknown as { __probe2?: ProbeState };
const state: ProbeState = (g.__probe2 ??= { cache: new Map(), loaded: null, inflight: new Map(), saveTimer: null });

const ensureLoaded = () =>
  (state.loaded ??= readJson<Record<string, ProbeInfo>>(CACHE_FILE).then((data) => {
    if (data) for (const [k, v] of Object.entries(data)) state.cache.set(k, v);
  }));

function scheduleSave() {
  if (state.saveTimer) return;
  state.saveTimer = setTimeout(() => {
    state.saveTimer = null;
    void saveJson(CACHE_FILE, Object.fromEntries(state.cache)).catch(() => {});
  }, 5000);
}

interface RawStream {
  index: number;
  codec_type: string;
  codec_name?: string;
  profile?: string;
  pix_fmt?: string;
  width?: number;
  height?: number;
  channels?: number;
  tags?: { language?: string; title?: string };
  disposition?: { default?: number };
}

const LANGS: Record<string, string> = {
  eng: "English", hin: "Hindi", ben: "Bangla", bn: "Bangla", tam: "Tamil", tel: "Telugu",
  mal: "Malayalam", kan: "Kannada", kor: "Korean", jpn: "Japanese", chi: "Chinese", zho: "Chinese",
  spa: "Spanish", fre: "French", fra: "French", ger: "German", deu: "German", ita: "Italian",
  ara: "Arabic", tur: "Turkish", rus: "Russian", por: "Portuguese", urd: "Urdu", tha: "Thai",
};
const langName = (code?: string) => (code && code !== "und" ? LANGS[code] ?? code.toUpperCase() : undefined);

/**
 * Should the browser try this file directly? Containers and audio are the
 * real blockers: Chrome won't open MKV/AVI reliably, and it plays AC3/DTS
 * video silently without raising any error.
 */
function browserSafe(container: string, v?: RawStream, a?: RawStream) {
  const okContainer = /mp4|mov|m4v|webm/i.test(container);
  // Chrome/Edge decode 10-bit H.264 and often HEVC; if a browser can't, the
  // player falls back to server conversion on the first decode error.
  const okVideo = !v || ["h264", "hevc", "vp9", "vp8", "av1"].includes(v.codec_name ?? "");
  const okAudio = !a || ["aac", "mp3", "opus", "vorbis", "flac"].includes(a.codec_name ?? "");
  return okContainer && okVideo && okAudio;
}

async function runProbe(url: string): Promise<ProbeInfo> {
  assertAllowedUrl(url);
  const buf = await limit(() =>
    runToBuffer(FFPROBE, ["-v", "error", "-rw_timeout", "15000000", "-show_format", "-show_streams", "-of", "json", url], 25_000),
  );
  const json = JSON.parse(buf.toString()) as { streams: RawStream[]; format: { duration?: string; format_name?: string } };
  const video = json.streams.find((s) => s.codec_type === "video" && s.codec_name !== "mjpeg" && s.codec_name !== "png");
  const audios = json.streams.filter((s) => s.codec_type === "audio");
  const subs = json.streams.filter((s) => s.codec_type === "subtitle");

  return {
    duration: Number(json.format.duration) || 0,
    container: json.format.format_name ?? "",
    video: video
      ? { codec: video.codec_name ?? "", profile: video.profile, width: video.width ?? 0, height: video.height ?? 0, pixFmt: video.pix_fmt }
      : undefined,
    audio: audios.map((s, i) => ({
      index: i,
      codec: s.codec_name ?? "",
      channels: s.channels ?? 2,
      language: langName(s.tags?.language),
      title: s.tags?.title,
    })),
    subtitles: subs.map((s, i) => ({ index: i, codec: s.codec_name ?? "", language: langName(s.tags?.language), title: s.tags?.title })),
    browserSafe: browserSafe(json.format.format_name ?? "", video, audios[0]),
  };
}

export async function probe(url: string): Promise<ProbeInfo> {
  await ensureLoaded();
  const hit = state.cache.get(url);
  if (hit) return hit;
  let p = state.inflight.get(url);
  if (!p) {
    p = runProbe(url)
      .then((info) => {
        state.cache.set(url, info);
        scheduleSave();
        return info;
      })
      .finally(() => state.inflight.delete(url));
    state.inflight.set(url, p);
  }
  return p;
}
