import type { NextRequest } from "next/server";
import { search } from "@/server/catalog/queries";
import { searchPeople } from "@/server/tmdb/details";
import { jsonError } from "@/server/http";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") ?? "";
  try {
    const query = q.slice(0, 100);
    const [result, people] = await Promise.all([search(query), searchPeople(query).catch(() => [])]);
    return Response.json({ query: q, ...result, people });
  } catch (err) {
    return jsonError(err);
  }
}
