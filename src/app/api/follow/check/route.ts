import { readContents } from "@/server/catalog/detail";
import { getStore } from "@/server/catalog/store";
import { mapLimit } from "@/server/ftp/list-directory";
import { jsonError } from "@/server/http";
import type { FollowStatus } from "@/types/catalog";

/** POST { ids } → episode counts per followed series, to spot new episodes. */
export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as { ids?: unknown };
    const ids = Array.isArray(body.ids) ? body.ids.filter((x): x is string => typeof x === "string").slice(0, 50) : [];
    const store = await getStore();
    const out: Record<string, FollowStatus> = {};
    await mapLimit(ids, 4, async (id) => {
      const t = store.byId.get(id);
      if (!t) return;
      const c = await readContents(t).catch(() => null);
      if (!c) return;
      const all = [...c.seasons.flatMap((s) => s.files), ...c.files];
      const latest = all[all.length - 1];
      out[id] = {
        count: all.length,
        latestKey: latest?.key,
        latestLabel: latest ? (latest.season ? `S${latest.season} E${latest.episode ?? ""}` : latest.label) : undefined,
      };
    });
    return Response.json(out);
  } catch (err) {
    return jsonError(err);
  }
}
