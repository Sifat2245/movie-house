import type { NextRequest } from "next/server";
import { probe } from "@/server/media/probe";
import { jsonError } from "@/server/http";

export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get("url");
  if (!url) return Response.json({ error: "Missing url" }, { status: 400 });
  try {
    return Response.json(await probe(url));
  } catch (err) {
    return jsonError(err);
  }
}
