import { titleExtras } from "@/server/catalog/tmdb-index";
import { jsonError } from "@/server/http";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    return Response.json(await titleExtras(id));
  } catch (err) {
    return jsonError(err);
  }
}
