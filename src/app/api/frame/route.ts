import type { NextRequest } from "next/server";
import { clampWidth, getFrame, imageResponse } from "@/server/media/frames";

/** /api/frame?url=<video>&p=0.3&w=640 → JPEG screenshot */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const url = sp.get("url");
  if (!url) return new Response("Missing url", { status: 400 });
  try {
    return imageResponse(await getFrame(url, Number(sp.get("p") ?? 0.3), clampWidth(Number(sp.get("w") ?? 640))));
  } catch {
    return new Response("Bad url", { status: 400 });
  }
}
