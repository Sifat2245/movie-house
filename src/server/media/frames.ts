import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { DATA_DIR } from "@/server/catalog/persist";
import { assertAllowedUrl } from "@/server/ftp/list-directory";
import { createLimiter, FFMPEG, HTTP_INPUT, runToBuffer } from "./ffmpeg";
import { probe } from "./probe";

/**
 * Real screenshots straight from the video files. ffmpeg seeks with HTTP
 * range requests, so a frame costs well under a second and a few MB of
 * transfer, never the whole file. Frames are cached on disk forever.
 */
const FRAME_DIR = path.join(DATA_DIR, "frames");
const limit = createLimiter(Number(process.env.FRAME_CONCURRENCY ?? 5));
const g = globalThis as unknown as { __frames?: Map<string, Promise<Buffer | null>> };
const inflight = (g.__frames ??= new Map());

export const FRAME_WIDTHS = [320, 640, 1280] as const;
export const clampWidth = (w: number) => FRAME_WIDTHS.find((x) => x >= w) ?? 1280;

async function grab(url: string, seconds: number, width: number): Promise<Buffer> {
  return limit(() =>
    runToBuffer(
      FFMPEG,
      [
        "-hide_banner", "-loglevel", "error",
        ...HTTP_INPUT,
        "-ss", seconds.toFixed(1),
        "-i", url,
        "-frames:v", "1",
        // Pick the most representative of the next ~12 frames (avoids black/blurred ones).
        "-vf", `thumbnail=12,scale=${width}:-2:flags=lanczos,format=yuvj420p`,
        "-q:v", width > 640 ? "3" : "5",
        "-f", "image2", "-c:v", "mjpeg", "pipe:1",
      ],
      40_000,
    ),
  );
}

/** A frame at `fraction` (0–1) of the way through the file. */
export async function getFrame(url: string, fraction: number, width: number): Promise<Buffer | null> {
  assertAllowedUrl(url);
  const p = Math.min(Math.max(fraction, 0.02), 0.95);
  const key = createHash("sha1").update(`${url}|${p.toFixed(3)}|${width}`).digest("hex");
  const file = path.join(FRAME_DIR, key.slice(0, 2), `${key}.jpg`);

  try {
    return await readFile(file);
  } catch {
    /* not cached yet */
  }

  let job = inflight.get(key);
  if (!job) {
    job = (async () => {
      try {
        const info = await probe(url);
        if (!info.video || !info.duration) return null;
        const img = await grab(url, info.duration * p, width);
        if (!img.length) return null;
        await mkdir(path.dirname(file), { recursive: true });
        await writeFile(file, img);
        return img;
      } catch (err) {
        console.warn("[frames]", (err as Error).message);
        return null;
      } finally {
        inflight.delete(key);
      }
    })();
    inflight.set(key, job);
  }
  return job;
}

// 1×1 transparent GIF: "no frame" without a console-spamming 404.
const EMPTY_GIF = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");

export function imageResponse(img: Buffer | null) {
  if (!img) {
    return new Response(new Uint8Array(EMPTY_GIF), {
      headers: { "Content-Type": "image/gif", "Cache-Control": "public, max-age=600", "X-No-Frame": "1" },
    });
  }
  return new Response(new Uint8Array(img), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
