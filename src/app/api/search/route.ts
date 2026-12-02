import type { NextRequest } from "next/server";
import { search } from "@/server/catalog/queries";
import { jsonError } from "@/server/http";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") ?? "";
  try {
    return Response.json({ query: q, items: await search(q.slice(0, 100)) });
  } catch (err) {
    return jsonError(err);
  }
}
