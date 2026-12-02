import { catalogStatus, refreshCatalog } from "@/server/catalog/store";
import { jsonError } from "@/server/http";

export async function POST() {
  try {
    await refreshCatalog();
    return Response.json(catalogStatus());
  } catch (err) {
    return jsonError(err);
  }
}
