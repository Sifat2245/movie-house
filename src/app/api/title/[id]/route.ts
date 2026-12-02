import { getTitleDetail } from "@/server/catalog/detail";
import { jsonError } from "@/server/http";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const detail = await getTitleDetail(id);
    if (!detail) return Response.json({ error: "Title not found" }, { status: 404 });
    return Response.json(detail);
  } catch (err) {
    return jsonError(err);
  }
}
