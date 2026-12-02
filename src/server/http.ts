export function jsonError(err: unknown, status = 502) {
  const message = err instanceof Error ? err.message : "Something went wrong";
  console.error("[api]", message);
  return Response.json({ error: message }, { status });
}
