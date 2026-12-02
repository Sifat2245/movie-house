import type { NextRequest } from "next/server";
import { primaryFile } from "@/server/catalog/detail";
import { clampWidth, getFrame, imageResponse } from "@/server/media/frames";

/** /api/frame/title/<id>?p=0.3&w=640 → a screenshot that represents the title */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sp = req.nextUrl.searchParams;
  try {
    const file = await primaryFile(id);
    if (!file) return imageResponse(null);
    return imageResponse(await getFrame(file.url, Number(sp.get("p") ?? 0.3), clampWidth(Number(sp.get("w") ?? 640))));
  } catch {
    return imageResponse(null);
  }
}
