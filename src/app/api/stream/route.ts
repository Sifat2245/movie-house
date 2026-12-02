import { spawn } from "node:child_process";
import type { NextRequest } from "next/server";
import { assertAllowedUrl } from "@/server/ftp/list-directory";
import { FFMPEG, HTTP_INPUT } from "@/server/media/ffmpeg";
import { probe } from "@/server/media/probe";

const MAX_STREAMS = Number(process.env.MAX_TRANSCODES ?? 3);
const g = globalThis as unknown as { __streams?: Set<() => void> };
const active = (g.__streams ??= new Set());

/**
 * Live conversion for files the browser can't decode (10-bit/HEVC video,
 * AC3/DTS audio, MKV) or to pick a non-default audio track.
 * Output is fragmented MP4 starting at ?t=<seconds>; the player re-requests
 * with a new t to seek. Video is copied when it's already browser-safe H.264.
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const raw = sp.get("url");
  if (!raw) return new Response("Missing url", { status: 400 });

  let url: string;
  try {
    url = assertAllowedUrl(raw).toString();
  } catch {
    return new Response("Bad url", { status: 400 });
  }

  const start = Math.max(0, Number(sp.get("t") ?? 0) || 0);
  const audio = Math.max(0, Number(sp.get("a") ?? 0) || 0);
  const info = await probe(url).catch(() => null);

  // ?enc=1 means the browser already failed to decode the video: re-encode it.
  const forceEncode = sp.get("enc") === "1";
  const v = info?.video;
  const copyVideo = !forceEncode && v?.codec === "h264";
  const videoArgs = copyVideo
    ? ["-c:v", "copy"]
    : [
        "-c:v", "libx264", "-preset", "veryfast", "-tune", "film", "-crf", "21",
        "-pix_fmt", "yuv420p", "-vf", "scale='min(1920,iw)':-2",
        "-g", "48", "-sc_threshold", "0",
      ];

  // Keep the box responsive: drop the oldest conversion when too many run.
  if (active.size >= MAX_STREAMS) active.values().next().value?.();

  const child = spawn(
    FFMPEG,
    [
      "-hide_banner", "-loglevel", "error",
      ...HTTP_INPUT,
      "-ss", start.toFixed(2),
      "-i", url,
      "-map", "0:v:0?", "-map", `0:a:${audio}?`,
      ...videoArgs,
      "-c:a", "aac", "-ac", "2", "-b:a", "192k",
      "-movflags", "frag_keyframe+empty_moov+default_base_moof",
      "-f", "mp4", "pipe:1",
    ],
    { stdio: ["ignore", "pipe", "ignore"] },
  );

  const kill = () => {
    active.delete(kill);
    if (child.exitCode === null) child.kill("SIGKILL");
  };
  active.add(kill);
  req.signal.addEventListener("abort", kill);
  child.on("close", () => active.delete(kill));

  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      child.stdout.on("data", (chunk: Buffer) => {
        try {
          controller.enqueue(new Uint8Array(chunk));
        } catch {
          kill();
        }
      });
      child.stdout.on("end", () => {
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      });
      child.on("error", (err) => controller.error(err));
    },
    cancel: kill,
  });

  return new Response(body, {
    headers: {
      "Content-Type": "video/mp4",
      "Cache-Control": "no-store",
      "X-Transcode": copyVideo ? "remux" : "transcode",
    },
  });
}
