import type { NextRequest } from "next/server";
import { newArrivals } from "@/server/catalog/queries";
import { jsonError } from "@/server/http";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  try {
    const days = Math.min(Math.max(Number(sp.get("days") ?? 14), 1), 60);
    return Response.json(await newArrivals(days, sp.get("kind") || undefined));
  } catch (err) {
    return jsonError(err);
  }
}
