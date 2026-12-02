/** Warm the catalog as soon as the server starts so the first visit is instant. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { getStore } = await import("@/server/catalog/store");
  void getStore().catch((err) => console.error("[catalog] initial load failed:", err));
}
