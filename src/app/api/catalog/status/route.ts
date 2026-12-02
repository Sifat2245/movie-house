import { catalogStatus, getStore } from "@/server/catalog/store";

export async function GET() {
  // Kick off loading so the status reflects reality on a cold server.
  void getStore().catch(() => {});
  return Response.json(catalogStatus());
}
