import { getRoom, postMessage, updateState } from "@/server/party/rooms";

/** POST { type: "state", memberId, fileKey, playing, position } | { type: "chat", memberId, name, text } */
export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!getRoom(code)) return Response.json({ error: "Party not found" }, { status: 404 });
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const memberId = String(b.memberId ?? "");
  if (b.type === "state" && typeof b.fileKey === "string") {
    updateState(code, { fileKey: b.fileKey, playing: Boolean(b.playing), position: Math.max(0, Number(b.position) || 0), by: memberId });
  } else if (b.type === "chat" && typeof b.text === "string" && b.text.trim()) {
    postMessage(code, memberId, String(b.name ?? "Guest"), b.text.trim());
  } else {
    return Response.json({ error: "Bad event" }, { status: 400 });
  }
  return Response.json({ ok: true });
}
