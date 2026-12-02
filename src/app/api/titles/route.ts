import type { NextRequest } from "next/server";
import { browse } from "@/server/catalog/queries";
import { jsonError } from "@/server/http";

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const get = (k: string) => p.get(k) || undefined;
  try {
    return Response.json(
      await browse({
        section: get("section"),
        kind: get("kind"),
        year: get("year"),
        decade: get("decade"),
        genre: get("genre"),
        quality: get("quality"),
        bucket: get("bucket"),
        tag: get("tag"),
        theme: get("theme"),
        sort: get("sort"),
        page: Number(get("page") ?? 1),
        limit: Number(get("limit") ?? 40),
      }),
    );
  } catch (err) {
    return jsonError(err);
  }
}
