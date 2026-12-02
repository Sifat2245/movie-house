import type { NextRequest } from "next/server";
import { subscribe, type PartyEvent } from "@/server/party/rooms";

/** Server-Sent Events stream for one party member. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const sp = req.nextUrl.searchParams;
  const member = { id: (sp.get("member") ?? "").slice(0, 40) || crypto.randomUUID(), name: (sp.get("name") ?? "Guest").slice(0, 32) };
  const encoder = new TextEncoder();

  let cleanup: (() => void) | null = null;
  let ping: ReturnType<typeof setInterval> | undefined;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (e: PartyEvent) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(e)}\n\n`));
        } catch {
          stop();
        }
      };
      const stop = () => {
        clearInterval(ping);
        cleanup?.();
        cleanup = null;
        try {
          controller.close();
        } catch {
          /* closed */
        }
      };
      cleanup = subscribe(code, member, send);
      if (!cleanup) {
        controller.enqueue(encoder.encode(`event: gone\ndata: {}\n\n`));
        controller.close();
        return;
      }
      ping = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`: ping\n\n`));
        } catch {
          stop();
        }
      }, 15_000);
      req.signal.addEventListener("abort", stop);
    },
    cancel() {
      clearInterval(ping);
      cleanup?.();
      cleanup = null;
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
