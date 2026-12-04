import { catalogStatus, refreshCatalog } from "@/server/catalog/store";
import { isPublicRequest, jsonError } from "@/server/http";

/** Re-crawl the FTP index now. Only from this machine or the LAN, never from the internet. */
export async function POST(req: Request) {
  if (isPublicRequest(req)) return Response.json({ error: "Not allowed" }, { status: 403 });
  try {
    await refreshCatalog();
    return Response.json(catalogStatus());
  } catch (err) {
    return jsonError(err);
  }
}
