import type { NextRequest } from "next/server";
import { facets } from "@/server/catalog/queries";
import { jsonError } from "@/server/http";

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  try {
    return Response.json(await facets(p.get("section") || undefined, p.get("kind") || undefined));
  } catch (err) {
    return jsonError(err);
  }
}
