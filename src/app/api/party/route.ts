import { createRoom, lanAddresses } from "@/server/party/rooms";

/** POST { titleId, fileKey, position, memberId } → { code, lanOrigins } */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const titleId = typeof body.titleId === "string" ? body.titleId : "";
  const fileKey = typeof body.fileKey === "string" ? body.fileKey : "";
  if (!titleId || !fileKey) return Response.json({ error: "titleId and fileKey are required" }, { status: 400 });
  const code = createRoom(titleId, fileKey, Number(body.position) || 0, String(body.memberId ?? ""));
  const port = new URL(req.url).port || "3000";
  return Response.json({ code, lanOrigins: lanAddresses().map((ip) => `http://${ip}:${port}`) });
}

export async function GET(req: Request) {
  const port = new URL(req.url).port || "3000";
  return Response.json({ lanOrigins: lanAddresses().map((ip) => `http://${ip}:${port}`) });
}
