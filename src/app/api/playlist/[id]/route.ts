import { getTitleDetail } from "@/server/catalog/detail";

/** An .m3u playlist so any title opens in VLC / MPV / MX Player. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const detail = await getTitleDetail(id).catch(() => null);
  if (!detail) return new Response("Not found", { status: 404 });

  const files = [...detail.files, ...detail.seasons.flatMap((s) => s.files)];
  const lines = ["#EXTM3U"];
  for (const f of files) {
    const label = f.season ? `${detail.title.name} S${f.season}E${f.episode ?? ""}` : f.label;
    lines.push(`#EXTINF:-1,${label}`, f.url);
  }
  const filename = detail.title.name.replace(/[^\w\- ]+/g, "").trim() || "playlist";
  return new Response(lines.join("\n") + "\n", {
    headers: {
      "Content-Type": "audio/x-mpegurl",
      "Content-Disposition": `attachment; filename="${filename}.m3u"`,
    },
  });
}
