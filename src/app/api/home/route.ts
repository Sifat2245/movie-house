import { getHome } from "@/server/catalog/queries";
import { jsonError } from "@/server/http";

export async function GET() {
  try {
    return Response.json(await getHome());
  } catch (err) {
    return jsonError(err);
  }
}
