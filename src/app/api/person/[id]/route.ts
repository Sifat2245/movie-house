import { personPage } from "@/server/catalog/tmdb-index";
import { jsonError } from "@/server/http";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) return Response.json({ error: "Bad id" }, { status: 400 });
  try {
    const page = await personPage(n);
    if (!page) return Response.json({ error: "Person not found" }, { status: 404 });
    return Response.json(page);
  } catch (err) {
    return jsonError(err);
  }
}
