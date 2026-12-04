export function jsonError(err: unknown, status = 502) {
  const message = err instanceof Error ? err.message : "Something went wrong";
  console.error("[api]", message);
  return Response.json({ error: message }, { status });
}

/**
 * True when a request came through the public internet (Cloudflare Tunnel
 * adds cf-connecting-ip) rather than from this machine or the LAN directly.
 * Used to keep maintenance endpoints private once the site is public.
 */
export function isPublicRequest(req: Request) {
  return req.headers.has("cf-connecting-ip") || req.headers.has("cf-ray");
}
