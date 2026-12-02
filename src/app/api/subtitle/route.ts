import type { NextRequest } from "next/server";
import { assertAllowedUrl } from "@/server/ftp/list-directory";
import { srtToVtt } from "@/utils/subtitles";

/**
 * Subtitles live on the FTP host; <track> needs them same-origin and in
 * WebVTT, so fetch, convert and pass them through.
 */
export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("url");
  if (!raw) return new Response("Missing url", { status: 400 });
  try {
    const url = assertAllowedUrl(raw);
    const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (!res.ok) return new Response("Subtitle not found", { status: 404 });
    const buf = new Uint8Array(await res.arrayBuffer());
    let text = new TextDecoder("utf-8").decode(buf);
    if (text.includes("�")) text = new TextDecoder("windows-1252").decode(buf);
    const vtt = /\.vtt$/i.test(url.pathname) ? text : srtToVtt(text);
    return new Response(vtt, {
      headers: { "Content-Type": "text/vtt; charset=utf-8", "Cache-Control": "public, max-age=86400" },
    });
  } catch {
    return new Response("Bad subtitle url", { status: 400 });
  }
}
