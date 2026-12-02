import { forYou } from "@/server/catalog/queries";
import { jsonError } from "@/server/http";

const ids = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, 60) : []);

/** POST { watched: string[], saved: string[] } → personal rows. History stays in the browser. */
export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as { watched?: unknown; saved?: unknown };
    return Response.json(await forYou(ids(body.watched), ids(body.saved)));
  } catch (err) {
    return jsonError(err);
  }
}
